import { useEffect, useRef, useState } from 'react'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../hooks/useToast'
import { Toast } from '../components/ui/Toast'
import { Icon } from '../components/ui/Icon'
import { Solar } from '../components/ui/Solar'
import { sbFetch } from '../services/supabase'
import { createTipo, deleteTipo, updateTipo } from '../services/tipoService'
import { createEmpresa, updateEmpresa, deactivateEmpresa } from '../services/empresaService'
import { canAdmin } from '../utils/calcUtils'
import { COLORS, initials } from '../utils/stringUtils'
import s from './ConfigPage.module.css'

/*
  Ajustes — painel de controle: seções à esquerda, editor à direita.
  Cada item mostra quanto é usado; criar, renomear, trocar cor e remover acontecem no próprio item.
*/

function Cores({ valor, onChange }) {
  return (
    <div className={s.cores} role="radiogroup" aria-label="Cor">
      {COLORS.map((c, i) => (
        <button key={c} type="button" role="radio" aria-checked={valor === c} aria-label={`Cor ${i + 1}`}
          className={valor === c ? s.corOn : ''} style={{ '--c': c, '--i': i }} onClick={() => onChange(c)}>
          <Icon name="check" size={12} />
        </button>
      ))}
    </div>
  )
}

function Rotulo({ tipo, cor, nome, mono }) {
  if (tipo === 'empresa') return <span className={s.mono} style={{ '--c': cor }}>{initials(nome) || '·'}</span>
  return <span className={s.chip} style={{ '--c': cor }}>{nome || 'Novo tipo'}</span>
}

function Item({ item, tipo, uso, maxUso, podeEditar, onSalvar, onRemover, onCancelarNovo, aviso, ordem, onFoco }) {
  const novo = !item.id
  const [modo, setModo] = useState(novo ? 'editar' : 'ver')
  const [nome, setNome] = useState(item.nome || '')
  const [cor, setCor] = useState(item.cor || COLORS[0])
  const [ocupado, setOcupado] = useState(false)
  const campo = useRef(null)

  useEffect(() => { if (modo === 'editar') setTimeout(() => campo.current?.focus(), 80) }, [modo])

  function cancelar() { if (novo) onCancelarNovo(); else { setNome(item.nome); setCor(item.cor); setModo('ver') } }
  async function salvar() {
    if (!nome.trim()) { campo.current?.focus(); return }
    setOcupado(true)
    try { await onSalvar(item.id, { nome: nome.trim(), cor }); if (!novo) setModo('ver') } catch { /* toast já avisou */ } finally { setOcupado(false) }
  }
  function remover() {
    setModo('saindo')
    setTimeout(async () => { try { await onRemover(item.id) } catch { setModo('ver') } }, 420)
  }

  const pct = maxUso ? Math.max(4, Math.round((uso.n / maxUso) * 100)) : 0

  return (
    <li className={`${s.item} ${s['m_' + modo]}`} style={{ '--o': ordem }} onMouseEnter={() => onFoco?.(item)}>
      <div className={s.dentro}>
        {modo === 'editar' ? (
          <div className={s.editar}>
            <div className={s.editarTopo}>
              <Rotulo tipo={tipo} cor={cor} nome={nome} />
              <input ref={campo} value={nome} onChange={e => setNome(e.target.value)} maxLength={60} aria-label="Nome"
                placeholder={tipo === 'empresa' ? 'Nome da empresa' : 'Nome do tipo'}
                onKeyDown={e => { if (e.key === 'Enter') salvar(); if (e.key === 'Escape') cancelar() }} />
            </div>
            <Cores valor={cor} onChange={setCor} />
            <div className={s.botoes}>
              <button type="button" onClick={cancelar}>Cancelar</button>
              <button type="button" className={s.salvar} onClick={salvar} disabled={ocupado}>{ocupado ? 'Salvando…' : novo ? 'Criar' : 'Salvar'}</button>
            </div>
          </div>
        ) : modo === 'remover' || modo === 'saindo' ? (
          <div className={s.confirmar}>
            <Solar nome="trash-bin-trash-bold-duotone" size={22} />
            <span><b>Remover {item.nome}?</b><small>{aviso}</small></span>
            <div className={s.botoes}>
              <button type="button" onClick={() => setModo('ver')}>Manter</button>
              <button type="button" className={s.perigo} onClick={remover}>Remover</button>
            </div>
          </div>
        ) : (
          <div className={s.ver}>
            <Rotulo tipo={tipo} cor={item.cor || COLORS[0]} nome={item.nome} />
            <div className={s.uso}>
              {tipo === 'empresa' && <b className={s.nomeEmp}>{item.nome}</b>}
              <span>{uso.txt}</span>
              <div className={s.barra}><i style={{ width: pct + '%', background: item.cor || COLORS[0] }} /></div>
            </div>
            {podeEditar && (
              <span className={s.acoes}>
                <button type="button" onClick={() => setModo('editar')} aria-label={`Editar ${item.nome}`}><Solar nome="pen-2-bold-duotone" size={18} /></button>
                <button type="button" className={s.lixo} onClick={() => setModo('remover')} aria-label={`Remover ${item.nome}`}><Solar nome="trash-bin-trash-bold-duotone" size={18} /></button>
              </span>
            )}
          </div>
        )}
      </div>
    </li>
  )
}

