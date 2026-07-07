import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '../context/AuthContext'
import { useApp } from '../context/AppContext'
import { useModal } from '../hooks/useModal'
import { useToast } from '../hooks/useToast'
import { WeekBoard } from '../components/planejador/WeekBoard'
import { TarefaModal } from '../components/planejador/TarefaModal'
import { TaskEditModal } from '../components/planejador/TaskEditModal'
import { Toast } from '../components/ui/Toast'
import { Spinner } from '../components/ui/Spinner'
import {
  getExecucoesByWeek,
  toggleExecucao,
  createTarefaComExecucao,
  gerarExecucoesRecorrentes,
  desativarRecorrencia,
  excluirTarefaCompleta,
  updateExecucao,
  updateTemplateAndFuture,
} from '../services/tarefaService'
import { sbFetch } from '../services/supabase'
import { getProjetos } from '../services/projetoService'
import { dk } from '../utils/dateUtils'
import { canManage } from '../utils/calcUtils'

export function PlanejadorPage({ dates, from, to, onStatsChange }) {
  const { token, user, profile } = useAuth()
  const { usuarios, selectedEmpresa, filteredUsers } = useApp()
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
      const done = execs.filter(e => e.status === 'concluido').length
      const pct = execs.length > 0 ? Math.round((done / execs.length) * 100) : 0
      onStatsChange?.({ total: execs.length, pct })
    } catch (e) {
      showToast('Erro ao carregar tarefas')
    } finally {
      setLoading(false)
    }
  }, [from, to, token, profile])

  useEffect(() => { loadBoard() }, [loadBoard])

  function updateStats(updated) {
    const done = updated.filter(e => e.status === 'concluido').length
    const pct = updated.length > 0 ? Math.round((done / updated.length) * 100) : 0
    onStatsChange?.({ total: updated.length, pct })
  }

  async function syncToComo(exec, nextStatus) {
    if (!exec.como_id) return
    try {
      await sbFetch(
        `/rest/v1/como?id=eq.${exec.como_id}`,
        { method: 'PATCH', body: JSON.stringify({ status: nextStatus }) },
        token
      )
    } catch (e) {}
  }

  async function handleToggle(id, status) {
    try {
      const next = await toggleExecucao(id, status, token)
      const updated = execucoes.map(e => e.id === id ? { ...e, status: next } : e)
      setExecucoes(updated)
      updateStats(updated)
      showToast(next === 'concluido' ? 'Concluida!' : 'Reaberta', next === 'concluido')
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

  async function handleSaveTarefa(payload) {
    await createTarefaComExecucao({
      ...payload,
      grupo_id: profile.grupo_id,
      criado_por: user.id,
    }, token)
    showToast('Tarefa criada!', true)
    await loadBoard()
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
    if (exec) await syncToComo(exec, changes.status)
    showToast('Tarefa atualizada!', true)
    await loadBoard()
  }

  async function handleSaveAll(templateId, changes) {
    await updateTemplateAndFuture(templateId, selectedExec?.id, changes, token)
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

  return (
    <main>
      {loading
        ? <Spinner />
        : (
          <WeekBoard
            dates={dates}
            execucoes={execucoes}
            usuarios={usuarios}
            currentUserId={user?.id}
            canSeeAll={canManage(profile?.role)}
            canAdd={canManage(profile?.role)}
            selectedEmpresa={selectedEmpresa}
            filteredUsers={filteredUsers}
            onToggle={handleToggle}
            onOpenTask={handleOpenTask}
            onAdd={handleOpenAdd}
          />
        )
      }

      <TarefaModal
        isOpen={tarefaModal.isOpen}
        onClose={tarefaModal.close}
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

      <Toast {...toast} />
    </main>
  )
}
