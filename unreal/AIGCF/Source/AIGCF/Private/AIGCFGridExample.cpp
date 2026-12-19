#include "AIGCFGridExample.h"
#include "AIGCFGridComponent.h"
#include "AIGCFGridSubsystem.h"
#include "Camera/CameraComponent.h"
#include "Components/DirectionalLightComponent.h"
#include "Components/SceneComponent.h"
#include "Components/SkyLightComponent.h"
#include "Engine/World.h"
#include "GameFramework/PlayerController.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "UnrealClient.h"

AAIGCFGridExample::AAIGCFGridExample()
{
    RootComponent = CreateDefaultSubobject<USceneComponent>(TEXT("Root"));
    GridComponent = CreateDefaultSubobject<UAIGCFGridComponent>(TEXT("Grid"));
    Camera = CreateDefaultSubobject<UCameraComponent>(TEXT("Camera"));
    Camera->SetupAttachment(RootComponent);
    Camera->SetRelativeLocation(FVector(0, 0, 800));
    Camera->SetRelativeRotation(FRotator(-90, 0, 0));
    Camera->ProjectionMode = ECameraProjectionMode::Orthographic;
    Camera->OrthoWidth = 900;
    Camera->PostProcessBlendWeight = 1;
    Camera->PostProcessSettings.bOverride_BloomIntensity = true;
    Camera->PostProcessSettings.BloomIntensity = 0;
    Camera->PostProcessSettings.bOverride_AutoExposureMethod = true;
    Camera->PostProcessSettings.AutoExposureMethod = EAutoExposureMethod::AEM_Manual;
    Camera->PostProcessSettings.bOverride_AutoExposureBias = true;
    Camera->PostProcessSettings.AutoExposureBias = 10;
    Light = CreateDefaultSubobject<UDirectionalLightComponent>(TEXT("Light"));
    Light->SetupAttachment(RootComponent);
    Light->SetRelativeRotation(FRotator(-55, 25, 0));
    Light->SetIntensity(6);
    SkyLight = CreateDefaultSubobject<USkyLightComponent>(TEXT("Sky"));
    SkyLight->SetupAttachment(RootComponent);
    SkyLight->SetIntensity(1);
    PrimaryActorTick.bCanEverTick = true;
}

namespace
{
    bool EvidenceDirectory(FString& _directory)
    {
        _directory = FPlatformMisc::GetEnvironmentVariable(TEXT("AIGCF_UNREAL_EVIDENCE"));
        if (_directory.IsEmpty()) { _directory = FPaths::ProjectSavedDir() / TEXT("AIGCF"); return true; }
        FPaths::NormalizeDirectoryName(_directory);
        return FPaths::IsRelative(_directory) == false && !_directory.Contains(TEXT(".."));
    }
}

void AAIGCFGridExample::BeginPlay()
{
    Super::BeginPlay();
    Session = GridComponent->GetSession();
    if (auto controller = GetWorld()->GetFirstPlayerController()) controller->SetViewTarget(this);
    // PIE multi-window acceptance drives sessions from the editor command.
    if (ConnectFromEnvironment && FPlatformMisc::GetEnvironmentVariable(TEXT("AIGCF_UNREAL_PIE_ACCEPT")) != TEXT("1"))
    {
        const FString runs = FPlatformMisc::GetEnvironmentVariable(TEXT("AIGCF_UNREAL_RUNS"));
        RequestedRuns = runs == TEXT("2") ? 2 : 1;
    }
}

