import { useState, useEffect, useCallback, useRef } from 'react'
import { useAuth } from '../context/AuthContext'
import { useApp } from '../context/AppContext'
import { useModal } from '../hooks/useModal'
import { useToast } from '../hooks/useToast'
import { WeekBoard } from '../components/planejador/WeekBoard'
import { FaixaDias } from '../components/planejador/FaixaDias'
import { TarefaModal } from '../components/planejador/TarefaModal'
import { TaskEditModal } from '../components/planejador/TaskEditModal'
import { Toast } from '../components/ui/Toast'
import { ConcluirJanela } from '../components/ui/ConcluirJanela'
import { Spinner } from '../components/ui/Spinner'
import {
  getExecucoesByWeek,
  toggleExecucao,
  anotarConclusao,
  createTarefaComExecucao,
  gerarExecucoesRecorrentes,
  desativarRecorrencia,
  excluirTarefaCompleta,
  updateExecucao,
  updateTemplateAndFuture,
  updateTemplateUnico,
} from '../services/tarefaService'
import { sbFetch } from '../services/supabase'
import { getProjetos } from '../services/projetoService'
import { dk } from '../utils/dateUtils'
import { canManage, tarefaAtrasada } from '../utils/calcUtils'
import { Cabecalho } from '../components/layout/Cabecalho'
import { ListaSuspensa } from '../components/ui/ListaSuspensa'
import { Icon } from '../components/ui/Icon'
import { Indicadores, IconeEquipe } from '../components/planejador/Indicadores'
import styles from './PlanejadorPage.module.css'

const OZY = !!import.meta.env.VITE_OZY
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
function mesTitulo(dates) {
  const b = dates[2] || dates[0]
  if (!b) return 'Semana'
  const m = MESES[b.getMonth()]
  return m[0].toUpperCase() + m.slice(1)
}
function intervalo(dates) {
  const a = dates[0], b = dates[dates.length - 1]
  if (!a || !b) return ''
  return a.getMonth() === b.getMonth()
    ? `${a.getDate()} a ${b.getDate()} de ${MESES[b.getMonth()]} de ${b.getFullYear()}`
    : `${a.getDate()} de ${MESES[a.getMonth()]} a ${b.getDate()} de ${MESES[b.getMonth()]} de ${b.getFullYear()}`
}

