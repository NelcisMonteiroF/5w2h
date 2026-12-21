import { useState, useEffect, useMemo, useRef } from 'react'
import { Modal, ModalActions } from '../ui/Modal'
import { Button } from '../ui/Button'
import { ListaSuspensa } from '../ui/ListaSuspensa'
import { Icon } from '../ui/Icon'
import { useApp } from '../../context/AppContext'
import { useAuth } from '../../context/AuthContext'
import { canManage } from '../../utils/calcUtils'
import { createTipo } from '../../services/tipoService'
import styles from './TarefaModal.module.css'

/* ---------- datas (sempre no fuso local, formato AAAA-MM-DD) ---------- */
const lerData = s => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d) }
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const somar = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x }
const segunda = d => somar(d, -((d.getDay() + 6) % 7))
const hojeIso = () => iso(new Date())
const curta = s => lerData(s).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' }).replace(/\./g, '')
const DIAS = [{ n: 1, c: 'Seg' }, { n: 2, c: 'Ter' }, { n: 3, c: 'Qua' }, { n: 4, c: 'Qui' }, { n: 5, c: 'Sex' }]
const NOME_DIA = { 1: 'segunda', 2: 'terça', 3: 'quarta', 4: 'quinta', 5: 'sexta' }
const LIMITE = 200

const MODOS = [
  { id: 'uma', rotulo: 'Uma vez', dica: 'num dia só' },
  { id: 'dias', rotulo: 'Alguns dias', dica: 'escolha na semana' },
  { id: 'periodo', rotulo: 'Período', dica: 'de uma data a outra' },
  { id: 'repetir', rotulo: 'Repetir', dica: 'dia útil, semana, mês' },
]

