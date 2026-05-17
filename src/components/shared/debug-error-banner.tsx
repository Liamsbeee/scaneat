// Renders a tiny inline script that, when ?debug=1 is in the URL, attaches a
// global error listener and displays uncaught errors on-screen as a fixed
// banner. Use this to diagnose Safari/iPadOS issues where DevTools is
// unavailable. Server-rendered HTML only — no React hydration required.

export function DebugErrorBanner() {
  const code = `
    (function () {
      try {
        if (!/(\\?|&)debug=1(&|$)/.test(location.search)) return;
        var box = document.createElement('div');
        box.id = '__debug_err';
        box.style.cssText = 'position:fixed;left:8px;right:8px;bottom:8px;z-index:2147483647;background:#7f1d1d;color:#fff;padding:10px 12px;border-radius:8px;font:12px/1.4 -apple-system,system-ui,sans-serif;max-height:50vh;overflow:auto;box-shadow:0 4px 20px rgba(0,0,0,.4);white-space:pre-wrap;';
        box.textContent = 'debug=1 attached. Waiting for errors…';
        document.documentElement.appendChild(box);
        function push(prefix, msg) {
          var line = '[' + new Date().toISOString().slice(11,19) + '] ' + prefix + ': ' + msg;
          if (box.textContent.indexOf('Waiting for errors') > -1) box.textContent = '';
          box.textContent += line + '\\n';
        }
        window.addEventListener('error', function (e) {
          push('error', (e.message || 'unknown') + (e.filename ? ' @ ' + e.filename + ':' + e.lineno : ''));
        });
        window.addEventListener('unhandledrejection', function (e) {
          var r = e.reason; var m = r && (r.message || String(r)) || 'unknown';
          push('promise', m);
        });
      } catch (_) {}
    })();
  `
  return <script dangerouslySetInnerHTML={{ __html: code }} />
}
