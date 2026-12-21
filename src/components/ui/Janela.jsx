import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from './Icon'
import { FundoVivo } from './FundoVivo'
import base from '../planejador/TarefaModal.module.css'

/*
  Casca padrão de todas as janelas do sistema (mesmo desenho da Nova tarefa):
  fundo vivo, janela que muda de forma, placa colorida atrás, título palavra por palavra,
  cabeçalho e rodapé fixos, só o meio rola.
*/
export function Janela({ aberto, onClose, forma, kicker, titulo, placa, children, acoes, travar = false }) {
  const miolo = useRef(null)
  const [altura, setAltura] = useState(0)

  useEffect(() => {
    if (!aberto || !miolo.current) return
    const ro = new ResizeObserver(() => setAltura(miolo.current?.offsetHeight || 0))
    ro.observe(miolo.current)
    return () => ro.disconnect()
  }, [aberto])
  useEffect(() => {
    if (!aberto) return
    const esc = e => { if (e.key === 'Escape' && !travar) onClose() }
    document.addEventListener('keydown', esc)
    return () => document.removeEventListener('keydown', esc)
  }, [aberto, onClose, travar])

  if (!aberto) return null
  return createPortal(
    <div className={base.cena} onMouseDown={e => { if (e.target === e.currentTarget && !travar) onClose() }}>
      <FundoVivo />
      <div className={base.conjunto} data-forma={forma} style={placa ? { '--placa': placa } : undefined}>
        <span className={base.placa} aria-hidden="true" style={placa ? { background: placa } : undefined} />
        <div className={base.casca} style={{ height: altura || undefined }} role="dialog" aria-modal="true" aria-label={titulo}>
          <div ref={miolo} className={base.miolo}>
            <div className={base.topo}>
              <span className={base.kickerEd}>{kicker}</span>
              {!travar && <button type="button" className={base.fechar} onClick={onClose} aria-label="Fechar"><Icon name="fechar" size={18} /></button>}
            </div>
            <h2 className={base.pergunta} key={titulo}>
              {titulo.split(' ').map((w, i) => <span key={i} className={base.palavra}><span style={{ '--i': i }}>{w}</span></span>)}
            </h2>
            <div className={`${base.palco} ${base.passo} ${base.daDireita}`} key={forma}>{children}</div>
            {acoes && <div className={base.acoes} style={Array.isArray(acoes) ? undefined : { gridTemplateColumns: '1fr' }}>{acoes}</div>}
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}
