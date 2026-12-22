import { useEffect, useRef, useState } from 'react'
import { Janela } from '../ui/Janela'
import { Solar } from '../ui/Solar'
import { onda } from '../ui/FundoVivo'
import base from '../planejador/TarefaModal.module.css'

const SEGURAR_MS = 1100
const conta = (n, um, varios) => n > 0 && `${n} ${n === 1 ? um : varios}`

/* Excluir projeto: mesma confirmação da tarefa (segurar o botão) e o nome se desfaz letra por letra */
export function ProjetoExcluir({ projeto, atividades = 0, metas = 0, onClose, onExcluir }) {
  const [fase, setFase] = useState('confirmar')
  const [segurando, setSegurando] = useState(false)
  const [erro, setErro] = useState('')
  const timer = useRef(null)
  const fechar = useRef(onClose)
  fechar.current = onClose

  useEffect(() => {
    setFase('confirmar'); setErro(''); setSegurando(false)
    if (projeto) onda({ cor: 'vermelho', forca: .9, largura: 50, vel: 1.1 })
    return () => clearTimeout(timer.current)
  }, [projeto])

  function segurar() {
    clearTimeout(timer.current)
    setErro(''); setSegurando(true)
    timer.current = setTimeout(excluir, SEGURAR_MS)
  }
  function soltar() { setSegurando(false); clearTimeout(timer.current) }
  async function excluir() {
    setSegurando(false); setFase('excluindo')
    const inicio = performance.now()
    try {
      await onExcluir(projeto.id)
      onda({ cor: 'vermelho', forca: 1.2, largura: 80, vel: 1.4 })
      setFase('excluido')
      timer.current = setTimeout(() => fechar.current(), Math.max(1900, 2300 - (performance.now() - inicio)))
    } catch (e) {
      setErro(e.message || 'Não foi possível excluir o projeto.'); setFase('confirmar')
    }
  }

  const junto = [conta(metas, 'meta', 'metas'), conta(atividades, 'atividade', 'atividades')].filter(Boolean).join(' e ')
  const titulo = { confirmar: 'Excluir este projeto?', excluindo: 'Excluindo…', excluido: 'Projeto excluído' }[fase]

  return (
    <Janela aberto={!!projeto} onClose={onClose} travar={fase !== 'confirmar' || segurando}
      forma={fase === 'excluido' ? 'excluindo' : 'perigo'} kicker="Projeto" titulo={titulo}
      acoes={fase !== 'confirmar' ? null : [
        <button key="v" type="button" onClick={() => { soltar(); onClose() }}>Manter</button>,
        <button key="r" type="button" className={`${base.segurar}${segurando ? ' ' + base.segurando : ''}`} style={{ '--ms': SEGURAR_MS + 'ms' }}
          onPointerDown={segurar} onPointerUp={soltar} onPointerLeave={soltar} onPointerCancel={soltar}
          onKeyDown={e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) segurar() }} onKeyUp={soltar}>
          <span className={base.segurarFill} /><span className={base.segurarTx}>{segurando ? 'Continue segurando…' : 'Segure para excluir'}</span>
        </button>,
      ]}>
      {projeto && (fase === 'excluido' ? (
        <div className={base.desfaz}>
          <div className={base.desfazTitulo} aria-hidden="true">
            <span className={base.corte} />
            {projeto.nome.split('').map((c, i) => (
              <span key={i} className={base.letra} style={{ '--i': i, '--x': `${((i * 37) % 23) - 11}px`, '--r': `${((i * 53) % 70) - 35}deg` }}>{c === ' ' ? '\u00a0' : c}</span>
            ))}
          </div>
          <p className={base.desfazTx}><Solar nome="trash-bin-trash-bold-duotone" size={18} />Saiu da lista</p>
        </div>
      ) : <>
        <div className={base.alvo}><Solar nome="trash-bin-trash-bold-duotone" size={22} /><span>{projeto.nome}</span></div>
        <p className={base.textoConf}>
          {junto ? `Todo o plano dele some junto, com ${junto}.` : 'O plano dele some junto.'} Não dá para desfazer.
          As tarefas da semana ligadas a ele continuam, só ficam sem projeto.
        </p>
        {erro && <p className={base.erro} role="alert">{erro}</p>}
      </>)}
    </Janela>
  )
}
