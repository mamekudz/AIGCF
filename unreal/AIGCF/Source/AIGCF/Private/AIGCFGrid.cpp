#include "AIGCFGrid.h"
#include "Interfaces/IPluginManager.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"

bool FAIGCFGrid::Apply(const TSharedPtr<FJsonObject>& _action)
{
    FString move;
    if (IsDone() || !_action || _action->Values.Num() != 1 || !_action->HasTypedField<EJson::String>(TEXT("move")) ||
        !_action->TryGetStringField(TEXT("move"), move)) return false;
    FIntPoint delta = FIntPoint::ZeroValue;
    if (move.Equals(TEXT("right"), ESearchCase::CaseSensitive)) delta.X = 1;
    else if (move.Equals(TEXT("left"), ESearchCase::CaseSensitive)) delta.X = -1;
    else if (move.Equals(TEXT("up"), ESearchCase::CaseSensitive)) delta.Y = -1;
    else if (move.Equals(TEXT("down"), ESearchCase::CaseSensitive)) delta.Y = 1;
    else if (!move.Equals(TEXT("stay"), ESearchCase::CaseSensitive)) return false;
    Position.X = FMath::Clamp(Position.X + delta.X, 0, 4);
    Position.Y = FMath::Clamp(Position.Y + delta.Y, 0, 4);
    ++Steps;
    return true;
}

TSharedPtr<FJsonObject> FAIGCFGrid::Observe() const
{
    auto object = MakeShared<FJsonObject>();
    auto pair = [](int32 _x, int32 _y) { return TArray<TSharedPtr<FJsonValue>> { MakeShared<FJsonValueNumber>(_x), MakeShared<FJsonValueNumber>(_y) }; };
    object->SetArrayField(TEXT("position"), pair(Position.X, Position.Y));
    object->SetArrayField(TEXT("target"), pair(4, 4));
    object->SetArrayField(TEXT("bounds"), pair(5, 5));
    return object;
}

TSharedPtr<FJsonObject> FAIGCFGrid::Result() const
{
    auto object = MakeShared<FJsonObject>();
    object->SetBoolField(TEXT("success"), Position == FIntPoint(4, 4));
    object->SetNumberField(TEXT("steps"), Steps);
    return object;
}

TSharedPtr<FJsonObject> AIGCF::Parse(const FString& _text)
{
    if (FTCHARToUTF8(*_text).Length() > 65536) return nullptr;
    auto reader = TJsonReaderFactory<>::Create(_text);
    EJsonNotation notation;
    TArray<TSet<FString>> keys;
    TArray<bool> objects;
    while (reader->ReadNext(notation))
    {
        if (notation == EJsonNotation::Error) return nullptr;
        if (notation == EJsonNotation::ObjectEnd || notation == EJsonNotation::ArrayEnd)
        {
            if (keys.IsEmpty()) return nullptr;
            keys.Pop(); objects.Pop();
            continue;
        }
        if (!objects.IsEmpty() && objects.Last())
        {
            const FString key = reader->GetIdentifier();
            if (keys.Last().Contains(key)) return nullptr;
            keys.Last().Add(key);
        }
        if (notation == EJsonNotation::ObjectStart || notation == EJsonNotation::ArrayStart)
        {
            if (keys.Num() >= 32) return nullptr;
            keys.AddDefaulted(); objects.Add(notation == EJsonNotation::ObjectStart);
        }
    }
    if (!keys.IsEmpty() || !reader->GetErrorMessage().IsEmpty()) return nullptr;
    TSharedPtr<FJsonObject> object;
    return FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(_text), object) ? object : nullptr;
}

FString AIGCF::Stringify(const TSharedPtr<FJsonObject>& _object)
{
    FString text;
    FJsonSerializer::Serialize(_object.ToSharedRef(), TJsonWriterFactory<TCHAR, TCondensedJsonPrintPolicy<TCHAR>>::Create(&text));
    return text;
}

bool AIGCF::Equal(const TSharedPtr<FJsonObject>& _left, const TSharedPtr<FJsonObject>& _right)
{
    return _left && _right && FJsonValue::CompareEqual(FJsonValueObject(_left), FJsonValueObject(_right));
}

TSharedPtr<FJsonObject> AIGCF::LoadData(const FString& _name)
{
    const auto plugin = IPluginManager::Get().FindPlugin(TEXT("AIGCF"));
    FString text;
    if (!plugin || !FFileHelper::LoadFileToString(text, *FPaths::Combine(plugin->GetBaseDir(), TEXT("Data"), _name))) return nullptr;
    return Parse(text);
}
