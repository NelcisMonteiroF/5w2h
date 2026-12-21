import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '../context/AuthContext'
import { useApp } from '../context/AppContext'
import { useToast } from '../hooks/useToast'
import { Toast } from '../components/ui/Toast'
import { Spinner } from '../components/ui/Spinner'
import { sbFetch } from '../services/supabase'
import { initials } from '../utils/stringUtils'
import { Cabecalho } from '../components/layout/Cabecalho'
import { ListaSuspensa } from '../components/ui/ListaSuspensa'
import { Icon } from '../components/ui/Icon'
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
      showToast('Tarefa concluída', true)
    } catch (e) {
      showToast('Erro ao atualizar')
    }
  }

  async function handleToggleComo(id, status) {
    const next = status === 'concluido' ? 'pendente' : 'concluido'
    try {
      await updateComo(id, { status: next }, token)
      await load()
      showToast(next === 'concluido' ? 'Atividade concluída' : 'Reaberta', next === 'concluido')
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

  const fmt = d => new Date(d + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace('.', '')
  const dias = d => Math.round((new Date(today) - new Date(d)) / 86400000)

  return (
    <main className="pagina">
      <Cabecalho titulo="Atrasadas" apoio={loading ? '' : total === 0 ? 'tudo em dia' : `${total} pendência${total > 1 ? 's' : ''} vencida${total > 1 ? 's' : ''}`}>
        {canSeeAll && usuarios.length > 1 && (
          <ListaSuspensa
            rotulo="Pessoa" icone="pessoa" todos="Toda a equipe" alinhar="dir"
            opcoes={usuarios.map(u => ({ valor: u.id, rotulo: u.nome }))}
            valor={selectedUser} onChange={setSelectedUser}
          />
        )}
      </Cabecalho>

      {loading ? <Spinner /> : total === 0 ? (
        <div className="vazio"><b>Nada atrasado</b>Todas as tarefas e atividades estão dentro do prazo.</div>
      ) : (
        filteredUserIds.map(uid => {
          const u = usuarios.find(x => x.id === uid)
          const tarefas = tarefasByUser[uid] || []
          const comos = comosByUser[uid] || []
          if (!tarefas.length && !comos.length) return null
          return (
            <section key={uid} className="grupo-lista">
              {canSeeAll && (
                <h2 className="grupo-titulo">
                  <span className="ini">{initials(u?.nome || '?')}</span>
                  {u?.nome || 'Usuário'}
                  <small>{tarefas.length + comos.length}</small>
                </h2>
              )}
              <div className="lista-agrupada">
                {tarefas.map(ex => {
                  const tmpl = ex.tarefas_template || {}
                  return (
                    <div key={ex.id} className="linha-l">
                      <button type="button" className="como-chk clate" onClick={() => handleToggleTarefa(ex.id, ex.status)} aria-label="Concluir tarefa"><Icon name="check" size={12} /></button>
                      <div className="linha-corpo">
                        <b>{tmpl.titulo || 'Tarefa'}</b>
                        <span>{['Planejador', tmpl.projetos?.nome, tmpl.empresas?.nome].filter(Boolean).join(' · ')}</span>
                      </div>
                      <div className="linha-dir"><em>{dias(ex.data)} dia{dias(ex.data) > 1 ? 's' : ''}</em><span>{fmt(ex.data)}</span></div>
                    </div>
                  )
                })}
                {comos.map(como => (
                  <div key={como.id} className="linha-l">
                    <button type="button" className="como-chk clate" onClick={() => handleToggleComo(como.id, como.status)} aria-label="Concluir atividade"><Icon name="check" size={12} /></button>
                    <div className="linha-corpo">
                      <b>{como.texto}</b>
                      <span>{['Projeto', como.projetos?.nome].filter(Boolean).join(' · ')}</span>
                    </div>
                    <div className="linha-dir"><em>{dias(como.data_prazo)} dia{dias(como.data_prazo) > 1 ? 's' : ''}</em><span>{fmt(como.data_prazo)}</span></div>
                  </div>
                ))}
              </div>
            </section>
          )
        })
      )}

      <Toast {...toast} />
    </main>
  )
}