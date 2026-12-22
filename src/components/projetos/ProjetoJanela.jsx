import { useEffect, useRef, useState } from 'react'
import { Janela } from '../ui/Janela'
import { Icon } from '../ui/Icon'
import { CampoTitulo } from '../ui/CampoTitulo'
import { Solar } from '../ui/Solar'
import { onda, festa } from '../ui/FundoVivo'
import { COLORS } from '../../utils/stringUtils'
import { Calendario, Escolha, Prop, lerData, iso } from '../planejador/TarefaModal'
import { ProjetoCriado } from './ProjetoCriado'
import base from '../planejador/TarefaModal.module.css'
import cores from '../config/EmpresaModal.module.css'
import s from './ProjetoJanela.module.css'

/* Novo projeto / Editar projeto: mesmas etapas e mesma janela da Nova tarefa */
const EXEMPLOS = ['Lançamento do produto', 'Reforma da loja', 'Campanha de verão', 'Abrir a nova filial']
const PASSOS = [
  { id: 'oque', r: 'O quê', q: 'Como o projeto se chama?' },
  { id: 'quando', r: 'Quando', q: 'Quando começa e termina?' },
  { id: 'onde', r: 'Onde', q: 'Onde ele entra?' },
  { id: 'metas', r: 'Metas', q: 'Quer acompanhar metas?' },
]
const STATUS = [['ativo', 'Ativo'], ['pausado', 'Pausado'], ['concluido', 'Concluído']]
const TIPOS = [['moeda', 'R$'], ['numero', 'Número'], ['tempo', 'Horas'], ['percentual', '%']]
const mesDe = d => { const x = d ? lerData(d) : new Date(); return new Date(x.getFullYear(), x.getMonth(), 1) }

