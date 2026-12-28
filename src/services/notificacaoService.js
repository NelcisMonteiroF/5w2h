import { sbFetch } from './supabase'

export async function getNotificacoes(userId, token) {
  const data = await sbFetch(
    `/rest/v1/notificacoes?usuario_id=eq.${userId}&order=created_at.desc&limit=20`,
    {},
    token
  )
  return Array.isArray(data) ? data : []
}

export async function marcarTodasLidas(userId, token) {
  await sbFetch(
    `/rest/v1/notificacoes?usuario_id=eq.${userId}&lida=eq.false`,
    { method: 'PATCH', body: JSON.stringify({ lida: true }) },
    token
  )
}

export async function marcarLida(id, token) {
  await sbFetch(`/rest/v1/notificacoes?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify({ lida: true }) }, token)
}

export async function excluirNotificacao(id, token) {
  await sbFetch(`/rest/v1/notificacoes?id=eq.${id}`, { method: 'DELETE' }, token)
}

export async function excluirTodasNotificacoes(userId, token) {
  await sbFetch(`/rest/v1/notificacoes?usuario_id=eq.${userId}`, { method: 'DELETE' }, token)
}
