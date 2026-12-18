#pragma once

#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "AIGCFGridGameMode.generated.h"

// Keeps the sample camera unobstructed: no default pawn or HUD.
UCLASS()
class AIGCF_API AAIGCFGridGameMode : public AGameModeBase
{
    GENERATED_BODY()
public:
    AAIGCFGridGameMode();
};
