import { useEffect, useRef, useState } from 'react'
import { Janela } from './Janela'
import base from '../planejador/TarefaModal.module.css'
import s from './ConcluirJanela.module.css'

/*
  Momento de concluir: pergunta com observação opcional e, ao confirmar,
  o selo se desenha, o check entra, os raios saem e o título é riscado.
*/
const RAIOS = Array.from({ length: 12 }, (_, i) => i)

export function ConcluirJanela({ alvo, onClose, onConfirmar }) {
  const [fase, setFase] = useState('pergunta') // pergunta | feito
  const [obs, setObs] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState('')
  const campo = useRef(null)
  const fim = useRef(null)

  useEffect(() => {
    if (!alvo) return
    setFase('pergunta'); setObs(''); setErro(''); setOcupado(false)
    setTimeout(() => campo.current?.focus(), 260)
  }, [alvo])
  useEffect(() => () => clearTimeout(fim.current), [])

  async function confirmar() {
    setOcupado(true); setErro('')
    try {
      await onConfirmar(obs.trim())
      setFase('feito')
      fim.current = setTimeout(onClose, 2100)
    } catch (e) { setErro(e?.message || 'Não foi possível concluir.') } finally { setOcupado(false) }
  }

  if (!alvo) return null
  const feito = fase === 'feito'

  return (
    <Janela aberto onClose={onClose} forma={feito ? 'pronto' : 'editar'} travar={ocupado}
      kicker={feito ? 'Feito' : 'Concluir tarefa'} titulo={feito ? 'Mandou bem!' : 'Tudo certo por aqui?'}
      acoes={feito ? null : [
        <button key="v" type="button" onClick={onClose}>Ainda não</button>,
        <button key="c" type="button" className={base.principal} onClick={confirmar} disabled={ocupado}>{ocupado ? 'Concluindo…' : 'Concluir'}</button>,
      ]}>
      {feito ? (
        <div className={s.feito}>
          <div className={s.selo} aria-hidden="true">
            {RAIOS.map(i => <i key={i} style={{ '--r': `${i * 30}deg`, '--i': i }} />)}
            <svg viewBox="0 0 120 120">
              <path className={s.moldura} d="M42 8 H102 Q112 8 112 18 V78 Q112 112 78 112 H18 Q8 112 8 102 V42 Q8 8 42 8 Z" />
              <path className={s.check} d="M36 62 L53 79 L86 44" />
            </svg>
          </div>
          <p className={s.riscado}><span>{alvo.titulo}</span></p>
          {obs && <p className={s.obsSalva}>Observação guardada na tarefa</p>}
        </div>
      ) : (
        <div className={s.pergunta}>
          <div className={s.tarefa}>
            <span className={s.caixinha} aria-hidden="true" />
            <b>{alvo.titulo}</b>
          </div>
          {!alvo.semObs && <label className={s.obs}>
            <span>Observação <em>· opcional</em></span>
            <textarea ref={campo} value={obs} onChange={e => setObs(e.target.value)} rows={3} maxLength={500}
              placeholder="Como foi? Algo que a equipe precise saber…"
              onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) confirmar() }} />
            <i style={{ '--w': Math.min(1, obs.length / 60) }} />
          </label>}
          {erro && <p className={base.erro}>{erro}</p>}
        </div>
      )}
    </Janela>
  )
}
