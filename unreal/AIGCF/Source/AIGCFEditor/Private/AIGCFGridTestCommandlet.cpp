#include "AIGCFGridTestCommandlet.h"
#include "AIGCFGrid.h"
#include "AIGCFGridExample.h"
#include "AIGCFGridGameMode.h"
#include "AIGCFGridComponent.h"
#include "AIGCFGridSubsystem.h"
#include "Engine/GameInstance.h"
#include "Engine/Engine.h"
#include "Engine/World.h"
#include "Engine/Blueprint.h"
#include "Engine/BlueprintGeneratedClass.h"
#include "EdGraph/EdGraph.h"
#include "EdGraphSchema_K2.h"
#include "K2Node_FunctionEntry.h"
#include "K2Node_CallFunction.h"
#include "K2Node_VariableGet.h"
#include "Kismet2/KismetEditorUtilities.h"
#include "Kismet2/BlueprintEditorUtils.h"
#include "UObject/SavePackage.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "Containers/Ticker.h"
#include "Async/TaskGraphInterfaces.h"
#include "AssetRegistry/AssetRegistryModule.h"
#include "Materials/Material.h"
#include "Materials/MaterialExpressionVectorParameter.h"
#include "GameFramework/WorldSettings.h"
#include "Misc/ScopeExit.h"
#include "UObject/Script.h"
#include "IWebSocket.h"
#include "WebSocketsModule.h"

namespace
{
    void Pump(UAIGCFGridSubsystem* _session)
    {
        FTSTicker::GetCoreTicker().Tick(0.01f);
        FTaskGraphInterface::Get().ProcessThreadUntilIdle(ENamedThreads::GameThread);
        _session->Tick(0.01f);
        FPlatformProcess::Sleep(0.01f);
    }
    bool Wait(UAIGCFGridSubsystem* _session, TFunctionRef<bool()> _condition, double _seconds = 15)
    {
        const double end = FPlatformTime::Seconds() + _seconds;
        while (!_condition() && FPlatformTime::Seconds() < end) Pump(_session);
        return _condition();
    }
    bool Vectors()
    {
        const auto data = AIGCF::LoadData(TEXT("grid-conformance.json"));
        if (!data) return false;
        FAIGCFGrid grid;
        if (!AIGCF::Equal(grid.Observe(), data->GetObjectField(TEXT("initial")))) return false;
        for (const auto& action : data->GetArrayField(TEXT("invalidActions")))
        {
            if (grid.Apply(action->Type == EJson::Object ? action->AsObject() : nullptr) || grid.Steps != 0) return false;
        }
        for (const auto& action : data->GetArrayField(TEXT("actions"))) if (!grid.Apply(action->AsObject())) return false;
        if (!AIGCF::Equal(grid.Result(), data->GetObjectField(TEXT("result")))) return false;
        const auto limit = data->GetObjectField(TEXT("limit"));
        if (grid.Apply(limit->GetObjectField(TEXT("action")))) return false;
        grid.Reset();
        const auto boundary = data->GetObjectField(TEXT("boundary"));
        if (!grid.Apply(boundary->GetObjectField(TEXT("action"))) || grid.Position.X != boundary->GetArrayField(TEXT("position"))[0]->AsNumber() || grid.Position.Y != boundary->GetArrayField(TEXT("position"))[1]->AsNumber()) return false;
        grid.Reset();
        for (int32 tick = 0; tick < limit->GetIntegerField(TEXT("count")); ++tick) if (!grid.Apply(limit->GetObjectField(TEXT("action")))) return false;
        if (!AIGCF::Equal(grid.Result(), limit->GetObjectField(TEXT("result"))) || grid.Apply(limit->GetObjectField(TEXT("action")))) return false;
        return !AIGCF::Parse(TEXT("{\"x\":1,\"x\":2}")) && !AIGCF::Parse(TEXT("{\"x\":{\"a\":1,\"a\":2}}"));
    }

