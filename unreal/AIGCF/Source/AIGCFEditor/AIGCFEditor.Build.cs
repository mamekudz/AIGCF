using UnrealBuildTool;

public class AIGCFEditor : ModuleRules
{
    public AIGCFEditor(ReadOnlyTargetRules Target) : base(Target)
    {
        PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;
        PrivateDependencyModuleNames.AddRange(new[] { "Core", "CoreUObject", "Engine", "AIGCF", "UnrealEd", "KismetCompiler", "BlueprintGraph", "Json", "WebSockets" });
    }
}
