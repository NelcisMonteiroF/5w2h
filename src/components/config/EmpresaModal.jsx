import { useEffect, useRef, useState } from 'react'
import { Janela } from '../ui/Janela'
import { Icon } from '../ui/Icon'
import { CampoTitulo } from '../ui/CampoTitulo'
import { onda, festa } from '../ui/FundoVivo'
import { COLORS } from '../../utils/stringUtils'
import base from '../planejador/TarefaModal.module.css'
import s from './EmpresaModal.module.css'

/*
  Nova empresa: nome grande, cores em ladrilhos, um crachá ao vivo mostrando como a empresa
  vai aparecer, e a placa atrás da janela assume a cor escolhida.
*/
const EXEMPLOS = ['Matriz', 'Filial Sul', 'Loja Centro', 'Escritório Norte']

export function EmpresaModal({ isOpen, onClose, onSave }) {
  const [nome, setNome] = useState('')
  const [cor, setCor] = useState(COLORS[0])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [pronto, setPronto] = useState(false)
  const [exemplo, setExemplo] = useState(0)
  const [tremer, setTremer] = useState(0)
  const campo = useRef(null)

  useEffect(() => {
    if (!isOpen) return
    setNome(''); setCor(COLORS[0]); setError(''); setPronto(false); setLoading(false)
    setTimeout(() => campo.current?.focus(), 150)
  }, [isOpen])
  useEffect(() => {
    if (!isOpen || nome) return
    const t = setInterval(() => setExemplo(x => (x + 1) % EXEMPLOS.length), 2600)
    return () => clearInterval(t)
  }, [isOpen, nome])

  function escolherCor(c, e) {
    setCor(c)
    const r = e.currentTarget.getBoundingClientRect()
    onda({ x: r.left + r.width / 2, y: r.top + r.height / 2, cor: 'branco', forca: .9, largura: 40, vel: 1 })
  }

  async function salvar() {
    if (!nome.trim()) { setError('Dê um nome para a empresa.'); setTremer(t => t + 1); campo.current?.focus(); return }
    setLoading(true); setError('')
    try {
      await onSave({ nome: nome.trim(), cor })
      setPronto(true); festa()
      setTimeout(onClose, 1700)
    } catch (e) {
      setError(e.message || 'Não foi possível criar a empresa.'); setTremer(t => t + 1)
    } finally { setLoading(false) }
  }

  const mostra = nome.trim() || EXEMPLOS[exemplo]

  return (
    <Janela aberto={isOpen} onClose={onClose} forma={pronto ? 'empresaPronta' : 'empresa'} placa={cor} travar={pronto}
      kicker="Nova empresa" titulo={pronto ? 'Empresa criada!' : 'Como ela se chama?'}
      acoes={pronto ? null : [
        <button key="c" type="button" onClick={onClose}>Cancelar</button>,
        <button key="s" type="button" className={base.principal} onClick={salvar} disabled={loading} style={{ background: cor }}>{loading ? 'Criando…' : 'Criar empresa'}</button>,
      ]}>
      {pronto ? (
        <div className={s.pronto}>
          <div className={s.cracha} style={{ '--cor': cor }}>
            <span className={s.mono}><Icon name="empresa" size={22} /></span>
            <b>{nome}</b>
            <i className={s.selo}><Icon name="check" size={14} /></i>
          </div>
          <p>Já aparece na lista de empresas, lá no topo.</p>
        </div>
      ) : <>
        <div className={base.campoTitulo} key={'t' + tremer} data-tremer={!!error}>
          <CampoTitulo campo={campo} value={nome} onChange={e => { setNome(e.target.value); setError('') }} maxLength={60} aria-label="Nome da empresa"
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); salvar() } }} />
          {!nome && <span className={base.exemplo} key={exemplo} aria-hidden="true">{EXEMPLOS[exemplo]}</span>}
          <span className={base.risco} style={{ '--w': Math.min(1, nome.length / 18), background: cor }} />
        </div>

        <div className={s.bloco}>
          <span className={s.rot}>Cor da empresa</span>
          <div className={s.cores} role="radiogroup" aria-label="Cor">
            {COLORS.map((c, i) => (
              <button key={c} type="button" role="radio" aria-checked={cor === c} aria-label={`Cor ${i + 1}`}
                className={cor === c ? s.corOn : ''} style={{ '--c': c, '--i': i }} onClick={e => escolherCor(c, e)}>
                <Icon name="check" size={14} />
              </button>
            ))}
          </div>
        </div>

        <div className={s.bloco}>
          <span className={s.rot}>Vai aparecer assim</span>
          <div className={s.cracha} style={{ '--cor': cor }}>
            <span className={s.mono} key={cor}><Icon name="empresa" size={22} /></span>
            <b className={nome ? '' : s.fantasma}>{mostra}</b>
          </div>
        </div>
        {error && <p className={base.erro}>{error}</p>}
      </>}
    </Janela>
  )
}