    UBlueprint* CreateExampleBlueprint()
    {
        auto package = CreatePackage(TEXT("/Game/AIGCF/BP_Grid"));
        auto blueprint = FKismetEditorUtilities::CreateBlueprint(AAIGCFGridExample::StaticClass(), package, TEXT("BP_Grid"), BPTYPE_Normal, UBlueprint::StaticClass(), UBlueprintGeneratedClass::StaticClass());
        auto graph = FBlueprintEditorUtils::CreateNewGraph(blueprint, TEXT("RequestBotStep"), UEdGraph::StaticClass(), UEdGraphSchema_K2::StaticClass());
        FBlueprintEditorUtils::AddFunctionGraph(blueprint, graph, true, static_cast<UFunction*>(nullptr));
        auto entry = Cast<UK2Node_FunctionEntry>(graph->Nodes[0]);
        auto get = NewObject<UK2Node_VariableGet>(graph);
        get->VariableReference.SetSelfMember(TEXT("Session")); graph->AddNode(get); get->CreateNewGuid(); get->AllocateDefaultPins();
        auto call = NewObject<UK2Node_CallFunction>(graph);
        call->SetFromFunction(UAIGCFGridSubsystem::StaticClass()->FindFunctionByName(TEXT("Step"))); graph->AddNode(call); call->CreateNewGuid(); call->AllocateDefaultPins();
        const auto schema = GetDefault<UEdGraphSchema_K2>();
        if (!entry || !schema->TryCreateConnection(entry->FindPin(UEdGraphSchema_K2::PN_Then), call->FindPin(UEdGraphSchema_K2::PN_Execute)) ||
            !schema->TryCreateConnection(get->FindPin(TEXT("Session")), call->FindPin(UEdGraphSchema_K2::PN_Self))) return nullptr;
        get->NodePosY = 160; call->NodePosX = 320;
        FKismetEditorUtilities::CompileBlueprint(blueprint);
        if (blueprint->Status == BS_Error || !blueprint->GeneratedClass) return nullptr;
        FSavePackageArgs args; args.TopLevelFlags = RF_Public | RF_Standalone;
        const FString file = FPaths::ProjectContentDir() / TEXT("AIGCF/BP_Grid.uasset");
        IFileManager::Get().MakeDirectory(*FPaths::GetPath(file), true);
        if (!UPackage::SavePackage(package, blueprint, *file, args)) return nullptr;
        return blueprint;
    }

    UMaterial* CreateCellMaterial()
    {
        auto package = CreatePackage(TEXT("/Game/AIGCF/M_Cell"));
        auto material = NewObject<UMaterial>(package, TEXT("M_Cell"), RF_Public | RF_Standalone);
        material->SetShadingModel(MSM_Unlit);
        auto color = NewObject<UMaterialExpressionVectorParameter>(material);
        color->ParameterName = TEXT("Color");
        color->DefaultValue = FLinearColor::White;
        material->GetExpressionCollection().AddExpression(color);
        if (auto editorOnly = material->GetEditorOnlyData())
        {
            editorOnly->EmissiveColor.Expression = color;
            editorOnly->EmissiveColor.Mask = 1;
            editorOnly->EmissiveColor.MaskR = editorOnly->EmissiveColor.MaskG = editorOnly->EmissiveColor.MaskB = 1;
        }
        material->PreEditChange(nullptr);
        material->PostEditChange();
        FAssetRegistryModule::AssetCreated(material);
        FSavePackageArgs args;
        args.TopLevelFlags = RF_Public | RF_Standalone;
        const FString file = FPaths::ProjectContentDir() / TEXT("AIGCF/M_Cell.uasset");
        return UPackage::SavePackage(package, material, *file, args) ? material : nullptr;
    }

