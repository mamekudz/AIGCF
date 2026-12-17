#if UNITY_WEBGL && !UNITY_EDITOR
using System;
using System.Runtime.InteropServices;
using System.Threading.Tasks;
using UnityEngine;
using UnityEngine.Scripting;

namespace Aigcf {
    // JavaScript owns browser I/O and timers; callbacks resume on the Unity main thread.
    public sealed class BrowserSocket : MonoBehaviour, IDisposable {
        [DllImport("__Internal")] private static extern int AigcfSocketOpen(string _receiver, string _url, int _timeout);
        [DllImport("__Internal")] private static extern void AigcfSocketExchange(int _handle, string _text, int _timeout);
        [DllImport("__Internal")] private static extern void AigcfSocketClose(int _handle);
        private TaskCompletionSource<string> pending;
        private int handle;
        private bool stopped;
        public event Action Closed;
        public static BrowserSocket Create() {
            var owner = new GameObject("AIGCF-socket-" + Guid.NewGuid().ToString("N"));
            DontDestroyOnLoad(owner);
            return owner.AddComponent<BrowserSocket>();
        }
        public Task<string> Open(string _url, int _timeout) {
            if (stopped || handle != 0) throw new InvalidOperationException("socket_already_used");
            pending = new TaskCompletionSource<string>();
            var task = pending.Task;
            handle = AigcfSocketOpen(gameObject.name, _url, _timeout);
            return task;
        }
        public Task<string> Exchange(string _text, int _timeout) {
            if (stopped || pending != null) throw new InvalidOperationException("socket_unavailable");
            pending = new TaskCompletionSource<string>();
            var task = pending.Task;
            AigcfSocketExchange(handle, _text, _timeout);
            return task;
        }
        [Preserve] public void Reply(string _text) {
            if (stopped) return;
            var current = pending; pending = null;
            if (current == null) { Fail(""); return; }
            current.TrySetResult(_text);
        }
        [Preserve] public void Fail(string _unused) { Abort(); Closed?.Invoke(); }
        public void Abort() {
            if (stopped) return;
            stopped = true;
            AigcfSocketClose(handle);
            var current = pending; pending = null;
            current?.TrySetException(new InvalidOperationException("browser_socket_stopped"));
        }
        public void Dispose() { Abort(); Destroy(gameObject); }
        private void OnDestroy() { Abort(); }
    }
}
#endif
