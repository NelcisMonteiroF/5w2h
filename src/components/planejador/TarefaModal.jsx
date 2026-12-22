import { useState, useEffect, useMemo, useRef } from 'react'
import { Icon } from '../ui/Icon'
import { CampoTitulo } from '../ui/CampoTitulo'
import { Solar } from '../ui/Solar'
import { onda, festa } from '../ui/FundoVivo'
import { useApp } from '../../context/AppContext'
import { useAuth } from '../../context/AuthContext'
import { canManage } from '../../utils/calcUtils'
import { createTipo } from '../../services/tipoService'
import { TarefaCriada } from './TarefaCriada'
import styles from './TarefaModal.module.css'

const OZY = !!import.meta.env.VITE_OZY

/* ---------- datas locais AAAA-MM-DD ---------- */
export const lerData = s => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d) }
export const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const somar = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x }
const hojeIso = () => iso(new Date())
const util = d => d.getDay() !== 0 && d.getDay() !== 6
export const curta = s => lerData(s).toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, '')
const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro']
const SEMANA = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D']
const DIAS = [{ n: 1, c: 'Seg', l: 'segunda' }, { n: 2, c: 'Ter', l: 'terça' }, { n: 3, c: 'Qua', l: 'quarta' }, { n: 4, c: 'Qui', l: 'quinta' }, { n: 5, c: 'Sex', l: 'sexta' }]
const LIMITE = 200
const MODOS = [{ id: 'datas', r: 'Datas' }, { id: 'periodo', r: 'Período' }, { id: 'repetir', r: 'Repetir' }]
const EXEMPLOS = ['Ligar para o fornecedor', 'Visitar a obra', 'Enviar o relatório da semana', 'Reunião com o cliente', 'Conferir o estoque']
const TODOS_PASSOS = [
  { id: 'oque', r: 'O quê', q: 'O que precisa ser feito?' },
  { id: 'quando', r: 'Quando', q: 'Quando vai acontecer?' },
  { id: 'quem', r: 'Quem', q: 'Quem vai fazer?' },
  { id: 'onde', r: 'Onde', q: 'Onde essa tarefa entra?' },
]

