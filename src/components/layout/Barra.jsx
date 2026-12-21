import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { useApp } from '../../context/AppContext'
import { canAdmin, canManage } from '../../utils/calcUtils'
import { initials } from '../../utils/stringUtils'
import { formatDateBR } from '../../utils/dateUtils'
import { Icon } from '../ui/Icon'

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
  const { profile, logout } = useAuth()
  const { empresas, selectedEmpresa, setSelectedEmpresa, notificacoes, refreshNotificacoes, marcarTodasLidas, excluirNotificacao, limparNotificacoes } = useApp()
  const [menu, setMenu] = useState(null)
  const fechar = () => setMenu(null)
  const refEmp = useFora(menu === 'emp', fechar)
  const refNot = useFora(menu === 'not', fechar)
  const refEu = useFora(menu === 'eu', fechar)
  const abas = ABAS.filter(a => a.todos || canManage(profile?.role))
  const empresa = empresas.find(e => e.id === selectedEmpresa)
  const naoLidas = (notificacoes || []).filter(n => !n.lida).length

  useEffect(() => { refreshNotificacoes?.() }, []) // eslint-disable-line

  return (
    <>
      <header className="barra">
        <div className="barra-in">
          <img className="barra-logo" src="/marca/planejador-logo.svg" alt="Planejador" />

          <nav className="segmentos" aria-label="Seções">
            {abas.map(a => (
              <button key={a.id} type="button" className={ativa === a.id ? 'on' : ''} onClick={() => onIr(a.id)} aria-current={ativa === a.id ? 'page' : undefined}>
                {a.rotulo}
                {a.id === 'atrasadas' && atrasadas > 0 && <span className="n">{atrasadas}</span>}
              </button>
            ))}
          </nav>

          <div className="barra-dir">
            <div className="pop" ref={refEmp}>
              <button type="button" className="texto-azul" onClick={() => setMenu(menu === 'emp' ? null : 'emp')} aria-expanded={menu === 'emp'}>
                {empresa ? empresa.nome : 'Todas as empresas'}<Icon name="baixo" size={14} />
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

            <div className="pop" ref={refNot}>
              <button type="button" className="icone-barra" onClick={() => setMenu(menu === 'not' ? null : 'not')} aria-label={`Notificações${naoLidas ? `, ${naoLidas} novas` : ''}`}>
                <Icon name="sino" size={20} />
                {naoLidas > 0 && <span className="aviso-n">{naoLidas}</span>}
              </button>
              {menu === 'not' && (
                <div className="vidro-menu largo">
                  <div className="vm-cab">
                    <b>Notificações</b>
                    <span className="vm-acoes">
                      {naoLidas > 0 && <button type="button" className="texto-azul" onClick={marcarTodasLidas}>Marcar lidas</button>}
                      {(notificacoes || []).length > 0 && <button type="button" className="texto-azul vm-limpar" onClick={limparNotificacoes}>Limpar tudo</button>}
                    </span>
                  </div>
                  {(notificacoes || []).length === 0 && <p className="vm-vazio">Nada por aqui.</p>}
                  {(notificacoes || []).map(n => (
                    <div key={n.id} className={`vm-notif${n.lida ? ' lida' : ''}`}>
                      <b>{n.titulo}</b><span>{n.mensagem}</span><small>{formatDateBR(n.created_at)}</small>
                      <button type="button" className="vm-excluir" onClick={() => excluirNotificacao(n.id)} aria-label={`Excluir notificação: ${n.titulo}`} title="Excluir">
                        <Icon name="fechar" size={15} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pop" ref={refEu}>
              <button type="button" className="eu" onClick={() => setMenu(menu === 'eu' ? null : 'eu')} aria-label="Sua conta">{initials(profile?.nome)}</button>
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
