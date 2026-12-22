import { useCallback, useEffect, useRef, useState } from 'react'
import { Icon } from '../components/ui/Icon'
import { Solar } from '../components/ui/Solar'
import { lerData } from '../components/planejador/TarefaModal'
import { calcPct, formatMetaValue } from '../utils/calcUtils'
import { dataCurta } from '../utils/prazoProjeto'
import s from './ProjetoDetalhePage.module.css'
import a from './AcompanharPage.module.css'

/*
  Página que o cliente abre pelo link do projeto (/acompanhar/CODIGO), sem conta.
  Só mostra o que o servidor manda, e ele manda só o que a equipe liberou.
*/
const ROTULO = { pendente: 'A fazer', em_andamento: 'Fazendo', concluido: 'Feito', atrasado: 'Atrasado' }
const SITUACAO = { ativo: 'Em andamento', pausado: 'Pausado', concluido: 'Concluído' }
const codigo = decodeURIComponent(location.pathname.split('/')[2] || '')
const CHAVE = 'acompanhar:' + codigo
const ler = () => { try { return sessionStorage.getItem(CHAVE) || '' } catch { return '' } }
const guardar = v => { try { v ? sessionStorage.setItem(CHAVE, v) : sessionStorage.removeItem(CHAVE) } catch { /* sem armazenamento */ } }

