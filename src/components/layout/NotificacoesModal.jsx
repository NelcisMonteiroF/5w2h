import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from '../ui/Icon'
import { Solar } from '../ui/Solar'
import { onda } from '../ui/FundoVivo'
import { estadoAparelho, ligarAparelho, desligarAparelho, testarAvisos } from '../../services/aparelhoService'
import base from '../planejador/TarefaModal.module.css'
import s from './NotificacoesModal.module.css'

/*
  Notificações no centro da tela, no mesmo padrão das janelas de tarefa:
  a janela muda de forma (com avisos / vazia), cabeçalho e rodapé fixos,
  avisos agrupados por dia, saída animada ao excluir e ao limpar tudo,
  e um sino que balança quando não há nada.
*/
const TIPO = t => {
  const x = (t || '').toLowerCase()
  if (x.includes('atras')) return { icone: 'hourglass-bold-duotone', cls: s.tAtraso }
  if (x.includes('conclu') || x.includes('feita')) return { icone: 'verified-check-bold-duotone', cls: s.tFeito }
  return { icone: 'bell-bing-bold-duotone', cls: s.tGeral }
}
// tela que o aviso abre (os antigos não guardavam a tela)
export function telaDoAviso(n) {
  const aba = String(n.url || '').replace(/^\//, '')
  if (['planejador', 'projetos', 'atrasadas'].includes(aba)) return aba
  return /atras/i.test(n.titulo || '') ? 'atrasadas' : 'planejador'
}

// avisos neste aparelho: ligar, testar e desligar
function Aparelho({ token }) {
  const [estado, setEstado] = useState(estadoAparelho)
  const [ocupado, setOcupado] = useState(false)
  const [dica, setDica] = useState('')
  const fazer = f => async () => {
    setOcupado(true); setDica('')
    try { await f() } catch (e) { setDica(e.message || 'Não foi possível agora.') } finally { setEstado(estadoAparelho()); setOcupado(false) }
  }
  const testar = fazer(async () => { await testarAvisos(token); setDica('Enviado. Chega em alguns segundos.') })
  const texto = {
    app: 'Os avisos chegam pelo app Ozy',
    iphone: 'No iPhone, adicione o Planejador à tela de início para receber avisos',
    semSuporte: 'Este navegador não mostra avisos',
    bloqueado: 'Avisos bloqueados. Libere nas permissões do navegador',
    ligado: 'Este aparelho recebe avisos',
    desligado: 'Receber avisos neste aparelho',
  }[estado]
  return (
    <div className={s.aparelho}>
      <span role="status">{dica || texto}</span>
      {estado === 'desligado' && <button type="button" disabled={ocupado} onClick={fazer(() => ligarAparelho(token))}>{ocupado ? 'Ativando…' : 'Ativar'}</button>}
      {(estado === 'ligado' || estado === 'app') && <button type="button" disabled={ocupado} onClick={testar}>Testar</button>}
      {estado === 'ligado' && <button type="button" disabled={ocupado} onClick={fazer(() => desligarAparelho(token, true))}>Desligar</button>}
    </div>
  )
}
function quando(iso) {
  const d = new Date(iso), agora = new Date()
  const min = Math.round((agora - d) / 60000)
  if (min < 1) return 'agora'
  if (min < 60) return `há ${min} min`
  const h = Math.round(min / 60)
  if (h < 24 && d.getDate() === agora.getDate()) return `há ${h} h`
  return d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '')
}
function grupo(iso) {
  const d = new Date(iso); d.setHours(0, 0, 0, 0)
  const h = new Date(); h.setHours(0, 0, 0, 0)
  const dias = Math.round((h - d) / 86400000)
  return dias <= 0 ? 'Hoje' : dias === 1 ? 'Ontem' : 'Antes'
}