void AAIGCFGridExample::ExportCompletedRun()
{
    if (Exported || !Session) return;
    FString directory;
    if (!EvidenceDirectory(directory)) { UE_LOG(LogTemp, Error, TEXT("AIGCF evidence directory is not an absolute contained path.")); return; }
    const FString ticket = FPlatformMisc::GetEnvironmentVariable(TEXT("AIGCF_UNREAL_TICKET"));
    const FString replay = Session->ExportReplay();
    if (replay.IsEmpty() || (!ticket.IsEmpty() && replay.Contains(ticket))) { UE_LOG(LogTemp, Error, TEXT("AIGCF replay export failed.")); return; }
    IFileManager::Get().MakeDirectory(*directory, true);
    const FString name = FString::Printf(TEXT("run-%d.json"), CompletedRuns + 1);
    if (!FFileHelper::SaveStringToFile(replay, *(directory / name), FFileHelper::EEncodingOptions::ForceUTF8WithoutBOM)) return;
    CompletedRuns++;
    UE_LOG(LogTemp, Display, TEXT("AIGCF demo exported run %d."), CompletedRuns);
    Exported = CompletedRuns >= RequestedRuns;
    if (!Exported)
    {
        GridComponent->SetRunning(false);
        HoldFrames = 0;
        AwaitingReset = Session->ResetEpisode();
        if (!AwaitingReset) UE_LOG(LogTemp, Error, TEXT("AIGCF reset was rejected."));
        return;
    }
    const bool screenshot = IFileManager::Get().FileSize(*(directory / TEXT("grid.png"))) > 1024;
    const FString report = FString::Printf(TEXT("{\"runs\":%d,\"screenshot\":%s,\"steps\":%d,\"x\":%d,\"y\":%d}"),
        CompletedRuns, screenshot ? TEXT("true") : TEXT("false"), Session->GetSteps(), Session->GetPosition().X, Session->GetPosition().Y);
    FFileHelper::SaveStringToFile(report, *(directory / TEXT("visual.json")), FFileHelper::EEncodingOptions::ForceUTF8WithoutBOM);
    if (FPlatformMisc::GetEnvironmentVariable(TEXT("AIGCF_UNREAL_AUTOEXIT")) == TEXT("1")) FPlatformMisc::RequestExit(false);
}

void AAIGCFGridExample::Tick(float _deltaTime)
{
    Super::Tick(_deltaTime);
    if (auto controller = GetWorld() ? GetWorld()->GetFirstPlayerController() : nullptr) controller->SetViewTarget(this);
    if (!ConnectFromEnvironment || FPlatformMisc::GetEnvironmentVariable(TEXT("AIGCF_UNREAL_PIE_ACCEPT")) == TEXT("1") || !Session || Exported) return;
    if (AwaitingReset)
    {
        if (Session->IsReady() && Session->GetSteps() == 0)
        {
            AwaitingReset = false;
            HoldFrames = 0;
            GridComponent->SetRunning(true);
        }
        return;
    }
    if (!DemoStarted)
    {
        if (!GetWorld() || !GetWorld()->HasBegunPlay() || ++StartupFrames < 2) return;
        DemoStarted = true;
        const FString url = FPlatformMisc::GetEnvironmentVariable(TEXT("AIGCF_UNREAL_URL"));
        const FString ticket = FPlatformMisc::GetEnvironmentVariable(TEXT("AIGCF_UNREAL_TICKET"));
        if (GridMaterial) GridComponent->SetCellMaterial(GridMaterial);
        const bool connected = Session && !url.IsEmpty() && Session->Connect(url, ticket);
        UE_LOG(LogTemp, Display, TEXT("AIGCF demo connect %s."), connected ? TEXT("started") : TEXT("rejected"));
        if (connected) GridComponent->SetRunning(true);
        return;
    }
    if (!Session->IsDone() || !Session->IsReady()) return;
    if (++HoldFrames < 8) return;
    if (CompletedRuns == 0 && !CapturePending)
    {
        FString directory;
        if (!EvidenceDirectory(directory)) return;
        IFileManager::Get().MakeDirectory(*directory, true);
        CapturePending = true;
        FScreenshotRequest::RequestScreenshot(directory / TEXT("grid.png"), false, false);
        return;
    }
    if (CapturePending && FScreenshotRequest::IsScreenshotRequested()) return;
    ExportCompletedRun();
}

void AAIGCFGridExample::EndPlay(const EEndPlayReason::Type _reason)
{
    Super::EndPlay(_reason);
}
