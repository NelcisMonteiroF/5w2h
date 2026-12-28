import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { useApp } from '../../context/AppContext'
import { canAdmin, canManage } from '../../utils/calcUtils'
import { formatDateBR } from '../../utils/dateUtils'
import { Icon } from '../ui/Icon'
import { NotificacoesModal, telaDoAviso } from './NotificacoesModal'
import { renovarAparelho } from '../../services/aparelhoService'

export const ABAS = [
  { id: 'planejador', rotulo: 'Semana', icone: 'semana', todos: true },
  { id: 'projetos', rotulo: 'Projetos', icone: 'projetos', todos: true },
  { id: 'atrasadas', rotulo: 'Atrasadas', icone: 'atrasadas', todos: true },
  { id: 'equipe', rotulo: 'Equipe', icone: 'equipe' },
  { id: 'config', rotulo: 'Ajustes', icone: 'config' },
]
const PAPEL = { superadmin: 'Superadmin', admin: 'Administrador', gestor: 'Gestor', colaborador: 'Colaborador' }

function useFora(aberto, fechar) {
  const ref = useRef(null)
  useEffect(() => {
    if (!aberto) return
    const f = e => { if (ref.current && !ref.current.contains(e.target)) fechar() }
    const k = e => { if (e.key === 'Escape') fechar() }
    document.addEventListener('mousedown', f); document.addEventListener('keydown', k)
    return () => { document.removeEventListener('mousedown', f); document.removeEventListener('keydown', k) }
  }, [aberto, fechar])
  return ref
}

