import { useState, useEffect, useCallback, useRef } from 'react'
import { useAuth } from '../context/AuthContext'
import { useApp } from '../context/AppContext'
import { useToast } from '../hooks/useToast'
import { ComoEditModal } from '../components/projeto-detalhe/ComoEditModal'
import { Toast } from '../components/ui/Toast'
import { Spinner } from '../components/ui/Spinner'
import { Icon } from '../components/ui/Icon'
import { Solar } from '../components/ui/Solar'
import { Janela } from '../components/ui/Janela'
import { ConcluirJanela } from '../components/ui/ConcluirJanela'
import { ProjetoCompartilhar } from '../components/projetos/ProjetoCompartilhar'
import base from '../components/planejador/TarefaModal.module.css'
import { lerData } from '../components/planejador/TarefaModal'
import {
  getProjetos, getPqs, getOqs, getComos, getMetas,
  createPq, createOq, createComo, updateComo, deleteComo as deleteComoService,
  updatePq, deletePq, updateOq, deleteOq,
} from '../services/projetoService'
import { syncComoToCalendar, syncComoStatusToCalendar } from '../services/tarefaService'
import { calcPct, countAtrasadas, podeProjeto, formatMetaValue } from '../utils/calcUtils'
import { todayStr } from '../utils/dateUtils'
import { dataCurta } from '../utils/prazoProjeto'
import s from './ProjetoDetalhePage.module.css'

/*
  Projeto no idioma Trilho: o progresso é um trilho que se enche,
  cada "por que" desce num trilho vertical, os "o que" são estações e as atividades descem no ramal.
*/
const OZY = !!import.meta.env.VITE_OZY
const SEGURAR_MS = 1100
const ROTULO = { pendente: 'A fazer', em_andamento: 'Fazendo', concluido: 'Feito', atrasado: 'Atrasado' }
const dia = d => d ? dataCurta(d) : ''

function Escrever({ placeholder, inicial = '', onOk, onCancel, grande }) {
  const [t, setT] = useState(inicial)
  const [ocupado, setOcupado] = useState(false)
  async function ok() {
    if (!t.trim()) { onCancel(); return }
    setOcupado(true)
    try { await onOk(t.trim()); if (!inicial) setT('') } finally { setOcupado(false) }
  }
  return (
    <div className={`${s.escrever}${grande ? ' ' + s.escreverG : ''}`}>
      <input autoFocus value={t} onChange={e => setT(e.target.value)} placeholder={placeholder} maxLength={200} disabled={ocupado}
        onKeyDown={e => { if (e.key === 'Enter') ok(); if (e.key === 'Escape') onCancel() }} />
      <button type="button" onClick={onCancel}>Cancelar</button>
      <button type="button" className={s.ok} onClick={ok} disabled={ocupado}>{ocupado ? '…' : inicial ? 'Salvar' : 'Adicionar'}</button>
    </div>
  )
}

function Atividade({ c, j, onOpen, onToggle }) {
  const hoje = todayStr()
  const late = c.data_prazo && c.data_prazo < hoje && c.status !== 'concluido'
  const st = late ? 'atrasado' : c.status
  return (
    <li className={`${s.ativ} ${s['st_' + st] || ''}`} style={{ '--j': j }}>
      <button type="button" className={s.caixa} aria-label={c.status === 'concluido' ? 'Reabrir' : 'Concluir'} aria-pressed={c.status === 'concluido'}
        onClick={() => onToggle(c.id, c.status)}><Icon name="check" size={12} /></button>
      <button type="button" className={s.ativCorpo} onClick={() => onOpen(c.id)}>
        <b title={c.texto}>{c.texto}</b>
        <span className={s.ativMeta}>
          {c.usuarios?.nome && <span>{c.usuarios.nome}</span>}
          {c.data_prazo && c.status !== 'concluido' && <span>{dia(c.data_prazo)}</span>}
          {c.depende_de && <span>aguarda outra</span>}
        </span>
        <em>{ROTULO[st] || st}</em>
      </button>
    </li>
  )
}

function Acoes({ onEditar, onRemover }) {
  return (
    <span className={s.acoes}>
      <button type="button" onClick={onEditar} aria-label="Editar"><Solar nome="pen-2-bold-duotone" size={17} /></button>
      <button type="button" className={s.lixo} onClick={onRemover} aria-label="Remover"><Solar nome="trash-bin-trash-bold-duotone" size={17} /></button>
    </span>
  )
}

