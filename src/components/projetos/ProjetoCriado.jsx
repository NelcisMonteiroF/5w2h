import { useEffect, useRef } from 'react'
import { Icon } from '../ui/Icon'
import { lerData, iso } from '../planejador/TarefaModal'
import s from '../planejador/TarefaCriada.module.css'

const LASCAS = [[-64, -46, -80, 9], [-40, -78, 120, 7], [-12, -92, -40, 11], [20, -84, 90, 7], [48, -66, -120, 10], [70, -34, 60, 7], [-78, -14, 40, 6], [80, -6, -60, 6]]
const curta = d => lerData(d).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace(/\.| de/g, '')

/* Mesmo cartaz da tarefa criada; aqui o trilho é o do projeto: do início, passando pelo plano, até o prazo */
export function ProjetoCriado({ projeto, empresa, metas, onAbrir, onVer }) {
  const ver = useRef(null)
  useEffect(() => { const t = setTimeout(() => ver.current?.focus({ preventScroll: true }), 700); return () => clearTimeout(t) }, [])

  const { nome, data_inicio: ini, data_fim: fim } = projeto
  const base = lerData(ini || iso(new Date()))
  const dias = ini && fim ? Math.round((lerData(fim) - base) / 86400000) + 1 : 0
  const numero = String(dias || base.getDate())
  const forte = dias ? (dias === 1 ? 'dia de projeto' : 'dias de projeto')
    : ini ? `Começa ${base.toLocaleDateString('pt-BR', { weekday: 'long' })}` : 'Criado hoje'
  const mes = `${base.toLocaleDateString('pt-BR', { month: 'long' })} de ${base.getFullYear()}`
  const leve = dias ? `${curta(ini)} a ${curta(fim)}` : fim ? `${mes}, prazo em ${curta(fim)}` : `${mes}, sem prazo`
  const paradas = [['Início', ini ? curta(ini) : 'hoje'], ['Por quê'], ['O quê'], ['Como'], ['Prazo', fim ? curta(fim) : 'em aberto']]

  return (
    <div className={s.cartaz}>
      <div className={s.topo}>
        <span className={s.selo} role="status"><i><Icon name="check" size={12} /></i>Projeto criado</span>
        <button type="button" className={s.fechar} onClick={onVer} aria-label="Fechar"><Icon name="fechar" size={18} /></button>
      </div>

      <div className={s.quando}>
        <b className={s.numero}>
          {numero.split('').map((c, i) => <span key={i}><i style={{ '--i': i }}>{c}</i></span>)}
        </b>
        <p><strong>{forte}</strong><span>{leve}</span></p>
      </div>

      <ol className={s.trilho} aria-hidden="true">
        {paradas.map(([r, d], i) => (
          <li key={r} className={i === 0 ? s.on : ''} style={{ '--i': i }}>
            <span className={s.estacao}>
              {i === 0 && <svg viewBox="0 0 24 24"><path d="M5.5 12.5l4.3 4.3L18.5 7.8" /></svg>}
              {i === 0 && LASCAS.map(([x, y, g, t], k) => <em key={k} style={{ '--x': x + 'px', '--y': y + 'px', '--g': g + 'deg', width: t, height: t }} />)}
            </span>
            <small>{r}{d && <><br />{d}</>}</small>
          </li>
        ))}
      </ol>

      <h2 className={s.titulo}>
        {nome.split(/\s+/).map((p, i) => <span key={i}><i style={{ '--i': Math.min(i, 10) }}>{p}</i> </span>)}
      </h2>
      <p className={s.meta}>{[empresa, metas > 0 && `${metas} ${metas === 1 ? 'meta' : 'metas'}`].filter(Boolean).join(' · ')}</p>

      <div className={s.acoes}>
        <button type="button" onClick={onAbrir}>Montar o plano</button>
        <button type="button" ref={ver} className={s.ver} onClick={onVer}>
          <span className={s.tempo} onAnimationEnd={onVer} /><b>Ver na lista</b>
        </button>
      </div>
    </div>
  )
}
