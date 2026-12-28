import { useEffect, useRef, useState } from 'react'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../hooks/useToast'
import { Toast } from '../components/ui/Toast'
import { Icon } from '../components/ui/Icon'
import { CampoTitulo } from '../components/ui/CampoTitulo'
import { Solar } from '../components/ui/Solar'
import { Janela } from '../components/ui/Janela'
import { Cupom } from '../components/ui/Cupom'
import { sbFetch } from '../services/supabase'
import { createTipo, deleteTipo, updateTipo } from '../services/tipoService'
import { createEmpresa, updateEmpresa, deactivateEmpresa } from '../services/empresaService'
import { canAdmin } from '../utils/calcUtils'
import { COLORS } from '../utils/stringUtils'
import base from '../components/planejador/TarefaModal.module.css'
import s from './ConfigPage.module.css'

/*
  Ajustes no idioma Trilho (o mesmo da Semana):
  cada tipo / empresa é uma estação no trilho, com o nome grande, quanto é usado
  e um ramal descendo com as tarefas (ou projetos) dela. Criar e editar abrem a janela padrão.
*/
const SEGURAR_MS = 1100

function Editor({ alvo, onClose, onSalvar, onRemover }) {
  const ehTipo = alvo?.tipo === 'tipo'
  const novo = !alvo?.item?.id
  const [nome, setNome] = useState('')
  const [cor, setCor] = useState(COLORS[0])
  const [tela, setTela] = useState('editar')
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState('')
  const [segurando, setSegurando] = useState(false)
  const timer = useRef(null)
  const campo = useRef(null)

  useEffect(() => {
    if (!alvo) return
    setNome(alvo.item?.nome || ''); setCor(alvo.item?.cor || alvo.corSugerida || COLORS[0])
    setTela('editar'); setErro(''); setOcupado(false); setSegurando(false)
    setTimeout(() => campo.current?.focus(), 150)
  }, [alvo])
  useEffect(() => () => clearTimeout(timer.current), [])

  async function salvar() {
    if (!nome.trim()) { setErro(ehTipo ? 'Dê um nome ao tipo.' : 'Dê um nome à empresa.'); campo.current?.focus(); return }
    setOcupado(true); setErro('')
    try { await onSalvar(alvo.item?.id, { nome: nome.trim(), cor }); onClose() } catch (e) { setErro(e?.message || 'Não foi possível salvar.') } finally { setOcupado(false) }
  }
  function segurar() { setSegurando(true); timer.current = setTimeout(remover, SEGURAR_MS) }
  function soltar() { setSegurando(false); clearTimeout(timer.current) }
  async function remover() {
    setSegurando(false); setOcupado(true)
    try { await onRemover(alvo.item.id); onClose() } catch (e) { setErro(e?.message || 'Não foi possível remover.'); setTela('editar') } finally { setOcupado(false) }
  }

  const titulo = tela === 'remover' ? `Remover ${alvo?.item?.nome}?` : novo ? (ehTipo ? 'Novo tipo de atividade' : 'Nova empresa') : (ehTipo ? 'Editar tipo' : 'Editar empresa')
  const acoes = tela === 'remover' ? [
    <button key="v" type="button" onClick={() => { soltar(); setTela('editar') }}>Voltar</button>,
    <button key="r" type="button" className={`${base.segurar}${segurando ? ' ' + base.segurando : ''}`} style={{ '--ms': SEGURAR_MS + 'ms' }}
      onPointerDown={segurar} onPointerUp={soltar} onPointerLeave={soltar} onPointerCancel={soltar}
      onKeyDown={e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) segurar() }} onKeyUp={soltar}>
      <span className={base.segurarFill} /><span className={base.segurarTx}>{segurando ? 'Continue segurando…' : 'Segure para remover'}</span>
    </button>,
  ] : [
    <button key="c" type="button" onClick={onClose}>Cancelar</button>,
    <button key="s" type="button" className={base.principal} onClick={salvar} disabled={ocupado}>{ocupado ? 'Salvando…' : novo ? 'Criar' : 'Salvar'}</button>,
  ]

  return (
    <Janela aberto={!!alvo} onClose={onClose} forma={tela === 'remover' ? 'perigo' : 'empresa'} placa={tela === 'remover' ? undefined : cor}
      kicker={ehTipo ? 'Tipos de atividade' : 'Empresas'} titulo={titulo} acoes={acoes}>
      {tela === 'remover' ? <>
        <div className={base.alvo}><Solar nome="trash-bin-trash-bold-duotone" size={22} /><span>{alvo.item.nome}</span></div>
        <p className={base.textoConf}>{ehTipo ? 'As tarefas que já usam este tipo continuam como estão; ele só sai das listas.' : 'Tarefas e projetos dela continuam existindo; ela só sai das listas.'}</p>
        {erro && <p className={base.erro}>{erro}</p>}
      </> : <>
        <div className={base.campoTitulo}>
          <CampoTitulo campo={campo} value={nome} onChange={e => { setNome(e.target.value); setErro('') }} maxLength={60} aria-label="Nome"
            placeholder={ehTipo ? 'Ex.: Visita' : 'Ex.: Filial Norte'} className={s.campo}
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); salvar() } }} />
          <span className={base.risco} style={{ '--w': Math.min(1, nome.length / 16), background: cor }} />
        </div>
        <div className={s.coresBloco}>
          <span className={s.kicker}>Cor</span>
          <div className={s.cores} role="radiogroup" aria-label="Cor">
            {COLORS.map((c, i) => (
              <button key={c} type="button" role="radio" aria-checked={cor === c} aria-label={`Cor ${i + 1}`}
                className={cor === c ? s.corOn : ''} style={{ '--c': c, '--i': i }} onClick={() => setCor(c)}><Icon name="check" size={13} /></button>
            ))}
          </div>
        </div>
        {!novo && (
          <div className={base.zona}>
            <button type="button" className={base.zonaPerigo} onClick={() => { setErro(''); setTela('remover') }}>
              <Solar nome="trash-bin-trash-bold-duotone" size={17} />{ehTipo ? 'Remover tipo' : 'Remover empresa'}
            </button>
          </div>
        )}
        {erro && <p className={base.erro}>{erro}</p>}
      </>}
    </Janela>
  )
}

