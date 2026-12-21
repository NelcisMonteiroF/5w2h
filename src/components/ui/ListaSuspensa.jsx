import { useEffect, useRef, useState } from 'react'
import { Icon } from './Icon'

/**
 * Filtro em lista suspensa (fechada por padrão).
 * opcoes: [{ valor, rotulo, cor? }] ; multi: várias marcadas (valor = objeto {id:true})
 */
export function ListaSuspensa({ rotulo, icone, opcoes, valor, onChange, multi = false, todos = 'Todos', alinhar, gatilho, classe }) {
  const [aberta, setAberta] = useState(false)
  const caixa = useRef(null)

  useEffect(() => {
    if (!aberta) return
    const fora = e => { if (caixa.current && !caixa.current.contains(e.target)) setAberta(false) }
    const esc = e => { if (e.key === 'Escape') { e.stopImmediatePropagation(); setAberta(false) } }
    document.addEventListener('mousedown', fora)
    document.addEventListener('keydown', esc, true)
    return () => { document.removeEventListener('mousedown', fora); document.removeEventListener('keydown', esc, true) }
  }, [aberta])

  const marcados = multi ? Object.keys(valor || {}) : []
  const resumo = multi
    ? (marcados.length === 0 ? todos : marcados.length === 1 ? (opcoes.find(o => o.valor === marcados[0])?.rotulo || '1') : `${marcados.length} selecionados`)
    : (opcoes.find(o => o.valor === valor)?.rotulo || todos)

  function escolher(v) {
    if (!multi) { onChange(v); setAberta(false); return }
    if (v === null) { onChange({}); return }
    const prox = { ...(valor || {}) }
    if (prox[v]) delete prox[v]; else prox[v] = true
    onChange(prox)
  }

  const vazio = multi ? marcados.length === 0 : valor == null

  return (
    <div className="lista-susp" ref={caixa}>
      <button type="button" className={classe || 'btn'} onClick={() => setAberta(a => !a)} aria-expanded={aberta} aria-haspopup="listbox" aria-label={`${rotulo}: ${resumo}`}>
        {gatilho ? gatilho({ resumo, aberta, marcados }) : <>
          {icone && <Icon name={icone} size={16} />}
          <span className="rot">{rotulo}</span>
          <span className="valor">{resumo}</span>
          <Icon name="baixo" size={15} />
        </>}
      </button>
      {aberta && (
        <div className={`lista-caixa${alinhar === 'dir' ? ' dir' : ''}`} role="listbox" aria-multiselectable={multi || undefined}>
          <button type="button" className={`lista-item${vazio ? ' on' : ''}`} onClick={() => escolher(null)} role="option" aria-selected={vazio}>
            <span className="marca-chk">{vazio && <Icon name="check" size={13} />}</span>{todos}
          </button>
          <div className="lista-sep" />
          {opcoes.map(o => {
            const on = multi ? !!valor?.[o.valor] : valor === o.valor
            return (
              <button type="button" key={o.valor} className={`lista-item${on ? ' on' : ''}`} onClick={() => escolher(o.valor)} role="option" aria-selected={on}>
                <span className="marca-chk">{on && <Icon name="check" size={13} />}</span>
                {o.cor && <span className="cor" style={{ background: o.cor }} />}
                {o.rotulo}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
