import { useEffect, useRef, useState } from 'react'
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

/* ---------- ícones desenhados para o Planejador (linguagem do trilho) ---------- */
const P = { pathLength: 1 }

export function IconeRamal() {
  return (
    <svg viewBox="0 0 28 28" className={`${styles.ic} ${styles.ramal}`} aria-hidden="true">
      <path {...P} d="M6 3v22" />
      <path {...P} className={styles.r1} d="M6 8h9" />
      <path {...P} className={styles.r2} d="M6 14h15" />
      <path {...P} className={styles.r3} d="M6 20h6" />
      <path {...P} className={styles.no} d="M15 6.5h2.5a1.5 1.5 0 0 1 1.5 1.5v1.5h-2.5A1.5 1.5 0 0 1 15 8z" />
      <path {...P} className={styles.no} d="M21 12.5h2.5A1.5 1.5 0 0 1 25 14v1.5h-2.5A1.5 1.5 0 0 1 21 14z" />
      <path {...P} className={styles.no} d="M12 18.5h2.5A1.5 1.5 0 0 1 16 20v1.5h-2.5A1.5 1.5 0 0 1 12 20z" />
    </svg>
  )
}

export function IconeEstacaoFeita() {
  return (
    <svg viewBox="0 0 28 28" className={`${styles.ic} ${styles.feita}`} aria-hidden="true">
      <path {...P} d="M4 11a6 6 0 0 1 6-6h14v12a6 6 0 0 1-6 6H4z" />
      <path {...P} className={styles.check} d="M9.5 14.2l3.2 3.1 6.4-6.6" />
    </svg>
  )
}

export function IconeTrilhoPartido() {
  return (
    <svg viewBox="0 0 28 28" className={`${styles.ic} ${styles.partido}`} aria-hidden="true">
      <g className={styles.esq}><path {...P} d="M2 16.5h9" /><path {...P} d="M4 16.5v3M8.5 16.5v3" /></g>
      <g className={styles.dir}><path {...P} d="M17 11.5h9" /><path {...P} d="M19.5 11.5v3M24 11.5v3" /></g>
      <path {...P} className={styles.raio} d="M14.6 6l-2.4 5.2h3.4L13 17" />
    </svg>
  )
}

export function IconeMiniTrilho({ acesas = 0 }) {
  return (
    <svg viewBox="0 0 30 28" className={`${styles.ic} ${styles.mini}`} aria-hidden="true">
      <path {...P} d="M2 14h26" />
      {[3, 9, 15, 21, 27].map((x, i) => (
        <rect key={x} x={x - 2.25} y="11.75" width="4.5" height="4.5" rx="0" className={i < acesas ? styles.acesa : styles.apagada}
          style={{ '--k': i }} />
      ))}
    </svg>
  )
}

export function IconeEquipe() {
  return (
    <svg viewBox="0 0 28 28" className={`${styles.ic} ${styles.equipe}`} aria-hidden="true">
      <g className={styles.c1}><path {...P} d="M3 25v-8a2.5 2.5 0 0 1 2.5-2.5H9V25" /><path {...P} d="M4.5 9.5h3v3h-1.5a1.5 1.5 0 0 1-1.5-1.5z" /></g>
      <g className={styles.c2}><path {...P} d="M11 25V12a2.5 2.5 0 0 1 2.5-2.5H17V25" /><path {...P} d="M12.5 4.5h3v3H14a1.5 1.5 0 0 1-1.5-1.5z" /></g>
      <g className={styles.c3}><path {...P} d="M19 25v-5a2.5 2.5 0 0 1 2.5-2.5H25V25" /><path {...P} d="M20.5 12.5h3v3H22a1.5 1.5 0 0 1-1.5-1.5z" /></g>
    </svg>
  )
}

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
      <Celula ordem={0} icone={<IconeRamal />} valor={total} rotulo="Tarefas" />
      <Celula ordem={1} icone={<IconeEstacaoFeita />} valor={feitas} rotulo="Feitas" tom="azul" />
      <Celula ordem={2} icone={<IconeTrilhoPartido />} valor={atrasadas} rotulo="Atrasadas" tom={atrasadas ? 'vermelho' : 'calmo'} />
      <Celula ordem={3} icone={<IconeMiniTrilho acesas={Math.round(pct / 20)} />} valor={pct} sufixo="%" rotulo={rotuloSemana || 'da semana'} tom="azul">
        <span className={styles.barra}><i style={{ width: `${pct}%` }} /></span>
      </Celula>
    </div>
  )
}
