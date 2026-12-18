#include "AIGCFGridComponent.h"
#include "AIGCFGridSubsystem.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/GameInstance.h"
#include "Engine/StaticMesh.h"
#include "Engine/World.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Materials/MaterialInterface.h"
#include "UObject/ConstructorHelpers.h"
#include "DrawDebugHelpers.h"

UAIGCFGridComponent::UAIGCFGridComponent()
{
    PrimaryComponentTick.bCanEverTick = true;
    static ConstructorHelpers::FObjectFinder<UStaticMesh> mesh(TEXT("/Engine/BasicShapes/Cube.Cube"));
    static ConstructorHelpers::FObjectFinder<UMaterialInterface> material(TEXT("/Engine/BasicShapes/BasicShapeMaterial.BasicShapeMaterial"));
    CellMesh = mesh.Object;
    CellMaterial = material.Object;
}

UAIGCFGridSubsystem* UAIGCFGridComponent::GetSession() const
{
    const auto world = GetWorld();
    const auto instance = world ? world->GetGameInstance() : nullptr;
    return instance ? instance->GetSubsystem<UAIGCFGridSubsystem>() : nullptr;
}

void UAIGCFGridComponent::BeginPlay()
{
    Super::BeginPlay();
}

void UAIGCFGridComponent::CreateCells()
{
    const auto world = GetWorld();
    if (Cells.Num() > 0 || !DrawGrid || !world || !world->IsGameWorld() || !CellMesh || !CellMaterial || !GetOwner() || !GetOwner()->GetRootComponent()) return;
    for (int32 y = 0; y < 5; ++y) for (int32 x = 0; x < 5; ++x)
    {
        auto cell = NewObject<UStaticMeshComponent>(GetOwner());
        cell->SetStaticMesh(CellMesh);
        cell->SetMaterial(0, UMaterialInstanceDynamic::Create(CellMaterial, cell));
        cell->SetCollisionEnabled(ECollisionEnabled::NoCollision);
        cell->SetupAttachment(GetOwner()->GetRootComponent());
        cell->RegisterComponent();
        cell->SetRelativeLocation(FVector((x - 2) * 100, (y - 2) * 100, 0));
        Cells.Add(cell);
    }
    Agent = NewObject<UStaticMeshComponent>(GetOwner());
    Agent->SetStaticMesh(CellMesh);
    Agent->SetMaterial(0, UMaterialInstanceDynamic::Create(CellMaterial, Agent));
    Agent->SetCollisionEnabled(ECollisionEnabled::NoCollision);
    Agent->SetupAttachment(GetOwner()->GetRootComponent());
    Agent->RegisterComponent();
    UpdateCells(FIntPoint::ZeroValue);
}

void UAIGCFGridComponent::UpdateCells(const FIntPoint& _position)
{
    for (int32 index = 0; index < Cells.Num(); ++index)
    {
        const int32 x = index % 5, y = index / 5;
        const bool target = x == 4 && y == 4;
        const FLinearColor color = target ? FLinearColor(0.15f, 0.9f, 0.2f) : FLinearColor(0.82f, 0.82f, 0.82f);
        if (auto material = Cast<UMaterialInstanceDynamic>(Cells[index]->GetMaterial(0))) material->SetVectorParameterValue(TEXT("Color"), color);
        Cells[index]->SetRelativeScale3D(FVector(0.72f, 0.72f, 0.08f));
    }
    if (Agent)
    {
        if (auto material = Cast<UMaterialInstanceDynamic>(Agent->GetMaterial(0))) material->SetVectorParameterValue(TEXT("Color"), FLinearColor(0, 0.8f, 1));
        Agent->SetRelativeLocation(FVector((_position.X - 2) * 100, (_position.Y - 2) * 100, 30));
        Agent->SetRelativeScale3D(FVector(0.4f, 0.4f, 0.4f));
    }
}

void UAIGCFGridComponent::TickComponent(float _deltaTime, ELevelTick _tickType, FActorComponentTickFunction* _tickFunction)
{
    Super::TickComponent(_deltaTime, _tickType, _tickFunction);
    auto session = GetSession();
    if (!session) return;
    Elapsed += _deltaTime;
    if (Running && Cells.Num() == 0 && DrawGrid && session->IsReady())
    {
        CreateCells();
        if (Cells.Num() > 0) return;
    }
    if (Running && Elapsed >= FMath::Clamp(StepInterval, 0.05f, 5.0f) && session->IsReady())
    {
        Elapsed = 0; session->Step();
    }
    if (!DrawGrid) return;
    if (Cells.Num() > 0) UpdateCells(session->GetPosition());
    else for (int32 y = 0; y < 5; ++y) for (int32 x = 0; x < 5; ++x)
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
