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
export const IconeEquipe = () => ic('users-group-two-rounded-bold-duotone', styles.equipe)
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
