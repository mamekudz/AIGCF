#include "AIGCFGridExample.h"
#include "AIGCFGridComponent.h"
#include "AIGCFGridSubsystem.h"
#include "Camera/CameraComponent.h"
#include "Components/SceneComponent.h"
#include "GameFramework/PlayerController.h"
#include "Engine/World.h"

AAIGCFGridExample::AAIGCFGridExample()
{
    RootComponent = CreateDefaultSubobject<USceneComponent>(TEXT("Root"));
    GridComponent = CreateDefaultSubobject<UAIGCFGridComponent>(TEXT("Grid"));
    Camera = CreateDefaultSubobject<UCameraComponent>(TEXT("Camera"));
    Camera->SetupAttachment(RootComponent);
    Camera->SetRelativeLocation(FVector(200, 200, 700));
    Camera->SetRelativeRotation(FRotator(-90, -90, 0));
    Camera->ProjectionMode = ECameraProjectionMode::Orthographic;
    Camera->OrthoWidth = 700;
}

void AAIGCFGridExample::BeginPlay()
{
    Super::BeginPlay();
    Session = GridComponent->GetSession();
    if (auto controller = GetWorld()->GetFirstPlayerController()) controller->SetViewTarget(this);
    if (Session && ConnectFromEnvironment)
    {
        const FString url = FPlatformMisc::GetEnvironmentVariable(TEXT("AIGCF_UNREAL_URL"));
        const FString ticket = FPlatformMisc::GetEnvironmentVariable(TEXT("AIGCF_UNREAL_TICKET"));
        if (Session->Connect(url, ticket)) GridComponent->SetRunning(true);
    }
}