function Trilho({ rotulo, itens, uso, ramal, podeEditar, novoRotulo, onAbrir, onNovo, vazio, mono }) {
  return (
    <section className={s.secao}>
      <span className={s.kicker}>{rotulo} <em>· {itens.length}</em></span>
      <div className={s.linhaTrilho}>
        {itens.map((it, i) => {
          const u = uso(it), filhos = ramal(it)
          return (
            <div key={it.id} className={s.col} style={{ '--i': i, '--c': it.cor || COLORS[0] }}>
              <div className={s.trilho} aria-hidden="true"><span className={s.trecho}><i /></span><span className={s.estacao}>{mono && <Icon name="empresa" size={14} />}</span></div>
              <button type="button" className={s.cab} onClick={() => podeEditar && onAbrir(it)} disabled={!podeEditar} aria-label={podeEditar ? `Editar ${it.nome}` : it.nome}>
                <b>{it.nome}</b>
                <span className={s.conta}>{u}</span>
                {podeEditar && <span className={s.lapis}><Solar nome="pen-2-bold-duotone" size={16} /></span>}
              </button>
              <ul className={s.ramal}>
                {filhos.slice(0, 3).map((f, j) => <li key={j} style={{ '--j': j }}>{f}</li>)}
                {filhos.length > 3 && <li className={s.mais}>e mais {filhos.length - 3}</li>}
                {!filhos.length && <li className={s.livre}>{vazio}</li>}
              </ul>
            </div>
          )
        })}
        {podeEditar && (
          <div className={`${s.col} ${s.colNova}`} style={{ '--i': itens.length }}>
            <div className={s.trilho} aria-hidden="true"><span className={s.trecho}><i /></span><span className={s.estacao}><Icon name="mais" size={12} /></span></div>
            <button type="button" className={s.cabNova} onClick={onNovo}><b>{novoRotulo}</b></button>
          </div>
        )}
      </div>
    </section>
  )
}

// no app Ozy o sistema roda dentro de um quadro, e o Stripe não abre em quadro: o pagamento usa a janela inteira
const noAppOzy = () => window.top !== window
function abrirPagamento(url) { window.top.location.href = url }

