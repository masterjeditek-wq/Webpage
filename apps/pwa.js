// Shared PWA bootstrap for the JEDI apps: offline cache, durable storage, update prompt.
(function () {
  if ('storage' in navigator && navigator.storage.persist) {
    // Ask the browser not to evict localStorage / IndexedDB, so saved work survives offline.
    navigator.storage.persisted().then(p => p || navigator.storage.persist()).catch(() => {});
  }
  if (!('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { scope: './' }).then(reg => {
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        if (!nw) return;
        nw.addEventListener('statechange', () => {
          if (nw.state === 'installed' && navigator.serviceWorker.controller) showUpdate(nw);
        });
      });
      setInterval(() => reg.update().catch(() => {}), 60 * 60 * 1000);
    }).catch(() => {});
    let reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (!reloading) { reloading = true; location.reload(); } });
  });
  function showUpdate(worker) {
    const b = document.createElement('button');
    b.textContent = 'Update available. Tap to refresh';
    b.setAttribute('style', 'position:fixed;left:50%;bottom:calc(16px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:2147483647;padding:10px 18px;border:0;border-radius:999px;background:#10223a;color:#fff;font:600 14px system-ui,sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.3)');
    b.onclick = () => worker.postMessage('skipWaiting');
    document.body.appendChild(b);
  }
})();
