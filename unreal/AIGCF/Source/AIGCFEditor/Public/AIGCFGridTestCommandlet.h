#pragma once

#include "CoreMinimal.h"
#include "Commandlets/Commandlet.h"
#include "AIGCFGridTestCommandlet.generated.h"

UCLASS()
class UAIGCFGridTestCommandlet : public UCommandlet
{
    GENERATED_BODY()
public:
    UAIGCFGridTestCommandlet();
    virtual int32 Main(const FString& _params) override;
};