export function PlanejadorPage({ semana }) {
  const { dates, from, to, label, offset, today: hojeStr, prev, next, hoje, irPara } = semana
  const { token, user, profile } = useAuth()
  const { usuarios, empresas, selectedEmpresa, filteredUsers, toggleUserFilter, clearUserFilter } = useApp()
  const { toast, showToast } = useToast()
  const tarefaModal = useModal()
  const editModal = useModal()

  const [execucoes, setExecucoes] = useState([])
  const [projetos, setProjetos] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedDate, setSelectedDate] = useState('')
  const [selectedExec, setSelectedExec] = useState(null)

  const loadBoard = useCallback(async () => {
    if (!from || !to || !profile) return
    setLoading(true)
    try {
      await gerarExecucoesRecorrentes(profile.grupo_id, dates, token)
      const [execs, projs] = await Promise.all([
        getExecucoesByWeek(from, to, token),
        getProjetos(token),
      ])
      setExecucoes(execs)
      setProjetos(projs)
    } catch (e) {
      showToast('Erro ao carregar tarefas')
    } finally {
      setLoading(false)
    }
  }, [from, to, token, profile])

  useEffect(() => { loadBoard() }, [loadBoard])

  function updateStats() {}

  async function syncToComo(exec, nextStatus) {
    if (!exec.como_id) return
    try {
      await sbFetch(
        `/rest/v1/como?id=eq.${exec.como_id}`,
        { method: 'PATCH', body: JSON.stringify({ status: nextStatus }) },
        token
      )
      window.dispatchEvent(new Event('tarefas-mudaram'))
    } catch (e) {}
  }

  const [concluir, setConcluir] = useState(null)

  // concluir passa pelo momento de confirmação; reabrir é direto
  function pedirToggle(id, status) {
    if (status === 'concluido') return handleToggle(id, status)
    const ex = execucoes.find(e => e.id === id)
    setConcluir({ id, status, titulo: ex?.tarefas_template?.titulo || 'Tarefa', ex })
  }
  async function confirmarConcluir(obs) {
    const { id, status, ex } = concluir
    const next = await toggleExecucao(id, status, token)
    const updated = execucoes.map(e => e.id === id ? { ...e, status: next } : e)
    setExecucoes(updated)
    updateStats(updated)
    try {
      const observacao = await anotarConclusao(ex?.template_id, obs, token)
      if (observacao) setExecucoes(l => l.map(e => e.template_id === ex.template_id ? { ...e, tarefas_template: { ...e.tarefas_template, observacao } } : e))
    } catch {}
    if (ex) await syncToComo(ex, next)
  }

  async function handleToggle(id, status) {
    try {
      const next = await toggleExecucao(id, status, token)
      const updated = execucoes.map(e => e.id === id ? { ...e, status: next } : e)
      setExecucoes(updated)
      updateStats(updated)
      showToast(next === 'concluido' ? 'Tarefa concluída' : 'Tarefa reaberta', next === 'concluido')
      const exec = execucoes.find(e => e.id === id)
      if (exec) await syncToComo(exec, next)
    } catch (e) {
      showToast('Erro ao atualizar')
    }
  }

  function handleOpenAdd(dateStr) {
    setSelectedDate(dateStr)
    tarefaModal.open()
  }

  function handleOpenTask(exec) {
    setSelectedExec(exec)
    editModal.open()
  }

  // ao fechar a janela, o quadro vai até a semana da tarefa e mostra onde ela entrou
  const criadas = useRef({ ids: new Set(), data: '' })
  const [novas, setNovas] = useState(null)
  function fecharNova() {
    tarefaModal.close()
    const { ids, data } = criadas.current
    criadas.current = { ids: new Set(), data: '' }
    if (!OZY || !ids.size) return
    if (data < from || data > to) irPara(data)
    setNovas(ids)
  }
  useEffect(() => {
    if (!novas || loading) return
    const mostrar = setTimeout(() => document.querySelector('[data-nova]')?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 60)
    const fim = setTimeout(() => setNovas(null), 4200)
    return () => { clearTimeout(mostrar); clearTimeout(fim) }
  }, [novas, loading])

  async function handleSaveTarefa(lista) {
    const itens = Array.isArray(lista) ? lista : [lista]
    let feitas = 0
    try {
      for (const payload of itens) {
        const nova = await createTarefaComExecucao({ ...payload, grupo_id: profile.grupo_id, criado_por: user.id }, token)
        feitas++
        criadas.current.ids.add(nova.id)
        if (!criadas.current.data || payload.data_pontual < criadas.current.data) criadas.current.data = payload.data_pontual
      }
    } finally {
      if (feitas) await loadBoard()
    }
    if (feitas < itens.length) throw new Error(`Só ${feitas} de ${itens.length} foram criadas. Tente de novo.`)
    if (!OZY) showToast(feitas > 1 ? `${feitas} tarefas criadas` : 'Tarefa criada', true)
  }
  async function handleSaveThis(execId, templateId, changes) {
    await updateExecucao(execId, {
      status: changes.status,
      usuario_id: changes.usuario_id,
      data: changes.data,
      empresa_id: changes.empresa_id,
      projeto_id: changes.projeto_id,
    }, token)
    const exec = execucoes.find(e => e.id === execId)
    if ((exec?.tarefas_template?.recorrencia_tipo || 'nenhuma') === 'nenhuma') await updateTemplateUnico(templateId, changes, token)
    if (exec) await syncToComo(exec, changes.status)
    showToast('Tarefa atualizada!', true)
    await loadBoard()
  }

  async function handleSaveAll(templateId, changes) {
    await updateTemplateAndFuture(templateId, selectedExec?.id, changes, token)
    // a situação vale só para a tarefa aberta, não para as próximas
    if (selectedExec && changes.status !== selectedExec.status) {
      await updateExecucao(selectedExec.id, { status: changes.status }, token)
      await syncToComo(selectedExec, changes.status)
    }
    showToast('Todas as proximas ocorrencias atualizadas!', true)
    await loadBoard()
  }

  async function handleDeactivate(templateId) {
    await desativarRecorrencia(templateId, token)
    showToast('Recorrencia desativada', true)
    editModal.close()
    setSelectedExec(null)
    await loadBoard()
  }

  async function handleDelete(templateId) {
    await excluirTarefaCompleta(templateId, token)
    showToast('Tarefa excluida', true)
    editModal.close()
    setSelectedExec(null)
    await loadBoard()
  }

  const podeVerTodos = canManage(profile?.role)
  const filtroPessoas = Object.keys(filteredUsers).length > 0
  const visiveis = execucoes.filter(e => {
    if (!podeVerTodos && e.usuario_id !== user?.id) return false
    if (selectedEmpresa && (e.empresa_id || e.tarefas_template?.empresa_id) !== selectedEmpresa) return false
    if (filtroPessoas && !filteredUsers[e.usuario_id]) return false
    return true
  })
  const feitas = visiveis.filter(e => e.status === 'concluido').length
  const atrasadas = visiveis.filter(e => tarefaAtrasada(e)).length
  const pct = visiveis.length ? Math.round((feitas / visiveis.length) * 100) : 0
  const empresaAtual = empresas.find(e => e.id === selectedEmpresa)

  // celular: um dia por vez. Abre em hoje; em outra semana, no primeiro dia com atraso ou com algo a fazer
  const [diaSel, setDiaSel] = useState('')
  const dias = dates.map(dk)
  useEffect(() => {
    if (loading || dias.includes(diaSel) || dias.includes(hojeStr)) return
    const abertas = visiveis.filter(e => e.status !== 'concluido')
    const de = l => dias.find(d => l.some(e => e.data === d))
    setDiaSel(dias.includes(hojeStr) ? hojeStr : de(abertas.filter(e => tarefaAtrasada(e))) || de(abertas) || dias[0])
  }, [loading, from]) // eslint-disable-line
  useEffect(() => {
    const d = novas && !loading && execucoes.find(e => novas.has(e.template_id) && dias.includes(e.data))
    if (d) setDiaSel(d.data)
  }, [novas, loading]) // eslint-disable-line
  // na semana atual abre sempre em hoje, inclusive ao voltar para ela e quando o dia vira
  useEffect(() => { if (dias.includes(hojeStr)) setDiaSel(hojeStr) }, [hojeStr, from]) // eslint-disable-line
  const diaAtivo = dias.includes(diaSel) ? diaSel : dias.includes(hojeStr) ? hojeStr : dias[0]
  const noCelular = () => window.matchMedia('(max-width: 960px)').matches
  // arrastar para o lado troca o dia
  const toque = useRef(null)
  const arrastar = {
    onTouchStart: e => { toque.current = [e.touches[0].clientX, e.touches[0].clientY] },
    onTouchEnd: e => {
      if (!toque.current || !noCelular()) return
      const dx = e.changedTouches[0].clientX - toque.current[0], dy = e.changedTouches[0].clientY - toque.current[1]
      toque.current = null
      if (Math.abs(dx) < 70 || Math.abs(dy) > 50) return
      const alvo = dias[dias.indexOf(diaAtivo) + (dx < 0 ? 1 : -1)]
      if (alvo) setDiaSel(alvo)
    },
  }

  return (
    <main className="pagina">
      <header className={styles.topo}>
        <div className={styles.semana}>
          <button type="button" className={styles.seta} onClick={prev} aria-label="Semana anterior"><Icon name="esq" size={18} /></button>
          <h1 className={styles.titulo}>
            <b>{mesTitulo(dates)}</b>
            <span>{dates[0]?.getDate()}–{[...dates].reverse().find((d, i) => i > 1 || dk(d) === hojeStr || visiveis.some(e => e.data === dk(d)))?.getDate()}</span>
          </h1>
          <button type="button" className={styles.seta} onClick={next} aria-label="Próxima semana"><Icon name="dir" size={18} /></button>
          {offset !== 0 && <button type="button" className={styles.hoje} onClick={hoje}>Hoje</button>}
        </div>
        <div className={styles.direita}>
          {podeVerTodos && usuarios.length > 0 && (
            <ListaSuspensa
              rotulo="Pessoas" multi todos="Toda a equipe" alinhar="dir" classe={styles.pessoas}
              gatilho={({ resumo, aberta, marcados }) => {
                return <>
                  <span className={styles.pIcone}><IconeEquipe /></span>
                  <span className={styles.pTexto}><em>Pessoas</em><b>{resumo}</b></span>
                  <span className={`${styles.pSeta}${aberta ? ' ' + styles.pAberta : ''}`}><Icon name="baixo" size={14} /></span>
                </>
              }}
              opcoes={usuarios.map(u => ({ valor: u.id, rotulo: u.nome }))}
              valor={filteredUsers}
              onChange={v => { clearUserFilter(); Object.keys(v).forEach(id => toggleUserFilter(id)) }}
            />
          )}
          <button type="button" className={styles.nova} aria-label="Nova tarefa" onClick={() => handleOpenAdd(noCelular() ? diaAtivo : dias.includes(hojeStr) ? hojeStr : dias[0])}>
              <Icon name="mais" size={16} /><span>Nova tarefa</span>
            </button>
        </div>
      </header>

      <FaixaDias dates={dates} execucoes={visiveis} ativo={diaAtivo} onDia={setDiaSel} />

      <Indicadores total={visiveis.length} feitas={feitas} atrasadas={atrasadas} pct={pct} rotuloSemana={empresaAtual ? empresaAtual.nome : 'da semana'} />

      {loading
        ? <Spinner />
        : (
          <WeekBoard
            dates={dates}
            diaAtivo={diaAtivo}
            arrastar={arrastar}
            execucoes={execucoes}
            usuarios={usuarios}
            currentUserId={user?.id}
            canSeeAll={canManage(profile?.role)}
            canAdd
            selectedEmpresa={selectedEmpresa}
            filteredUsers={filteredUsers}
            novas={novas}
            onToggle={pedirToggle}
            onOpenTask={handleOpenTask}
            onAdd={handleOpenAdd}
          />
        )
      }

      <TarefaModal
        isOpen={tarefaModal.isOpen}
        onClose={fecharNova}
        dateStr={selectedDate}
        projetos={projetos}
        onSave={handleSaveTarefa}
      />

      <TaskEditModal
        isOpen={editModal.isOpen}
        onClose={() => { editModal.close(); setSelectedExec(null) }}
        execucao={selectedExec}
        projetos={projetos}
        onSaveThis={handleSaveThis}
        onSaveAll={handleSaveAll}
        onDeactivate={handleDeactivate}
        onDelete={handleDelete}
      />

      <ConcluirJanela alvo={concluir} onClose={() => setConcluir(null)} onConfirmar={confirmarConcluir} />
      <Toast {...toast} />
    </main>
  )
}