function OQue({ oq, comos, canEdit, i, onOpenComo, onToggleComo, onAddComo, onEditOq, pedirRemover }) {
  const [modo, setModo] = useState(null)
  const lista = comos.filter(c => c.oq_id === oq.id)
  const pct = calcPct(lista)
  return (
    <div className={s.oq} style={{ '--i': i, '--p': pct / 100 }}>
      <span className={s.oqEst} aria-hidden="true" />
      {modo === 'editar' ? (
        <Escrever inicial={oq.texto} onOk={async t => { await onEditOq(oq.id, t); setModo(null) }} onCancel={() => setModo(null)} />
      ) : (
        <div className={s.oqCab}>
          <span className={s.kicker}>O que <em>· {pct}%</em></span>
          <h3>{oq.texto}</h3>
          {canEdit && <Acoes onEditar={() => setModo('editar')} onRemover={() => pedirRemover('oq', oq)} />}
        </div>
      )}
      <ul className={s.ramal}>
        {lista.map((c, j) => <Atividade key={c.id} c={c} j={j} onOpen={onOpenComo} onToggle={onToggleComo} />)}
        {!lista.length && modo !== 'nova' && <li className={s.livre}>Nenhuma atividade ainda</li>}
        {canEdit && (modo === 'nova'
          ? <li className={s.ramalEsc}><Escrever placeholder="O que precisa ser feito?" onOk={async t => { await onAddComo(oq.id, t) }} onCancel={() => setModo(null)} /></li>
          : <li><button type="button" className={s.add} onClick={() => setModo('nova')}><Icon name="mais" size={14} />Nova atividade</button></li>)}
      </ul>
    </div>
  )
}

function PorQue({ pq, oqs, comos, canEdit, i, ...h }) {
  const [modo, setModo] = useState(null)
  const meus = oqs.filter(o => o.pq_id === pq.id)
  const pct = calcPct(comos.filter(c => meus.some(o => o.id === c.oq_id)))
  return (
    <section className={s.pq} style={{ '--i': i, '--p': pct / 100 }}>
      <div className={s.pqTrilho} aria-hidden="true"><span className={s.pqTrecho}><i /></span><span className={s.pqEst} /></div>
      <div className={s.pqCorpo}>
        {modo === 'editar' ? (
          <Escrever grande inicial={pq.texto} onOk={async t => { await h.onEditPq(pq.id, t); setModo(null) }} onCancel={() => setModo(null)} />
        ) : (
          <div className={s.pqCab}>
            <span className={s.kicker}>Por que <em>· {pct}%</em></span>
            <h2>{pq.texto}</h2>
            {canEdit && <Acoes onEditar={() => setModo('editar')} onRemover={() => h.pedirRemover('pq', pq)} />}
          </div>
        )}
        <div className={s.oqs}>
          {meus.map((oq, k) => <OQue key={oq.id} oq={oq} comos={comos} canEdit={canEdit} i={k} {...h} />)}
          {canEdit && (modo === 'nova'
            ? <div className={s.oqNovo}><Escrever placeholder="O que vai ser entregue?" onOk={async t => { await h.onAddOq(pq.id, t); setModo(null) }} onCancel={() => setModo(null)} /></div>
            : <button type="button" className={`${s.add} ${s.addOq}`} onClick={() => setModo('nova')}><Icon name="mais" size={14} />Novo “o que”</button>)}
        </div>
      </div>
    </section>
  )
}

