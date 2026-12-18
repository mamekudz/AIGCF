#pragma once

#include "CoreMinimal.h"
#include "Components/ActorComponent.h"
#include "AIGCFGridComponent.generated.h"

class UMaterialInterface;
class UStaticMesh;
class UStaticMeshComponent;
class UAIGCFGridSubsystem;

UCLASS(ClassGroup=(AIGCF), meta=(BlueprintSpawnableComponent))
class AIGCF_API UAIGCFGridComponent : public UActorComponent
{
    GENERATED_BODY()
public:
    UAIGCFGridComponent();
    UFUNCTION(BlueprintPure, Category="AIGCF|Grid")
    UAIGCFGridSubsystem* GetSession() const;
    UFUNCTION(BlueprintCallable, Category="AIGCF|Grid")
    void SetRunning(bool _running) { Running = _running; }
    void SetCellMaterial(UMaterialInterface* _material) { if (_material) CellMaterial = _material; }
    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="AIGCF|Grid", meta=(ClampMin="0.05", ClampMax="5.0"))
    float StepInterval = 0.25f;
    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="AIGCF|Grid")
    bool DrawGrid = true;
    virtual void BeginPlay() override;
    virtual void TickComponent(float _deltaTime, ELevelTick _tickType, FActorComponentTickFunction* _tickFunction) override;
    virtual void EndPlay(const EEndPlayReason::Type _reason) override;
private:
    UPROPERTY()
    TObjectPtr<UStaticMesh> CellMesh;
    UPROPERTY()
    TObjectPtr<UMaterialInterface> CellMaterial;
    UPROPERTY()
    TArray<TObjectPtr<UStaticMeshComponent>> Cells;
    TObjectPtr<UStaticMeshComponent> Agent;
    bool Running = false;
    float Elapsed = 0;
    void CreateCells();
    void UpdateCells(const FIntPoint& _position);
};