    bool SaveExampleMap(UBlueprint* _blueprint, UMaterial* _material)
    {
        auto package = CreatePackage(TEXT("/Game/AIGCF/Grid"));
        auto world = UWorld::CreateWorld(EWorldType::Editor, false, TEXT("Grid"), package);
        ON_SCOPE_EXIT { world->DestroyWorld(false); };
        auto actor = world->SpawnActor<AAIGCFGridExample>(_blueprint->GeneratedClass);
        if (!actor || !_material) return false;
        actor->ConnectFromEnvironment = true;
        actor->GridMaterial = _material;
        world->GetWorldSettings()->DefaultGameMode = AAIGCFGridGameMode::StaticClass();
        world->SetFlags(RF_Public | RF_Standalone);
        FSavePackageArgs args;
        args.TopLevelFlags = RF_Public | RF_Standalone;
        return UPackage::SavePackage(package, world, *(FPaths::ProjectContentDir() / TEXT("AIGCF/Grid.umap")), args);
    }

    // Shutdown clears the GameInstance's world context, so keep the world first.
    void ShutdownInstance(UGameInstance* _instance)
    {
        auto world = _instance->GetWorld();
        _instance->Shutdown();
        world->DestroyWorld(false);
        GEngine->DestroyWorldContext(world);
        _instance->RemoveFromRoot();
    }
}

UAIGCFGridTestCommandlet::UAIGCFGridTestCommandlet()
{
    IsClient = true; IsServer = false; IsEditor = true; LogToConsole = true;
}

#define REQUIRE_GRID(condition, label) if (!(condition)) { UE_LOG(LogTemp, Error, TEXT("AIGCF test failed: %s"), TEXT(label)); return 1; }

