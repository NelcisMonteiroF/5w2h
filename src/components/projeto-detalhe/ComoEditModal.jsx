import { useState, useEffect } from 'react'
import { Modal, ModalActions } from '../ui/Modal'
import { Button } from '../ui/Button'

const STATUS_OPTIONS = [
  { value: 'pendente', label: 'Pendente' },
  { value: 'em_andamento', label: 'Em andamento' },
  { value: 'concluido', label: 'Concluido' },
  { value: 'atrasado', label: 'Atrasado' },
]

export function ComoEditModal({ isOpen, onClose, como, usuarios, allComos, onSave, onDelete }) {
  const [texto, setTexto] = useState('')
  const [status, setStatus] = useState('pendente')
  const [respId, setRespId] = useState('')
  const [tipoPrazo, setTipoPrazo] = useState('data')
  const [data, setData] = useState('')
  const [dep, setDep] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (isOpen && como) {
      setTexto(como.texto || '')
      setStatus(como.status || 'pendente')
      setRespId(como.responsavel_id || '')
      setTipoPrazo(como.tipo_prazo || 'data')
      setData(como.data_prazo || '')
      setDep(como.depende_de || '')
      setError('')
    }
  }, [isOpen, como])

  async function handleSave() {
    if (!texto.trim()) { setError('Preencha o texto'); return }
    setLoading(true)
    setError('')
    try {
      await onSave({
        texto: texto.trim(),
        status,
        responsavel_id: respId || null,
        tipo_prazo: tipoPrazo,
        data_prazo: tipoPrazo === 'data' ? data || null : null,
        depende_de: tipoPrazo === 'dependencia' ? dep || null : null,
      })
      onClose()
    } catch (e) {
      setError(e.message || 'Erro ao salvar')
    } finally {
      setLoading(false)
    }
  }

  async function handleDelete() {
    if (!confirm('Remover esta atividade?')) return
    setLoading(true)
    try {
      await onDelete()
      onClose()
    } catch (e) {
      setError(e.message || 'Erro ao remover')
    } finally {
      setLoading(false)
    }
  }

  if (!como) return null

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Editar atividade" maxWidth={520}>

      <div className="field">
        <label>O que fazer</label>
        <textarea
          value={texto}
          onChange={e => setTexto(e.target.value)}
          placeholder="Descrever a atividade..."
        />
      </div>

      <div className="field">
        <label>Status</label>
        <select value={status} onChange={e => setStatus(e.target.value)}>
          {STATUS_OPTIONS.map(s => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </select>
      </div>

      <div className="field">
        <label>Responsavel</label>
        <select value={respId} onChange={e => setRespId(e.target.value)}>
          <option value="">Sem responsavel</option>
          {usuarios.map(u => (
            <option key={u.id} value={u.id}>{u.nome}</option>
          ))}
        </select>
      </div>

      <div className="modal-2col">
        <div className="field">
          <label>Tipo de prazo</label>
          <select value={tipoPrazo} onChange={e => setTipoPrazo(e.target.value)}>
            <option value="data">Data fixa</option>
            <option value="dependencia">Apos outra atividade</option>
          </select>
        </div>
        {tipoPrazo === 'data' && (
          <div className="field">
            <label>Data prazo</label>
            <input type="date" value={data} onChange={e => setData(e.target.value)} />
          </div>
        )}
      </div>

      {tipoPrazo === 'dependencia' && (
        <div className="field">
          <label>Inicia apos</label>
          <select value={dep} onChange={e => setDep(e.target.value)}>
            <option value="">Selecione a atividade</option>
            {(allComos || [])
              .filter(c => c.id !== como.id)
              .map(c => (
                <option key={c.id} value={c.id}>{c.texto}</option>
              ))
            }
          </select>
        </div>
      )}

      {error && <p style={{ color: 'var(--red)', fontSize: 12, marginBottom: 8 }}>{error}</p>}

      <div style={{ borderTop: '1px solid var(--border)', marginTop: 8, paddingTop: 16 }}>
        <Button variant="danger" size="sm" onClick={handleDelete} disabled={loading}>
          Remover atividade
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