// Plano da conta (Planejador da Ozy): teste grátis e Premium no trilho, assinatura e portal do Stripe
const DESC = { teste: 'Tudo do Premium, sem cartão', grupo: 'Projetos 5W2H, metas e empresas sem limite' }
function Plano({ token, isAdmin, showToast }) {
  const [p, setP] = useState(null)
  const [ocupado, setOcupado] = useState('')
  const [cupom, setCupom] = useState('')
  const ler = () => sbFetch('/api/plano', {}, token).then(setP).catch(() => {})

  useEffect(() => {
    ler()
    const qs = new URLSearchParams(location.search)
    const volta = qs.get('assinatura')
    if (!volta) return
    history.replaceState(null, '', location.pathname)
    if (volta === 'cancelada') { showToast('Pagamento não concluído. Seu plano continua o mesmo.'); return }
    // o Stripe confirma em segundos: confere algumas vezes até o plano novo aparecer
    showToast('Pagamento recebido. Ativando seu plano…', true)
    let n = 0
    const t = setInterval(async () => {
      n++
      const r = await sbFetch('/api/plano', {}, token).catch(() => null)
      if (r) setP(r)
      const pago = r && r.plano !== 'essencial' && !r.teste
      if (pago || n > 10) { clearInterval(t); if (pago) showToast('Premium ativo', true) }
    }, 2000)
    return () => clearInterval(t)
  }, []) // eslint-disable-line

  useEffect(() => { const a = sessionStorage.getItem('planejador_aviso'); if (a) { sessionStorage.removeItem('planejador_aviso'); showToast(a) } }, []) // eslint-disable-line

  async function ir(caminho, corpo, chave) {
    setOcupado(chave)
    try {
      const r = await sbFetch(caminho, { method: 'POST', body: JSON.stringify({ ...corpo, app: noAppOzy() }) }, token)
      if (r?.url) { abrirPagamento(r.url); return }
      if (r?.gratis) { setCupom(''); await ler(); showToast('Premium ativo. Seu cupom cobre tudo.', true) }
    } catch (e) { showToast(e?.message || 'Não foi possível abrir o pagamento agora.') }
    setOcupado('')
  }

  if (!p) return null
  const semPlano = p.plano === 'essencial'
  const atual = semPlano ? '' : p.teste ? 'teste' : 'grupo'
  const nomeAtual = semPlano ? (p.status && p.status !== 'teste' ? 'Assinatura encerrada' : 'Teste encerrado') : p.teste ? 'Teste grátis' : 'Premium'
  const dataFim = p.ate ? new Date(p.ate).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' }) : null
  const lim = x => x == null ? 'sem limite' : x
  const limites = p.limites || {}

  return (
    <section className={`${s.secao} ${s.planoSec}`}>
      <span className={s.kicker}>Plano <em>· {nomeAtual}</em></span>
      <p className={s.planoUso}>
        {p.uso.pessoas} de {lim(limites.pessoas)} pessoas · {p.uso.empresas} de {lim(limites.empresas)} {limites.empresas === 1 ? 'empresa' : 'empresas'}
        {!semPlano && dataFim && <> · {p.teste || p.status === 'canceling' ? `termina em ${dataFim}` : `renova em ${dataFim}`}</>}
      </p>
      <div className={s.linhaTrilho}>
        {p.planos.map((x, i) => {
          const meu = x.id === atual
          return (
            <div key={x.id} className={`${s.col}${meu ? ' ' + s.colAtual : ''}`} style={{ '--i': i, '--c': meu ? 'var(--brand)' : '#c9c8c2' }}>
              <div className={s.trilho} aria-hidden="true"><span className={s.trecho}><i /></span><span className={s.estacao}>{meu && <Icon name="check" size={11} />}</span></div>
              <div className={s.planoCab}>
                <b>{x.nome}</b>
                <span className={s.preco}>{x.preco ? <>R$ {x.preco}<small>/mês</small></> : <>{p.testeDias} dias</>}</span>
                <span className={s.conta}>{x.id === 'teste' ? 'uma vez por conta' : 'pessoas sem limite'}</span>
                <span className={s.planoDesc}>{DESC[x.id]}</span>
                {isAdmin && (meu ? (
                  p.assinatura ? <button type="button" className={s.planoBtn} onClick={() => ir('/api/portal', null, 'portal')} disabled={!!ocupado}>{ocupado === 'portal' ? 'Abrindo…' : 'Gerenciar assinatura'}</button>
                    : <span className={s.planoSeu}>Seu plano</span>
                ) : x.id === 'grupo' ? <>
                  <Cupom className={s.planoCupom} valor={cupom} onChange={setCupom} />
                  <button type="button" className={s.planoBtn} onClick={() => ir('/api/assinar', { plano: x.id, cupom }, x.id)} disabled={!!ocupado}>{ocupado === x.id ? 'Abrindo…' : `Assinar ${x.nome}`}</button>
                </> : <span className={s.conta}>Já usado</span>)}
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}

export function ConfigPage() {
  const { tipos, refreshTipos, empresas, refreshEmpresas } = useApp()
  const { token, profile } = useAuth()
  const { toast, showToast } = useToast()
  const isAdmin = canAdmin(profile?.role)
  const [dados, setDados] = useState({ tarefas: [], projetos: [] })
  const [alvo, setAlvo] = useState(null)

  useEffect(() => {
    let vivo = true
    Promise.all([
      sbFetch('/rest/v1/tarefas_template?select=titulo,tipo_atividade_id,empresa_id&ativo=eq.true&order=created_at.desc', {}, token).catch(() => []),
      sbFetch('/rest/v1/projetos?select=nome,empresa_id', {}, token).catch(() => []),
    ]).then(([t, p]) => { if (vivo) setDados({ tarefas: Array.isArray(t) ? t : [], projetos: Array.isArray(p) ? p : [] }) })
    return () => { vivo = false }
  }, [token, tipos.length, empresas.length])

  const n = (x, um, v) => `${x} ${x === 1 ? um : v}`
  const tarefasDoTipo = id => dados.tarefas.filter(t => t.tipo_atividade_id === id)
  const tarefasDaEmp = id => dados.tarefas.filter(t => t.empresa_id === id)
  const projetosDaEmp = id => dados.projetos.filter(p => p.empresa_id === id)

  async function salvar(id, b) {
    const ehTipo = alvo.tipo === 'tipo'
    try {
      if (ehTipo) { if (id) await updateTipo(id, b, token); else await createTipo({ grupo_id: profile.grupo_id, ...b }, token); await refreshTipos() }
      else { if (id) await updateEmpresa(id, b, token); else await createEmpresa({ grupo_id: profile.grupo_id, ...b }, token); await refreshEmpresas() }
      showToast(id ? 'Alteração salva' : ehTipo ? 'Tipo criado' : 'Empresa criada', true)
    } catch (e) { showToast(e?.message || 'Não foi possível salvar', false); throw e }
  }
  async function remover(id) {
    const ehTipo = alvo.tipo === 'tipo'
    try {
      if (ehTipo) { await deleteTipo(id, token); await refreshTipos() } else { await deactivateEmpresa(id, token); await refreshEmpresas() }
      showToast(ehTipo ? 'Tipo removido' : 'Empresa removida', true)
    } catch (e) { showToast(e?.message || 'Não foi possível remover', false); throw e }
  }

  return (
    <main>
      <header className="topo-p">
        <h1 className="titulo-p"><b>Ajustes</b><span>tipos e empresas</span></h1>
        <div className="acoes-p">
          <button type="button" className={s.nova} onClick={() => setAlvo({ tipo: 'tipo', corSugerida: COLORS[tipos.length % COLORS.length] })}>
            <Icon name="mais" size={16} />Novo tipo
          </button>
        </div>
      </header>

      <Trilho rotulo="Tipos de atividade" itens={tipos} podeEditar novoRotulo="Novo tipo"
        uso={it => n(tarefasDoTipo(it.id).length, 'tarefa', 'tarefas')}
        ramal={it => tarefasDoTipo(it.id).map(t => t.titulo)} vazio="Nenhuma tarefa ainda"
        onAbrir={it => setAlvo({ tipo: 'tipo', item: it })} onNovo={() => setAlvo({ tipo: 'tipo', corSugerida: COLORS[tipos.length % COLORS.length] })} />

      <Trilho rotulo="Empresas" itens={empresas} podeEditar={isAdmin} novoRotulo="Nova empresa" mono
        uso={it => n(projetosDaEmp(it.id).length, 'projeto', 'projetos')}
        ramal={it => [...projetosDaEmp(it.id).map(p => p.nome), ...tarefasDaEmp(it.id).map(t => t.titulo)]} vazio="Nada ainda"
        onAbrir={it => setAlvo({ tipo: 'empresa', item: it })} onNovo={() => setAlvo({ tipo: 'empresa', corSugerida: COLORS[empresas.length % COLORS.length] })} />

      {import.meta.env.VITE_OZY && <Plano token={token} isAdmin={isAdmin} showToast={showToast} />}

      <Editor alvo={alvo} onClose={() => setAlvo(null)} onSalvar={salvar} onRemover={remover} />
      <Toast {...toast} />
    </main>
  )
}
