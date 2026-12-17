#pragma once

#include "CoreMinimal.h"
#include "Dom/JsonObject.h"

// Engine-independent discrete example state. No engine physics or frame clock.
struct AIGCF_API FAIGCFGrid
{
    FIntPoint Position = FIntPoint::ZeroValue;
    int32 Steps = 0;
    bool IsDone() const { return Position == FIntPoint(4, 4) || Steps >= 40; }
    void Reset() { Position = FIntPoint::ZeroValue; Steps = 0; }
    bool Apply(const TSharedPtr<FJsonObject>& _action);
    TSharedPtr<FJsonObject> Observe() const;
    TSharedPtr<FJsonObject> Result() const;
};

namespace AIGCF
{
    AIGCF_API TSharedPtr<FJsonObject> Parse(const FString& _text);
    AIGCF_API FString Stringify(const TSharedPtr<FJsonObject>& _object);
    AIGCF_API bool Equal(const TSharedPtr<FJsonObject>& _left, const TSharedPtr<FJsonObject>& _right);
    AIGCF_API TSharedPtr<FJsonObject> LoadData(const FString& _name);
}
