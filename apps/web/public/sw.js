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
