import { useEffect, useRef, useState } from 'react'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../hooks/useToast'
import { Toast } from '../components/ui/Toast'
import { Icon } from '../components/ui/Icon'
import { Solar } from '../components/ui/Solar'
import { createTipo, deleteTipo, updateTipo } from '../services/tipoService'
import { createEmpresa, updateEmpresa, deactivateEmpresa } from '../services/empresaService'
import { canAdmin } from '../utils/calcUtils'
import { COLORS, initials } from '../utils/stringUtils'
import s from './ConfigPage.module.css'

/*
  Ajustes: tudo resolvido na própria página, sem janelas.
  Cada lista cria, renomeia, troca a cor e remove na linha, com animação.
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

function Linha({ item, marca, podeEditar, onSalvar, onRemover, aviso, nova }) {
  const [modo, setModo] = useState('ver') // ver | editar | remover | saindo
  const [nome, setNome] = useState(item.nome)
  const [cor, setCor] = useState(item.cor || COLORS[0])
  const [ocupado, setOcupado] = useState(false)
  const campo = useRef(null)

  useEffect(() => { if (modo === 'editar') setTimeout(() => campo.current?.select(), 60) }, [modo])

  async function salvar() {
    if (!nome.trim()) return
    setOcupado(true)
    try { await onSalvar(item.id, { nome: nome.trim(), cor }); setModo('ver') } finally { setOcupado(false) }
  }
  async function remover() {
    setModo('saindo')
    setTimeout(async () => { try { await onRemover(item.id) } catch { setModo('ver') } }, 380)
  }

  return (
    <li className={`${s.linha} ${s['m_' + modo]}${nova ? ' ' + s.nova : ''}`}>
      <div className={s.dentro}>
        {modo === 'editar' ? (
          <div className={s.editar}>
            <div className={s.editarTopo}>
              <span className={s.marca} style={{ '--c': cor }}>{marca(nome || item.nome)}</span>
              <input ref={campo} value={nome} onChange={e => setNome(e.target.value)} maxLength={60} aria-label="Nome"
                onKeyDown={e => { if (e.key === 'Enter') salvar(); if (e.key === 'Escape') { setNome(item.nome); setCor(item.cor); setModo('ver') } }} />
            </div>
            <Cores valor={cor} onChange={setCor} />
            <div className={s.botoes}>
              <button type="button" onClick={() => { setNome(item.nome); setCor(item.cor); setModo('ver') }}>Cancelar</button>
              <button type="button" className={s.ok} onClick={salvar} disabled={ocupado}>{ocupado ? 'Salvando…' : 'Salvar'}</button>
            </div>
          </div>
        ) : modo === 'remover' || modo === 'saindo' ? (
          <div className={s.confirmar}>
            <Solar nome="trash-bin-trash-bold-duotone" size={20} />
            <span>Remover <b>{item.nome}</b>?{aviso && <small>{aviso}</small>}</span>
            <div className={s.botoes}>
              <button type="button" onClick={() => setModo('ver')}>Manter</button>
              <button type="button" className={s.perigo} onClick={remover}>Remover</button>
            </div>
          </div>
        ) : (
          <div className={s.ver}>
            <span className={s.marca} style={{ '--c': item.cor || COLORS[0] }}>{marca(item.nome)}</span>
            <b className={s.nome} onDoubleClick={() => podeEditar && setModo('editar')}>{item.nome}</b>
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

function Nova({ placeholder, corInicial, marca, onCriar }) {
  const [nome, setNome] = useState('')
  const [cor, setCor] = useState(corInicial)
  const [aberta, setAberta] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  useEffect(() => { setCor(corInicial) }, [corInicial])

  async function criar() {
    if (!nome.trim()) return
    setOcupado(true)
    try { await onCriar({ nome: nome.trim(), cor }); setNome(''); setAberta(false) } finally { setOcupado(false) }
  }
  return (
    <div className={`${s.novo}${aberta || nome ? ' ' + s.novoOn : ''}`}>
      <div className={s.novoTopo}>
        <span className={s.marca} style={{ '--c': nome ? cor : 'transparent' }}>{nome ? marca(nome) : <Icon name="mais" size={16} />}</span>
        <input value={nome} onChange={e => setNome(e.target.value)} onFocus={() => setAberta(true)} placeholder={placeholder} maxLength={60}
          onKeyDown={e => { if (e.key === 'Enter') criar(); if (e.key === 'Escape') { setNome(''); setAberta(false); e.currentTarget.blur() } }} />
        {nome && <button type="button" className={s.criar} onClick={criar} disabled={ocupado}>{ocupado ? '…' : 'Adicionar'}</button>}
      </div>
      <div className={s.novoCores}><div><Cores valor={cor} onChange={setCor} /></div></div>
    </div>
  )
}

function Bloco({ icone, titulo, apoio, itens, marca, podeEditar, podeCriar, placeholder, onCriar, onSalvar, onRemover, aviso, vazio, ordem }) {
  const [novos, setNovos] = useState({})
  const antes = useRef(new Set(itens.map(i => i.id)))
  useEffect(() => {
    const n = {}; itens.forEach(i => { if (!antes.current.has(i.id)) n[i.id] = true })
    antes.current = new Set(itens.map(i => i.id))
    if (Object.keys(n).length) { setNovos(n); setTimeout(() => setNovos({}), 1400) }
  }, [itens])
  const proxCor = COLORS[itens.length % COLORS.length]

  return (
    <section className={s.bloco} style={{ '--o': ordem }}>
      <header className={s.cab}>
        <span className={s.cabIc}><Solar nome={icone} size={26} /></span>
        <h2>{titulo}</h2>
        <em key={itens.length}>{itens.length}</em>
        <p>{apoio}</p>
      </header>
      <ul className={s.lista}>
        {itens.map(i => <Linha key={i.id} item={i} marca={marca} podeEditar={podeEditar} onSalvar={onSalvar} onRemover={onRemover} aviso={aviso} nova={novos[i.id]} />)}
        {!itens.length && <li className={s.vazio}>{vazio}</li>}
      </ul>
      {podeCriar && <Nova placeholder={placeholder} corInicial={proxCor} marca={marca} onCriar={onCriar} />}
    </section>
  )
}

export function ConfigPage() {
  const { tipos, refreshTipos, empresas, refreshEmpresas } = useApp()
  const { token, profile } = useAuth()
  const { toast, showToast } = useToast()
  const isAdmin = canAdmin(profile?.role)

  const falha = e => { showToast(e?.message || 'Não foi possível salvar', false); throw e }

  return (
    <main className={s.pagina}>
      <header className="topo-p">
        <h1 className="titulo-p"><b>Ajustes</b><span>do grupo</span></h1>
      </header>

      <div className={s.grade}>
        <Bloco ordem={0} icone="tag-bold-duotone" titulo="Tipos de atividade" apoio="Classificam as tarefas: reunião, visita, ligação…"
          itens={tipos} marca={() => ''} podeEditar podeCriar placeholder="Novo tipo, por exemplo Visita"
          vazio="Nenhum tipo ainda. Crie o primeiro aqui embaixo."
          onCriar={async b => { try { await createTipo({ grupo_id: profile.grupo_id, ...b }, token); await refreshTipos(); showToast('Tipo criado', true) } catch (e) { falha(e) } }}
          onSalvar={async (id, b) => { try { await updateTipo(id, b, token); await refreshTipos(); showToast('Tipo atualizado', true) } catch (e) { falha(e) } }}
          onRemover={async id => { try { await deleteTipo(id, token); await refreshTipos(); showToast('Tipo removido', true) } catch (e) { falha(e) } }}
          aviso="As tarefas que já usam este tipo continuam como estão." />

        <Bloco ordem={1} icone="buildings-2-bold-duotone" titulo="Empresas" apoio={isAdmin ? 'Onde as tarefas e os projetos acontecem.' : 'Só administradores alteram as empresas.'}
          itens={empresas} marca={n => initials(n)} podeEditar={isAdmin} podeCriar={isAdmin} placeholder="Nova empresa, por exemplo Filial Norte"
          vazio="Nenhuma empresa cadastrada."
          onCriar={async b => { try { await createEmpresa({ grupo_id: profile.grupo_id, ...b }, token); await refreshEmpresas(); showToast('Empresa criada', true) } catch (e) { falha(e) } }}
          onSalvar={async (id, b) => { try { await updateEmpresa(id, b, token); await refreshEmpresas(); showToast('Empresa atualizada', true) } catch (e) { falha(e) } }}
          onRemover={async id => { try { await deactivateEmpresa(id, token); await refreshEmpresas(); showToast('Empresa removida', true) } catch (e) { falha(e) } }}
          aviso="Tarefas e projetos dela continuam existindo; ela só some das listas." />
      </div>

      <Toast {...toast} />
    </main>
  )
}
