using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using System;
using System.IO;
using UnityEditor.Build.Reporting;

namespace Aigcf.Editor {
    public static class GridSceneTools {
        public static void OpenSample() {
            EditorSceneManager.OpenScene("Assets/AIGCF/Grid.unity");
        }
        public static void BuildWindowsPlayer() {
            var project = Path.GetFullPath(Path.Combine(Application.dataPath, ".."));
            var marker = Path.Combine(project, "aigcf-test-project.json");
            if (!File.Exists(marker) || !File.ReadAllText(marker).Contains("aigcf-unity-test/1")) throw new InvalidOperationException("test_project_required");
            var target = Environment.GetEnvironmentVariable("AIGCF_UNITY_PLAYER");
            if (string.IsNullOrEmpty(target) || !Path.IsPathRooted(target)) throw new InvalidOperationException("absolute_player_output_required");
            PlayerSettings.companyName = "AIGCF"; PlayerSettings.productName = "AIGCF Grid Reference";
            PlayerSettings.defaultScreenWidth = 960; PlayerSettings.defaultScreenHeight = 720;
            PlayerSettings.fullScreenMode = FullScreenMode.Windowed; PlayerSettings.resizableWindow = true;
            PlayerSettings.runInBackground = true;
            // Default remains Mono; IL2CPP acceptance sets AIGCF_UNITY_SCRIPTING=il2cpp.
            var scripting = Environment.GetEnvironmentVariable("AIGCF_UNITY_SCRIPTING");
            var backend = string.Equals(scripting, "il2cpp", StringComparison.OrdinalIgnoreCase)
                ? ScriptingImplementation.IL2CPP : ScriptingImplementation.Mono2x;
            PlayerSettings.SetScriptingBackend(BuildTargetGroup.Standalone, backend);
            var report = BuildPipeline.BuildPlayer(new BuildPlayerOptions {
                scenes = new[] { "Assets/AIGCF/Grid.unity" }, locationPathName = target,
                target = BuildTarget.StandaloneWindows64, options = BuildOptions.None
            });
            if (report.summary.result != BuildResult.Succeeded) throw new InvalidOperationException("windows_player_build_failed");
        }
        public static void BuildWebPlayer() {
            var marker = Path.Combine(Application.dataPath, "../aigcf-test-project.json");
            if (!File.Exists(marker) || !File.ReadAllText(marker).Contains("aigcf-unity-test/1")) throw new InvalidOperationException("test_project_required");
            var target = Environment.GetEnvironmentVariable("AIGCF_UNITY_WEB");
            if (string.IsNullOrEmpty(target) || !Path.IsPathRooted(target)) throw new InvalidOperationException("absolute_web_output_required");
            PlayerSettings.WebGL.compressionFormat = WebGLCompressionFormat.Disabled;
            PlayerSettings.WebGL.template = "APPLICATION:Minimal";
            PlayerSettings.WebGL.exceptionSupport = WebGLExceptionSupport.FullWithStacktrace;
            PlayerSettings.runInBackground = true;
            var report = BuildPipeline.BuildPlayer(new BuildPlayerOptions {
                scenes = new[] { "Assets/AIGCF/Grid.unity" }, locationPathName = target,
                target = BuildTarget.WebGL, options = BuildOptions.None
            });
            if (report.summary.result != BuildResult.Succeeded) throw new InvalidOperationException("web_player_build_failed");
        }
        [MenuItem("AIGCF/Create grid reference scene")]
        public static void CreateScene() {
            if (!Application.isBatchMode && !EditorSceneManager.SaveCurrentModifiedScenesIfUserWantsTo()) return;
            var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
            var demo = new GameObject("AIGCF Grid").AddComponent<GridDemo>();
            demo.Profile = AssetDatabase.LoadAssetAtPath<TextAsset>("Packages/com.aigcf.integration/Runtime/Data/grid-navigation.profile.json");
            var camera = new GameObject("Camera").AddComponent<Camera>();
            camera.transform.position = new Vector3(0, 0, -10); camera.clearFlags = CameraClearFlags.SolidColor;
            camera.backgroundColor = new Color(0.08f, 0.1f, 0.14f);
            if (!AssetDatabase.IsValidFolder("Assets/AIGCF")) AssetDatabase.CreateFolder("Assets", "AIGCF");
            EditorSceneManager.SaveScene(scene, "Assets/AIGCF/Grid.unity");
        }
    }
}
