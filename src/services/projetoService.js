import { sbFetch } from './supabase'

export async function getProjetos(token) {
  const data = await sbFetch('/rest/v1/projetos?order=created_at.desc&select=*,empresas(nome,cor)', {}, token)
  return Array.isArray(data) ? data : []
}

export async function createProjeto(body, token) {
  const data = await sbFetch('/rest/v1/projetos', { method: 'POST', body: JSON.stringify(body) }, token)
  return Array.isArray(data) ? data[0] : data
}

// Metas e plano (por quê, o quê, como) saem junto pelo banco; as tarefas da semana ficam, sem projeto
export async function deleteProjeto(id, token) {
  const r = await sbFetch(`/rest/v1/projetos?id=eq.${id}`, { method: 'DELETE' }, token)
  if (Array.isArray(r) && !r.length) throw new Error('Não foi possível excluir este projeto.')
  try {
    await sbFetch(`/rest/v1/tarefas_execucao?projeto_id=eq.${id}`, { method: 'PATCH', body: JSON.stringify({ projeto_id: null }) }, token)
  } catch {}
}

export async function createMeta(body, token) {
  await sbFetch('/rest/v1/metas', { method: 'POST', body: JSON.stringify(body) }, token)
}

export async function getMetas(projetoId, token) {
  const data = await sbFetch(`/rest/v1/metas?projeto_id=eq.${projetoId}&order=created_at.asc`, {}, token)
  return Array.isArray(data) ? data : []
}

export async function getComosByProjeto(projetoId, token) {
  const data = await sbFetch(
    `/rest/v1/como?projeto_id=eq.${projetoId}&select=status,data_prazo,responsavel_id`,
    {},
    token
  )
  return Array.isArray(data) ? data : []
}

export async function getPqs(projetoId, token) {
  const data = await sbFetch(
    `/rest/v1/pq?projeto_id=eq.${projetoId}&order=ordem.asc,created_at.asc`,
    {},
    token
  )
  return Array.isArray(data) ? data : []
}

export async function getOqs(pqIds, token) {
  if (!pqIds.length) return []
  const data = await sbFetch(
    `/rest/v1/oq?pq_id=in.(${pqIds.join(',')})&order=ordem.asc,created_at.asc`,
    {},
    token
  )
  return Array.isArray(data) ? data : []
}

export async function getComos(projetoId, token) {
  const data = await sbFetch(
    `/rest/v1/como?projeto_id=eq.${projetoId}&order=ordem.asc,created_at.asc&select=*,usuarios(nome)`,
    {},
    token
  )
  return Array.isArray(data) ? data : []
}

export async function createPq({ projeto_id, grupo_id, texto }, token) {
  const data = await sbFetch('/rest/v1/pq', { method: 'POST', body: JSON.stringify({ projeto_id, grupo_id, texto }) }, token)
  return Array.isArray(data) ? data[0] : data
}

export async function createOq({ pq_id, projeto_id, grupo_id, texto }, token) {
  const data = await sbFetch('/rest/v1/oq', { method: 'POST', body: JSON.stringify({ pq_id, projeto_id, grupo_id, texto }) }, token)
  return Array.isArray(data) ? data[0] : data
}

export async function createComo(body, token) {
  const data = await sbFetch('/rest/v1/como', { method: 'POST', body: JSON.stringify(body) }, token)
  return Array.isArray(data) ? data[0] : data
}

export async function updateComo(id, body, token) {
  await sbFetch(`/rest/v1/como?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify(body) }, token)
}

export async function deleteComo(id, token) {
  await sbFetch(`/rest/v1/como?id=eq.${id}`, { method: 'DELETE' }, token)
}

export async function updateProjeto(id, body, token) {
  await sbFetch(`/rest/v1/projetos?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify(body) }, token)
}

export async function updateMeta(id, body, token) {
  await sbFetch(`/rest/v1/metas?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify(body) }, token)
}

export async function deleteMeta(id, token) {
  await sbFetch(`/rest/v1/metas?id=eq.${id}`, { method: 'DELETE' }, token)
}

export async function updatePq(id, texto, token) {
  await sbFetch(`/rest/v1/pq?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify({ texto }) }, token)
}

export async function deletePq(id, token) {
  await sbFetch(`/rest/v1/pq?id=eq.${id}`, { method: 'DELETE' }, token)
}

export async function updateOq(id, texto, token) {
  await sbFetch(`/rest/v1/oq?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify({ texto }) }, token)
}

export async function deleteOq(id, token) {
  await sbFetch(`/rest/v1/oq?id=eq.${id}`, { method: 'DELETE' }, token)
}
