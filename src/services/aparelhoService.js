// Avisos neste aparelho (só na versão da Ozy). Dentro do app Ozy quem entrega é o próprio app.
const CHAVE = 'planejador-avisos'
const lembrar = v => { try { localStorage.setItem(CHAVE, v) } catch { /* sem armazenamento */ } }
const lembrado = () => { try { return localStorage.getItem(CHAVE) } catch { return null } }
const noApp = () => window.self !== window.top
const temSuporte = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
const ehIphone = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

// app | iphone | semSuporte | bloqueado | ligado | desligado
export function estadoAparelho() {
  if (noApp()) return 'app'
  if (!temSuporte()) return ehIphone() ? 'iphone' : 'semSuporte'
  if (Notification.permission === 'denied') return 'bloqueado'
  return Notification.permission === 'granted' && lembrado() === 'sim' ? 'ligado' : 'desligado'
}

const chamar = async (rota, corpo, token) => {
  const r = await fetch('/api/avisos/' + rota, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(corpo || {}) })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(j.error || 'Não foi possível agora. Tente de novo.')
  return j
}

async function registrar(token) {
  const { chave } = await (await fetch('/api/avisos/chave')).json()
  const pub = Uint8Array.from(atob(chave.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))
  await navigator.serviceWorker.register('/sw.js')
  const reg = await navigator.serviceWorker.ready
  const s = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: pub }))
  await chamar('aparelho', { aparelho: s.toJSON() }, token)
}

export async function ligarAparelho(token) {
  if ((await Notification.requestPermission()) !== 'granted') return false
  await registrar(token)
  lembrar('sim')
  return true
}
// ao abrir o sistema: confirma que este aparelho segue cadastrado
export const renovarAparelho = token => (estadoAparelho() === 'ligado' ? registrar(token).catch(() => {}) : Promise.resolve())

// também ao sair da conta: o aparelho para de receber os avisos dela
export async function desligarAparelho(token, porEscolha) {
  if (noApp() || !temSuporte()) return
  if (porEscolha) lembrar('nao')
  try {
    const reg = await navigator.serviceWorker.getRegistration('/sw.js'), s = reg && await reg.pushManager.getSubscription()
    if (s) { await chamar('aparelho', { aparelho: s.toJSON(), desligar: true }, token).catch(() => {}); await s.unsubscribe() }
  } catch { /* sem conexão: o servidor descarta quando o aviso não chegar */ }
}
export const testarAvisos = token => chamar('teste', {}, token)