export function ProjetoJanela({ isOpen, onClose, empresas, empresaPadrao, onSave, onAbrir, onExcluir, projeto = null, metasIniciais = [] }) {
  const isEdit = !!projeto
  const [passo, setPasso] = useState(0)
  const [nome, setNome] = useState('')
  const [desc, setDesc] = useState('')
  const [empresaId, setEmpresaId] = useState('')
  const [status, setStatus] = useState('ativo')
  const [ini, setIni] = useState('')
  const [fim, setFim] = useState('')
  const [mes, setMes] = useState(mesDe())
  const [cor, setCor] = useState(COLORS[0])
  const [metas, setMetas] = useState([])
  const [aberto, setAberto] = useState(null)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')
  const [tremer, setTremer] = useState(0)
  const [exemplo, setExemplo] = useState(0)
  const [criado, setCriado] = useState(null)
  const campo = useRef(null)

  useEffect(() => {
    if (!isOpen) return
    const p = projeto || {}
    const inicio = isEdit ? (p.data_inicio || '') : iso(new Date())
    setPasso(0); setCriado(null); setErro(''); setAberto(null); setSalvando(false)
    setNome(p.nome || ''); setDesc(p.descricao || '')
    setEmpresaId(p.empresa_id || (isEdit ? '' : empresaPadrao || empresas[0]?.id || ''))
    setStatus(p.status || 'ativo'); setCor(p.cor || COLORS[0])
    setIni(inicio); setFim(p.data_fim || ''); setMes(mesDe(inicio || p.data_fim))
    setMetas(isEdit ? metasIniciais.map(m => ({
      id: m.id, nome: m.nome, tipo: m.tipo, valor: String(m.valor_meta), valor_atual: String(m.valor_atual || 0), isExisting: true,
    })) : [])
  }, [isOpen, projeto]) // eslint-disable-line

  useEffect(() => {
    if (!isOpen || nome) return
    const t = setInterval(() => setExemplo(x => (x + 1) % EXEMPLOS.length), 2600)
    return () => clearInterval(t)
  }, [isOpen, nome])
  useEffect(() => {
    if (!isOpen) return
    if (passo > 0) onda({ cor: 'azul', forca: 1, largura: 64, vel: 1.25 })
    else { const t = setTimeout(() => campo.current?.focus(), 150); return () => clearTimeout(t) }
  }, [isOpen, passo])

  const atual = PASSOS[passo].id
  const ultimo = passo === PASSOS.length - 1

  function validar(id) {
    if (id === 'oque' && !nome.trim()) return 'Dê um nome para o projeto.'
    if (id === 'onde' && !empresaId) return 'Escolha a empresa.'
    if (id === 'metas' && metas.some(m => !!m.nome.trim() !== parseFloat(m.valor) > 0)) return 'Complete o nome e o valor da meta, ou tire a linha.'
    return ''
  }
  const falhar = m => { setErro(m); setTremer(t => t + 1) }
  function irPara(i) {
    if (i === passo) return
    for (let k = passo; k < i; k++) {
      const e = validar(PASSOS[k].id)
      if (e) { setPasso(k); return falhar(e) }
    }
    setErro(''); setPasso(i)
  }

  function clicarDia(d) {
    if (!ini || fim) { setIni(d); setFim('') }
    else if (d < ini) setIni(d)
    else setFim(d)
  }
  const estadoDia = d => d === ini || d === fim ? 'ponta' : ini && fim && d > ini && d < fim ? 'faixa' : null

  const mudarMeta = (id, c, v) => { setErro(''); setMetas(l => l.map(m => m.id === id ? { ...m, [c]: v } : m)) }
  const novaMeta = () => setMetas(l => [...l, { id: Date.now(), nome: '', tipo: 'moeda', valor: '', valor_atual: '0', isExisting: false }])

  async function salvar() {
    for (let k = 0; k < PASSOS.length; k++) { const e = validar(PASSOS[k].id); if (e) { setPasso(k); return falhar(e) } }
    setSalvando(true); setErro('')
    try {
      const dados = {
        nome: nome.trim(), descricao: desc.trim() || null, empresa_id: empresaId,
        status, data_inicio: ini || null, data_fim: fim || null, cor,
        metas: metas.filter(m => m.nome.trim()).map(m => ({
          id: m.isExisting ? m.id : null, nome: m.nome.trim(), tipo: m.tipo,
          valor_meta: parseFloat(m.valor), valor_atual: parseFloat(m.valor_atual) || 0, isExisting: m.isExisting,
        })),
      }
      const novo = await onSave(dados)
      if (isEdit) onClose()
      else { setCriado({ ...dados, id: novo.id }); festa() }
    } catch (e) { falhar(e.message || 'Não foi possível salvar o projeto.') } finally { setSalvando(false) }
  }
  const avancar = () => isEdit || ultimo ? salvar() : irPara(passo + 1)

  const fase = (rot, val, ativa, vazio) => (
    <div className={`${base.fase}${ativa ? ' ' + base.faseOn : ''}`}>
      <small>{rot}</small>
      {val ? <b><em>{lerData(val).getDate()}</em>{lerData(val).toLocaleDateString('pt-BR', { month: 'long' })} de {lerData(val).getFullYear()}</b>
        : <b className={base.faseVazia}>{vazio}</b>}
    </div>
  )

  return (
    <Janela aberto={isOpen} onClose={onClose} titulo={PASSOS[passo].q}
      forma={criado ? 'criada' : atual === 'metas' ? 'empresa' : atual}
      cartaz={criado && (
        <ProjetoCriado projeto={criado} empresa={empresas.find(e => e.id === criado.empresa_id)?.nome} metas={criado.metas.length}
          onAbrir={() => onAbrir(criado.id)} onVer={onClose} />
      )}
      kicker={
        <ol className={`${base.trilho} ${s.etapas}`}>
          {PASSOS.map((p, i) => (
            <li key={p.id} className={[i < passo ? base.feito : '', i === passo ? base.agora : ''].join(' ')}>
              <button type="button" onClick={() => irPara(i)} aria-current={i === passo ? 'step' : undefined}>
                <i><Icon name="check" size={10} /></i><span>{p.r}</span>
              </button>
            </li>
          ))}
        </ol>
      }
      acoes={[
        <button key="v" type="button" onClick={() => isEdit || passo === 0 ? onClose() : irPara(passo - 1)}>{isEdit || passo === 0 ? 'Cancelar' : 'Voltar'}</button>,
        <button key="s" type="button" className={base.principal} onClick={avancar} disabled={salvando}>
          {salvando ? (isEdit ? 'Salvando…' : 'Criando…') : isEdit ? 'Salvar alterações' : ultimo ? 'Criar projeto' : 'Continuar'}
        </button>,
      ]}>

      {atual === 'oque' && <>
        <div className={base.campoTitulo} key={'t' + tremer} data-tremer={!!erro}>
          <CampoTitulo campo={campo} value={nome} onChange={e => { setNome(e.target.value); setErro('') }} maxLength={120} aria-label="Nome do projeto"
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); avancar() } }} />
          {!nome && <span className={base.exemplo} key={exemplo} aria-hidden="true">{EXEMPLOS[exemplo]}</span>}
          <span className={base.risco} style={{ '--w': Math.min(1, nome.length / 28) }} />
        </div>
        <CampoTitulo linhas={3} className={base.detalhes} value={desc} onChange={e => setDesc(e.target.value)}
          placeholder="Qual é o objetivo do projeto? (opcional)" aria-label="Descrição" />
        {isEdit && onExcluir && (
          <div className={base.zona}>
            <button type="button" className={base.zonaPerigo} onClick={onExcluir}><Solar nome="trash-bin-trash-bold-duotone" size={17} />Excluir projeto</button>
          </div>
        )}
      </>}

      {atual === 'quando' && (
        <div className={base.quandoCorpo}>
          <Calendario mes={mes} setMes={setMes} estado={estadoDia} onDia={clicarDia} fimDeSemana />
          <div className={base.dica}>
            <div className={base.fases}>
              {fase('Começa', ini, !ini || !!fim, 'sem data')}
              {fase('Termina', fim, !!ini && !fim, 'sem prazo')}
            </div>
            <p className={base.nota}>{ini && !fim ? 'Toque no dia do prazo, ou continue sem prazo.' : 'Toque no calendário para mudar as datas.'}</p>
            <div className={base.rapidos}>
              <button type="button" onClick={() => setFim('')} disabled={!fim}>Sem prazo</button>
              <button type="button" onClick={() => { setIni(''); setFim('') }} disabled={!ini && !fim}>Limpar</button>
            </div>
          </div>
        </div>
      )}

      {atual === 'onde' && <>
        <div className={base.props}>
          <Prop icone="buildings-2-bold-duotone" rotulo="Empresa">
            <Escolha id="empresa" aberto={aberto} setAberto={setAberto} valor={empresaId} onChange={v => { setErro(''); setEmpresaId(v) }}
              opcoes={empresas.map(e => ({ valor: e.id, rotulo: e.nome }))} />
          </Prop>
        </div>
        <div className={cores.bloco}>
          <span className={cores.rot}>Status</span>
          <div className={base.segmento} role="radiogroup" aria-label="Status">
            {STATUS.map(([v, r]) => <button key={v} type="button" role="radio" aria-checked={status === v} className={status === v ? base.segOn : ''} onClick={() => setStatus(v)}>{r}</button>)}
          </div>
        </div>
        <div className={cores.bloco}>
          <span className={cores.rot}>Cor</span>
          <div className={cores.cores} role="radiogroup" aria-label="Cor">
            {COLORS.map((c, i) => (
              <button key={c} type="button" role="radio" aria-checked={cor === c} aria-label={`Cor ${i + 1}`} className={cor === c ? cores.corOn : ''}
                style={{ '--c': c, '--i': i }} onClick={() => setCor(c)}><Icon name="check" size={14} /></button>
            ))}
          </div>
        </div>
      </>}

      {atual === 'metas' && <>
        {metas.length === 0 && <p className={base.vazio}>Metas são opcionais: um valor de venda, uma quantidade, horas ou porcentagem.</p>}
        {metas.length > 0 && (
          <ul className={s.metas}>
            {metas.map(m => (
              <li key={m.id}>
                <div className={s.linha}>
                  <input value={m.nome} onChange={e => mudarMeta(m.id, 'nome', e.target.value)} placeholder="Nome da meta" aria-label="Nome da meta" autoFocus={!m.isExisting && !m.nome} />
                  <button type="button" onClick={() => { setErro(''); setMetas(l => l.filter(x => x.id !== m.id)) }} aria-label="Tirar meta"><Icon name="fechar" size={15} /></button>
                </div>
                <div className={`${base.segmento} ${s.tipos}`} role="radiogroup" aria-label="Tipo da meta">
                  {TIPOS.map(([v, r]) => <button key={v} type="button" role="radio" aria-checked={m.tipo === v} className={m.tipo === v ? base.segOn : ''} onClick={() => mudarMeta(m.id, 'tipo', v)}>{r}</button>)}
                </div>
                <div className={s.valores}>
                  <label>Chegar em<input type="number" inputMode="decimal" min="0" value={m.valor} onChange={e => mudarMeta(m.id, 'valor', e.target.value)} placeholder="0" /></label>
                  {isEdit && <label>Já tem<input type="number" inputMode="decimal" min="0" value={m.valor_atual} onChange={e => mudarMeta(m.id, 'valor_atual', e.target.value)} placeholder="0" /></label>}
                </div>
              </li>
            ))}
          </ul>
        )}
        <button type="button" className={s.mais} onClick={novaMeta}><Icon name="mais" size={15} />Adicionar meta</button>
      </>}

      {erro && <p className={base.erro} key={'e' + tremer} role="alert">{erro}</p>}
    </Janela>
  )
}