int32 UAIGCFGridTestCommandlet::Main(const FString& _params)
{
    FString marker;
    REQUIRE_GRID(FFileHelper::LoadFileToString(marker, *(FPaths::ProjectDir() / TEXT("aigcf-project.json"))) &&
        marker.TrimStartAndEnd().Equals(TEXT("{\"owner\":\"aigcf-unreal-test/1\"}"), ESearchCase::CaseSensitive), "owned sample project");
    if (FParse::Param(*_params, TEXT("GenerateGrid")))
    {
        auto blueprint = CreateExampleBlueprint();
        REQUIRE_GRID(blueprint && blueprint->Status == BS_UpToDate, "Blueprint compilation and asset save");
        REQUIRE_GRID(SaveExampleMap(blueprint, CreateCellMaterial()), "sample map save");
        return 0;
    }
    REQUIRE_GRID(Vectors(), "shared vectors");
    auto map = LoadObject<UWorld>(nullptr, TEXT("/Game/AIGCF/Grid.Grid"));
    REQUIRE_GRID(map && map->PersistentLevel, "sample map reload");
    AAIGCFGridExample* sample = nullptr;
    for (auto candidate : map->PersistentLevel->Actors)
    {
        if (auto grid = Cast<AAIGCFGridExample>(candidate)) sample = grid;
    }
    REQUIRE_GRID(sample && sample->Camera && sample->GridComponent && sample->ConnectFromEnvironment && !sample->Session &&
        sample->GetClass()->GetPathName() == TEXT("/Game/AIGCF/BP_Grid.BP_Grid_C"), "saved Blueprint actor and camera");
    auto instance = NewObject<UGameInstance>(GEngine);
    instance->AddToRoot(); instance->InitializeStandalone(TEXT("AIGCFTestWorld"));
    ON_SCOPE_EXIT { ShutdownInstance(instance); };
    auto session = instance->GetSubsystem<UAIGCFGridSubsystem>();
    REQUIRE_GRID(session, "GameInstance subsystem");
    auto otherInstance = NewObject<UGameInstance>(GEngine);
    otherInstance->AddToRoot(); otherInstance->InitializeStandalone(TEXT("AIGCFSecondWorld"));
    ON_SCOPE_EXIT { if (otherInstance) ShutdownInstance(otherInstance); };
    auto other = otherInstance->GetSubsystem<UAIGCFGridSubsystem>();
    REQUIRE_GRID(other && other != session, "separate instance lifetime");
    auto actor = instance->GetWorld()->SpawnActor<AAIGCFGridExample>(sample->GetClass());
    REQUIRE_GRID(actor && actor->GridComponent->GetSession() == session, "Blueprint actor");
    actor->Session = actor->GridComponent->GetSession();
    auto stepFunction = actor->FindFunction(TEXT("RequestBotStep"));
    REQUIRE_GRID(stepFunction && stepFunction->Script.Num() > 0, "compiled Blueprint bytecode");
    const FString url = FPlatformMisc::GetEnvironmentVariable(TEXT("AIGCF_UNREAL_URL"));
    const FString ticket = FPlatformMisc::GetEnvironmentVariable(TEXT("AIGCF_UNREAL_TICKET"));
    REQUIRE_GRID(!session->Connect(TEXT("ws://example.com:1234/couple"), ticket), "remote URL rejected");
    TSharedPtr<IWebSocket> pythonSocket;
    auto& created = FWebSocketsModule::Get().OnWebSocketCreated;
    auto handle = created.AddLambda([&](const TSharedPtr<IWebSocket>& _socket, const TArray<FString>&, const FString& _url)
    {
        if (_url == url) pythonSocket = _socket;
    });
    const bool connecting = session->Connect(url, ticket);
    created.Remove(handle);
    REQUIRE_GRID(connecting && pythonSocket && Wait(session, [&]() { return session->IsReady() || session->GetState() == TEXT("failed"); }) && session->IsReady(), "authenticated pairing");
    const FString output = FPaths::ProjectSavedDir() / TEXT("AIGCF");
    IFileManager::Get().MakeDirectory(*output, true);
    FString first;
    for (int32 run = 1; run <= 2; ++run)
    {
        if (run == 2)
        {
            REQUIRE_GRID(session->ResetEpisode() && Wait(session, [&]() { return session->IsReady(); }), "acknowledged reset");
            REQUIRE_GRID(session->GetSteps() == 0 && session->GetPosition() == FIntPoint::ZeroValue, "reset state");
        }
        for (int32 step = 0; step < 8; ++step)
        {
            {
                // Commandlets have no BeginPlay. Allow this compiled graph only for the call.
                FEditorScriptExecutionGuard guard;
                actor->ProcessEvent(stepFunction, nullptr);
            }
            REQUIRE_GRID(session->GetState() == TEXT("waiting") && !session->Step() && !session->ResetEpisode(), "Blueprint submitted one outstanding action");
            REQUIRE_GRID(Wait(session, [&]() { return session->IsReady(); }) && session->GetSteps() == step + 1, "Python action through Blueprint");
        }
        REQUIRE_GRID(session->IsDone() && session->GetPosition() == FIntPoint(4, 4) && !session->Step(), "eight-step success");
        const FString replay = session->ExportReplay();
        REQUIRE_GRID(!replay.IsEmpty() && !replay.Contains(ticket), "verified export without credentials");
        REQUIRE_GRID(FFileHelper::SaveStringToFile(replay, *(output / FString::Printf(TEXT("run-%d.json"), run)), FFileHelper::EEncodingOptions::ForceUTF8WithoutBOM), "replay file");
        if (run == 1) first = replay;
        else REQUIRE_GRID(AIGCF::Equal(AIGCF::Parse(first), AIGCF::Parse(replay)), "identical rerun");
    }
    REQUIRE_GRID(other->GetSteps() == 0, "other instance unchanged");
    REQUIRE_GRID(session->ResetEpisode() && Wait(session, [&]() { return session->IsReady(); }), "reset before stop");
    // Let LWS deliver the Python reply, but hold the game-thread task until after Disconnect.
    bool arrived = false;
    pythonSocket->OnMessage().AddLambda([&](const FString& _text)
    {
        auto message = AIGCF::Parse(_text);
        arrived = message && message->GetStringField(TEXT("type")) == TEXT("action");
    });
    REQUIRE_GRID(session->Step(), "pending action before stop");
    const double deadline = FPlatformTime::Seconds() + 5;
    while (!arrived && FPlatformTime::Seconds() < deadline)
    {
        FTSTicker::GetCoreTicker().Tick(0.01f);
        FPlatformProcess::Sleep(0.01f);
    }
    REQUIRE_GRID(arrived && session->GetState() == TEXT("waiting"), "Python reply queued for game thread");
    session->Disconnect();
    pythonSocket.Reset();
    const double until = FPlatformTime::Seconds() + 0.3;
    while (FPlatformTime::Seconds() < until) Pump(session);
    REQUIRE_GRID(session->GetSteps() == 0 && session->GetState() == TEXT("disconnected"), "late answer after stop ignored");
    REQUIRE_GRID(session->Connect(url, ticket) && Wait(session, [&]() { return session->GetState() == TEXT("failed"); }), "used ticket rejected");
    const FString negativeUrl = FPlatformMisc::GetEnvironmentVariable(TEXT("AIGCF_UNREAL_NEGATIVE_URL"));
    for (const TCHAR kind : FString(TEXT("TPBLEINKMC")))
    {
        const FString badTicket = FString::ChrN(43, kind);
        REQUIRE_GRID(session->Connect(negativeUrl, badTicket), "negative peer connect");
        if (kind != 'T' && kind != 'P')
        {
            REQUIRE_GRID(Wait(session, [&]() { return session->IsReady(); }), "negative peer handshake");
            REQUIRE_GRID(session->Step(), "negative peer request");
        }
        REQUIRE_GRID(Wait(session, [&]() { return session->GetState() == TEXT("failed"); }) && session->GetSteps() == 0, "negative peer rejected without mutation");
    }
    REQUIRE_GRID(other->Connect(negativeUrl, FString::ChrN(43, 'W')) && Wait(other, [&]() { return other->IsReady(); }), "second session pairing");
    REQUIRE_GRID(session->Connect(negativeUrl, FString::ChrN(43, 'W')) && Wait(session, [&]() { return session->IsReady(); }), "parallel pairing");
    REQUIRE_GRID(session->Step() && Wait(session, [&]() { return session->GetSteps() == 1; }), "first world active");
    auto previous = instance->GetWorld();
    auto replacement = UWorld::CreateWorld(EWorldType::Game, false, TEXT("AIGCFReplacementWorld"));
    replacement->SetGameInstance(instance);
    REQUIRE_GRID(session->Step(), "pending step before world change");
    previous->DestroyWorld(false, replacement);
    instance->GetWorldContext()->SetCurrentWorld(replacement);
    REQUIRE_GRID(instance->GetWorld() == replacement && instance->GetSubsystem<UAIGCFGridSubsystem>() == session, "world replacement");
    REQUIRE_GRID(session->GetState() == TEXT("disconnected"), "old world disconnected");
    REQUIRE_GRID(session->GetSteps() == 0 && session->GetPosition() == FIntPoint::ZeroValue, "old world state cleared");
    REQUIRE_GRID(other->IsReady(), "world change isolation");
    REQUIRE_GRID(other->Step() && Wait(other, [&]() { return other->GetSteps() == 1; }), "parallel session still works");
    ShutdownInstance(otherInstance);
    otherInstance = nullptr;
    REQUIRE_GRID(other->GetState() == TEXT("disconnected"), "subsystem shutdown");
    REQUIRE_GRID(FFileHelper::SaveStringToFile(TEXT("{\"passed\":true,\"runs\":2,\"blueprint\":true,\"negativePeers\":10,\"mapReload\":true,\"worldChange\":true,\"lateReply\":true}"), *(output / TEXT("engine-tests.json")), FFileHelper::EEncodingOptions::ForceUTF8WithoutBOM), "fresh engine report");
    UE_LOG(LogTemp, Display, TEXT("AIGCF grid acceptance passed."));
    return 0;
}
