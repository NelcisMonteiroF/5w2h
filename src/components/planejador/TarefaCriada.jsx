import { useEffect, useRef } from 'react'
import { Icon } from '../ui/Icon'
import { lerData, iso } from './TarefaModal'
import styles from './TarefaCriada.module.css'

const SEM = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex']
// lascas no formato da marca que saltam da estação acesa: [x, y, giro, tamanho]
const LASCAS = [[-64, -46, -80, 9], [-40, -78, 120, 7], [-12, -92, -40, 11], [20, -84, 90, 7], [48, -66, -120, 10], [70, -34, 60, 7], [-78, -14, 40, 6], [80, -6, -60, 6]]

/* Momento da criação: o azul toma a janela, o trilho da semana se desenha e a estação do dia acende */
export function TarefaCriada({ titulo, plano, repete, unidade, quem, onde, pontos, onOutra, onVer }) {
  const ver = useRef(null)
  useEffect(() => { const t = setTimeout(() => ver.current?.focus({ preventScroll: true }), 700); return () => clearTimeout(t) }, [])

  const primeira = lerData(plano.ocorr.map(o => o.data).sort()[0])
  const segunda = new Date(primeira); segunda.setDate(primeira.getDate() - ((primeira.getDay() + 6) % 7))
  const semana = SEM.map((r, i) => {
    const d = new Date(segunda); d.setDate(segunda.getDate() + i)
    const s = iso(d)
    return { r, n: d.getDate(), on: plano.ocorr.some(o => o.data === s) }
  })
  const primeiraOn = semana.findIndex(d => d.on)
  const umDia = plano.total === 1
  const numero = String(umDia ? primeira.getDate() : plano.total)
  const forte = umDia ? primeira.toLocaleDateString('pt-BR', { weekday: 'long' }) : `${unidade(plano.total)} criadas`
  const leve = !umDia || repete ? plano.texto : `${primeira.toLocaleDateString('pt-BR', { month: 'long' })} de ${primeira.getFullYear()}`

  return (
    <div className={styles.cartaz}>
      <div className={styles.topo}>
        <span className={styles.selo} role="status"><i><Icon name="check" size={12} /></i>{umDia ? (repete ? 'Repetição criada' : 'Tarefa criada') : 'Tudo criado'}</span>
        <span className={styles.pontos}>+{pontos} pts</span>
        <button type="button" className={styles.fechar} onClick={onVer} aria-label="Fechar"><Icon name="fechar" size={18} /></button>
      </div>

      <div className={styles.quando}>
        <b className={styles.numero}>
          {numero.split('').map((c, i) => <span key={i}><i style={{ '--i': i }}>{c}</i></span>)}
        </b>
        <p><strong>{forte}</strong><span>{leve}</span></p>
      </div>

      <ol className={styles.trilho} aria-hidden="true">
        {semana.map((d, i) => (
          <li key={d.r} className={d.on ? styles.on : ''} style={{ '--i': i }}>
            <span className={styles.estacao}>
              {d.on && <svg viewBox="0 0 24 24"><path d="M5.5 12.5l4.3 4.3L18.5 7.8" /></svg>}
              {i === primeiraOn && LASCAS.map(([x, y, g, t], k) => <em key={k} style={{ '--x': x + 'px', '--y': y + 'px', '--g': g + 'deg', width: t, height: t }} />)}
            </span>
            <small>{d.r} {d.n}</small>
          </li>
        ))}
      </ol>

      <h2 className={styles.titulo}>
        {titulo.split(/\s+/).map((p, i) => <span key={i}><i style={{ '--i': Math.min(i, 10) }}>{p}</i> </span>)}
      </h2>
      <p className={styles.meta}>{[quem, onde].filter(Boolean).join(' · ')}</p>

      <div className={styles.acoes}>
        <button type="button" onClick={onOutra}>Criar outra</button>
        <button type="button" ref={ver} className={styles.ver} onClick={onVer}>
          <span className={styles.tempo} onAnimationEnd={onVer} /><b>Ver na semana</b>
        </button>
      </div>
    </div>
  )
}
