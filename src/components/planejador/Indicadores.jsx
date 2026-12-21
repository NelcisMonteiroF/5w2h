import { useEffect, useRef, useState } from 'react'
import { Solar } from '../ui/Solar'
import styles from './Indicadores.module.css'

// número que sobe contando (easeOutExpo)
function useContagem(alvo, dur = 900) {
  const [v, setV] = useState(0)
  const de = useRef(0)
  useEffect(() => {
    const ini = de.current, t0 = performance.now()
    let id
    const passo = t => {
      const p = Math.min(1, (t - t0) / dur)
      const e = p === 1 ? 1 : 1 - Math.pow(2, -10 * p)
      const atual = Math.round(ini + (alvo - ini) * e)
      setV(atual)
      if (p < 1) id = requestAnimationFrame(passo)
      else de.current = alvo
    }
    id = requestAnimationFrame(passo)
    return () => cancelAnimationFrame(id)
  }, [alvo, dur])
  return v
}

const ic = (nome, cls) => <Solar nome={nome} size={40} className={`${styles.ic} ${cls || ''}`} />
// ícone da equipe vetorizado da referência enviada pelo David (Downloads\icone equipe.jpg)
export const IconeEquipe = ({ size = 40 }) => (
  <svg viewBox="80 130 1040 940" width={size} height={size} className={`${styles.ic} ${styles.equipe}`} fill="currentColor" aria-hidden="true">
    <circle cx="275" cy="325" r="125" />
    <circle cx="600" cy="300" r="150" />
    <circle cx="925" cy="325" r="125" />
    <path d="M462 500H738A87 87 0 0 1 825 587V825A225 225 0 0 1 375 825V587A87 87 0 0 1 462 500Z" />
    <path d="M187 500H356Q325 540 325 585V825C325 870 335 910 351 942Q325 950 300 950A200 200 0 0 1 100 750V587A87 87 0 0 1 187 500Z" />
    <path d="M1013 500H844Q875 540 875 585V825C875 870 865 910 849 942Q875 950 900 950A200 200 0 0 0 1100 750V587A87 87 0 0 0 1013 500Z" />
  </svg>
)
function Celula({ icone, valor, sufixo, rotulo, tom, ordem, children }) {
  const n = useContagem(valor)
  return (
    <div className={`${styles.cel} ${tom ? styles[tom] : ''}`} style={{ '--o': ordem }}>
      <span className={styles.icone}>{icone}</span>
      <span className={styles.texto}>
        <b>{n}{sufixo && <small>{sufixo}</small>}</b>
        <em>{rotulo}</em>
      </span>
      {children}
    </div>
  )
}

export function Indicadores({ total, feitas, atrasadas, pct, rotuloSemana }) {
  return (
    <div className={styles.faixa} role="group" aria-label="Indicadores da semana">
      <Celula ordem={0} icone={ic('clipboard-list-bold-duotone', styles.lista)} valor={total} rotulo="Tarefas" tom="azul" />
      <Celula ordem={1} icone={ic('verified-check-bold-duotone', styles.feita)} valor={feitas} rotulo="Feitas" tom="azul" />
      <Celula ordem={2} icone={ic('hourglass-bold-duotone', styles.ampulheta)} valor={atrasadas} rotulo="Atrasadas" tom={atrasadas ? 'vermelho' : 'calmo'} />
      <Celula ordem={3} icone={ic('calendar-mark-bold-duotone', styles.calendario)} valor={pct} sufixo="%" rotulo={rotuloSemana || 'da semana'} tom="azul">
        <span className={styles.barra}><i style={{ width: `${pct}%` }} /></span>
      </Celula>
    </div>
  )
}