export function NotificacoesModal({ aberto, onClose, notificacoes, token, onAbrir, onMarcarLidas, onExcluir, onLimpar }) {
  const lista = notificacoes || []
  const naoLidas = lista.filter(n => !n.lida).length
  const [saindo, setSaindo] = useState({})
  const [limpando, setLimpando] = useState(false)
  const [toque, setToque] = useState(0)
  const miolo = useRef(null)
  const [altura, setAltura] = useState(0)

  useEffect(() => {
    if (!aberto || !miolo.current) return
    const ro = new ResizeObserver(() => setAltura(miolo.current?.offsetHeight || 0))
    ro.observe(miolo.current)
    return () => ro.disconnect()
  }, [aberto])
  useEffect(() => {
    if (!aberto) return
    setSaindo({}); setLimpando(false)
    const esc = e => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', esc)
    return () => document.removeEventListener('keydown', esc)
  }, [aberto, onClose])

  if (!aberto) return null

  const vazia = lista.length === 0
  const pergunta = vazia ? 'Tudo em dia' : naoLidas ? `${naoLidas} ${naoLidas === 1 ? 'novidade' : 'novidades'} para você` : 'Tudo lido por aqui'

  function excluir(id) {
    setSaindo(x => ({ ...x, [id]: true }))
    onda({ cor: 'vermelho', forca: .6, largura: 40, vel: 1 })
    setTimeout(() => onExcluir(id), 420)
  }
  function limpar() {
    setLimpando(true)
    onda({ cor: 'azul', forca: 1, largura: 70, vel: 1.2 })
    setTimeout(onLimpar, 320 + lista.length * 60)
  }
  function lerTudo() {
    onMarcarLidas()
    onda({ cor: 'azul', forca: .9, largura: 60, vel: 1.1 })
  }
  function balancar() { setToque(t => t + 1); onda({ cor: 'ouro', forca: .9, largura: 50, vel: 1 }) }

  const grupos = []
  lista.forEach(n => { const g = grupo(n.created_at); let x = grupos.find(y => y.g === g); if (!x) grupos.push(x = { g, itens: [] }); x.itens.push(n) })
  let ordem = 0

  return createPortal(
    <div className={base.cena} onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className={base.conjunto} data-forma={vazia ? 'avisosVazio' : 'avisos'}>
        <span className={base.placa} aria-hidden="true" />
        <div className={base.casca} style={{ height: altura || undefined }} role="dialog" aria-modal="true" aria-label="Notificações">
          <div ref={miolo} className={base.miolo}>
            <div className={base.topo}>
              <span className={s.kicker}><Icon name="sino" size={15} />Notificações{naoLidas > 0 && <em key={naoLidas}>{naoLidas}</em>}</span>
              <button type="button" className={base.fechar} onClick={onClose} aria-label="Fechar"><Icon name="fechar" size={18} /></button>
            </div>
            <h2 className={base.pergunta} key={pergunta}>
              {pergunta.split(' ').map((w, i) => <span key={i} className={base.palavra}><span style={{ '--i': i }}>{w}</span></span>)}
            </h2>

            <div className={`${base.palco} ${s.palco}`}>
              {vazia ? (
                <div className={s.vazio}>
                  <button type="button" className={s.sino} onClick={balancar} key={toque} aria-label="Nenhuma notificação">
                    <Solar nome="bell-off-bold-duotone" size={84} />
                  </button>
                  <b>Nenhuma notificação</b>
                  <span>{import.meta.env.VITE_OZY ? 'Avisamos das tarefas do dia, das atrasadas e do que a equipe fizer.' : 'Quando uma tarefa atrasar ou alguém concluir algo, avisamos aqui.'}</span>
                </div>
              ) : grupos.map(gr => (
                <section key={gr.g} className={s.grupo}>
                  <h3>{gr.g}</h3>
                  <ul>
                    {gr.itens.map(n => {
                      const t = TIPO(n.titulo)
                      const i = ordem++
                      const sai = saindo[n.id] || limpando
                      return (
                        <li key={n.id} className={`${s.item}${n.lida ? ' ' + s.lida : ''}${sai ? ' ' + s.sai : ''}`} style={{ '--i': i }}>
                          <div className={s.linha}>
                            <span className={`${s.ic} ${t.cls}`}><Solar nome={t.icone} size={22} /></span>
                            <button type="button" className={s.tx} onClick={() => onAbrir(n)}>
                              <b>{n.titulo}</b>
                              <span>{n.mensagem}</span>
                            </button>
                            <small>{quando(n.created_at)}</small>
                            <button type="button" className={s.excluir} onClick={() => excluir(n.id)} aria-label={`Excluir: ${n.titulo}`}><Icon name="fechar" size={14} /></button>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                </section>
              ))}
            </div>

            {import.meta.env.VITE_OZY && <Aparelho token={token} />}
            <div className={base.acoes} style={vazia ? { gridTemplateColumns: '1fr' } : undefined}>
              {vazia ? (
                <button type="button" onClick={onClose}>Fechar</button>
              ) : <>
                <button type="button" onClick={limpar} disabled={limpando}>Limpar tudo</button>
                <button type="button" className={base.principal} onClick={naoLidas ? lerTudo : onClose}>{naoLidas ? 'Marcar como lidas' : 'Fechar'}</button>
              </>}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}
