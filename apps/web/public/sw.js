/* ============================================================
 * MunchyKronos — Service Worker
 * ------------------------------------------------------------
 * 1) Web Push (sonido + vibración)
 * 2) Pantalla de reconexión: si Render está en descanso (cold
 *    start), sirve una pantalla con el logo y una cuenta
 *    regresiva de 60s que reintenta cada 5s y entra a /login
 *    automáticamente cuando el servidor vuelve a estar activo.
 * ============================================================ */

const CACHE_NAME = 'munchykronos-shell-v2';
const SHELL_ASSETS = ['/logo.jpeg', '/icon-192.png'];
// Render Free (0.1 CPU) puede tardar varios segundos en responder una página
// normal; solo mostramos el shell de reconexión si pasan 12 s sin respuesta
// (p. ej. cold start). Antes 3 s interrumpía cargas lentas pero válidas.
const NAV_TIMEOUT_MS = 12000;

const SHELL_HTML = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>MunchyKronos — Reconectando</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    min-height: 100vh; display: flex; align-items: center; justify-content: center;
    background: #0f172a; color: #e2e8f0;
    font-family: system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  }
  .card { text-align: center; padding: 2rem; max-width: 24rem; width: 100%; }
  .logo { width: 200px; height: auto; margin: 0 auto 1.5rem; display: block; }
  h1 { font-size: 1.25rem; font-weight: 600; margin-bottom: .5rem; }
  p { font-size: .875rem; color: #94a3b8; margin-bottom: 1.75rem; line-height: 1.5; }
  .countdown { font-size: 3.25rem; font-weight: 700; color: #e06a1f; line-height: 1; font-variant-numeric: tabular-nums; }
  .countdown-label { font-size: .75rem; color: #64748b; margin-top: .375rem; }
  .bar { width: 100%; height: 6px; background: #1e293b; border-radius: 999px; overflow: hidden; margin-top: 1.5rem; }
  .bar-fill { height: 100%; background: #e06a1f; border-radius: 999px; width: 100%; transition: width 1s linear; }
  .status { margin-top: 1.1rem; font-size: .75rem; color: #64748b; }
  .dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: #e06a1f; margin-right: 6px; vertical-align: middle; animation: pulse 1s infinite; }
  @keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: .3; } }
</style>
</head>
<body>
<div class="card">
  <img class="logo" src="/logo.jpeg" alt="MunchyKronos">
  <h1>Despertando el servidor…</h1>
  <p>El servidor está en modo de descanso. Estamos reconectando automáticamente; no necesitas hacer nada.</p>
  <div class="countdown" id="cd">60</div>
  <div class="countdown-label">segundos para el próximo ciclo de reconexión</div>
  <div class="bar"><div class="bar-fill" id="fill"></div></div>
  <div class="status"><span class="dot"></span><span id="status">Reconectando…</span></div>
</div>
<script>
  var total = 60;
  var remaining = total;
  var cdEl = document.getElementById('cd');
  var fillEl = document.getElementById('fill');
  var statusEl = document.getElementById('status');

  function renderCountdown() {
    cdEl.textContent = String(remaining);
    var pct = Math.round((remaining / total) * 100);
    fillEl.style.width = pct + '%';
  }

  setInterval(function () {
    remaining = remaining <= 1 ? total : remaining - 1;
    renderCountdown();
  }, 1000);
  renderCountdown();

  function attempt() {
    statusEl.textContent = 'Reconectando…';
    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, 5000);
    fetch('/login', { cache: 'no-store', signal: ctrl.signal })
      .then(function (res) {
        clearTimeout(timer);
        if (res.ok) {
          statusEl.textContent = '¡Conexión restablecida! Entrando…';
          window.location.replace('/login');
        }
      })
      .catch(function () { clearTimeout(timer); });
  }

  setInterval(attempt, 5000);
  attempt();
</script>
</body>
</html>`;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL_ASSETS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // 1) Assets del shell: cache-first (para mostrar el logo aunque el server duerma)
  if (SHELL_ASSETS.includes(url.pathname)) {
    event.respondWith(
      caches.match(event.request).then((cached) => cached || fetch(event.request)),
    );
    return;
  }

  // 2) Navegaciones: network-first con fallback a la pantalla de reconexión
  if (event.request.mode === 'navigate') {
    event.respondWith(navigateWithShell(event.request));
    return;
  }

  // 3) Resto (fetch de la app, API, etc.): comportamiento por defecto
});

const TIMEOUT = Symbol('timeout');

async function navigateWithShell(request) {
  const shell = () =>
    new Response(SHELL_HTML, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });

  const result = await Promise.race([
    fetch(request.url, { credentials: 'same-origin', redirect: 'follow', cache: 'no-store' }).then(
      (r) => ({ r }),
      () => ({ error: true }),
    ),
    new Promise((resolve) => setTimeout(() => resolve({ [TIMEOUT]: true }), NAV_TIMEOUT_MS)),
  ]);

  if (result[TIMEOUT] || result.error || !result.r || !result.r.ok) {
    return shell();
  }
  return result.r;
}

self.addEventListener('push', (event) => {
  let data = { title: 'MunchyKronos', body: '' };
  try {
    data = event.data.json();
  } catch {
    // datos no JSON
  }

  const options = {
    body: data.body,
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    // Vibración (Android): vibra 200ms, pausa 100ms, vibra 200ms.
    vibrate: [200, 100, 200],
    // Sonido personalizado (Chrome/Android). Otros navegadores usan el sonido
    // por defecto del sistema, ya que no es una notificación silenciosa.
    sound: new URL('/notification-sound.wav', self.location.origin).href,
    data: { url: '/notifications' },
  };

  event.waitUntil(self.registration.showNotification(data.title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = event.notification.data?.url ?? '/notifications';
  event.waitUntil(
    clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((windowClients) => {
        for (const client of windowClients) {
          if ('focus' in client) {
            return client.focus();
          }
        }
        return clients.openWindow(url);
      }),
  );
});