export function TarefaModal({ isOpen, onClose, dateStr, projetos, onSave }) {
  const { empresas, usuarios, tipos, refreshTipos, selectedEmpresa } = useApp()
  const { user, profile, token } = useAuth()
  const gestor = canManage(profile?.role)
  const tituloRef = useRef(null)

  const [titulo, setTitulo] = useState('')
  const [detalhes, setDetalhes] = useState('')
  const [modo, setModo] = useState('uma')
  const [data, setData] = useState('')
  const [diasSel, setDiasSel] = useState({})
  const [ini, setIni] = useState('')
  const [fim, setFim] = useState('')
  const [soUteis, setSoUteis] = useState(true)
  const [freq, setFreq] = useState('semanal')
  const [diasRep, setDiasRep] = useState({})
  const [pessoas, setPessoas] = useState({})
  const [empresaId, setEmpresaId] = useState('')
  const [projetoId, setProjetoId] = useState('')
  const [tipoId, setTipoId] = useState('')
  const [novoTipo, setNovoTipo] = useState(null)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')

  useEffect(() => {
    if (!isOpen) return
    const base = dateStr || hojeIso()
    const dow = lerData(base).getDay()
    setTitulo(''); setDetalhes(''); setModo('uma')
    setData(base); setIni(base); setFim(iso(somar(lerData(base), 4))); setSoUteis(true)
    setDiasSel(dow >= 1 && dow <= 5 ? { [dow]: true } : { 1: true })
    setFreq('semanal'); setDiasRep(dow >= 1 && dow <= 5 ? { [dow]: true } : { 1: true })
    setPessoas(user?.id ? { [user.id]: true } : {})
    setEmpresaId(selectedEmpresa || empresas[0]?.id || '')
    setProjetoId(''); setTipoId(''); setNovoTipo(null); setErro('')
    setTimeout(() => tituloRef.current?.focus(), 60)
  }, [isOpen]) // eslint-disable-line

  // projeto escolhido define a empresa
  function escolherProjeto(id) {
    setProjetoId(id)
    const p = projetos.find(x => x.id === id)
    if (p?.empresa_id) setEmpresaId(p.empresa_id)
  }

  /* ---------- o que será criado ---------- */
  const plano = useMemo(() => {
    const quem = Object.keys(pessoas)
    let ocorrencias = [] // { data, recorrencia }
    let texto = ''
    if (modo === 'uma' && data) {
      ocorrencias = [{ data, rec: 'nenhuma' }]
      texto = curta(data)
    }
    if (modo === 'dias' && data) {
      const seg = segunda(lerData(data))
      const lista = DIAS.filter(d => diasSel[d.n]).map(d => iso(somar(seg, d.n - 1)))
      ocorrencias = lista.map(x => ({ data: x, rec: 'nenhuma' }))
      texto = lista.map(curta).join(', ')
    }
    if (modo === 'periodo' && ini && fim && fim >= ini) {
      for (let d = lerData(ini); iso(d) <= fim && ocorrencias.length <= LIMITE; d = somar(d, 1)) {
        const w = d.getDay()
        if (soUteis && (w === 0 || w === 6)) continue
        ocorrencias.push({ data: iso(d), rec: 'nenhuma' })
      }
      texto = `${curta(ini)} até ${curta(fim)}${soUteis ? ', só dias úteis' : ''}`
    }
    if (modo === 'repetir' && ini) {
      const primeiro = n => { let d = lerData(ini); while (d.getDay() !== n) d = somar(d, 1); return iso(d) }
      if (freq === 'uteis') {
        ocorrencias = DIAS.map(d => ({ data: primeiro(d.n), rec: 'semanal' }))
        texto = `todo dia útil, a partir de ${curta(ini)}`
      } else if (freq === 'semanal') {
        const sel = DIAS.filter(d => diasRep[d.n])
        ocorrencias = sel.map(d => ({ data: primeiro(d.n), rec: 'semanal' }))
        texto = sel.length ? `toda ${sel.map(d => NOME_DIA[d.n]).join(', ')}, a partir de ${curta(ini)}` : ''
      } else {
        ocorrencias = [{ data: ini, rec: 'mensal' }]
        texto = `todo dia ${lerData(ini).getDate()} do mês, a partir de ${curta(ini)}`
      }
    }
    const total = ocorrencias.length * quem.length
    return { quem, ocorrencias, total, texto }
  }, [modo, data, diasSel, ini, fim, soUteis, freq, diasRep, pessoas])

  const nomes = plano.quem.map(id => id === user?.id ? 'você' : (usuarios.find(u => u.id === id)?.nome.split(' ')[0] || '')).filter(Boolean)
  const quemTxt = nomes.length <= 1 ? (nomes[0] || '') : `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`
  const repete = modo === 'repetir'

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
    if (!titulo.trim()) { setErro('Escreva o que precisa ser feito.'); tituloRef.current?.focus(); return }
    if (!plano.quem.length) { setErro('Escolha pelo menos uma pessoa.'); return }
    if (!plano.ocorrencias.length) { setErro(modo === 'periodo' ? 'Confira as datas do período.' : 'Escolha pelo menos um dia.'); return }
    if (!empresaId) { setErro('Escolha a empresa.'); return }
    if (plano.total > LIMITE) { setErro(`São ${plano.total} tarefas de uma vez. Diminua o período ou as pessoas (máximo ${LIMITE}).`); return }
    setSalvando(true); setErro('')
    try {
      const lista = []
      for (const uid of plano.quem) for (const o of plano.ocorrencias) {
        lista.push({
          empresa_id: empresaId,
          tipo_atividade_id: tipoId || null,
          titulo: titulo.trim(),
          observacao: detalhes.trim() || null,
          projeto_id: projetoId || null,
          usuario_id: uid,
          data_pontual: o.data,
          recorrencia_tipo: o.rec,
        })
      }
      await onSave(lista)
      onClose()
    } catch (e) {
      setErro(e.message || 'Erro ao salvar')
    } finally { setSalvando(false) }
  }

  const botao = salvando ? 'Criando…'
    : repete ? (plano.total > 1 ? `Criar ${plano.total} repetições` : 'Criar repetição')
    : plano.total > 1 ? `Criar ${plano.total} tarefas` : 'Criar tarefa'

  const seg = data ? segunda(lerData(data)) : null

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Nova tarefa" maxWidth={760}>
      <div className={styles.form} onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) salvar() }}>
        <input
          ref={tituloRef} className={styles.titulo} value={titulo} onChange={e => setTitulo(e.target.value)}
          placeholder="O que precisa ser feito?" aria-label="Título da tarefa" maxLength={200}
          onKeyDown={e => { if (e.key === 'Enter' && !e.ctrlKey) { e.preventDefault(); salvar() } }}
        />
        <textarea className={styles.detalhes} value={detalhes} onChange={e => setDetalhes(e.target.value)}
          placeholder="Detalhes, links, observações (opcional)" rows={2} aria-label="Detalhes" />

        {/* ---------- quando ---------- */}
        <section className={styles.secao}>
          <h3>Quando</h3>
          <div className={styles.modos} role="radiogroup" aria-label="Quando">
            {MODOS.map(m => (
              <button key={m.id} type="button" role="radio" aria-checked={modo === m.id}
                className={modo === m.id ? styles.modoOn : ''} onClick={() => setModo(m.id)}>
                <b>{m.rotulo}</b><span>{m.dica}</span>
              </button>
            ))}
          </div>

          <div className={styles.painel} key={modo}>
            {modo === 'uma' && (
              <div className={styles.linha}>
                <input type="date" className={styles.data} value={data} onChange={e => setData(e.target.value)} aria-label="Data" />
                <div className={styles.atalhos}>
                  <button type="button" onClick={() => setData(hojeIso())}>Hoje</button>
                  <button type="button" onClick={() => setData(iso(somar(new Date(), 1)))}>Amanhã</button>
                  <button type="button" onClick={() => setData(iso(somar(segunda(new Date()), 7)))}>Segunda que vem</button>
                </div>
              </div>
            )}

            {modo === 'dias' && seg && (
              <>
                <div className={styles.semanaNav}>
                  <button type="button" onClick={() => setData(iso(somar(seg, -7)))} aria-label="Semana anterior"><Icon name="esq" size={16} /></button>
                  <span>Semana de {curta(iso(seg))}</span>
                  <button type="button" onClick={() => setData(iso(somar(seg, 7)))} aria-label="Próxima semana"><Icon name="dir" size={16} /></button>
                </div>
                <div className={styles.diasGrade}>
                  {DIAS.map(d => {
                    const dia = somar(seg, d.n - 1)
                    const on = !!diasSel[d.n]
                    return (
                      <button key={d.n} type="button" aria-pressed={on} className={on ? styles.diaOn : ''}
                        onClick={() => setDiasSel(s => { const x = { ...s }; if (x[d.n]) delete x[d.n]; else x[d.n] = true; return x })}>
                        <span>{d.c}</span><b>{dia.getDate()}</b>
                      </button>
                    )
                  })}
                </div>
              </>
            )}

            {modo === 'periodo' && (
              <div className={styles.linha}>
                <label className={styles.campo}><span>De</span><input type="date" className={styles.data} value={ini} onChange={e => setIni(e.target.value)} /></label>
                <label className={styles.campo}><span>Até</span><input type="date" className={styles.data} value={fim} min={ini} onChange={e => setFim(e.target.value)} /></label>
                <label className={styles.marcar}>
                  <input type="checkbox" checked={soUteis} onChange={e => setSoUteis(e.target.checked)} />
                  <i><Icon name="check" size={12} /></i>Só dias úteis
                </label>
              </div>
            )}

            {modo === 'repetir' && (
              <>
                <div className={styles.linha}>
                  <label className={styles.campo}>
                    <span>Frequência</span>
                    <select className={styles.data} value={freq} onChange={e => setFreq(e.target.value)}>
                      <option value="uteis">Todo dia útil</option>
                      <option value="semanal">Toda semana</option>
                      <option value="mensal">Todo mês</option>
                    </select>
                  </label>
                  <label className={styles.campo}><span>A partir de</span><input type="date" className={styles.data} value={ini} onChange={e => setIni(e.target.value)} /></label>
                </div>
                {freq === 'semanal' && (
                  <div className={styles.diasGrade}>
                    {DIAS.map(d => {
                      const on = !!diasRep[d.n]
                      return (
                        <button key={d.n} type="button" aria-pressed={on} className={on ? styles.diaOn : ''}
                          onClick={() => setDiasRep(s => { const x = { ...s }; if (x[d.n]) delete x[d.n]; else x[d.n] = true; return x })}>
                          <span>{d.c}</span><b>{NOME_DIA[d.n].slice(0, 3)}</b>
                        </button>
                      )
                    })}
                  </div>
                )}
                <p className={styles.nota}>A repetição continua até alguém pausar a tarefa na janela de edição.</p>
              </>
            )}
          </div>
        </section>

        {/* ---------- quem e onde ---------- */}
        <section className={styles.grade3}>
          <div className={styles.campoBloco}>
            <h3>Quem faz</h3>
            {gestor ? (
              <ListaSuspensa
                rotulo="Pessoas" multi todos="Ninguém" classe={styles.lista}
                opcoes={usuarios.map(u => ({ valor: u.id, rotulo: u.id === user?.id ? `${u.nome} (você)` : u.nome }))}
                valor={pessoas} onChange={setPessoas}
                gatilho={({ aberta }) => <>
                  <span className={styles.listaTx}>{nomes.length ? quemTxt.charAt(0).toUpperCase() + quemTxt.slice(1) : 'Escolher pessoas'}</span>
                  <span className={`${styles.listaSeta}${aberta ? ' ' + styles.on : ''}`}><Icon name="baixo" size={14} /></span>
                </>}
              />
            ) : <p className={styles.fixo}>Você</p>}
          </div>
          <label className={styles.campoBloco}>
            <h3>Empresa</h3>
            <select className={styles.data} value={empresaId} onChange={e => setEmpresaId(e.target.value)}>
              {!empresaId && <option value="">Escolher</option>}
              {empresas.map(e => <option key={e.id} value={e.id}>{e.nome}</option>)}
            </select>
          </label>
          <label className={styles.campoBloco}>
            <h3>Projeto <small>opcional</small></h3>
            <select className={styles.data} value={projetoId} onChange={e => escolherProjeto(e.target.value)}>
              <option value="">Nenhum</option>
              {projetos.map(p => <option key={p.id} value={p.id}>{p.nome}</option>)}
            </select>
          </label>
        </section>

        <section className={styles.campoBloco}>
          <h3>Tipo <small>opcional</small></h3>
          {novoTipo === null ? (
            <div className={styles.linha}>
              <select className={styles.data} value={tipoId} onChange={e => setTipoId(e.target.value)} style={{ flex: 1 }}>
                <option value="">Sem tipo</option>
                {tipos.map(t => <option key={t.id} value={t.id}>{t.nome}</option>)}
              </select>
              {gestor && <button type="button" className={styles.link} onClick={() => setNovoTipo('')}><Icon name="mais" size={14} />Novo tipo</button>}
            </div>
          ) : (
            <div className={styles.linha}>
              <input className={styles.data} style={{ flex: 1 }} autoFocus value={novoTipo} onChange={e => setNovoTipo(e.target.value)}
                placeholder="Ex.: Visita, Ligação, Entrega…" onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); criarTipo() } if (e.key === 'Escape') setNovoTipo(null) }} />
              <button type="button" className={styles.link} onClick={criarTipo}>Criar</button>
              <button type="button" className={styles.linkMudo} onClick={() => setNovoTipo(null)}>Cancelar</button>
            </div>
          )}
        </section>

        {/* ---------- resumo ---------- */}
        <div className={`${styles.resumo}${plano.total > LIMITE ? ' ' + styles.resumoErro : ''}`} aria-live="polite">
          {plano.total === 0
            ? <span>Escolha quando e quem para ver o que será criado.</span>
            : <span><b>{plano.total} {repete ? (plano.total > 1 ? 'repetições' : 'repetição') : (plano.total > 1 ? 'tarefas' : 'tarefa')}</b> para {quemTxt}: {plano.texto}.</span>}
        </div>

        {erro && <p className="form-erro">{erro}</p>}
      </div>

      <ModalActions>
        <Button variant="outline" onClick={onClose}>Cancelar</Button>
        <Button variant="primary" onClick={salvar} disabled={salvando}>{botao}</Button>
      </ModalActions>
    </Modal>
  )
}
