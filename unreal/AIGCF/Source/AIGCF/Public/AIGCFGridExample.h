#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "AIGCFGridExample.generated.h"

class UDirectionalLightComponent;
class UMaterialInterface;
class USkyLightComponent;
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
    UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category="AIGCF|Grid")
    TObjectPtr<UDirectionalLightComponent> Light;
    UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category="AIGCF|Grid")
    TObjectPtr<USkyLightComponent> SkyLight;
    UPROPERTY()
    TObjectPtr<UMaterialInterface> GridMaterial;
    UPROPERTY(Transient, BlueprintReadOnly, Category="AIGCF|Grid")
    TObjectPtr<UAIGCFGridSubsystem> Session;
    // Explicit local demo opt-in. Credentials are never serialized into the asset.
    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="AIGCF|Grid")
    bool ConnectFromEnvironment = false;
    virtual void BeginPlay() override;
    virtual void Tick(float _deltaTime) override;
    virtual void EndPlay(const EEndPlayReason::Type _reason) override;
private:
    int32 CompletedRuns = 0;
    int32 RequestedRuns = 1;
    int32 HoldFrames = 0;
    int32 StartupFrames = 0;
    bool DemoStarted = false;
    bool CapturePending = false;
    bool AwaitingReset = false;
    bool Exported = false;
    void ExportCompletedRun();
};
