#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "AIGCFGridExample.generated.h"

class UAIGCFGridComponent;
class UAIGCFGridSubsystem;
class UCameraComponent;

UCLASS(Blueprintable)
class AIGCF_API AAIGCFGridExample : public AActor
{
    GENERATED_BODY()
public:
    AAIGCFGridExample();
    UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category="AIGCF|Grid")
    TObjectPtr<UAIGCFGridComponent> GridComponent;
    UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category="AIGCF|Grid")
    TObjectPtr<UCameraComponent> Camera;
    UPROPERTY(Transient, BlueprintReadOnly, Category="AIGCF|Grid")
    TObjectPtr<UAIGCFGridSubsystem> Session;
    // Explicit local demo opt-in. Credentials are never serialized into the asset.
    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="AIGCF|Grid")
    bool ConnectFromEnvironment = false;
    virtual void BeginPlay() override;
};
