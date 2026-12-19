#pragma once

#include "CoreMinimal.h"
#include "Subsystems/GameInstanceSubsystem.h"
#include "Tickable.h"
#include "AIGCFGrid.h"
#include "AIGCFGridSubsystem.generated.h"

class IWebSocket;

DECLARE_DYNAMIC_MULTICAST_DELEGATE(FAIGCFGridChanged);

// One grid session per GameInstance, including separate PIE instances.
UCLASS()
class AIGCF_API UAIGCFGridSubsystem : public UGameInstanceSubsystem, public FTickableGameObject
{
    GENERATED_BODY()
public:
    UFUNCTION(BlueprintCallable, Category="AIGCF|Grid")
    bool Connect(const FString& _url, const FString& _ticket);
    UFUNCTION(BlueprintCallable, Category="AIGCF|Grid")
    bool Step();
    UFUNCTION(BlueprintCallable, Category="AIGCF|Grid")
    bool ResetEpisode();
    UFUNCTION(BlueprintCallable, Category="AIGCF|Grid")
    void Disconnect();
    UFUNCTION(BlueprintPure, Category="AIGCF|Grid")
    FIntPoint GetPosition() const { return Grid.Position; }
    UFUNCTION(BlueprintPure, Category="AIGCF|Grid")
    int32 GetSteps() const { return Grid.Steps; }
    UFUNCTION(BlueprintPure, Category="AIGCF|Grid")
    bool IsDone() const { return Grid.IsDone(); }
    UFUNCTION(BlueprintPure, Category="AIGCF|Grid")
    bool IsReady() const { return State == TEXT("ready"); }
    UFUNCTION(BlueprintPure, Category="AIGCF|Grid")
    FString GetState() const { return State; }
    UFUNCTION(BlueprintPure, Category="AIGCF|Grid")
    FString GetMode() const { return Mode; }
    UFUNCTION(BlueprintPure, Category="AIGCF|Grid")
    bool IsLive() const { return Mode == TEXT("live"); }
    // Returns verified diagnostic JSON in memory; no network-selected file paths.
    UFUNCTION(BlueprintCallable, Category="AIGCF|Grid")
    FString ExportReplay() const;
    UPROPERTY(BlueprintAssignable, Category="AIGCF|Grid")
    FAIGCFGridChanged OnChanged;

    virtual void Initialize(FSubsystemCollectionBase& _collection) override;
    virtual void Deinitialize() override;
    virtual void Tick(float _deltaTime) override;
    virtual bool IsTickable() const override { return !IsTemplate() && Deadline > 0; }
    virtual TStatId GetStatId() const override { RETURN_QUICK_DECLARE_CYCLE_STAT(UAIGCFGridSubsystem, STATGROUP_Tickables); }
private:
    FAIGCFGrid Grid;
    TArray<TSharedPtr<FJsonValue>> Actions;
    TSharedPtr<IWebSocket> Socket;
    FString State = TEXT("disconnected");
    FString Episode;
    FString Mode;
    FString TimeAuthority;
    int32 Generation = 0;
    int32 RequestId = 0;
    int32 PendingTick = -1;
    double Deadline = 0;
    double LiveDeadlineSeconds = 0.1;
    FDelegateHandle WorldCleanupHandle;
    TWeakObjectPtr<UWorld> SessionWorld;
    void Receive(const FString& _text);
    void CloseSession(bool _failed, bool _alreadyClosed = false);
    void Fail() { CloseSession(true); }
    void Send(const TSharedPtr<FJsonObject>& _message);
};
