import { useEffect, useRef, useState } from 'react'
import { Janela } from '../ui/Janela'
import { Icon } from '../ui/Icon'
import { CampoTitulo } from '../ui/CampoTitulo'
import { Solar } from '../ui/Solar'
import { Calendario, Prop, Escolha, lerData } from '../planejador/TarefaModal'
import base from '../planejador/TarefaModal.module.css'

const STATUS = [['pendente', 'A fazer'], ['em_andamento', 'Fazendo'], ['concluido', 'Feito'], ['atrasado', 'Atrasado']]
const SEGURAR_MS = 1100

export function ComoEditModal({ isOpen, onClose, como, usuarios, allComos, onSave, onDelete }) {
  const [tela, setTela] = useState('editar')
  const [texto, setTexto] = useState('')
  const [status, setStatus] = useState('pendente')
  const [respId, setRespId] = useState('')
  const [tipoPrazo, setTipoPrazo] = useState('data')
  const [data, setData] = useState('')
  const [dep, setDep] = useState('')
  const [aberto, setAberto] = useState(null)
  const [mes, setMes] = useState(new Date())
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState('')
  const [segurando, setSegurando] = useState(false)
  const timer = useRef(null)

  useEffect(() => {
    if (!isOpen || !como) return
    setTela('editar'); setTexto(como.texto || ''); setStatus(como.status || 'pendente'); setRespId(como.responsavel_id || '')
    setTipoPrazo(como.tipo_prazo || 'data'); setData(como.data_prazo || ''); setDep(como.depende_de || '')
    setAberto(null); setErro(''); setOcupado(false); setSegurando(false)
    if (como.data_prazo) { const d = lerData(como.data_prazo); setMes(new Date(d.getFullYear(), d.getMonth(), 1)) } else setMes(new Date())
  }, [isOpen, como])
  useEffect(() => () => clearTimeout(timer.current), [])

  async function salvar() {
    if (!texto.trim()) { setErro('Escreva o que precisa ser feito.'); return }
    setOcupado(true); setErro('')
    try {
      await onSave({
        texto: texto.trim(), status, responsavel_id: respId || null, tipo_prazo: tipoPrazo,
        data_prazo: tipoPrazo === 'data' ? data || null : null,
        depende_de: tipoPrazo === 'dependencia' ? dep || null : null,
      })
      onClose()
    } catch (e) { setErro(e?.message || 'Não foi possível salvar.') } finally { setOcupado(false) }
  }
  function segurar() { setSegurando(true); timer.current = setTimeout(remover, SEGURAR_MS) }
  function soltar() { setSegurando(false); clearTimeout(timer.current) }
  async function remover() {
    setSegurando(false); setOcupado(true)
    try { await onDelete(); onClose() } catch (e) { setErro(e?.message || 'Não foi possível remover.'); setTela('editar') } finally { setOcupado(false) }
  }

  if (!como) return null
  const perigo = tela === 'remover'
  const acoes = perigo ? [
    <button key="v" type="button" onClick={() => { soltar(); setTela('editar') }}>Voltar</button>,
    <button key="r" type="button" className={`${base.segurar}${segurando ? ' ' + base.segurando : ''}`} style={{ '--ms': SEGURAR_MS + 'ms' }}
      onPointerDown={segurar} onPointerUp={soltar} onPointerLeave={soltar} onPointerCancel={soltar}
      onKeyDown={e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) segurar() }} onKeyUp={soltar}>
      <span className={base.segurarFill} /><span className={base.segurarTx}>{segurando ? 'Continue segurando…' : 'Segure para remover'}</span>
    </button>,
  ] : [
    <button key="c" type="button" onClick={onClose}>Cancelar</button>,
    <button key="s" type="button" className={base.principal} onClick={salvar} disabled={ocupado}>{ocupado ? 'Salvando…' : 'Salvar'}</button>,
  ]

  return (
    <Janela aberto={isOpen} onClose={onClose} forma={perigo ? 'perigo' : 'editar'} kicker={perigo ? 'Remover atividade' : 'Atividade do projeto'}
      titulo={perigo ? 'Remover esta atividade?' : 'Editar atividade'} acoes={acoes} travar={segurando}>
      {perigo ? <>
        <div className={base.alvo}><Solar nome="trash-bin-trash-bold-duotone" size={22} /><span>{como.texto}</span></div>
        <p className={base.textoConf}>A atividade sai do projeto e o progresso é recalculado.</p>
        {erro && <p className={base.erro}>{erro}</p>}
      </> : <>
        <div className={base.campoTitulo}>
          <CampoTitulo value={texto} onChange={e => { setTexto(e.target.value); setErro('') }} aria-label="O que fazer" maxLength={200} className={base.tituloEd} />
        </div>

        <div className={base.segmento} style={{ gridTemplateColumns: 'repeat(4, 1fr)' }} role="radiogroup" aria-label="Situação">
          {STATUS.map(([v, r]) => (
            <button key={v} type="button" role="radio" aria-checked={status === v}
              className={status === v ? `${base.segOn} ${v === 'atrasado' ? base.segAtraso : v === 'concluido' ? base.segFeito : ''}` : ''}
              onClick={() => setStatus(v)}>{r}</button>
          ))}
        </div>

        <div className={base.props}>
          <Prop icone="user-rounded-bold-duotone" rotulo="Quem faz">
            <Escolha id="resp" aberto={aberto} setAberto={setAberto} valor={respId} onChange={setRespId} vazio="Ninguém ainda"
              opcoes={usuarios.map(u => ({ valor: u.id, rotulo: u.nome }))} />
          </Prop>
          <Prop icone="restart-bold-duotone" rotulo="Prazo">
            <Escolha id="tipo" aberto={aberto} setAberto={setAberto} valor={tipoPrazo} onChange={v => setTipoPrazo(v || 'data')}
              opcoes={[{ valor: 'data', rotulo: 'Num dia certo' }, { valor: 'dependencia', rotulo: 'Depois de outra atividade' }]} />
          </Prop>
          {tipoPrazo === 'data' ? (
            <Prop icone="calendar-bold-duotone" rotulo="Dia">
              <div className={`${base.esc}${aberto === 'dia' ? ' ' + base.escOn : ''}`}>
                <button type="button" className={base.escBotao} aria-expanded={aberto === 'dia'} onClick={() => setAberto(aberto === 'dia' ? null : 'dia')}>
                  <span className={data ? '' : base.escVazio}>{data ? lerData(data).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }) : 'Sem data'}</span><Icon name="baixo" size={14} />
                </button>
                <div className={base.escCaixa}><div className={base.escDentro}><div className={base.calInline}>
                  <Calendario mes={mes} setMes={setMes} estado={s => s === data ? 'sel' : null} onDia={s => { setData(s === data ? '' : s); setAberto(null) }} />
                </div></div></div>
              </div>
            </Prop>
          ) : (
            <Prop icone="check-read-linear" rotulo="Começa depois de">
              <Escolha id="dep" aberto={aberto} setAberto={setAberto} valor={dep} onChange={setDep} vazio="Escolher atividade"
                opcoes={(allComos || []).filter(c => c.id !== como.id).map(c => ({ valor: c.id, rotulo: c.texto }))} />
            </Prop>
          )}
        </div>

        <div className={base.zona}>
          <button type="button" className={base.zonaPerigo} onClick={() => { setErro(''); setAberto(null); setTela('remover') }}>
            <Solar nome="trash-bin-trash-bold-duotone" size={17} />Remover atividade
          </button>
        </div>
        {erro && <p className={base.erro}>{erro}</p>}
      </>}
    </Janela>
  )
}
