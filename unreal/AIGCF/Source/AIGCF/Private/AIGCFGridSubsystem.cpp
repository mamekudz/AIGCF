#include "AIGCFGridSubsystem.h"
#include "Async/Async.h"
#include "IWebSocket.h"
#include "WebSocketsModule.h"
#include "Internationalization/Regex.h"
#include "Misc/EngineVersion.h"
#include "Misc/Guid.h"
#include "Engine/GameInstance.h"
#include "Engine/World.h"

void UAIGCFGridSubsystem::Initialize(FSubsystemCollectionBase& _collection)
{
    Super::Initialize(_collection);
    WorldCleanupHandle = FWorldDelegates::OnWorldCleanup.AddWeakLambda(this, [this](UWorld* _world, bool, bool)
    {
        if (_world && _world == SessionWorld.Get())
        {
            SessionWorld.Reset();
            Grid.Reset();
            Actions.Empty();
            Disconnect();
        }
    });
}

namespace
{
    bool Fields(const TSharedPtr<FJsonObject>& _object, std::initializer_list<const TCHAR*> _names)
    {
        if (!_object || _object->Values.Num() != static_cast<int32>(_names.size())) return false;
        for (const TCHAR* name : _names) if (!_object->HasField(name)) return false;
        return true;
    }
    bool StringIs(const TSharedPtr<FJsonObject>& _object, const TCHAR* _key, const FString& _value)
    {
        FString value;
        return _object->HasTypedField<EJson::String>(_key) && _object->TryGetStringField(_key, value) &&
            value.Equals(_value, ESearchCase::CaseSensitive);
    }
    bool Uuid(const FString& _value)
    {
        FGuid guid;
        return FGuid::ParseExact(_value, EGuidFormats::DigitsWithHyphens, guid) && guid.IsValid();
    }
}

bool UAIGCFGridSubsystem::Connect(const FString& _url, const FString& _ticket)
{
    check(IsInGameThread());
    FRegexMatcher urlMatch(FRegexPattern(TEXT("^ws://127\\.0\\.0\\.1:([0-9]{1,5})/couple$")), _url);
    FRegexMatcher ticketMatch(FRegexPattern(TEXT("^[A-Za-z0-9_-]{43}$")), _ticket);
    if (!urlMatch.FindNext() || urlMatch.GetMatchEnding() != _url.Len() || !ticketMatch.FindNext() || _ticket.Len() != 43) return false;
    const int32 port = FCString::Atoi(*urlMatch.GetCaptureGroup(1));
    if (port < 1 || port > 65535) return false;
    auto world = GetGameInstance()->GetWorld();
    if (!world || world->bIsTearingDown) return false;
    Disconnect();
    SessionWorld = world;
    Grid.Reset(); Actions.Empty(); RequestId = 0; Episode.Empty(); Mode.Empty(); TimeAuthority.Empty(); PendingTick = -1;
    State = TEXT("pairing"); Deadline = FPlatformTime::Seconds() + 10;
    const int32 generation = Generation;
    TWeakObjectPtr<UAIGCFGridSubsystem> weak(this);
    // UE 5.8's LWS backend already emits the loopback Origin. Never append a second one.
    Socket = FWebSocketsModule::Get().CreateWebSocket(_url);
    Socket->SetTextMessageMemoryLimit(65536);
    Socket->OnConnected().AddLambda([weak, generation, ticket = _ticket]()
    {
        AsyncTask(ENamedThreads::GameThread, [weak, generation, ticket]()
        {
            if (!weak.IsValid() || weak->Generation != generation) return;
            auto message = MakeShared<FJsonObject>();
            message->SetStringField(TEXT("type"), TEXT("pair"));
            message->SetStringField(TEXT("protocol"), TEXT("aigcf-browser/1"));
            message->SetStringField(TEXT("ticket"), ticket);
            weak->Send(message);
        });
    });
    auto failure = [weak, generation](bool _alreadyClosed)
    {
        AsyncTask(ENamedThreads::GameThread, [weak, generation, _alreadyClosed]()
        {
            if (weak.IsValid() && weak->Generation == generation) weak->CloseSession(true, _alreadyClosed);
        });
    };
    Socket->OnConnectionError().AddLambda([failure](const FString&) { UE_LOG(LogTemp, Display, TEXT("AIGCF connection error.")); failure(true); });
    Socket->OnClosed().AddLambda([failure](int32, const FString&, bool) { UE_LOG(LogTemp, Display, TEXT("AIGCF connection closed.")); failure(true); });
    Socket->OnBinaryMessage().AddLambda([failure](const void*, SIZE_T, bool) { failure(false); });
    Socket->OnMessage().AddLambda([weak, generation](const FString& _text)
    {
        AsyncTask(ENamedThreads::GameThread, [weak, generation, text = _text]()
        {
            if (weak.IsValid() && weak->Generation == generation) weak->Receive(text);
        });
    });
    Socket->Connect(); OnChanged.Broadcast();
    return true;
}

