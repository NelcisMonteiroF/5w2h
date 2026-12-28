import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '../context/AuthContext'
import { useApp } from '../context/AppContext'
import { useToast } from '../hooks/useToast'
import { Toast } from '../components/ui/Toast'
import { Spinner } from '../components/ui/Spinner'
import { sbFetch } from '../services/supabase'
import { Cabecalho } from '../components/layout/Cabecalho'
import { ListaSuspensa } from '../components/ui/ListaSuspensa'
import { Icon } from '../components/ui/Icon'
import { toggleExecucao, updateExecucao, anotarConclusao, syncExecucaoStatusToComo, syncComoStatusToCalendar } from '../services/tarefaService'
import { ConcluirJanela } from '../components/ui/ConcluirJanela'
import s from './AtrasadasPage.module.css'
import { updateComo } from '../services/projetoService'
import { canManage, filtroTarefasAtrasadas, filtroComosAtrasados, semRepetir } from '../utils/calcUtils'
import { todayStr } from '../utils/dateUtils'

export function AtrasadasPage() {
  const { token, user, profile } = useAuth()
  const { usuarios } = useApp()
  const { toast, showToast } = useToast()
  const [tarefasAtrasadas, setTarefasAtrasadas] = useState([])
  const [comosAtrasados, setComosAtrasados] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedUser, setSelectedUser] = useState(null)

  const canSeeAll = canManage(profile?.role)
  const today = todayStr()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const userId = canSeeAll ? null : user.id
      const userFilter = userId ? `&usuario_id=eq.${userId}` : ''

      // Tarefas do calendário atrasadas
      const tarefas = await sbFetch(
        `/rest/v1/tarefas_execucao?${filtroTarefasAtrasadas(today)}${userFilter}&order=data.asc&select=*,tarefas_template(titulo,empresa_id,empresas(nome,cor),projetos(nome))`,
        {},
        token
      )
      setTarefasAtrasadas(Array.isArray(tarefas) ? tarefas : [])

      // COMOs dos projetos atrasados
      const comoFilter = userId ? `&responsavel_id=eq.${userId}` : ''
      const comos = await sbFetch(
        `/rest/v1/como?${filtroComosAtrasados(today)}${comoFilter}&order=data_prazo.asc&select=*,usuarios(nome),projetos(nome,cor)`,
        {},
        token
      )
      setComosAtrasados(semRepetir(Array.isArray(comos) ? comos : [], Array.isArray(tarefas) ? tarefas : []))
    } catch (e) {
      showToast('Erro ao carregar')
    } finally {
      setLoading(false)
    }
  }, [token, user, canSeeAll, today])

  useEffect(() => { load() }, [load])

  // concluir passa pela janela; o item vai para "Resolvidas agora", de onde dá para desfazer
  const [concluir, setConcluir] = useState(null)
  const [resolvidas, setResolvidas] = useState([])
  const [voltando, setVoltando] = useState(null)

  async function confirmarConcluir(obs) {
    const { tipo, item } = concluir
    if (tipo === 'tarefa') {
      const novo = await toggleExecucao(item.id, item.status, token)
      await syncExecucaoStatusToComo(item, novo, token)
      try { await anotarConclusao(item.template_id, obs, token) } catch {}
      setTarefasAtrasadas(prev => prev.filter(x => x.id !== item.id))
    } else {
      await updateComo(item.id, { status: 'concluido' }, token)
      await syncComoStatusToCalendar(item.id, 'concluido', token)
      setComosAtrasados(prev => prev.filter(x => x.id !== item.id))
    }
    setResolvidas(prev => [{ tipo, item, obs }, ...prev])
  }

  async function desfazer(r) {
    setVoltando(r.item.id)
    try {
      if (r.tipo === 'tarefa') {
        await updateExecucao(r.item.id, { status: r.item.status || 'pendente' }, token)
        await syncExecucaoStatusToComo(r.item, r.item.status || 'pendente', token)
        setTarefasAtrasadas(prev => [...prev, r.item].sort((a, b) => a.data.localeCompare(b.data)))
      } else {
        await updateComo(r.item.id, { status: r.item.status || 'pendente' }, token)
        await syncComoStatusToCalendar(r.item.id, r.item.status || 'pendente', token)
        setComosAtrasados(prev => [...prev, r.item].sort((a, b) => (a.data_prazo || '9999').localeCompare(b.data_prazo || '9999')))
      }
      setResolvidas(prev => prev.filter(x => x.item.id !== r.item.id))
      showToast('Voltou para as atrasadas', true)
    } catch { showToast('Erro ao desfazer') } finally { setVoltando(null) }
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
  // marcada como atrasada antes de vencer (ou sem prazo) não tem dias de atraso para contar
  const atraso = d => { const n = d ? dias(d) : 0; return n > 0 ? <em><i>{n}</i> dia{n > 1 ? 's' : ''}</em> : <em>Atrasada</em> }
  // só no celular: a pendência mais antiga de quem está na tela
  const visiveis = [...filteredUserIds.flatMap(id => tarefasByUser[id] || []).map(x => x.data), ...filteredUserIds.flatMap(id => comosByUser[id] || []).map(x => x.data_prazo)]
  const maisAntiga = Math.max(0, ...visiveis.filter(Boolean).map(dias))

  return (
    <main className="pagina atrasadas-p">
      <Cabecalho titulo="Atrasadas" apoio={loading ? '' : total === 0 ? 'tudo em dia' : `${total} pendência${total > 1 ? 's' : ''} atrasada${total > 1 ? 's' : ''}`}>
        {canSeeAll && usuarios.length > 1 && (
          <ListaSuspensa
            rotulo="Pessoa" icone="pessoa" todos="Toda a equipe" alinhar="dir"
            opcoes={usuarios.map(u => ({ valor: u.id, rotulo: u.nome }))}
            valor={selectedUser} onChange={setSelectedUser}
          />
        )}
        {!loading && maisAntiga > 0 && <div className={s.antiga}><span>Mais antiga</span><b>{maisAntiga} dia{maisAntiga > 1 ? 's' : ''}</b></div>}
      </Cabecalho>

      {resolvidas.length > 0 && (
        <section className={s.resolvidas} aria-label="Resolvidas agora">
          <span className={s.kicker}>Resolvidas agora <em>· {resolvidas.length}</em></span>
          <ul>
            {resolvidas.map((r, i) => (
              <li key={r.item.id} className={voltando === r.item.id ? s.saindo : ''} style={{ '--i': i }}>
                <span className={s.feita}><Icon name="check" size={12} /></span>
                <div className={s.corpo}>
                  <b>{r.tipo === 'tarefa' ? (r.item.tarefas_template?.titulo || 'Tarefa') : r.item.texto}</b>
                  {r.obs && <span>“{r.obs}”</span>}
                </div>
                <button type="button" className={s.desfazer} onClick={() => desfazer(r)} disabled={voltando === r.item.id}>
                  <Icon name="repete" size={14} />{voltando === r.item.id ? 'Voltando…' : 'Desfazer'}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {loading ? <Spinner /> : total === 0 ? (
        <div className="vazio"><b>Nada atrasado</b>Todas as tarefas e atividades estão dentro do prazo.</div>
      ) : visiveis.length === 0 ? (
        <div className="vazio"><b>Nada atrasado</b>{usuarios.find(x => x.id === selectedUser)?.nome || 'Esta pessoa'} está com tudo dentro do prazo.</div>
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
                  <span className="ini"><Icon name="pessoa" size={22} /></span>
                  <span className={s.nome}>{u?.nome || (uid === 'null' ? 'Sem responsável' : 'Usuário')}</span>
                  <small>{tarefas.length + comos.length}</small>
                </h2>
              )}
              <div className="lista-agrupada">
                {tarefas.map(ex => {
                  const tmpl = ex.tarefas_template || {}
                  return (
                    <div key={ex.id} className="linha-l">
                      <button type="button" className="como-chk clate" onClick={() => setConcluir({ tipo: 'tarefa', item: ex, titulo: tmpl.titulo || 'Tarefa' })} aria-label="Concluir tarefa"><Icon name="check" size={12} /></button>
                      <div className="linha-corpo">
                        <b title={tmpl.titulo || undefined}>{tmpl.titulo || 'Tarefa'}</b>
                        <span>{['Planejador', tmpl.projetos?.nome, tmpl.empresas?.nome].filter(Boolean).join(' · ')}</span>
                      </div>
                      <div className="linha-dir">{atraso(ex.data)}<span>{fmt(ex.data)}</span></div>
                    </div>
                  )
                })}
                {comos.map(como => (
                  <div key={como.id} className="linha-l">
                    <button type="button" className="como-chk clate" onClick={() => setConcluir({ tipo: 'como', item: como, titulo: como.texto, semObs: true })} aria-label="Concluir atividade"><Icon name="check" size={12} /></button>
                    <div className="linha-corpo">
                      <b title={como.texto}>{como.texto}</b>
                      <span>{['Projeto', como.projetos?.nome].filter(Boolean).join(' · ')}</span>
                    </div>
                    <div className="linha-dir">{atraso(como.data_prazo)}{como.data_prazo && <span>{fmt(como.data_prazo)}</span>}</div>
                  </div>
                ))}
              </div>
            </section>
          )
        })
      )}

      <ConcluirJanela alvo={concluir} onClose={() => setConcluir(null)} onConfirmar={confirmarConcluir} />
      <Toast {...toast} />
    </main>
  )
}