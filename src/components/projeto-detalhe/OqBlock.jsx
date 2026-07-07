import { useState } from 'react'
import { calcPct } from '../../utils/calcUtils'
import { ComoRow } from './ComoRow'

export function OqBlock({ oq, comos, canEdit, onOpenComo, onToggleComo, onAddComo, pqId, onEditOq, onDeleteOq }) {
  const [open, setOpen] = useState(true)
  const [adding, setAdding] = useState(false)
  const [addText, setAddText] = useState('')
  const [editing, setEditing] = useState(false)
  const [editText, setEditText] = useState(oq.texto)

  const oqComos = comos.filter(c => c.oq_id === oq.id)
  const pct = calcPct(oqComos)

  async function handleAdd() {
    if (!addText.trim()) return
    await onAddComo(oq.id, pqId, addText.trim())
    setAddText('')
    setAdding(false)
  }

  function startEdit(e) {
    e.stopPropagation()
    setEditText(oq.texto)
    setEditing(true)
  }

  async function saveEdit() {
    if (!editText.trim()) return
    await onEditOq(oq.id, editText.trim())
    setEditing(false)
  }

  async function handleDelete(e) {
    e.stopPropagation()
    if (!confirm('Remover este "O que"? Os "Como" dentro dele tambem serao removidos.')) return
    await onDeleteOq(oq.id)
  }

  return (
    <div className="oq-block" id={`oq-${oq.id}`}>
      {editing ? (
        <div className="add-inline" style={{ padding: '8px 12px' }}>
          <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--amber)', flexShrink: 0 }}>O QUE</span>
          <input
            className="add-inline-inp"
            autoFocus
            value={editText}
            onChange={e => setEditText(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') saveEdit(); if (e.key === 'Escape') setEditing(false) }}
          />
          <button className="add-inline-btn" onClick={() => setEditing(false)}>Cancelar</button>
          <button className="add-inline-btn ok-inline" onClick={saveEdit}>Salvar</button>
        </div>
      ) : (
        <div className="oq-header" onClick={() => setOpen(v => !v)}>
          <span className="oq-lbl">O QUE</span>
          <span className="oq-txt">{oq.texto}</span>
          <div className="lvl-prog">
            <div className="lvl-bar"><div className="lvl-fill" style={{ width: `${pct}%`, background: 'var(--amber)' }} /></div>
            <span className="lvl-pct">{pct}%</span>
          </div>
          {canEdit && (
            <div style={{ display: 'flex', gap: 4 }} onClick={e => e.stopPropagation()}>
              <button onClick={startEdit} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-3)', fontSize: 13, padding: '0 4px' }} title="Editar">✎</button>
              <button onClick={handleDelete} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-3)', fontSize: 13, padding: '0 4px' }} title="Remover">✕</button>
            </div>
          )}
          <span style={{ fontSize: 10, color: 'var(--text-3)', marginLeft: 4 }}>▼</span>
        </div>
      )}

      {open && !editing && (
        <div id={`oq-body-${oq.id}`}>
          <div className="oq-body">
            {oqComos.map(c => (
              <ComoRow key={c.id} como={c} onOpen={onOpenComo} onToggle={onToggleComo} />
            ))}

            {canEdit && (
              adding ? (
                <div className="add-inline">
                  <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-3)', flexShrink: 0 }}>COMO</span>
                  <input
                    className="add-inline-inp"
                    placeholder="Descrever o como..."
                    autoFocus
                    value={addText}
                    onChange={e => setAddText(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') handleAdd(); if (e.key === 'Escape') setAdding(false) }}
                  />
                  <button className="add-inline-btn" onClick={() => setAdding(false)}>Cancelar</button>
                  <button className="add-inline-btn ok-inline" onClick={handleAdd}>Adicionar</button>
                </div>
              ) : (
                <div className="add-trigger-row" onClick={() => setAdding(true)}>+ adicionar como</div>
              )
            )}
          </div>
        </div>
      )}
    </div>
  )
}