async function pedir(corpo) {
  try {
    const r = await fetch('/api/acompanhar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ c: codigo, passe: ler(), ...corpo }) })
    return { status: r.status, ...(await r.json().catch(() => ({}))) }
  } catch { return { status: 0 } }
}

function Senha({ de, onEntrar }) {
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const [indo, setIndo] = useState(false)
  async function enviar(e) {
    e.preventDefault()
    if (!senha) { setErro('Digite a senha que você recebeu.'); return }
    setIndo(true); setErro('')
    const r = await pedir({ senha, nova: true })
    setIndo(false)
    if (r.status === 200) return onEntrar(r)
    setErro(r.error || 'Sem conexão. Tente de novo.')
  }
  return (
    <main className={a.centro}>
      <form className={a.porta} onSubmit={enviar}>
        <span className={s.kicker}>{de || 'Projeto'}</span>
        <h1>Projeto<br /><span>protegido.</span></h1>
        <label htmlFor="senha-link">Senha do projeto</label>
        <input id="senha-link" type="password" autoFocus autoComplete="off" value={senha} onChange={e => { setSenha(e.target.value); setErro('') }} />
        <p role="alert">{erro}</p>
        <button type="submit" className="nova-link" disabled={indo}>{indo ? 'Abrindo' : 'Ver o projeto'}<Icon name="dir" size={16} /></button>
      </form>
    </main>
  )
}

export function AcompanharPage() {
  const [d, setD] = useState(null)
  const [tela, setTela] = useState('abrindo')
  const [de, setDe] = useState('')
  const [hora, setHora] = useState('')
  const vivo = useRef(true)

  const receber = useCallback(r => {
    if (!vivo.current) return
    if (r.status === 200) {
      if (r.passe) guardar(r.passe)
      setD(r); setTela('projeto')
      setHora(new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }))
      document.title = r.projeto.nome
    } else if (r.status === 401) { guardar(''); setDe(r.de || ''); setTela('senha') }
    else if (r.status === 404) setTela('fora')
    else setTela(t => t === 'projeto' ? t : 'erro') // sem internet: mantém o que já está na tela
  }, [])

  useEffect(() => {
    vivo.current = true
    const robots = document.createElement('meta')
    robots.name = 'robots'; robots.content = 'noindex, nofollow'
    document.head.append(robots)
    let daEquipe = false
    try { daEquipe = !!localStorage.getItem('sb_token') } catch { /* segue */ }
    pedir({ nova: !daEquipe }).then(receber)
    return () => { vivo.current = false; robots.remove() }
  }, [receber])
  // enquanto a página está à vista, acompanha as mudanças sozinha
  useEffect(() => {
    if (tela !== 'projeto') return
    const rever = () => { if (!document.hidden) pedir().then(receber) }
    const t = setInterval(rever, 60e3)
    document.addEventListener('visibilitychange', rever)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', rever) }
  }, [tela, receber])

  if (tela === 'abrindo') return <main className={a.centro}><div className="spinner" /></main>
  if (tela === 'senha') return <Senha de={de} onEntrar={receber} />
  if (tela !== 'projeto') return (
    <main className={a.centro}>
      <div className={a.porta}>
        <span className={s.kicker}>Projeto</span>
        <h1>{tela === 'fora' ? <>Link<br /><span>desligado.</span></> : <>Sem<br /><span>conexão.</span></>}</h1>
        <p className={a.nota}>{tela === 'fora' ? 'Este link não vale mais. Peça um novo para quem enviou.' : 'Não foi possível abrir agora. Confira a internet e tente de novo.'}</p>
        {tela === 'erro' && <button type="button" className="nova-link" onClick={() => { setTela('abrindo'); pedir({ nova: true }).then(receber) }}>Tentar de novo</button>}
      </div>
    </main>
  )

  const p = d.projeto
  const comos = d.pqs.flatMap(x => x.oqs.flatMap(o => o.comos))
  const pct = p.status === 'concluido' && !comos.length ? 100 : calcPct(comos)
  const feitas = comos.filter(c => c.status === 'concluido').length
  const fazendo = comos.filter(c => c.status === 'em_andamento').length
  const dias = p.data_fim ? Math.round((lerData(p.data_fim) - lerData(d.hoje)) / 864e5) : null
  const acabou = p.status === 'concluido' || (comos.length > 0 && pct === 100)
  const cor = /^#[0-9a-f]{6}$/i.test(p.cor || '') ? { '--brand': p.cor, '--brand-soft': p.cor + '1a', '--pulso': p.cor + '4d' } : {}

  return (
    <main className={`${s.pagina} ${a.pagina}`} style={cor}>
      <header className={a.topo}>
        <b>{d.de}</b>
        {d.para && <span>Preparado para {d.para}</span>}
      </header>

      <div className={a.titulo}>
        <span className={s.kicker}>{SITUACAO[p.status] || 'Em andamento'}{p.data_inicio && <em> · desde {dataCurta(p.data_inicio)}</em>}</span>
        <h1>{p.nome}</h1>
        {p.descricao && <p>{p.descricao}</p>}
      </div>

      <div className={s.resumo}>
        <div className={s.num}><b>{pct}<small>%</small></b><span>concluído</span></div>
        <div className={s.num}><b>{feitas}<small>/{comos.length}</small></b><span>atividades feitas</span></div>
        <div className={s.num}><b>{fazendo}</b><span>em andamento</span></div>
        <div className={s.num}>
          <b>{dias === null ? '—' : acabou || dias < 0 ? <span className={a.data}>{dataCurta(p.data_fim)}</span> : dias}</b>
          <span>{dias === null ? 'sem prazo definido' : acabou || dias < 0 ? 'prazo final' : dias === 0 ? 'o prazo é hoje' : `${dias === 1 ? 'dia' : 'dias'} até ${dataCurta(p.data_fim)}`}</span>
        </div>
      </div>
      <div className={s.progresso} style={{ '--p': pct / 100 }} role="img" aria-label={`${pct}% concluído`}>
        <span className={s.progTrecho}><i /></span>
        <span className={s.progInicio} />
        <span className={s.progAgora} style={{ left: `${pct}%` }} />
        <span className={s.progFim}><Solar nome="cup-star-bold-duotone" size={20} /></span>
      </div>

      {d.metas?.length > 0 && (
        <div className={s.metas}>
          {d.metas.map((m, i) => (
            <div key={i} className={s.meta} style={{ '--i': i, '--p': m.valor_meta > 0 ? Math.min(1, m.valor_atual / m.valor_meta) : 0 }}>
              <span className={s.kicker}>Meta</span>
              <b>{m.nome}</b>
              <span className={s.metaVal}>{formatMetaValue(m.tipo, m.valor_atual)} <small>de {formatMetaValue(m.tipo, m.valor_meta)}</small></span>
              <span className={s.metaLinha}><i /></span>
            </div>
          ))}
        </div>
      )}

      {d.pqs.length > 0 && (
        <div className={s.estrutura}>
          {d.pqs.map((pq, i) => {
            const pp = calcPct(pq.oqs.flatMap(o => o.comos))
            return (
              <section key={i} className={s.pq} style={{ '--i': i, '--p': pp / 100 }}>
                <div className={s.pqTrilho} aria-hidden="true"><span className={s.pqTrecho}><i /></span><span className={s.pqEst} /></div>
                <div className={s.pqCorpo}>
                  <div className={`${s.pqCab} ${a.cab}`}><span className={s.kicker}>Objetivo <em>· {pp}%</em></span><h2>{pq.texto}</h2></div>
                  <div className={s.oqs}>
                    {pq.oqs.map((oq, k) => (
                      <div key={k} className={s.oq} style={{ '--i': k }}>
                        <span className={s.oqEst} aria-hidden="true" />
                        <div className={`${s.oqCab} ${a.cab}`}><span className={s.kicker}>Entrega <em>· {calcPct(oq.comos)}%</em></span><h3>{oq.texto}</h3></div>
                        {oq.comos.length > 0 && (
                          <ul className={s.ramal}>
                            {oq.comos.map((c, j) => (
                              <li key={j} className={`${s.ativ} ${s['st_' + c.status] || ''} ${a.ativ}`} style={{ '--j': j }}>
                                <span className={s.caixa} aria-hidden="true"><Icon name="check" size={12} /></span>
                                <div className={s.ativCorpo}>
                                  <b>{c.texto}</b>
                                  <span className={s.ativMeta}>{c.quem && <span>{c.quem}</span>}{c.prazo && <span>{dataCurta(c.prazo)}</span>}</span>
                                  <em>{ROTULO[c.status] || 'A fazer'}</em>
                                </div>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            )
          })}
        </div>
      )}

      <footer className={a.pe}><span>Atualizado às {hora}</span><span>Planejador da Ozy</span></footer>
    </main>
  )
}
