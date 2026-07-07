import { useState, useEffect } from 'react'
import { Modal, ModalActions } from '../ui/Modal'
import { Button } from '../ui/Button'
import { useApp } from '../../context/AppContext'
import { useAuth } from '../../context/AuthContext'

const RECORRENCIA_LABELS = {
  nenhuma: 'Nao recorrente',
  semanal: 'Toda semana',
  mensal: 'Todo mes',
}

export function TaskEditModal({ isOpen, onClose, execucao, projetos, onSaveThis, onSaveAll, onDeactivate, onDelete }) {
  const { empresas, usuarios, tipos } = useApp()
  const { user } = useAuth()

  const [empresaId, setEmpresaId] = useState('')
  const [tipoId, setTipoId] = useState('')
  const [titulo, setTitulo] = useState('')
  const [projetoId, setProjetoId] = useState('')
  const [respId, setRespId] = useState('')
  const [data, setData] = useState('')
  const [recorrenciaTipo, setRecorrenciaTipo] = useState('nenhuma')
  const [status, setStatus] = useState('pendente')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showScopeDialog, setShowScopeDialog] = useState(false)
  const [pendingChanges, setPendingChanges] = useState(null)

  const tmpl = execucao?.tarefas_template || {}
  const isRecorrente = tmpl.recorrencia_tipo && tmpl.recorrencia_tipo !== 'nenhuma'

  useEffect(() => {
    if (isOpen && execucao) {
      setEmpresaId(execucao.empresa_id || tmpl.empresa_id || '')
      setTipoId(tmpl.tipo_atividade_id || '')
      setTitulo(tmpl.titulo || '')
      setProjetoId(execucao.projeto_id || tmpl.projeto_id || '')
      setRespId(execucao.usuario_id || '')
      setData(execucao.data || '')
      setRecorrenciaTipo(tmpl.recorrencia_tipo || 'nenhuma')
      setStatus(execucao.status || 'pendente')
      setError('')
      setShowScopeDialog(false)
      setPendingChanges(null)
    }
  }, [isOpen, execucao])

  function buildChanges() {
    return {
      empresa_id: empresaId || null,
      tipo_atividade_id: tipoId || null,
      titulo: titulo.trim(),
      projeto_id: projetoId || null,
      usuario_id: respId || user.id,
      data,
      recorrencia_tipo: recorrenciaTipo,
      status,
    }
  }

  async function handleSave() {
    if (!titulo.trim()) { setError('Preencha o titulo'); return }
    const changes = buildChanges()

    if (isRecorrente) {
      setPendingChanges(changes)
      setShowScopeDialog(true)
    } else {
      setLoading(true)
      setError('')
      try {
        await onSaveThis(execucao.id, execucao.template_id, changes)
        onClose()
      } catch (e) {
        setError(e.message || 'Erro ao salvar')
      } finally {
        setLoading(false)
      }
    }
  }

  async function handleScopeThis() {
    setShowScopeDialog(false)
    setLoading(true)
    try {
      await onSaveThis(execucao.id, execucao.template_id, pendingChanges)
      onClose()
    } catch (e) {
      setError(e.message || 'Erro ao salvar')
    } finally {
      setLoading(false)
    }
  }

  async function handleScopeAll() {
    setShowScopeDialog(false)
    setLoading(true)
    try {
      await onSaveAll(execucao.template_id, pendingChanges)
      onClose()
    } catch (e) {
      setError(e.message || 'Erro ao salvar')
    } finally {
      setLoading(false)
    }
  }

  async function handleDeactivate() {
    if (!confirm('Desativar a recorrencia? Esta tarefa para de se repetir, mas o historico fica salvo.')) return
    setLoading(true)
    try {
      await onDeactivate(execucao.template_id)
      onClose()
    } catch (e) {
      setError(e.message || 'Erro')
    } finally {
      setLoading(false)
    }
  }

  async function handleDelete() {
    const msg = isRecorrente
      ? 'Excluir esta tarefa recorrente? Todo o historico sera apagado.'
      : 'Excluir esta tarefa?'
    if (!confirm(msg)) return
    setLoading(true)
    try {
      await onDelete(execucao.template_id)
      onClose()
    } catch (e) {
      setError(e.message || 'Erro')
    } finally {
      setLoading(false)
    }
  }

  if (!execucao) return null

  // Scope dialog overlay
  if (showScopeDialog) {
    return (
      <Modal isOpen={isOpen} onClose={() => setShowScopeDialog(false)} title="Alterar recorrencia" maxWidth={380}>
        <p style={{ fontSize: 13, color: 'var(--text-2)', marginBottom: 20, lineHeight: 1.6 }}>
          Esta e uma tarefa recorrente. Voce deseja alterar:
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <button
            onClick={handleScopeThis}
            style={{ padding: '12px 16px', border: '1px solid var(--border-md)', borderRadius: 'var(--r)', background: 'var(--bg)', cursor: 'pointer', textAlign: 'left', fontSize: 13 }}
          >
            <strong>Somente esta ocorrencia</strong>
            <div style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 3 }}>Altera apenas o dia {execucao.data}</div>
          </button>
          <button
            onClick={handleScopeAll}
            style={{ padding: '12px 16px', border: '1px solid var(--purple)', borderRadius: 'var(--r)', background: 'var(--purple-bg)', cursor: 'pointer', textAlign: 'left', fontSize: 13 }}
          >
            <strong style={{ color: 'var(--purple)' }}>Todas as proximas repeticoes</strong>
            <div style={{ fontSize: 11, color: 'var(--purple-txt)', marginTop: 3 }}>Atualiza o template e as proximas ocorrencias</div>
          </button>
        </div>
        <ModalActions>
          <Button variant="outline" size="md" onClick={() => setShowScopeDialog(false)}>Cancelar</Button>
        </ModalActions>
      </Modal>
    )
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Editar tarefa" maxWidth={520}>
      {isRecorrente && (
        <div style={{ background: 'var(--purple-bg)', color: 'var(--purple-txt)', padding: '8px 12px', borderRadius: 'var(--r)', fontSize: 11, marginBottom: 14 }}>
          &#8635; Tarefa recorrente — {RECORRENCIA_LABELS[tmpl.recorrencia_tipo]}
        </div>
      )}

      <div className="field">
        <label>Status</label>
        <select value={status} onChange={e => setStatus(e.target.value)}>
          <option value="pendente">Pendente</option>
          <option value="em_andamento">Em andamento</option>
          <option value="concluido">Concluido</option>
          <option value="atrasado">Atrasado</option>
        </select>
      </div>

      <div className="modal-2col">
        <div className="field">
          <label>Empresa</label>
          <select value={empresaId} onChange={e => setEmpresaId(e.target.value)}>
            <option value="">Selecione a empresa</option>
            {empresas.map(e => <option key={e.id} value={e.id}>{e.nome}</option>)}
          </select>
        </div>
        <div className="field">
          <label>Tipo de atividade</label>
          <select value={tipoId} onChange={e => setTipoId(e.target.value)}>
            <option value="">Selecione o tipo</option>
            {tipos.map(t => <option key={t.id} value={t.id}>{t.nome}</option>)}
          </select>
        </div>
      </div>

      <div className="field">
        <label>Descricao da tarefa</label>
        <textarea value={titulo} onChange={e => setTitulo(e.target.value)} placeholder="Detalhe a tarefa..." />
      </div>

      <div className="field">
        <label>Projeto (opcional)</label>
        <select value={projetoId} onChange={e => setProjetoId(e.target.value)}>
          <option value="">Sem projeto</option>
          {projetos.map(p => <option key={p.id} value={p.id}>{p.nome}</option>)}
        </select>
      </div>

      <div className="field">
        <label>Responsavel</label>
        <select value={respId} onChange={e => setRespId(e.target.value)}>
          {usuarios.map(u => <option key={u.id} value={u.id}>{u.nome}</option>)}
        </select>
      </div>

      <div className="modal-2col">
        <div className="field">
          <label>Data</label>
          <input type="date" value={data} onChange={e => setData(e.target.value)} />
        </div>
        <div className="field">
          <label>Recorrencia</label>
          <select value={recorrenciaTipo} onChange={e => setRecorrenciaTipo(e.target.value)}>
            <option value="nenhuma">Nao recorrente</option>
            <option value="semanal">Toda semana</option>
            <option value="mensal">Todo mes</option>
          </select>
        </div>
      </div>

      {error && <p style={{ color: 'var(--red)', fontSize: 12, marginBottom: 8 }}>{error}</p>}

      <div style={{ borderTop: '1px solid var(--border)', marginTop: 8, paddingTop: 16, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {isRecorrente && (
          <Button variant="outline" size="sm" onClick={handleDeactivate} disabled={loading}>
            Desativar recorrencia
          </Button>
        )}
        <Button variant="danger" size="sm" onClick={handleDelete} disabled={loading}>
          Excluir
        </Button>
      </div>

      <ModalActions>
        <Button variant="outline" size="md" onClick={onClose}>Cancelar</Button>
        <Button variant="primary" size="md" onClick={handleSave} disabled={loading}>
          {loading ? 'Salvando...' : 'Salvar'}
        </Button>
      </ModalActions>
    </Modal>
  )
}