void UAIGCFGridSubsystem::Send(const TSharedPtr<FJsonObject>& _message)
{
    if (!Socket || !Socket->IsConnected()) { Fail(); return; }
    Socket->Send(AIGCF::Stringify(_message));
}

bool UAIGCFGridSubsystem::Step()
{
    check(IsInGameThread());
    if (!IsReady() || Grid.IsDone()) return false;
    auto message = MakeShared<FJsonObject>();
    message->SetStringField(TEXT("type"), TEXT("observe"));
    message->SetNumberField(TEXT("id"), ++RequestId);
    message->SetStringField(TEXT("episode"), Episode);
    message->SetNumberField(TEXT("tick"), Grid.Steps);
    message->SetObjectField(TEXT("data"), Grid.Observe());
    PendingTick = Grid.Steps;
    State = TEXT("waiting");
    Deadline = FPlatformTime::Seconds() + (Mode == TEXT("live") ? LiveDeadlineSeconds : 10.0);
    Send(message); OnChanged.Broadcast();
    return true;
}

bool UAIGCFGridSubsystem::ResetEpisode()
{
    check(IsInGameThread());
    if (!IsReady()) return false;
    auto message = MakeShared<FJsonObject>();
    message->SetStringField(TEXT("type"), TEXT("reset"));
    message->SetNumberField(TEXT("id"), ++RequestId);
    message->SetStringField(TEXT("episode"), Episode);
    message->SetObjectField(TEXT("options"), MakeShared<FJsonObject>());
    State = TEXT("resetting"); Deadline = FPlatformTime::Seconds() + 10;
    Send(message); OnChanged.Broadcast();
    return true;
}

void UAIGCFGridSubsystem::Receive(const FString& _text)
{
    check(IsInGameThread());
    if (Deadline <= 0)
    {
        // Live may already have applied a neutral action; ignore the late reply.
        if (Mode == TEXT("live") && State == TEXT("ready")) return;
        Fail(); return;
    }
    if (FPlatformTime::Seconds() >= Deadline) { Fail(); return; }
    const auto message = AIGCF::Parse(_text);
    if (!message) { Fail(); return; }
    if (State == TEXT("pairing"))
    {
        const TSharedPtr<FJsonObject>* profile = nullptr;
        const TSharedPtr<FJsonObject>* options = nullptr;
        FString session, episode, mode, authority;
        if (!Fields(message, { TEXT("type"), TEXT("protocol"), TEXT("session"), TEXT("episode"), TEXT("profile"), TEXT("mode"), TEXT("timeAuthority"), TEXT("options") }) ||
            !StringIs(message, TEXT("type"), TEXT("paired")) || !StringIs(message, TEXT("protocol"), TEXT("aigcf-browser/1")) ||
            !message->HasTypedField<EJson::String>(TEXT("mode")) || !message->TryGetStringField(TEXT("mode"), mode) ||
            !message->HasTypedField<EJson::String>(TEXT("timeAuthority")) || !message->TryGetStringField(TEXT("timeAuthority"), authority) ||
            !((mode == TEXT("steps") && authority == TEXT("host")) || (mode == TEXT("live") && authority == TEXT("engine"))) ||
            !message->HasTypedField<EJson::String>(TEXT("session")) || !message->TryGetStringField(TEXT("session"), session) || !Uuid(session) ||
            !message->HasTypedField<EJson::String>(TEXT("episode")) || !message->TryGetStringField(TEXT("episode"), episode) || !Uuid(episode) ||
            !message->TryGetObjectField(TEXT("options"), options) || (*options)->Values.Num() != 0 ||
            !message->TryGetObjectField(TEXT("profile"), profile) || !AIGCF::Equal(*profile, AIGCF::LoadData(TEXT("grid-navigation.profile.json")))) { Fail(); return; }
        Episode = episode; Mode = mode; TimeAuthority = authority;
        // The socket no longer needs to retain its single-use ticket closure.
        Socket->OnConnected().Clear();
    }
    else
    {
        double id;
        FString episode;
        if (!message->HasTypedField<EJson::Number>(TEXT("id")) || !message->TryGetNumberField(TEXT("id"), id) || id != RequestId ||
            !message->HasTypedField<EJson::String>(TEXT("episode")) || !message->TryGetStringField(TEXT("episode"), episode)) { Fail(); return; }
        if (State == TEXT("waiting"))
        {
            double tick;
            const TSharedPtr<FJsonObject>* action = nullptr;
            if (!Fields(message, { TEXT("type"), TEXT("id"), TEXT("episode"), TEXT("tick"), TEXT("data") }) ||
                !StringIs(message, TEXT("type"), TEXT("action")) || !episode.Equals(Episode, ESearchCase::CaseSensitive) ||
                !message->HasTypedField<EJson::Number>(TEXT("tick")) || !message->TryGetNumberField(TEXT("tick"), tick) ||
                !message->TryGetObjectField(TEXT("data"), action)) { Fail(); return; }
            // Live: a late reply for an already advanced engine tick is discarded, not fatal.
            if (tick != Grid.Steps)
            {
                if (Mode != TEXT("live") || tick != PendingTick) { Fail(); return; }
                PendingTick = -1; State = TEXT("ready"); Deadline = 0; OnChanged.Broadcast(); return;
            }
            if (!Grid.Apply(*action)) { Fail(); return; }
            Actions.Add(MakeShared<FJsonValueObject>(*action));
            PendingTick = -1;
        }
        else if (State == TEXT("resetting"))
        {
            const TSharedPtr<FJsonObject>* options = nullptr;
            if (!Fields(message, { TEXT("type"), TEXT("id"), TEXT("episode"), TEXT("options") }) ||
                !StringIs(message, TEXT("type"), TEXT("reset")) || !Uuid(episode) || episode == Episode ||
                !message->TryGetObjectField(TEXT("options"), options) || (*options)->Values.Num() != 0) { Fail(); return; }
            Episode = episode; Grid.Reset(); Actions.Empty();
        }
        else { Fail(); return; }
    }
    const bool paired = State == TEXT("pairing");
    State = TEXT("ready"); Deadline = 0;
    if (paired) UE_LOG(LogTemp, Display, TEXT("AIGCF session ready."));
    OnChanged.Broadcast();
}

