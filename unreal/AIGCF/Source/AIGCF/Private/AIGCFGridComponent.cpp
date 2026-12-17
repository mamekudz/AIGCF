#include "AIGCFGridComponent.h"
#include "AIGCFGridSubsystem.h"
#include "Engine/GameInstance.h"
#include "Engine/World.h"
#include "DrawDebugHelpers.h"

UAIGCFGridComponent::UAIGCFGridComponent()
{
    PrimaryComponentTick.bCanEverTick = true;
}

UAIGCFGridSubsystem* UAIGCFGridComponent::GetSession() const
{
    const auto world = GetWorld();
    const auto instance = world ? world->GetGameInstance() : nullptr;
    return instance ? instance->GetSubsystem<UAIGCFGridSubsystem>() : nullptr;
}

void UAIGCFGridComponent::TickComponent(float _deltaTime, ELevelTick _tickType, FActorComponentTickFunction* _tickFunction)
{
    Super::TickComponent(_deltaTime, _tickType, _tickFunction);
    auto session = GetSession();
    if (!session) return;
    Elapsed += _deltaTime;
    if (Running && Elapsed >= FMath::Clamp(StepInterval, 0.05f, 5.0f) && session->IsReady())
    {
        Elapsed = 0; session->Step();
    }
    if (!DrawGrid) return;
    for (int32 y = 0; y < 5; ++y) for (int32 x = 0; x < 5; ++x)
    {
        const FColor color = session->GetPosition() == FIntPoint(x, y) ? FColor::Cyan : (x == 4 && y == 4 ? FColor::Green : FColor::White);
        DrawDebugBox(GetWorld(), GetOwner()->GetActorLocation() + FVector(x * 100, y * 100, 0), FVector(45, 45, 5), color, false, 0, 0, 2);
    }
}

void UAIGCFGridComponent::EndPlay(const EEndPlayReason::Type _reason)
{
    Running = false;
    if (auto session = GetSession()) session->Disconnect();
    Super::EndPlay(_reason);
}