// Barra de cima em vidro fosco (desktop) + barra de abas embaixo (celular)
export function Barra({ ativa, onIr, onNovaEmpresa, atrasadas }) {
  const { token, profile, logout } = useAuth()
  const { empresas, selectedEmpresa, setSelectedEmpresa, notificacoes, refreshNotificacoes, marcarTodasLidas, marcarLida, excluirNotificacao, limparNotificacoes } = useApp()
  const [menu, setMenu] = useState(null)
  const fechar = () => setMenu(null)
  const refEmp = useFora(menu === 'emp', fechar)
  const refEu = useFora(menu === 'eu', fechar)
  const refNav = useFora(menu === 'nav', fechar)
  const abas = ABAS.filter(a => a.todos || canManage(profile?.role))
  const empresa = empresas.find(e => e.id === selectedEmpresa)
  const naoLidas = (notificacoes || []).filter(n => !n.lida).length
  const onIrRef = useRef(onIr)
  onIrRef.current = onIr

  useEffect(() => {
    const buscar = () => { if (!document.hidden) refreshNotificacoes?.()?.catch(() => {}) }
    buscar()
    if (!import.meta.env.VITE_OZY) return
    // o aviso nasce no servidor na hora: busca logo depois de cada mudança, ao voltar para a tela e a cada 20 s
    const depois = () => setTimeout(buscar, 500)
    const doAparelho = e => {
      const d = e.data || {}
      if (d.planejador === 'aviso') buscar()
      if (d.planejador === 'abrir') onIrRef.current(telaDoAviso(d))
    }
    const t = setInterval(buscar, 20000)
    document.addEventListener('visibilitychange', buscar)
    window.addEventListener('tarefas-mudaram', depois)
    navigator.serviceWorker?.addEventListener('message', doAparelho)
    return () => {
      clearInterval(t)
      document.removeEventListener('visibilitychange', buscar)
      window.removeEventListener('tarefas-mudaram', depois)
      navigator.serviceWorker?.removeEventListener('message', doAparelho)
    }
  }, [refreshNotificacoes])
  useEffect(() => { if (import.meta.env.VITE_OZY && token) renovarAparelho(token) }, [token])

  // aviso que chega com o sistema aberto aparece no alto da tela
  const vistos = useRef(null)
  const [chegou, setChegou] = useState(null)
  useEffect(() => {
    if (!notificacoes?.length && !vistos.current) return
    const chaveDe = n => n.id + n.created_at
    const novo = vistos.current && notificacoes.find(n => !n.lida && !vistos.current.has(chaveDe(n)))
    vistos.current = new Set([...(vistos.current || []), ...notificacoes.map(chaveDe)])
    if (novo) setChegou(novo)
  }, [notificacoes])
  useEffect(() => {
    if (!chegou) return
    const t = setTimeout(() => setChegou(null), 6000)
    return () => clearTimeout(t)
  }, [chegou])
  useEffect(() => {
    try { if (naoLidas) navigator.setAppBadge?.(naoLidas)?.catch(() => {}); else navigator.clearAppBadge?.()?.catch(() => {}) } catch { /* sem suporte */ }
  }, [naoLidas])
  function abrirAviso(n) {
    fechar(); setChegou(null)
    if (!n.lida) marcarLida(n.id)
    onIr(telaDoAviso(n))
  }

  return (
    <>
      <header className="barra">
        <div className="barra-in">
          <div className="barra-esq">
            <img className="barra-logo" src="/marca/planejador-logo.svg?v=3" alt="Planejador" />
            <div className="sanduiche" ref={refNav}>
              <button type="button" className="sand-bt" onClick={() => setMenu(menu === 'nav' ? null : 'nav')} aria-expanded={menu === 'nav'} aria-label={`Menu${atrasadas > 0 ? `, ${atrasadas} atrasadas` : ''}`}>
                <span className="sand-ic" aria-hidden="true"><i /><i /><i /></span>
                <b>{abas.find(a => a.id === ativa)?.rotulo || 'Menu'}</b>
              </button>
              {menu === 'nav' && (
                <nav className="sand-lista" aria-label="Seções">
                  {abas.map((a, i) => (
                    <button key={a.id} type="button" style={{ '--i': i }} className={ativa === a.id ? 'on' : ''} aria-current={ativa === a.id ? 'page' : undefined} onClick={() => { fechar(); onIr(a.id) }}>
                      <Icon name={a.icone} size={21} /><span>{a.rotulo}</span>
                      {a.id === 'atrasadas' && atrasadas > 0 && <em>{atrasadas}</em>}
                    </button>
                  ))}
                </nav>
              )}
            </div>
          </div>

          <div className="barra-dir">
            <div className="pop" ref={refEmp}>
              <button type="button" className={`texto-azul barra-emp${empresa ? ' on' : ''}`} onClick={() => setMenu(menu === 'emp' ? null : 'emp')} aria-expanded={menu === 'emp'} aria-label={`Empresa: ${empresa ? empresa.nome : 'todas'}`}>
                <span className="barra-emp-ic"><Icon name="empresa" size={21} /></span><span className="barra-emp-nome">{empresa ? empresa.nome : 'Todas as empresas'}</span><Icon name="baixo" size={14} />
              </button>
              {menu === 'emp' && (
                <div className="vidro-menu">
                  <button type="button" className={!selectedEmpresa ? 'on' : ''} onClick={() => { setSelectedEmpresa(null); fechar() }}>
                    <span className="v">{!selectedEmpresa && <Icon name="check" size={15} />}</span>Todas as empresas
                  </button>
                  {empresas.map(e => (
                    <button type="button" key={e.id} className={selectedEmpresa === e.id ? 'on' : ''} onClick={() => { setSelectedEmpresa(e.id); fechar() }}>
                      <span className="v">{selectedEmpresa === e.id && <Icon name="check" size={15} />}</span>{e.nome}
                    </button>
                  ))}
                  {canAdmin(profile?.role) && <>
                    <hr />
                    <button type="button" onClick={() => { fechar(); onNovaEmpresa() }}><span className="v"><Icon name="mais" size={15} /></span>Nova empresa</button>
                  </>}
                </div>
              )}
            </div>

            <div className="pop">
              <button type="button" className="icone-barra" onClick={() => setMenu(menu === 'not' ? null : 'not')} aria-label={`Notificações${naoLidas ? `, ${naoLidas} novas` : ''}`}>
                <Icon name="sino" size={20} />
                {naoLidas > 0 && <span className="aviso-n">{naoLidas}</span>}
              </button>
              <NotificacoesModal aberto={menu === 'not'} onClose={fechar} notificacoes={notificacoes}
                onAbrir={abrirAviso} token={token} onMarcarLidas={marcarTodasLidas} onExcluir={excluirNotificacao} onLimpar={limparNotificacoes} />
            </div>

            <div className="pop" ref={refEu}>
              <button type="button" className="eu" onClick={() => setMenu(menu === 'eu' ? null : 'eu')} aria-label="Sua conta"><Icon name="pessoa" size={21} /></button>
              {menu === 'eu' && (
                <div className="vidro-menu">
                  <div className="vm-cab col"><b>{profile?.nome}</b><span>{PAPEL[profile?.role] || profile?.role} · {profile?.grupos?.nome}</span></div>
                  <hr />
                  <button type="button" className="perigo" onClick={logout}><span className="v"><Icon name="sair" size={15} /></span>Sair</button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {chegou && menu !== 'not' && (
        <button type="button" className="aviso-topo" key={chegou.id} role="status" onClick={() => abrirAviso(chegou)}>
          <Icon name="sino" size={20} /><span><b>{chegou.titulo}</b>{chegou.mensagem}</span>
        </button>
      )}

      <nav className="abas-movel" aria-label="Seções">
        {abas.map(a => (
          <button key={a.id} type="button" className={ativa === a.id ? 'on' : ''} onClick={() => onIr(a.id)}>
            <span className="ic"><Icon name={a.icone} size={23} />{a.id === 'atrasadas' && atrasadas > 0 && <span className="n">{atrasadas}</span>}</span>
            {a.rotulo}
          </button>
        ))}
      </nav>
    </>
  )
}
