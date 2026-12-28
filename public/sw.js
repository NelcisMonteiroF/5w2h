// Planejador: mostra os avisos no aparelho. Não guarda nada em cache.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()))
const janelas = () => self.clients.matchAll({ type: 'window', includeUncontrolled: true })

self.addEventListener('push', e => {
  let d = {}
  try { d = e.data.json() } catch { /* aviso sem texto */ }
  e.waitUntil((async () => {
    await self.registration.showNotification(d.titulo || 'Planejador', {
      body: d.texto || '', icon: '/icon-192.png', badge: '/icon-192.png', lang: 'pt-BR',
      tag: d.tag || undefined, renotify: !!d.tag, data: { url: d.url || '/planejador' },
    })
    try { await self.navigator.setAppBadge?.() } catch { /* sem suporte */ }
    for (const c of await janelas()) c.postMessage({ planejador: 'aviso' })
  })())
})
self.addEventListener('notificationclick', e => {
  e.notification.close()
  const url = (e.notification.data || {}).url || '/planejador'
  e.waitUntil((async () => {
    const c = (await janelas())[0]
    if (c) { try { await c.focus() } catch { /* segue */ } c.postMessage({ planejador: 'abrir', url }); return }
    await self.clients.openWindow(url)
  })())
})
