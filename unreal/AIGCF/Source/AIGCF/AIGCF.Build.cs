using UnrealBuildTool;
using System.IO;

public class AIGCF : ModuleRules
{
    public AIGCF(ReadOnlyTargetRules Target) : base(Target)
    {
        PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;
        PublicDependencyModuleNames.AddRange(new[] { "Core", "CoreUObject", "Engine", "Json" });
        PrivateDependencyModuleNames.AddRange(new[] { "WebSockets", "Projects" });
        RuntimeDependencies.Add(Path.Combine(PluginDirectory, "Data", "grid-navigation.profile.json"), StagedFileType.NonUFS);
        RuntimeDependencies.Add(Path.Combine(PluginDirectory, "Data", "grid-conformance.json"), StagedFileType.NonUFS);
    }
}
