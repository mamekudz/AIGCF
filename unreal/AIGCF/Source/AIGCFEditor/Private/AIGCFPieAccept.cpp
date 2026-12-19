#include "AIGCFGridSubsystem.h"
#include "AssetRegistry/AssetRegistryModule.h"
#include "Containers/Ticker.h"
#include "Editor.h"
#include "Engine/Engine.h"
#include "Engine/GameInstance.h"
#include "Engine/World.h"
#include "FileHelpers.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "Modules/ModuleManager.h"
#include "PlayInEditorDataTypes.h"
#include "Settings/LevelEditorPlaySettings.h"

void AIGCFStartPieAccept();

namespace
{
    struct FPieAccept
    {
        enum class EPhase : uint8 { Load, Start, Wait, Connect, StepWait, Advance, Export, End, Exit };
        EPhase Phase = EPhase::Load;
        TArray<TWeakObjectPtr<UAIGCFGridSubsystem>> Sessions;
        TArray<FString> Tickets;
        FString Url;
        FString Evidence;
        int32 Step = 0;
        int32 Active = 0;
        double Deadline = 0;
        bool Failed = false;
        FString Failure;
        FTSTicker::FDelegateHandle Ticker;
        void Fail(const TCHAR* _reason)
        {
            Failed = true;
            Failure = _reason;
            Phase = EPhase::End;
            UE_LOG(LogTemp, Error, TEXT("AIGCF PIE acceptance failed: %s"), _reason);
        }
        void Pump(UAIGCFGridSubsystem* _session)
        {
            if (_session) _session->Tick(0.01f);
        }
        TArray<UAIGCFGridSubsystem*> PieSessions() const
        {
            TArray<UAIGCFGridSubsystem*> found;
            if (!GEngine) return found;
            for (const FWorldContext& context : GEngine->GetWorldContexts())
            {
                if (context.WorldType != EWorldType::PIE || !context.OwningGameInstance) continue;
                if (auto session = context.OwningGameInstance->GetSubsystem<UAIGCFGridSubsystem>()) found.Add(session);
            }
            return found;
        }
        UAIGCFGridSubsystem* Current() const
        {
            return Sessions.IsValidIndex(Active) ? Sessions[Active].Get() : nullptr;
        }
        bool Tick(float)
        {
            if (Phase == EPhase::Load)
            {
                if (Deadline <= 0) Deadline = FPlatformTime::Seconds() + 90;
                if (!FModuleManager::Get().IsModuleLoaded("AssetRegistry") ||
                    FModuleManager::LoadModuleChecked<FAssetRegistryModule>("AssetRegistry").Get().IsLoadingAssets())
                {
                    if (FPlatformTime::Seconds() > Deadline) return FailAndContinue(TEXT("asset_registry_timeout"));
                    return true;
                }
                if (!GEditor)
                {
                    if (FPlatformTime::Seconds() > Deadline) return FailAndContinue(TEXT("no_editor"));
                    return true;
                }
                if (!FEditorFileUtils::LoadMap(TEXT("/Game/AIGCF/Grid.Grid"), false, true))
                {
                    if (FPlatformTime::Seconds() > Deadline) return FailAndContinue(TEXT("map_load"));
                    return true;
                }
                auto settings = GetMutableDefault<ULevelEditorPlaySettings>();
                settings->SetPlayNumberOfClients(2);
                settings->SetRunUnderOneProcess(true);
                settings->SetPlayNetMode(EPlayNetMode::PIE_ListenServer);
                settings->LastExecutedPlayModeType = PlayMode_InEditorFloating;
                settings->SetClientWindowSize(FIntPoint(960, 800));
                Url = FPlatformMisc::GetEnvironmentVariable(TEXT("AIGCF_UNREAL_URL"));
                Evidence = FPlatformMisc::GetEnvironmentVariable(TEXT("AIGCF_UNREAL_EVIDENCE"));
                Tickets = {
                    FPlatformMisc::GetEnvironmentVariable(TEXT("AIGCF_UNREAL_TICKET_0")),
                    FPlatformMisc::GetEnvironmentVariable(TEXT("AIGCF_UNREAL_TICKET_1")),
                };
                if (Url.IsEmpty() || Evidence.IsEmpty() || Tickets[0].IsEmpty() || Tickets[1].IsEmpty() || Tickets[0] == Tickets[1])
                {
                    return FailAndContinue(TEXT("pie_environment"));
                }
                FPaths::NormalizeDirectoryName(Evidence);
                if (FPaths::IsRelative(Evidence) || Evidence.Contains(TEXT(".."))) return FailAndContinue(TEXT("evidence_path"));
                Phase = EPhase::Start;
                return true;
            }
            if (Phase == EPhase::Start)
            {
                if (!GEditor) return FailAndContinue(TEXT("no_editor"));
                FRequestPlaySessionParams params;
                params.EditorPlaySettings = GetMutableDefault<ULevelEditorPlaySettings>();
                params.GlobalMapOverride = TEXT("/Game/AIGCF/Grid");
                params.SessionDestination = EPlaySessionDestinationType::InProcess;
                params.WorldType = EPlaySessionWorldType::PlayInEditor;
                GEditor->RequestPlaySession(params);
                Phase = EPhase::Wait;
                Deadline = FPlatformTime::Seconds() + 90;
                return true;
            }
            if (Phase == EPhase::Wait)
            {
                auto found = PieSessions();
                if (found.Num() >= 2)
                {
                    Sessions.Reset();
                    Sessions.Add(found[0]);
                    Sessions.Add(found[1]);
                    if (Sessions[0].Get() == Sessions[1].Get()) return FailAndContinue(TEXT("shared_session"));
                    Active = 0;
                    Step = 0;
                    Phase = EPhase::Connect;
                    Deadline = FPlatformTime::Seconds() + 20;
                    UE_LOG(LogTemp, Display, TEXT("AIGCF PIE: two GameInstance sessions ready."));
                    return true;
                }
                if (FPlatformTime::Seconds() > Deadline) return FailAndContinue(TEXT("pie_worlds_timeout"));
                return true;
            }
            if (Phase == EPhase::Connect || Phase == EPhase::StepWait || Phase == EPhase::Advance || Phase == EPhase::Export)
            {
                auto session = Current();
                auto other = Sessions[1 - Active].Get();
                if (!session || !other) return FailAndContinue(TEXT("session_lost"));
                Pump(session);
                Pump(other);
                if (session->GetState() == TEXT("failed")) return FailAndContinue(TEXT("session_failed"));
                if (Phase == EPhase::Connect)
                {
                    if (session->GetState() == TEXT("disconnected"))
                    {
                        if (!session->Connect(Url, Tickets[Active])) return FailAndContinue(TEXT("connect_rejected"));
                        Deadline = FPlatformTime::Seconds() + 15;
                        return true;
                    }
                    if (!session->IsReady())
                    {
                        if (FPlatformTime::Seconds() > Deadline) return FailAndContinue(TEXT("ready_timeout"));
                        return true;
                    }
                    Phase = EPhase::Advance;
                    return true;
                }
                if (Phase == EPhase::Advance)
                {
                    if (Step >= 8)
                    {
                        Phase = EPhase::Export;
                        return true;
                    }
                    if (!session->IsReady())
                    {
                        if (FPlatformTime::Seconds() > Deadline) return FailAndContinue(TEXT("between_steps_timeout"));
                        return true;
                    }
                    if (!session->Step()) return FailAndContinue(TEXT("step_rejected"));
                    Step++;
                    Phase = EPhase::StepWait;
                    Deadline = FPlatformTime::Seconds() + 15;
                    return true;
                }
                if (Phase == EPhase::StepWait)
                {
                    if (session->IsReady() && session->GetSteps() == Step)
                    {
                        Phase = EPhase::Advance;
                        return true;
                    }
                    if (FPlatformTime::Seconds() > Deadline) return FailAndContinue(TEXT("step_timeout"));
                    return true;
                }
                if (Phase == EPhase::Export)
                {
                    if (!session->IsDone() || session->GetPosition() != FIntPoint(4, 4) || session->GetSteps() != 8)
                    {
                        return FailAndContinue(TEXT("result_mismatch"));
                    }
                    if (Active == 0 && other->GetSteps() != 0) return FailAndContinue(TEXT("isolation_before_second"));
                    const FString replay = session->ExportReplay();
                    if (replay.IsEmpty() || replay.Contains(Tickets[0]) || replay.Contains(Tickets[1]))
                    {
                        return FailAndContinue(TEXT("replay_export"));
                    }
                    IFileManager::Get().MakeDirectory(*(Evidence / FString::Printf(TEXT("pie-%d"), Active)), true);
                    if (!FFileHelper::SaveStringToFile(replay, *(Evidence / FString::Printf(TEXT("pie-%d/run-1.json"), Active)),
                        FFileHelper::EEncodingOptions::ForceUTF8WithoutBOM))
                    {
                        return FailAndContinue(TEXT("replay_write"));
                    }
                    if (Active == 0)
                    {
                        Active = 1;
                        Step = 0;
                        Phase = EPhase::Connect;
                        Deadline = FPlatformTime::Seconds() + 20;
                        return true;
                    }
                    if (Sessions[0]->GetSteps() != 8 || Sessions[1]->GetSteps() != 8) return FailAndContinue(TEXT("final_steps"));
                    Phase = EPhase::End;
                    return true;
                }
            }
            if (Phase == EPhase::End)
            {
                if (GEditor && GEditor->PlayWorld) GEditor->RequestEndPlayMap();
                const FString report = Failed
                    ? FString::Printf(TEXT("{\"passed\":false,\"reason\":\"%s\"}"), *Failure)
                    : TEXT("{\"passed\":true,\"pieWindows\":2,\"runs\":2,\"isolated\":true}");
                IFileManager::Get().MakeDirectory(*Evidence, true);
                FFileHelper::SaveStringToFile(report, *(Evidence / TEXT("pie.json")), FFileHelper::EEncodingOptions::ForceUTF8WithoutBOM);
                if (!Failed) UE_LOG(LogTemp, Display, TEXT("AIGCF PIE multi-window acceptance passed."));
                Phase = EPhase::Exit;
                Deadline = FPlatformTime::Seconds() + 2;
                return true;
            }
            if (Phase == EPhase::Exit)
            {
                if (GEditor && GEditor->PlayWorld) return true;
                if (FPlatformTime::Seconds() < Deadline) return true;
                FTSTicker::GetCoreTicker().RemoveTicker(Ticker);
                FPlatformMisc::RequestExitWithStatus(false, Failed ? 1 : 0);
                return false;
            }
            return true;
        }
        bool FailAndContinue(const TCHAR* _reason)
        {
            Fail(_reason);
            return true;
        }
    };

    TSharedPtr<FPieAccept> GState;
}

void AIGCFStartPieAccept()
{
    if (GState.IsValid()) return;
    GState = MakeShared<FPieAccept>();
    GState->Ticker = FTSTicker::GetCoreTicker().AddTicker(FTickerDelegate::CreateLambda([](float _delta)
    {
        return GState.IsValid() && GState->Tick(_delta);
    }), 0.05f);
    UE_LOG(LogTemp, Display, TEXT("AIGCF PIE acceptance started."));
}