/* ---------- calendário mensal ---------- */
export function Calendario({ mes, setMes, estado, onDia, fimDeSemana = false }) {
  const primeiro = new Date(mes.getFullYear(), mes.getMonth(), 1)
  const inicio = somar(primeiro, -((primeiro.getDay() + 6) % 7))
  const celulas = Array.from({ length: 42 }, (_, i) => somar(inicio, i))
  const hoje = hojeIso()
  return (
    <div className={styles.cal}>
      <div className={styles.calTopo}>
        <b>{MESES[mes.getMonth()]} <span>{mes.getFullYear()}</span></b>
        <div>
          <button type="button" onClick={() => setMes(new Date(mes.getFullYear(), mes.getMonth() - 1, 1))} aria-label="Mês anterior"><Icon name="esq" size={16} /></button>
          <button type="button" onClick={() => setMes(new Date(mes.getFullYear(), mes.getMonth() + 1, 1))} aria-label="Próximo mês"><Icon name="dir" size={16} /></button>
        </div>
      </div>
      <div className={styles.calGrade} role="grid" key={iso(primeiro)}>
        {SEMANA.map((s, i) => <span key={i} className={styles.calSem}>{s}</span>)}
        {celulas.map((d, i) => {
          const s = iso(d)
          const e = estado(s, d)
          const cls = [styles.dia, d.getMonth() !== mes.getMonth() && styles.fora, !util(d) && !fimDeSemana && styles.fds, s === hoje && styles.hoje,
            e === 'sel' && styles.marcado, e === 'faixa' && styles.faixa, e === 'ponta' && styles.ponta, e === 'eco' && styles.eco].filter(Boolean).join(' ')
          return (
            <button key={s} type="button" className={cls} style={{ '--i': i }} disabled={!fimDeSemana && !util(d)}
              aria-pressed={e === 'sel' || e === 'ponta'} aria-label={curta(s)} onClick={() => onDia(s)}>
              {d.getDate()}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function Prop({ icone, rotulo, children }) {
  return (
    <div className={styles.prop}>
      <span className={styles.propIc}><Solar nome={icone} size={22} /></span>
      <span className={styles.propRot}>{rotulo}</span>
      <div className={styles.propVal}>{children}</div>
    </div>
  )
}
function Seletor({ valor, rotulo, onChange, children }) {
  return (
    <label className={styles.campoSel}>
      <span>{rotulo}</span><Icon name="baixo" size={14} />
      <select value={valor} onChange={e => onChange(e.target.value)}>{children}</select>
    </label>
  )
}

/* lista própria: abre dentro da linha, com busca, marcador e entrada em cascata */
export function Escolha({ id, aberto, setAberto, valor, opcoes, onChange, vazio, placeholder = 'Escolher', rodape }) {
  const on = aberto === id
  const [busca, setBusca] = useState('')
  const atual = opcoes.find(o => o.valor === valor)
  const q = busca.trim().toLowerCase()
  const filtradas = q ? opcoes.filter(o => o.rotulo.toLowerCase().includes(q)) : opcoes
  const escolher = v => { onChange(v); setAberto(null); setBusca('') }
  return (
    <div className={`${styles.esc}${on ? ' ' + styles.escOn : ''}`}>
      <button type="button" className={styles.escBotao} aria-expanded={on} onClick={() => { setAberto(on ? null : id); setBusca('') }}>
        <span className={atual ? '' : styles.escVazio}>{atual?.rotulo || vazio || placeholder}</span>
        <Icon name="baixo" size={14} />
      </button>
      <div className={styles.escCaixa}>
        <div className={styles.escDentro}>
          {opcoes.length > 6 && (
            <label className={styles.escBusca}>
              <Icon name="busca" size={15} />
              <input value={busca} onChange={e => setBusca(e.target.value)} placeholder="Buscar" tabIndex={on ? 0 : -1}
                onKeyDown={e => { if (e.key === 'Enter' && filtradas[0]) { e.preventDefault(); escolher(filtradas[0].valor) } }} />
            </label>
          )}
          <ul role="listbox" className={styles.escLista}>
            {vazio && !q && (
              <li style={{ '--i': 0 }}>
                <button type="button" role="option" aria-selected={!valor} className={!valor ? styles.escSel : ''} onClick={() => escolher('')} tabIndex={on ? 0 : -1}>
                  <i><Icon name="check" size={11} /></i><span className={styles.escNenhum}>{vazio}</span>
                </button>
              </li>
            )}
            {filtradas.map((o, i) => (
              <li key={o.valor} style={{ '--i': i + 1 }}>
                <button type="button" role="option" aria-selected={o.valor === valor} className={o.valor === valor ? styles.escSel : ''} onClick={() => escolher(o.valor)} tabIndex={on ? 0 : -1}>
                  <i><Icon name="check" size={11} /></i><span>{o.rotulo}</span>{o.dica && <small>{o.dica}</small>}
                </button>
              </li>
            ))}
            {!filtradas.length && <li className={styles.escNada}>Nada encontrado para “{busca}”</li>}
          </ul>
          {rodape}
        </div>
      </div>
    </div>
  )
}
export function TarefaModal({ isOpen, onClose, dateStr, projetos, onSave }) {
  const { empresas, usuarios, tipos, refreshTipos, selectedEmpresa } = useApp()
  const { user, profile, token } = useAuth()
  const gestor = canManage(profile?.role)
  const PASSOS = gestor ? TODOS_PASSOS : TODOS_PASSOS.filter(p => p.id !== 'quem')
  const tituloRef = useRef(null)

  const [passo, setPasso] = useState(0)
  const [dir, setDir] = useState(1)
  const [tremer, setTremer] = useState(0)
  const [pronto, setPronto] = useState(false)
  const [exemplo, setExemplo] = useState(0)

  const [titulo, setTitulo] = useState('')
  const [detalhes, setDetalhes] = useState('')
  const [modo, setModo] = useState('datas')
  const [mes, setMes] = useState(new Date())
  const [datas, setDatas] = useState({})
  const [ini, setIni] = useState('')
  const [fim, setFim] = useState('')
  const [freq, setFreq] = useState('semanal')
  const [diasRep, setDiasRep] = useState({})
  const [pessoas, setPessoas] = useState({})
  const [empresaId, setEmpresaId] = useState('')
  const [projetoId, setProjetoId] = useState('')
  const [tipoId, setTipoId] = useState('')
  const [novoTipo, setNovoTipo] = useState(null)
  const [aberto, setAberto] = useState(null)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')

  function reiniciar() {
    let base = lerData(dateStr || hojeIso())
    while (!util(base)) base = somar(base, 1)
    const b = iso(base)
    setPasso(0); setDir(1); setPronto(false)
    setTitulo(''); setDetalhes(''); setModo('datas')
    setMes(new Date(base.getFullYear(), base.getMonth(), 1))
    setDatas({ [b]: true }); setIni(b); setFim('')
    setFreq('semanal'); setDiasRep({ [base.getDay()]: true })
    setPessoas(user?.id ? { [user.id]: true } : {})
    setEmpresaId(selectedEmpresa || empresas[0]?.id || '')
    setProjetoId(''); setTipoId(''); setNovoTipo(null); setErro('')
  }
  useEffect(() => { if (isOpen) reiniciar() }, [isOpen]) // eslint-disable-line
  function criarOutra() {
    antes.current = { pontos: 0, feitas: new Set() }
    setMostrado(0); setGanho(null); setConquista(null)
    reiniciar()
  }

  // exemplos que se revezam no campo vazio
  useEffect(() => {
    if (!isOpen || titulo) return
    const t = setInterval(() => setExemplo(x => (x + 1) % EXEMPLOS.length), 2600)
    return () => clearInterval(t)
  }, [isOpen, titulo])

  useEffect(() => { if (isOpen && PASSOS[passo]?.id === 'oque') setTimeout(() => tituloRef.current?.focus(), 120) }, [isOpen, passo]) // eslint-disable-line

  function clicarDia(s) {
    setErro('')
    if (modo === 'datas') setDatas(x => { const y = { ...x }; if (y[s]) delete y[s]; else y[s] = true; return y })
    else if (modo === 'periodo') {
      if (!ini || fim) { setIni(s); setFim('') }
      else if (s < ini) setIni(s)
      else setFim(s)
    } else setIni(s)
  }

  const primeiraRep = n => { let d = lerData(ini); while (d.getDay() !== n) d = somar(d, 1); return d }

  function estadoDia(s, d) {
    if (modo === 'datas') return datas[s] ? 'sel' : null
    if (modo === 'periodo') {
      if (s === ini || s === fim) return 'ponta'
      if (ini && fim && s > ini && s < fim && util(d)) return 'faixa'
      return null
    }
    if (!ini) return null
    if (s === ini) return 'ponta'
    if (s < ini) return null
    if (freq === 'uteis') return util(d) ? 'eco' : null
    if (freq === 'semanal') return diasRep[d.getDay()] ? 'eco' : null
    return d.getDate() === lerData(ini).getDate() ? 'eco' : null
  }

  const plano = useMemo(() => {
    const quem = Object.keys(pessoas)
    let ocorr = [], texto = ''
    if (modo === 'datas') {
      const l = Object.keys(datas).sort()
      ocorr = l.map(x => ({ data: x, rec: 'nenhuma' }))
      texto = l.length > 4 ? `${l.slice(0, 3).map(curta).join(', ')} e mais ${l.length - 3}` : l.map(curta).join(', ')
    } else if (modo === 'periodo' && ini && fim) {
      for (let d = lerData(ini); iso(d) <= fim && ocorr.length <= LIMITE; d = somar(d, 1)) if (util(d)) ocorr.push({ data: iso(d), rec: 'nenhuma' })
      texto = `dias úteis de ${curta(ini)} a ${curta(fim)}`
    } else if (modo === 'repetir' && ini) {
      if (freq === 'uteis') { ocorr = DIAS.map(d => ({ data: iso(primeiraRep(d.n)), rec: 'semanal' })); texto = `todo dia útil, a partir de ${curta(ini)}` }
      else if (freq === 'semanal') {
        const sel = DIAS.filter(d => diasRep[d.n])
        ocorr = sel.map(d => ({ data: iso(primeiraRep(d.n)), rec: 'semanal' }))
        texto = sel.length ? `toda ${sel.map(d => d.l).join(', ')}, a partir de ${curta(ini)}` : ''
      } else { ocorr = [{ data: ini, rec: 'mensal' }]; texto = `todo dia ${lerData(ini).getDate()} do mês, a partir de ${curta(ini)}` }
    }
    return { quem, ocorr, total: ocorr.length * quem.length, texto }
  }, [modo, datas, ini, fim, freq, diasRep, pessoas]) // eslint-disable-line

  const nomes = plano.quem.map(id => id === user?.id ? 'você' : (usuarios.find(u => u.id === id)?.nome.split(' ')[0] || '')).filter(Boolean)
  const quemTxt = nomes.length <= 1 ? (nomes[0] || '') : `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`
  const Maiusc = s => s ? s[0].toUpperCase() + s.slice(1) : s
  const repete = modo === 'repetir'
  const unidade = n => repete ? (n === 1 ? 'repetição' : 'repetições') : (n === 1 ? 'tarefa' : 'tarefas')

  /* ---------- navegação entre etapas ---------- */
  function validar(id) {
    if (id === 'oque' && !titulo.trim()) return 'Escreva o que precisa ser feito.'
    if (id === 'quando' && !plano.ocorr.length) return modo === 'periodo' ? 'Clique no dia de início e no dia de fim.' : modo === 'repetir' ? 'Escolha os dias da semana.' : 'Escolha pelo menos um dia.'
    if (id === 'quem' && !plano.quem.length) return 'Escolha pelo menos uma pessoa.'
    if (id === 'onde' && !empresaId) return 'Escolha a empresa.'
    return ''
  }
  function irPara(i) {
    if (i === passo || i < 0) return
    if (i > passo) for (let k = passo; k < i; k++) {
      const e = validar(PASSOS[k].id)
      if (e) { setErro(e); setTremer(t => t + 1); if (k !== passo) { setDir(1); setPasso(k) } return }
    }
    setErro(''); setDir(i > passo ? 1 : -1); setPasso(i)
  }
  const avancar = () => passo < PASSOS.length - 1 ? irPara(passo + 1) : salvar()

  function escolherProjeto(id) {
    setProjetoId(id)
    const p = projetos.find(x => x.id === id)
    if (p?.empresa_id) setEmpresaId(p.empresa_id)
  }

  async function criarTipo() {
    const nome = (novoTipo || '').trim()
    if (!nome) return
    try {
      const t = await createTipo({ grupo_id: profile.grupo_id, nome, cor: '#026aea' }, token)
      await refreshTipos?.()
      if (t?.id) setTipoId(t.id)
      setNovoTipo(null)
    } catch { setErro('Não foi possível criar o tipo.') }
  }

  async function salvar() {
    for (const p of PASSOS) { const e = validar(p.id); if (e) { setErro(e); setTremer(t => t + 1); return } }
    if (plano.total > LIMITE) { setErro(`São ${plano.total}. O máximo de uma vez é ${LIMITE}.`); setTremer(t => t + 1); return }
    setSalvando(true); setErro('')
    try {
      const lista = []
      for (const uid of plano.quem) for (const o of plano.ocorr) lista.push({
        empresa_id: empresaId, tipo_atividade_id: tipoId || null, titulo: titulo.trim(),
        observacao: detalhes.trim() || null, projeto_id: projetoId || null, usuario_id: uid,
        data_pontual: o.data, recorrencia_tipo: o.rec,
      })
      await onSave(lista)
      setPronto(true)
      if (!OZY) setTimeout(onClose, 2400)
    } catch (e) { setErro(e.message || 'Erro ao salvar'); setTremer(t => t + 1) } finally { setSalvando(false) }
  }

  const atual = PASSOS[passo]?.id
  const ultimo = passo === PASSOS.length - 1
  const botao = salvando ? 'Criando…' : !ultimo ? 'Continuar' : plano.total > 1 ? `Criar ${plano.total} ${unidade(2)}` : repete ? 'Criar repetição' : 'Criar tarefa'
  const tipo = tipos.find(t => t.id === tipoId)

  /* ---------- gamificação: pontos, conquistas, barra de progresso ---------- */
  const pontos = (titulo.trim() ? 10 : 0) + (detalhes.trim() ? 5 : 0) + Math.min(plano.ocorr.length, 10) * 5
    + Math.min(plano.quem.length, 10) * 5 + (projetoId ? 10 : 0) + (tipoId ? 5 : 0) + (pronto ? 25 : 0)
  const [mostrado, setMostrado] = useState(0)
  const [ganho, setGanho] = useState(null)
  const [conquista, setConquista] = useState(null)
  const antes = useRef({ pontos: 0, feitas: new Set() })

  useEffect(() => {
    if (!isOpen) { antes.current = { pontos: 0, feitas: new Set() }; setMostrado(0); setGanho(null); setConquista(null); return }
    const de = antes.current.pontos, ate = pontos
    if (ate > de) setGanho({ v: ate - de, k: Date.now() })
    antes.current.pontos = ate
    const t0 = performance.now(); let raf
    const passo_ = agora => { const p = Math.min(1, (agora - t0) / 600); setMostrado(Math.round(de + (ate - de) * (1 - Math.pow(1 - p, 3)))); if (p < 1) raf = requestAnimationFrame(passo_) }
    raf = requestAnimationFrame(passo_)
    return () => cancelAnimationFrame(raf)
  }, [pontos, isOpen])

  const CONQUISTAS = [
    ['missao', titulo.trim().length >= 3, 'Missão definida'],
    ['detalhe', !!detalhes.trim(), 'Caprichou nos detalhes'],
    ['agenda', plano.ocorr.length >= 3, 'Agenda cheia'],
    ['rotina', repete && plano.ocorr.length > 0, 'Rotina no automático'],
    ['time', plano.quem.length >= 2, 'Trabalho em equipe'],
    ['projeto', !!projetoId, 'Ligada a um projeto'],
  ]
  const feitasAgora = CONQUISTAS.filter(c => c[1]).map(c => c[0]).join(',')
  useEffect(() => {
    if (!isOpen) return
    const ja = antes.current.feitas
    const nova = CONQUISTAS.find(c => c[1] && !ja.has(c[0]))
    CONQUISTAS.forEach(c => { if (c[1]) ja.add(c[0]) })
    if (!nova) return
    setConquista({ t: nova[2], k: Date.now() })
    const tm = setTimeout(() => setConquista(null), 2400)
    return () => clearTimeout(tm)
  }, [feitasAgora, isOpen]) // eslint-disable-line

  const parcial = !validar(atual) ? .55 : 0
  const pct = pronto ? 100 : Math.min(96, ((passo + parcial) / PASSOS.length) * 100)

  /* ---------- a janela muda de forma a cada etapa ---------- */
  const forma = pronto ? (OZY ? 'criada' : 'pronto') : atual
  const miolo = useRef(null)
  const [altura, setAltura] = useState(0)
  useEffect(() => {
    if (!isOpen || !miolo.current) return
    const ro = new ResizeObserver(() => setAltura(miolo.current?.offsetHeight || 0))
    ro.observe(miolo.current)
    return () => ro.disconnect()
  }, [isOpen])
  useEffect(() => {
    if (!isOpen) return
    const esc = e => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', esc)
    return () => document.removeEventListener('keydown', esc)
  }, [isOpen, onClose])

  /* ---------- o fundo reage ao que acontece ---------- */
  useEffect(() => { if (isOpen && titulo) onda({ cor: 'branco', forca: .35, largura: 28, vel: .8, vida: 1200 }) }, [titulo.length]) // eslint-disable-line
  useEffect(() => { if (isOpen && passo > 0) onda({ cor: 'azul', forca: 1, largura: 64, vel: 1.25 }) }, [passo]) // eslint-disable-line
  useEffect(() => { if (conquista) onda({ cor: 'ouro', forca: 1, largura: 54, vel: 1 }) }, [conquista])
  useEffect(() => { if (pronto) festa() }, [pronto])

  if (!isOpen) return null
  const pergunta = pronto ? 'Missão criada!' : PASSOS[passo].q

  return (
    <div className={styles.cena} onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className={styles.conjunto} data-forma={forma}>
        <span className={styles.placa} aria-hidden="true" />
        <div className={styles.casca} style={{ height: altura || undefined }} role="dialog" aria-modal="true" aria-label="Nova tarefa">
          <div ref={miolo} className={styles.miolo}>
            {pronto && OZY ? (
              <TarefaCriada titulo={titulo.trim()} plano={plano} repete={repete} unidade={unidade} pontos={mostrado}
                quem={quemTxt} onde={projetos.find(p => p.id === projetoId)?.nome || empresas.find(e => e.id === empresaId)?.nome}
                onOutra={criarOutra} onVer={onClose} />
            ) : <>
            <div className={styles.topo}>
              <ol className={styles.trilho}>
                {PASSOS.map((p, i) => (
                  <li key={p.id} className={[i < passo || pronto ? styles.feito : '', i === passo && !pronto ? styles.agora : ''].join(' ')}>
                    <button type="button" onClick={() => !pronto && irPara(i)} disabled={pronto} aria-current={i === passo ? 'step' : undefined}>
                      <i><Icon name="check" size={10} /></i><span>{p.r}</span>
                    </button>
                  </li>
                ))}
                <li className={`${styles.trofeu}${pronto ? ' ' + styles.trofeuOn : ''}`} aria-hidden="true"><Solar nome="cup-star-bold-duotone" size={20} /></li>
              </ol>
              <div className={styles.placar} aria-label={`${pontos} pontos`}>
                {ganho && <em key={ganho.k} className={styles.ganho}>+{ganho.v}</em>}
                <b>{mostrado}</b><span>pts</span>
              </div>
              <button type="button" className={styles.fechar} onClick={onClose} aria-label="Fechar"><Icon name="fechar" size={18} /></button>
            </div>

            <h2 className={styles.pergunta} key={pergunta}>
              {pergunta.split(' ').map((w, i) => <span key={i} className={styles.palavra}><span style={{ '--i': i }}>{w}</span></span>)}
            </h2>
            {conquista && (
              <div className={styles.conquista} key={conquista.k} role="status">
                <Solar nome="medal-ribbons-star-bold-duotone" size={16} /><span>{conquista.t}</span>
              </div>
            )}
      <div className={styles.palco} onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) avancar() }}>
        {pronto ? (
          <div className={styles.pronto}>
            <svg viewBox="0 0 64 64" className={styles.check} aria-hidden="true">
              <path d="M8 18 Q8 8 18 8 H52 Q56 8 56 12 V46 Q56 56 46 56 H12 Q8 56 8 52 Z" className={styles.checkCaixa} />
              <path d="M20 33 l8 8 l16 -18" className={styles.checkRisco} />
            </svg>
            <strong className={styles.totalPts}>+{mostrado} pts</strong>
            <b>{plano.total} {unidade(plano.total)} {plano.total > 1 ? 'criadas' : 'criada'}</b>
            <span>“{titulo}” para {quemTxt}</span>
          </div>
        ) : (
          <div key={passo} className={`${styles.passo} ${dir > 0 ? styles.daDireita : styles.daEsquerda}`}>
            {atual === 'oque' && <>
              <div className={styles.campoTitulo} key={'t' + tremer} data-tremer={!!erro}>
                <CampoTitulo campo={tituloRef} value={titulo} onChange={e => { setTitulo(e.target.value); setErro('') }}
                  aria-label="O que precisa ser feito" maxLength={200}
                  onKeyDown={e => { if (e.key === 'Enter' && !e.ctrlKey) { e.preventDefault(); avancar() } }} />
                {!titulo && <span className={styles.exemplo} key={exemplo} aria-hidden="true">{EXEMPLOS[exemplo]}</span>}
                <span className={styles.risco} style={{ '--w': Math.min(1, titulo.length / 28) }} />
              </div>
              <CampoTitulo linhas={3} className={styles.detalhes} value={detalhes} onChange={e => setDetalhes(e.target.value)}
                placeholder="Quer acrescentar detalhes, links ou observações? (opcional)" aria-label="Detalhes" />
            </>}

            {atual === 'quando' && <>
              <div className={styles.modos} role="tablist">
                {MODOS.map(m => (
                  <button key={m.id} type="button" role="tab" aria-selected={modo === m.id} className={modo === m.id ? styles.modoOn : ''}
                    onClick={() => { setModo(m.id); setErro(''); if (m.id === 'periodo') setFim('') }}>{m.r}</button>
                ))}
              </div>
              <div className={styles.quandoCorpo}>
                <Calendario mes={mes} setMes={setMes} estado={estadoDia} onDia={clicarDia} />
                <div className={styles.dica} key={modo}>
                  {modo === 'datas' && (() => {
                    const lista = Object.keys(datas).sort()
                    let prox = somar(new Date(), 1); while (!util(prox)) prox = somar(prox, 1)
                    const amanhaUtil = iso(prox) === iso(somar(new Date(), 1))
                    return <>
                      <div className={styles.painelTopo}><b key={lista.length}>{lista.length}</b><span>{lista.length === 1 ? 'dia escolhido' : 'dias escolhidos'}</span></div>
                      {lista.length === 0 ? <p className={styles.vazio}>Toque nos dias do calendário.<br />Pode escolher vários.</p> : (
                        <ul className={styles.diasLista}>
                          {lista.slice(0, 5).map(s => { const d = lerData(s); return (
                            <li key={s}>
                              <b>{d.getDate()}</b>
                              <span>{d.toLocaleDateString('pt-BR', { weekday: 'long' }).replace('-feira', '')}<small>{MESES[d.getMonth()].toLowerCase()}</small></span>
                              <button type="button" onClick={() => clicarDia(s)} aria-label={`Tirar ${curta(s)}`}><Icon name="fechar" size={13} /></button>
                            </li>
                          ) })}
                          {lista.length > 5 && <li className={styles.mais}>e mais {lista.length - 5}</li>}
                        </ul>
                      )}
                      <div className={styles.rapidos}>
                        <button type="button" onClick={() => { setDatas({ [hojeIso()]: true }); setMes(new Date()) }}>Hoje</button>
                        <button type="button" onClick={() => { setDatas({ [iso(prox)]: true }); setMes(new Date(prox.getFullYear(), prox.getMonth(), 1)) }}>{amanhaUtil ? 'Amanhã' : 'Segunda'}</button>
                        <button type="button" onClick={() => setDatas({})} disabled={!lista.length}>Limpar</button>
                      </div>
                    </>
                  })()}

                  {modo === 'periodo' && (() => {
                    const esperando = ini && !fim ? 'fim' : 'ini'
                    const linha = (qual, rot, val) => (
                      <div className={`${styles.fase}${esperando === qual ? ' ' + styles.faseOn : ''}`}>
                        <small>{rot}</small>
                        {val ? <b><em>{lerData(val).getDate()}</em>{lerData(val).toLocaleDateString('pt-BR', { weekday: 'long', month: 'long' }).replace('-feira', '').replace(/(\w+) de (\w+)/, '$1 · $2')}</b> : <b className={styles.faseVazia}>toque no calendário</b>}
                      </div>
                    )
                    return <>
                      <div className={styles.painelTopo}><b key={plano.ocorr.length}>{plano.ocorr.length}</b><span>{plano.ocorr.length === 1 ? 'dia útil' : 'dias úteis'}</span></div>
                      <div className={styles.fases}>
                        {linha('ini', 'Começa', ini)}
                        {linha('fim', 'Termina', fim)}
                      </div>
                      <p className={styles.nota}>Sábados e domingos ficam de fora.</p>
                    </>
                  })()}

                  {modo === 'repetir' && (() => {
                    const proximas = []
                    if (ini) for (let d = lerData(ini), k = 0; k < 120 && proximas.length < 4; k++, d = somar(d, 1)) { const e = estadoDia(iso(d), d); if (e === 'eco' || e === 'ponta') proximas.push(iso(d)) }
                    return <>
                      <div className={styles.segmento} role="radiogroup">
                        {[['uteis', 'Dia útil'], ['semanal', 'Semana'], ['mensal', 'Mês']].map(([v, r]) => (
                          <button key={v} type="button" role="radio" aria-checked={freq === v} className={freq === v ? styles.segOn : ''} onClick={() => setFreq(v)}>{r}</button>
                        ))}
                      </div>
                      {freq === 'semanal' && (
                        <div className={styles.semDias}>
                          {DIAS.map(d => (
                            <button key={d.n} type="button" aria-pressed={!!diasRep[d.n]} className={diasRep[d.n] ? styles.semOn : ''}
                              onClick={() => setDiasRep(s => { const x = { ...s }; if (x[d.n]) delete x[d.n]; else x[d.n] = true; return x })}>{d.c}</button>
                          ))}
                        </div>
                      )}
                      <div className={styles.fases}>
                        <div className={styles.fase}><small>Começa</small><b>{ini ? curta(ini) : 'toque no calendário'}</b></div>
                        <div className={styles.fase}><small>Próximas</small><b className={styles.proximas}>{proximas.length ? proximas.map(curta).join('  ·  ') : '—'}</b></div>
                      </div>
                      <p className={styles.nota}>Repete até alguém pausar a tarefa.</p>
                    </>
                  })()}
                </div>
              </div>
            </>}

            {atual === 'quem' && <>
              <div className={`${styles.rapidos} ${styles.rapidosQuem}`}>
                <button type="button" onClick={() => setPessoas(user?.id ? { [user.id]: true } : {})}>Só eu</button>
                <button type="button" onClick={() => setPessoas(Object.fromEntries(usuarios.map(u => [u.id, true])))}>Toda a equipe</button>
              </div>
              <ul className={styles.pessoas}>
                {usuarios.map((u, i) => {
                  const on = !!pessoas[u.id]
                  return (
                    <li key={u.id} style={{ '--i': i }}>
                      <button type="button" aria-pressed={on} className={on ? styles.pessoaOn : ''}
                        onClick={() => { setErro(''); setPessoas(s => { const x = { ...s }; if (x[u.id]) delete x[u.id]; else x[u.id] = true; return x }) }}>
                        <i className={styles.estacao}><Icon name="check" size={12} /></i>
                        <span>{u.nome}{u.id === user?.id && <em>você</em>}</span>
                        {on && plano.ocorr.length > 0 && <small>{plano.ocorr.length} {unidade(plano.ocorr.length)}</small>}
                      </button>
                    </li>
                  )
                })}
              </ul>
            </>}

            {atual === 'onde' && <>
              <div className={styles.props}>
                <Prop icone="buildings-2-bold-duotone" rotulo="Empresa">
                  <Escolha id="empresa" aberto={aberto} setAberto={setAberto} valor={empresaId} onChange={setEmpresaId}
                    opcoes={empresas.map(e => ({ valor: e.id, rotulo: e.nome }))} />
                </Prop>
                <Prop icone="folder-with-files-bold-duotone" rotulo="Projeto · opcional">
                  <Escolha id="projeto" aberto={aberto} setAberto={setAberto} valor={projetoId} onChange={escolherProjeto} vazio="Sem projeto"
                    opcoes={projetos.map(p => ({ valor: p.id, rotulo: p.nome, dica: empresas.find(e => e.id === p.empresa_id)?.nome }))} />
                </Prop>
                <Prop icone="tag-bold-duotone" rotulo="Tipo · opcional">
                  {novoTipo === null ? (
                    <Escolha id="tipo" aberto={aberto} setAberto={setAberto} valor={tipoId} onChange={setTipoId} vazio="Sem tipo"
                      opcoes={tipos.map(t => ({ valor: t.id, rotulo: t.nome }))}
                      rodape={gestor && <button type="button" className={styles.escNovo} onClick={() => { setAberto(null); setNovoTipo('') }}><Icon name="mais" size={14} />Criar novo tipo</button>} />
                  ) : (
                    <span className={styles.novoTipo}>
                      <input autoFocus value={novoTipo} onChange={e => setNovoTipo(e.target.value)} placeholder="Nome do novo tipo"
                        onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); criarTipo() } if (e.key === 'Escape') { e.stopPropagation(); setNovoTipo(null) } }} />
                      <button type="button" onClick={criarTipo} aria-label="Criar tipo"><Icon name="check" size={15} /></button>
                    </span>
                  )}
                </Prop>              </div>
              <div className={styles.recap}>
                <span className={styles.recapRot}>Vai ficar assim</span>
                <p className={styles.recapTit}>{titulo}</p>
                <p className={styles.recapTx}>
                  <button type="button" onClick={() => irPara(1)}>{Maiusc(plano.texto)}</button>
                  {' · '}
                  {gestor ? <button type="button" onClick={() => irPara(PASSOS.findIndex(p => p.id === 'quem'))}>{Maiusc(quemTxt)}</button> : 'Você'}
                </p>
              </div>
            </>}

            {erro && <p className={styles.erro} key={'e' + tremer}>{erro}</p>}
          </div>
        )}
      </div>

            {!pronto && (
              <div className={styles.acoes}>
                <button type="button" onClick={() => passo === 0 ? onClose() : irPara(passo - 1)}>{passo === 0 ? 'Cancelar' : 'Voltar'}</button>
                <button type="button" className={styles.principal} onClick={avancar} disabled={salvando}>{botao}</button>
              </div>
            )}
            </>}
          </div>
        </div>
      </div>
    </div>
  )
}