export function ConfigPage() {
  const { tipos, refreshTipos, empresas, refreshEmpresas } = useApp()
  const { token, profile } = useAuth()
  const { toast, showToast } = useToast()
  const isAdmin = canAdmin(profile?.role)

  const [secao, setSecao] = useState('tipos')
  const [rascunho, setRascunho] = useState(null)
  const [contagem, setContagem] = useState({ tipo: {}, empTarefas: {}, empProjetos: {} })
  const [foco, setFoco] = useState(null)

  // quanto cada tipo e cada empresa é usado (tarefas ativas e projetos)
  useEffect(() => {
    let vivo = true
    Promise.all([
      sbFetch('/rest/v1/tarefas_template?select=tipo_atividade_id,empresa_id&ativo=eq.true', {}, token).catch(() => []),
      sbFetch('/rest/v1/projetos?select=empresa_id', {}, token).catch(() => []),
    ]).then(([tarefas, projetos]) => {
      if (!vivo) return
      const tipo = {}, empTarefas = {}, empProjetos = {}
      ;(Array.isArray(tarefas) ? tarefas : []).forEach(t => {
        if (t.tipo_atividade_id) tipo[t.tipo_atividade_id] = (tipo[t.tipo_atividade_id] || 0) + 1
        if (t.empresa_id) empTarefas[t.empresa_id] = (empTarefas[t.empresa_id] || 0) + 1
      })
      ;(Array.isArray(projetos) ? projetos : []).forEach(p => { if (p.empresa_id) empProjetos[p.empresa_id] = (empProjetos[p.empresa_id] || 0) + 1 })
      setContagem({ tipo, empTarefas, empProjetos })
    })
    return () => { vivo = false }
  }, [token, tipos.length, empresas.length])

  useEffect(() => { setRascunho(null); setFoco(null) }, [secao])

  const falha = e => { showToast(e?.message || 'Não foi possível salvar', false); throw e }
  const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`

  const SECOES = [
    { id: 'tipos', rotulo: 'Tipos de atividade', icone: 'tag-bold-duotone', n: tipos.length },
    { id: 'empresas', rotulo: 'Empresas', icone: 'buildings-2-bold-duotone', n: empresas.length },
  ]
  const ehTipos = secao === 'tipos'
  const lista = ehTipos ? tipos : empresas
  const podeEditar = ehTipos || isAdmin
  const usoDe = it => ehTipos
    ? { n: contagem.tipo[it.id] || 0, txt: plural(contagem.tipo[it.id] || 0, 'tarefa', 'tarefas') }
    : { n: contagem.empTarefas[it.id] || 0, txt: `${plural(contagem.empProjetos[it.id] || 0, 'projeto', 'projetos')} · ${plural(contagem.empTarefas[it.id] || 0, 'tarefa', 'tarefas')}` }
  const maxUso = Math.max(1, ...lista.map(it => usoDe(it).n))

  async function salvar(id, b) {
    try {
      if (ehTipos) {
        if (id) await updateTipo(id, b, token); else await createTipo({ grupo_id: profile.grupo_id, ...b }, token)
        await refreshTipos()
      } else {
        if (id) await updateEmpresa(id, b, token); else await createEmpresa({ grupo_id: profile.grupo_id, ...b }, token)
        await refreshEmpresas()
      }
      if (!id) setRascunho(null)
      showToast(id ? 'Alteração salva' : ehTipos ? 'Tipo criado' : 'Empresa criada', true)
    } catch (e) { falha(e) }
  }
  async function remover(id) {
    try {
      if (ehTipos) { await deleteTipo(id, token); await refreshTipos() } else { await deactivateEmpresa(id, token); await refreshEmpresas() }
      showToast(ehTipos ? 'Tipo removido' : 'Empresa removida', true)
    } catch (e) { falha(e) }
  }

  const exemplo = foco && ehTipos ? foco : tipos[0]

  return (
    <main className={s.pagina}>
      <div className={s.painel}>
        <nav className={s.lado} aria-label="Seções dos ajustes">
          <h1>Ajustes</h1>
          {SECOES.map(x => (
            <button key={x.id} type="button" className={secao === x.id ? s.secOn : ''} onClick={() => setSecao(x.id)} aria-current={secao === x.id ? 'page' : undefined}>
              <Solar nome={x.icone} size={22} /><span>{x.rotulo}</span><small>{x.n}</small>
            </button>
          ))}
        </nav>

        <section className={s.principal} key={secao}>
          <header className={s.topo}>
            <h2>{ehTipos ? 'Tipos de atividade' : 'Empresas'}</h2>
            <p>{ehTipos ? 'Classificam as tarefas' : isAdmin ? 'Onde tarefas e projetos acontecem' : 'Só administradores alteram'}</p>
            {podeEditar && (
              <button type="button" className={s.novo} onClick={() => setRascunho({ cor: COLORS[lista.length % COLORS.length] })} disabled={!!rascunho}>
                <Icon name="mais" size={16} />{ehTipos ? 'Novo tipo' : 'Nova empresa'}
              </button>
            )}
          </header>

          <ul className={s.grade}>
            {rascunho && <Item key="novo" item={rascunho} tipo={ehTipos ? 'tipo' : 'empresa'} uso={{ n: 0, txt: '' }} maxUso={1} podeEditar ordem={0}
              onSalvar={salvar} onRemover={() => {}} onCancelarNovo={() => setRascunho(null)} />}
            {lista.map((it, i) => (
              <Item key={it.id} item={it} tipo={ehTipos ? 'tipo' : 'empresa'} uso={usoDe(it)} maxUso={maxUso} podeEditar={podeEditar} ordem={i + 1}
                onSalvar={salvar} onRemover={remover} onFoco={setFoco}
                aviso={ehTipos ? 'As tarefas que já usam este tipo continuam como estão.' : 'Tarefas e projetos dela continuam; ela só some das listas.'} />
            ))}
          </ul>
          {!lista.length && !rascunho && (
            <div className={s.vazio}>
              <Solar nome={ehTipos ? 'tag-bold-duotone' : 'buildings-2-bold-duotone'} size={54} />
              <b>{ehTipos ? 'Nenhum tipo ainda' : 'Nenhuma empresa ainda'}</b>
              <span>Clique em “{ehTipos ? 'Novo tipo' : 'Nova empresa'}” para criar o primeiro.</span>
            </div>
          )}

          {ehTipos && exemplo && (
            <div className={s.previa}>
              <small>Prévia numa tarefa</small>
              <div className={s.tarefa} key={exemplo.id}>
                <span className={s.caixa} />
                <b>Reunião com a empreiteira</b>
                <span className={s.chip} style={{ '--c': exemplo.cor || COLORS[0] }}>{exemplo.nome}</span>
              </div>
            </div>
          )}
        </section>
      </div>
      <Toast {...toast} />
    </main>
  )
}
