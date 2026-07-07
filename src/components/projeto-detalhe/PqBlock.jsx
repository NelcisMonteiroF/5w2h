import { useState } from 'react'
import { calcPct } from '../../utils/calcUtils'
import { OqBlock } from './OqBlock'

export function PqBlock({ pq, oqs, comos, canEdit, onOpenComo, onToggleComo, onAddComo, onAddOq, onEditPq, onDeletePq, onEditOq, onDeleteOq }) {
  const [open, setOpen] = useState(true)
  const [adding, setAdding] = useState(false)
  const [addText, setAddText] = useState('')
  const [editing, setEditing] = useState(false)
  const [editText, setEditText] = useState(pq.texto)

  const pqOqs = oqs.filter(o => o.pq_id === pq.id)
  const pqComos = comos.filter(c => pqOqs.some(o => o.id === c.oq_id))
  const pct = calcPct(pqComos)

  async function handleAdd() {
    if (!addText.trim()) return
    await onAddOq(pq.id, addText.trim())
    setAddText('')
    setAdding(false)
  }

  function startEdit(e) {
    e.stopPropagation()
    setEditText(pq.texto)
    setEditing(true)
  }

  async function saveEdit() {
    if (!editText.trim()) return
    await onEditPq(pq.id, editText.trim())
    setEditing(false)
  }

  async function handleDelete(e) {
    e.stopPropagation()
    if (!confirm('Remover este "Por que"? Os "O que" e "Como" dentro dele tambem serao removidos.')) return
    await onDeletePq(pq.id)
  }

  return (
    <div className="pq-block" id={`pq-${pq.id}`}>
      {editing ? (
        <div className="add-inline" style={{ padding: '10px 16px' }}>
          <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--purple)', flexShrink: 0 }}>POR QUE</span>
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
        <div className="pq-header" onClick={() => setOpen(v => !v)}>
          <span className="pq-lbl">POR QUE</span>
          <span className="pq-txt">{pq.texto}</span>
          <div className="lvl-prog">
            <div className="lvl-bar"><div className="lvl-fill" style={{ width: `${pct}%` }} /></div>
            <span className="lvl-pct">{pct}%</span>
          </div>
          {canEdit && (
            <div style={{ display: 'flex', gap: 4 }} onClick={e => e.stopPropagation()}>
              <button onClick={startEdit} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-3)', fontSize: 13, padding: '0 4px' }} title="Editar">✎</button>
              <button onClick={handleDelete} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-3)', fontSize: 13, padding: '0 4px' }} title="Remover">✕</button>
            </div>
          )}
          <span className="pq-chev">{open ? '▲' : '▼'}</span>
        </div>
      )}

      {open && !editing && (
        <div className="pq-body open" id={`pq-body-${pq.id}`}>
          {pqOqs.map(oq => (
            <OqBlock
              key={oq.id}
              oq={oq}
              comos={comos}
              canEdit={canEdit}
              onOpenComo={onOpenComo}
              onToggleComo={onToggleComo}
              onAddComo={onAddComo}
              pqId={pq.id}
              onEditOq={onEditOq}
              onDeleteOq={onDeleteOq}
            />
          ))}

          {canEdit && (
            adding ? (
              <div className="add-inline" style={{ marginLeft: 12 }}>
                <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--amber)', flexShrink: 0 }}>O QUE</span>
                <input
                  className="add-inline-inp"
                  placeholder="Descrever o o que..."
                  autoFocus
                  value={addText}
                  onChange={e => setAddText(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') handleAdd(); if (e.key === 'Escape') setAdding(false) }}
                />
                <button className="add-inline-btn" onClick={() => setAdding(false)}>Cancelar</button>
                <button className="add-inline-btn ok-inline" onClick={handleAdd}>Adicionar</button>
              </div>
            ) : (
              <div className="add-trigger-row" onClick={() => setAdding(true)}>+ adicionar o que</div>
            )
          )}
        </div>
      )}
    </div>
  )
}