export function ProjetoDetalhePage({ projetoId, onBack }) {
  const { token, user, profile } = useAuth()
  const { usuarios } = useApp()
  const { toast, showToast } = useToast()

  const [projeto, setProjeto] = useState(null)
  const [pqs, setPqs] = useState([])
  const [oqs, setOqs] = useState([])
  const [comos, setComos] = useState([])
  const [metas, setMetas] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedComo, setSelectedComo] = useState(null)
  const [novoPq, setNovoPq] = useState(false)
  const [remover, setRemover] = useState(null)
  const [concluir, setConcluir] = useState(null)
  const [segurando, setSegurando] = useState(false)
  const [compartilhar, setCompartilhar] = useState(false)
  const timer = useRef(null)

  const load = useCallback(async () => {
    try {
      const [projetosData, pqsData, metasData] = await Promise.all([getProjetos(token), getPqs(projetoId, token), getMetas(projetoId, token)])
      setProjeto(projetosData.find(p => p.id === projetoId))
      setPqs(pqsData); setMetas(metasData)
      setOqs(pqsData.length ? await getOqs(pqsData.map(p => p.id), token) : [])
      setComos(await getComos(projetoId, token))
    } catch { showToast('Erro ao carregar projeto') } finally { setLoading(false) }
  }, [projetoId, token])
  useEffect(() => { load() }, [load])
  useEffect(() => () => clearTimeout(timer.current), [])

  async function toggleComo(id, atual) {
    const next = atual === 'concluido' ? 'pendente' : 'concluido'
    setComos(prev => prev.map(c => c.id === id ? { ...c, status: next } : c))
    try { await updateComo(id, { status: next }, token); await syncComoStatusToCalendar(id, next, token); showToast(next === 'concluido' ? 'Feito!' : 'Reaberta', next === 'concluido') }
    catch { setComos(prev => prev.map(c => c.id === id ? { ...c, status: atual } : c)); showToast('Erro ao atualizar') }
  }
  async function salvarComo(u) {
    try {
      await updateComo(selectedComo.id, u, token)
      await syncComoStatusToCalendar(selectedComo.id, u.status, token)
      if (u.responsavel_id && u.data_prazo && u.tipo_prazo === 'data') {
        await syncComoToCalendar({ grupo_id: profile.grupo_id, empresa_id: projeto?.empresa_id, projeto_id: projetoId, criado_por: user.id,
          responsavel_id: u.responsavel_id, texto: u.texto, data_prazo: u.data_prazo, como_id: selectedComo.id }, token)
      }
      showToast('Salvo!', true); await load()
    } catch (e) { showToast('Erro ao salvar'); throw e }
  }
  async function removerComo() {
    try { await deleteComoService(selectedComo.id, token); showToast('Removida', true); await load() } catch (e) { showToast('Erro ao remover'); throw e }
  }

  const h = {
    onOpenComo: id => setSelectedComo(comos.find(c => c.id === id)),
    onToggleComo: (id, atual) => {
      if (atual === 'concluido') return toggleComo(id, atual)
      setConcluir({ id, titulo: comos.find(c => c.id === id)?.texto || 'Atividade', semObs: true })
    },
    onAddComo: async (oqId, texto) => { await createComo({ oq_id: oqId, projeto_id: projetoId, grupo_id: profile.grupo_id, texto, status: 'pendente' }, token); await load() },
    onAddOq: async (pqId, texto) => { await createOq({ pq_id: pqId, projeto_id: projetoId, grupo_id: profile.grupo_id, texto }, token); await load() },
    onEditPq: async (id, t) => { await updatePq(id, t, token); await load() },
    onEditOq: async (id, t) => { await updateOq(id, t, token); await load() },
    pedirRemover: (tipo, item) => setRemover({ tipo, item }),
  }

  function segurar() { setSegurando(true); timer.current = setTimeout(confirmarRemover, SEGURAR_MS) }
  function soltar() { setSegurando(false); clearTimeout(timer.current) }
  async function confirmarRemover() {
    setSegurando(false)
    try {
      if (remover.tipo === 'pq') await deletePq(remover.item.id, token); else await deleteOq(remover.item.id, token)
      setRemover(null); showToast('Removido', true); await load()
    } catch { showToast('Erro ao remover') }
  }

  if (loading) return <main><Spinner /></main>
  if (!projeto) return <main><div className="empty">Projeto não encontrado.</div></main>

  const emp = projeto.empresas || null
  const pct = calcPct(comos)
  const feitas = comos.filter(c => c.status === 'concluido').length
  const atrasadas = countAtrasadas(comos)
  const canEdit = podeProjeto(profile, projeto)
  const dias = projeto.data_fim ? Math.round((lerData(projeto.data_fim) - lerData(todayStr())) / 864e5) : null

  return (
    <main className={s.pagina}>
      <button type="button" className={s.voltar} onClick={onBack}><Icon name="esq" size={16} />Projetos</button>

      <header className="topo-p">
        <h1 className="titulo-p"><b>{projeto.nome}</b><span>{[emp?.nome, projeto.status && projeto.status !== 'ativo' ? projeto.status : null].filter(Boolean).join(' · ') || 'projeto'}</span></h1>
        {canEdit && (
          <div className="acoes-p">
            {OZY && <button type="button" className="nova-link" onClick={() => setCompartilhar(true)}><Icon name="compartilhar" size={16} />Compartilhar</button>}
            <button type="button" className={s.nova} onClick={() => setNovoPq(true)}><Icon name="mais" size={16} />Novo “por que”</button>
          </div>
        )}
      </header>

      {/* resumo + trilho de progresso */}
      <div className={s.resumo}>
        <div className={s.num}><b>{pct}<small>%</small></b><span>concluído</span></div>
        <div className={s.num}><b>{feitas}<small>/{comos.length}</small></b><span>atividades feitas</span></div>
        <div className={`${s.num}${atrasadas ? ' ' + s.numAtraso : ''}`}><b>{atrasadas}</b><span>{atrasadas === 1 ? 'atrasada' : 'atrasadas'}</span></div>
        <div className={`${s.num}${dias !== null && dias < 0 ? ' ' + s.numAtraso : ''}`}>
          <b>{dias === null ? '—' : Math.abs(dias)}</b>
          <span>{dias === null ? 'sem prazo' : dias < 0 ? `dias de atraso · ${dia(projeto.data_fim)}` : dias === 0 ? 'vence hoje' : `dias até ${dia(projeto.data_fim)}`}</span>
        </div>
      </div>
      <div className={s.progresso} style={{ '--p': pct / 100 }} aria-label={`${pct}% concluído`}>
        <span className={s.progTrecho}><i /></span>
        <span className={s.progInicio} />
        <span className={s.progAgora} style={{ left: `${pct}%` }} />
        <span className={s.progFim}><Solar nome="cup-star-bold-duotone" size={20} /></span>
      </div>

      {metas.length > 0 && (
        <div className={s.metas}>
          {metas.map((m, i) => {
            const p = m.valor_meta > 0 ? Math.min(100, Math.round((m.valor_atual / m.valor_meta) * 100)) : 0
            return (
              <div key={m.id} className={s.meta} style={{ '--i': i, '--p': p / 100 }}>
                <span className={s.kicker}>Meta</span>
                <b>{m.nome}</b>
                <span className={s.metaVal}>{formatMetaValue(m.tipo, m.valor_atual)} <small>de {formatMetaValue(m.tipo, m.valor_meta)}</small></span>
                <span className={s.metaLinha}><i /></span>
              </div>
            )
          })}
        </div>
      )}

      <div className={s.estrutura}>
        {pqs.map((pq, i) => <PorQue key={pq.id} pq={pq} oqs={oqs} comos={comos} canEdit={canEdit} i={i} {...h} />)}
        {canEdit && novoPq && (
          <div className={s.pqNovo}>
            <span className={s.kicker}>Novo por que</span>
            <Escrever grande placeholder="Qual o objetivo? Ex.: Atrair mais clientes"
              onOk={async t => { await createPq({ projeto_id: projetoId, grupo_id: profile.grupo_id, texto: t }, token); await load(); setNovoPq(false) }}
              onCancel={() => setNovoPq(false)} />
          </div>
        )}
        {!pqs.length && !novoPq && (
          <div className={s.vazio}>
            <Solar nome="folder-with-files-bold-duotone" size={54} />
            <b>Este projeto ainda não tem objetivos</b>
            <span>Comece pelo “por que”: o motivo do projeto existir.</span>
          </div>
        )}
      </div>

      <ComoEditModal isOpen={!!selectedComo} onClose={() => setSelectedComo(null)} como={selectedComo} usuarios={usuarios}
        allComos={comos} onSave={salvarComo} onDelete={removerComo} />

      <Janela aberto={!!remover} onClose={() => { soltar(); setRemover(null) }} forma="perigo" travar={segurando}
        kicker={remover?.tipo === 'pq' ? 'Remover por que' : 'Remover o que'} titulo="Remover de vez?"
        acoes={[
          <button key="v" type="button" onClick={() => { soltar(); setRemover(null) }}>Manter</button>,
          <button key="r" type="button" className={`${base.segurar}${segurando ? ' ' + base.segurando : ''}`} style={{ '--ms': SEGURAR_MS + 'ms' }}
            onPointerDown={segurar} onPointerUp={soltar} onPointerLeave={soltar} onPointerCancel={soltar}
            onKeyDown={e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) segurar() }} onKeyUp={soltar}>
            <span className={base.segurarFill} /><span className={base.segurarTx}>{segurando ? 'Continue segurando…' : 'Segure para remover'}</span>
          </button>,
        ]}>
        {remover && <>
          <div className={base.alvo}><Solar nome="trash-bin-trash-bold-duotone" size={22} /><span>{remover.item.texto}</span></div>
          <p className={base.textoConf}>{remover.tipo === 'pq' ? 'Tudo o que está dentro dele (os “o que” e as atividades) sai junto.' : 'As atividades dentro dele saem junto.'}</p>
        </>}
      </Janela>

      <ConcluirJanela alvo={concluir} onClose={() => setConcluir(null)} onConfirmar={async () => {
        await updateComo(concluir.id, { status: 'concluido' }, token)
        await syncComoStatusToCalendar(concluir.id, 'concluido', token)
        setComos(prev => prev.map(c => c.id === concluir.id ? { ...c, status: 'concluido' } : c))
      }} />

      {OZY && <ProjetoCompartilhar projeto={compartilhar ? projeto : null} onClose={() => setCompartilhar(false)} />}

      <Toast {...toast} />
    </main>
  )
}
