import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '../context/AuthContext'
import { useApp } from '../context/AppContext'
import { useToast } from '../hooks/useToast'
import { Toast } from '../components/ui/Toast'
import { Spinner } from '../components/ui/Spinner'
import { sbFetch } from '../services/supabase'
import { initials, colorForIndex } from '../utils/stringUtils'
import { toggleExecucao } from '../services/tarefaService'
import { updateComo } from '../services/projetoService'
import { canManage } from '../utils/calcUtils'

export function AtrasadasPage() {
  const { token, user, profile } = useAuth()
  const { usuarios } = useApp()
  const { toast, showToast } = useToast()
  const [tarefasAtrasadas, setTarefasAtrasadas] = useState([])
  const [comosAtrasados, setComosAtrasados] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedUser, setSelectedUser] = useState(null)

  const canSeeAll = canManage(profile?.role)
  const today = new Date().toISOString().slice(0, 10)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const userId = canSeeAll ? null : user.id
      const userFilter = userId ? `&usuario_id=eq.${userId}` : ''

      // Tarefas do calendário atrasadas
      const tarefas = await sbFetch(
        `/rest/v1/tarefas_execucao?status=eq.pendente&data=lt.${today}${userFilter}&order=data.asc&select=*,tarefas_template(titulo,empresa_id,empresas(nome,cor),projetos(nome))`,
        {},
        token
      )
      setTarefasAtrasadas(Array.isArray(tarefas) ? tarefas : [])

      // COMOs dos projetos atrasados
      const comoFilter = userId ? `&responsavel_id=eq.${userId}` : ''
      const comos = await sbFetch(
        `/rest/v1/como?status=neq.concluido&data_prazo=lt.${today}&data_prazo=not.is.null${comoFilter}&order=data_prazo.asc&select=*,usuarios(nome),projetos(nome,cor)`,
        {},
        token
      )
      setComosAtrasados(Array.isArray(comos) ? comos : [])
    } catch (e) {
      showToast('Erro ao carregar')
    } finally {
      setLoading(false)
    }
  }, [token, user, canSeeAll, today])

  useEffect(() => { load() }, [load])

  async function handleToggleTarefa(id, status) {
    try {
      await toggleExecucao(id, status, token)
      await load()
      showToast('Atualizado!', true)
    } catch (e) {
      showToast('Erro ao atualizar')
    }
  }

  async function handleToggleComo(id, status) {
    const next = status === 'concluido' ? 'pendente' : 'concluido'
    try {
      await updateComo(id, { status: next }, token)
      await load()
      showToast(next === 'concluido' ? 'Concluida!' : 'Reaberta', next === 'concluido')
    } catch (e) {
      showToast('Erro ao atualizar')
    }
  }

  // Group items by user_id
  function groupByUser(items, userIdField) {
    const byUser = {}
    items.forEach(ex => {
      const uid = ex[userIdField]
      if (!byUser[uid]) byUser[uid] = []
      byUser[uid].push(ex)
    })
    return byUser
  }

  const tarefasByUser = groupByUser(tarefasAtrasadas, 'usuario_id')
  const comosByUser = groupByUser(comosAtrasados, 'responsavel_id')

  // Merge all user IDs
  const allUserIds = [...new Set([...Object.keys(tarefasByUser), ...Object.keys(comosByUser)])]
  const filteredUserIds = selectedUser ? [selectedUser] : allUserIds

  const total = tarefasAtrasadas.length + comosAtrasados.length

  if (loading) return <main><Spinner /></main>

  return (
    <main>
      <div className="section-hdr">
        <span className="section-title">
          Pendencias atrasadas
          {total > 0 && (
            <span style={{ marginLeft: 10, fontSize: 12, fontWeight: 500, color: 'var(--red)', background: 'var(--red-bg)', padding: '2px 10px', borderRadius: 999 }}>
              {total} no total
            </span>
          )}
        </span>
      </div>

      {canSeeAll && usuarios.length > 1 && (
        <div style={{ display: 'flex', gap: 6, marginBottom: 20, flexWrap: 'wrap' }}>
          <button
            onClick={() => setSelectedUser(null)}
            style={{ padding: '4px 12px', borderRadius: 999, border: '1px solid var(--border-md)', background: !selectedUser ? 'var(--text)' : 'transparent', color: !selectedUser ? '#fff' : 'var(--text-2)', cursor: 'pointer', fontSize: 11, fontFamily: 'Inter, sans-serif' }}
          >
            Todos
          </button>
          {usuarios.map((u, idx) => (
            <button
              key={u.id}
              onClick={() => setSelectedUser(selectedUser === u.id ? null : u.id)}
              style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '4px 10px', borderRadius: 999, border: '1px solid var(--border-md)', background: selectedUser === u.id ? 'var(--text)' : 'transparent', color: selectedUser === u.id ? '#fff' : 'var(--text-2)', cursor: 'pointer', fontSize: 11, fontFamily: 'Inter, sans-serif' }}
            >
              <div style={{ width: 16, height: 16, borderRadius: '50%', background: colorForIndex(idx), display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 8, color: '#fff', fontWeight: 600 }}>
                {initials(u.nome)}
              </div>
              {u.nome.split(' ')[0]}
            </button>
          ))}
        </div>
      )}

      {total === 0 ? (
        <div className="empty" style={{ color: 'var(--done)' }}>✓ Nenhuma pendencia atrasada!</div>
      ) : (
        filteredUserIds.map(uid => {
          const u = usuarios.find(u => u.id === uid)
          const idx = usuarios.indexOf(u)
          const tarefas = tarefasByUser[uid] || []
          const comos = comosByUser[uid] || []
          if (!tarefas.length && !comos.length) return null

          return (
            <div key={uid} style={{ marginBottom: 28 }}>
              {canSeeAll && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                  <div style={{ width: 28, height: 28, borderRadius: '50%', background: colorForIndex(idx), display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 600, color: '#fff' }}>
                    {initials(u?.nome || '?')}
                  </div>
                  <span style={{ fontSize: 13, fontWeight: 600 }}>{u?.nome || 'Usuario'}</span>
                  <span style={{ fontSize: 11, color: 'var(--red)', background: 'var(--red-bg)', padding: '2px 8px', borderRadius: 999 }}>
                    {tarefas.length + comos.length} pendencia{(tarefas.length + comos.length) > 1 ? 's' : ''}
                  </span>
                </div>
              )}

              {/* Tarefas do calendário */}
              {tarefas.length > 0 && (
                <div style={{ marginBottom: 10 }}>
                  {canSeeAll && <div style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>Tarefas do planejador</div>}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {tarefas.map(ex => {
                      const tmpl = ex.tarefas_template || {}
                      const emp = tmpl.empresas || null
                      const proj = tmpl.projetos || null
                      const diasAtraso = Math.round((new Date(today) - new Date(ex.data)) / (1000 * 60 * 60 * 24))
                      return (
                        <div key={ex.id} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderLeft: '3px solid var(--red)', borderRadius: '0 var(--r) var(--r) 0', padding: '10px 12px', display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div onClick={() => handleToggleTarefa(ex.id, ex.status)} style={{ width: 15, height: 15, borderRadius: 4, border: '1.5px solid var(--red)', background: 'var(--red-bg)', flexShrink: 0, cursor: 'pointer' }} />
                          <div style={{ flex: 1 }}>
                            <div style={{ fontSize: 13, marginBottom: 4 }}>{tmpl.titulo || 'Tarefa'}</div>
                            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                              {emp && <span className="badge" style={{ background: emp.cor + '22', color: emp.cor }}>{emp.nome}</span>}
                              {proj && <span className="badge" style={{ background: 'var(--amber-bg)', color: 'var(--amber)' }}>{proj.nome}</span>}
                              <span className="badge badge-late">venceu em {ex.data}</span>
                            </div>
                          </div>
                          <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--red)', whiteSpace: 'nowrap' }}>{diasAtraso}d</span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* COMOs dos projetos */}
              {comos.length > 0 && (
                <div>
                  {canSeeAll && <div style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>Atividades de projetos</div>}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {comos.map(como => {
                      const proj = como.projetos || null
                      const diasAtraso = Math.round((new Date(today) - new Date(como.data_prazo)) / (1000 * 60 * 60 * 24))
                      return (
                        <div key={como.id} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderLeft: '3px solid var(--amber)', borderRadius: '0 var(--r) var(--r) 0', padding: '10px 12px', display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div onClick={() => handleToggleComo(como.id, como.status)} style={{ width: 15, height: 15, borderRadius: 4, border: '1.5px solid var(--amber)', background: 'var(--amber-bg)', flexShrink: 0, cursor: 'pointer' }} />
                          <div style={{ flex: 1 }}>
                            <div style={{ fontSize: 13, marginBottom: 4 }}>{como.texto}</div>
                            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                              {proj && (
                                <span className="badge" style={{ display: 'flex', alignItems: 'center', gap: 4, background: (proj.cor || 'var(--purple)') + '22', color: proj.cor || 'var(--purple)' }}>
                                  <div style={{ width: 6, height: 6, borderRadius: '50%', background: proj.cor || 'var(--purple)' }} />
                                  {proj.nome}
                                </span>
                              )}
                              <span className="badge" style={{ background: 'var(--amber-bg)', color: 'var(--amber)' }}>venceu em {como.data_prazo}</span>
                            </div>
                          </div>
                          <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--amber)', whiteSpace: 'nowrap' }}>{diasAtraso}d</span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          )
        })
      )}

      <Toast {...toast} />
    </main>
  )
}