void UAIGCFGridSubsystem::Disconnect()
{
    CloseSession(false);
}

void UAIGCFGridSubsystem::CloseSession(bool _failed, bool _alreadyClosed)
{
    check(IsInGameThread());
    ++Generation; Deadline = 0; PendingTick = -1; State = _failed ? TEXT("failed") : TEXT("disconnected");
    Episode.Empty(); Mode.Empty(); TimeAuthority.Empty();
    if (_failed) UE_LOG(LogTemp, Display, TEXT("AIGCF session failed."));
    if (Socket)
    {
        Socket->OnConnected().Clear(); Socket->OnMessage().Clear(); Socket->OnBinaryMessage().Clear();
        Socket->OnClosed().Clear(); Socket->OnConnectionError().Clear();
        if (!_alreadyClosed) Socket->Close();
        Socket.Reset();
    }
    OnChanged.Broadcast();
}

void UAIGCFGridSubsystem::Tick(float _deltaTime)
{
    if (Deadline <= 0 || FPlatformTime::Seconds() < Deadline) return;
    if (Mode == TEXT("live") && State == TEXT("waiting") && PendingTick == Grid.Steps && !Grid.IsDone())
    {
        auto stay = MakeShared<FJsonObject>();
        stay->SetStringField(TEXT("move"), TEXT("stay"));
        if (!Grid.Apply(stay)) { Fail(); return; }
        Actions.Add(MakeShared<FJsonValueObject>(stay));
        PendingTick = -1; State = TEXT("ready"); Deadline = 0; OnChanged.Broadcast();
        return;
    }
    Fail();
}

void UAIGCFGridSubsystem::Deinitialize()
{
    FWorldDelegates::OnWorldCleanup.Remove(WorldCleanupHandle);
    Disconnect(); Super::Deinitialize();
}

FString UAIGCFGridSubsystem::ExportReplay() const
{
    check(IsInGameThread());
    FAIGCFGrid replay;
    for (const auto& action : Actions) if (!replay.Apply(action->AsObject())) return FString();
    if (!AIGCF::Equal(replay.Observe(), Grid.Observe()) || !AIGCF::Equal(replay.Result(), Grid.Result())) return FString();
    auto object = MakeShared<FJsonObject>();
    object->SetStringField(TEXT("format"), TEXT("aigcf-unreal-grid-diagnostic/1"));
    object->SetStringField(TEXT("unreal"), FEngineVersion::Current().ToString());
    object->SetStringField(TEXT("platform"), FPlatformProperties::PlatformName());
    if (!Mode.IsEmpty()) object->SetStringField(TEXT("mode"), Mode);
    if (!TimeAuthority.IsEmpty()) object->SetStringField(TEXT("timeAuthority"), TimeAuthority);
    const auto profile = AIGCF::LoadData(TEXT("grid-navigation.profile.json"));
    if (!profile) return FString();
    object->SetObjectField(TEXT("profile"), profile);
    object->SetArrayField(TEXT("actions"), Actions);
    object->SetObjectField(TEXT("observation"), Grid.Observe());
    object->SetObjectField(TEXT("result"), Grid.Result());
    object->SetObjectField(TEXT("verifiedResult"), replay.Result());
    return AIGCF::Stringify(object);
}
