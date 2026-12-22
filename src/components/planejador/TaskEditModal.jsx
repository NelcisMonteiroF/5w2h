import { useState, useEffect, useRef } from 'react'
import { Icon } from '../ui/Icon'
import { CampoTitulo } from '../ui/CampoTitulo'
import { Solar } from '../ui/Solar'
import { onda } from '../ui/FundoVivo'
import { useApp } from '../../context/AppContext'
import { useAuth } from '../../context/AuthContext'
import { Calendario, Prop, Escolha, lerData, iso, curta } from './TarefaModal'
import styles from './TarefaModal.module.css'

/*
  Editar tarefa — mesmo padrão da Nova tarefa: a janela muda de forma conforme a tela
  (editar, escolher alcance, confirmar exclusão, excluindo) e a placa de trás acompanha.
*/
const STATUS = [['pendente', 'Pendente'], ['em_andamento', 'Fazendo'], ['concluido', 'Feita'], ['atrasado', 'Atrasada']]
const REPETE = [{ valor: 'nenhuma', rotulo: 'Não repete' }, { valor: 'semanal', rotulo: 'Toda semana' }, { valor: 'mensal', rotulo: 'Todo mês' }]
const SEGURAR_MS = 1100

export function TaskEditModal({ isOpen, onClose, execucao, projetos, onSaveThis, onSaveAll, onDeactivate, onDelete }) {
  const { empresas, usuarios, tipos } = useApp()
  const { user } = useAuth()

  const [tela, setTela] = useState('editar')
  const [empresaId, setEmpresaId] = useState('')
  const [tipoId, setTipoId] = useState('')
  const [titulo, setTitulo] = useState('')
  const [detalhes, setDetalhes] = useState('')
  const [projetoId, setProjetoId] = useState('')
  const [respId, setRespId] = useState('')
  const [data, setData] = useState('')
  const [mes, setMes] = useState(new Date())
  const [recorrenciaTipo, setRecorrenciaTipo] = useState('nenhuma')
  const [status, setStatus] = useState('pendente')
  const [aberto, setAberto] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [pendentes, setPendentes] = useState(null)
  const [segurando, setSegurando] = useState(false)
  const timer = useRef(null)

  const tmpl = execucao?.tarefas_template || {}
  const temDetalhes = tmpl.observacao !== undefined
  const isRecorrente = tmpl.recorrencia_tipo && tmpl.recorrencia_tipo !== 'nenhuma'

  useEffect(() => {
    if (isOpen && execucao) {
      setTela('editar')
      setEmpresaId(execucao.empresa_id || tmpl.empresa_id || '')
      setTipoId(tmpl.tipo_atividade_id || '')
      setTitulo(tmpl.titulo || '')
      setDetalhes(tmpl.observacao || '')
      setProjetoId(execucao.projeto_id || tmpl.projeto_id || '')
      setRespId(execucao.usuario_id || '')
      setData(execucao.data || '')
      if (execucao.data) { const d = lerData(execucao.data); setMes(new Date(d.getFullYear(), d.getMonth(), 1)) }
      setRecorrenciaTipo(tmpl.recorrencia_tipo || 'nenhuma')
      setStatus(execucao.status || 'pendente')
      setAberto(null); setError(''); setPendentes(null); setSegurando(false)
    }
  }, [isOpen, execucao]) // eslint-disable-line

  /* altura medida para a casca se remodelar suave */
  const miolo = useRef(null)
  const [altura, setAltura] = useState(0)
  useEffect(() => {
    if (!isOpen || !miolo.current) return
    const ro = new ResizeObserver(() => setAltura(miolo.current?.offsetHeight || 0))
    ro.observe(miolo.current)
    return () => ro.disconnect()
  }, [isOpen, execucao])
  useEffect(() => {
    if (!isOpen) return
    const esc = e => { if (e.key === 'Escape' && tela !== 'excluindo') { if (tela === 'editar') onClose(); else setTela('editar') } }
    document.addEventListener('keydown', esc)
    return () => document.removeEventListener('keydown', esc)
  }, [isOpen, onClose, tela])

  const mudancas = () => ({
    empresa_id: empresaId || null, tipo_atividade_id: tipoId || null, titulo: titulo.trim(),
    projeto_id: projetoId || null, usuario_id: respId || user.id, data, recorrencia_tipo: recorrenciaTipo, status,
    // só vai se a pessoa mexeu, para nunca apagar uma anotação feita ao concluir
    ...(temDetalhes && detalhes.trim() !== (tmpl.observacao || '').trim() ? { observacao: detalhes.trim() || null } : {}),
  })

  async function rodar(fn) {
    setLoading(true); setError('')
    try { await fn(); onClose() } catch (e) { setError(e.message || 'Erro ao salvar'); setTela('editar') } finally { setLoading(false) }
  }

  function salvar() {
    if (!titulo.trim()) { setError('Escreva o que precisa ser feito.'); return }
    if (!empresaId) { setError('Escolha a empresa.'); return }
    const ch = mudancas()
    if (isRecorrente) { setPendentes(ch); setTela('escopo'); return }
    rodar(() => onSaveThis(execucao.id, execucao.template_id, ch))
  }

  function pausar() { rodar(() => onDeactivate(execucao.template_id)) }

  /* exclusão: segurar o botão para confirmar, depois a tarefa se desfaz */
  function comecarSegurar() {
    if (loading) return
    setSegurando(true)
    timer.current = setTimeout(excluir, SEGURAR_MS)
  }
  function soltar() { setSegurando(false); clearTimeout(timer.current) }
  async function excluir() {
    setSegurando(false)
    setTela('excluindo')
    const inicio = performance.now()
    try {
      await onDelete(execucao.template_id)
      const resto = Math.max(0, 1900 - (performance.now() - inicio))
      setTimeout(onClose, resto)
    } catch (e) {
      setError(e.message || 'Não foi possível excluir.')
      setTela('confirmar')
    }
  }
  useEffect(() => () => clearTimeout(timer.current), [])

  useEffect(() => {
    if (!isOpen) return
    if (tela === 'confirmar') onda({ cor: 'vermelho', forca: .9, largura: 50, vel: 1.1 })
    if (tela === 'excluindo') {
      onda({ cor: 'vermelho', forca: 1.2, largura: 80, vel: 1.4 })
      setTimeout(() => onda({ cor: 'vermelho', forca: .9, largura: 60, vel: 1 }), 500)
    }
    if (tela === 'escopo' || tela === 'pausar') onda({ cor: 'azul', forca: .8, largura: 50, vel: 1.1 })
  }, [tela]) // eslint-disable-line

  if (!isOpen || !execucao) return null
  const forma = { editar: 'editar', escopo: 'escopo', pausar: 'escopo', confirmar: 'perigo', excluindo: 'excluindo' }[tela]
  const pergunta = {
    editar: 'Editar tarefa',
    escopo: 'Mudar só esta ou todas?',
    pausar: 'Parar de repetir?',
    confirmar: 'Excluir esta tarefa?',
    excluindo: 'Tarefa excluída',
  }[tela]
  const repeteTxt = REPETE.find(r => r.valor === tmpl.recorrencia_tipo)?.rotulo?.toLowerCase()

  return (
    <div className={styles.cena} onMouseDown={e => { if (e.target === e.currentTarget && tela !== 'excluindo') onClose() }}>
      <div className={styles.conjunto} data-forma={forma}>
        <span className={styles.placa} aria-hidden="true" />
        <div className={styles.casca} style={{ height: altura || undefined }} role="dialog" aria-modal="true" aria-label={pergunta}>
          <div ref={miolo} className={styles.miolo}>
            <div className={styles.topo}>
              <span className={styles.kickerEd}>
                {isRecorrente ? <><Solar nome="restart-bold-duotone" size={15} />Repete {repeteTxt}</> : 'Tarefa'}
              </span>
              {tela !== 'excluindo' && (
                <button type="button" className={styles.fechar} onClick={onClose} aria-label="Fechar"><Icon name="fechar" size={18} /></button>
              )}
            </div>

            <h2 className={styles.pergunta} key={pergunta}>
              {pergunta.split(' ').map((w, i) => <span key={i} className={styles.palavra}><span style={{ '--i': i }}>{w}</span></span>)}
            </h2>

            {/* ===== editar ===== */}
            {tela === 'editar' && (
              <div className={`${styles.palco} ${styles.passo} ${styles.daDireita}`}>
                <div className={styles.campoTitulo}>
                  <CampoTitulo value={titulo} onChange={e => { setTitulo(e.target.value); setError('') }} aria-label="O que precisa ser feito" maxLength={200} className={styles.tituloEd} />
                </div>
                {temDetalhes && <CampoTitulo linhas={1} className={styles.detalhes} value={detalhes} onChange={e => setDetalhes(e.target.value)} placeholder="Detalhes, links ou observações (opcional)" aria-label="Detalhes" />}

                <div className={styles.segmento} style={{ gridTemplateColumns: 'repeat(4, 1fr)' }} role="radiogroup" aria-label="Situação">
                  {STATUS.map(([v, r]) => (
                    <button key={v} type="button" role="radio" aria-checked={status === v} className={status === v ? `${styles.segOn} ${v === 'atrasado' ? styles.segAtraso : v === 'concluido' ? styles.segFeito : ''}` : ''} onClick={() => setStatus(v)}>{r}</button>
                  ))}
                </div>

                <div className={styles.props}>
                  <Prop icone="calendar-bold-duotone" rotulo="Dia">
                    <div className={`${styles.esc}${aberto === 'dia' ? ' ' + styles.escOn : ''}`}>
                      <button type="button" className={styles.escBotao} aria-expanded={aberto === 'dia'} onClick={() => setAberto(aberto === 'dia' ? null : 'dia')}>
                        <span>{data ? lerData(data).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }) : 'Escolher'}</span><Icon name="baixo" size={14} />
                      </button>
                      <div className={styles.escCaixa}><div className={styles.escDentro}><div className={styles.calInline}>
                        <Calendario mes={mes} setMes={setMes} estado={s => s === data ? 'sel' : null} onDia={s => { setData(s); setAberto(null) }} />
                      </div></div></div>
                    </div>
                  </Prop>
                  <Prop icone="user-rounded-bold-duotone" rotulo="Quem faz">
                    <Escolha id="resp" aberto={aberto} setAberto={setAberto} valor={respId} onChange={setRespId}
                      opcoes={usuarios.map(u => ({ valor: u.id, rotulo: u.id === user?.id ? `${u.nome} (você)` : u.nome }))} />
                  </Prop>
                  <Prop icone="buildings-2-bold-duotone" rotulo="Empresa">
                    <Escolha id="empresa" aberto={aberto} setAberto={setAberto} valor={empresaId} onChange={setEmpresaId}
                      opcoes={empresas.map(e => ({ valor: e.id, rotulo: e.nome }))} />
                  </Prop>
                  <Prop icone="folder-with-files-bold-duotone" rotulo="Projeto · opcional">
                    <Escolha id="projeto" aberto={aberto} setAberto={setAberto} valor={projetoId} vazio="Sem projeto"
                      onChange={id => { setProjetoId(id); const p = projetos.find(x => x.id === id); if (p?.empresa_id) setEmpresaId(p.empresa_id) }}
                      opcoes={projetos.map(p => ({ valor: p.id, rotulo: p.nome, dica: empresas.find(e => e.id === p.empresa_id)?.nome }))} />
                  </Prop>
                  <Prop icone="tag-bold-duotone" rotulo="Tipo · opcional">
                    <Escolha id="tipo" aberto={aberto} setAberto={setAberto} valor={tipoId} onChange={setTipoId} vazio="Sem tipo"
                      opcoes={tipos.map(t => ({ valor: t.id, rotulo: t.nome }))} />
                  </Prop>
                  <Prop icone="restart-bold-duotone" rotulo="Repetição">
                    <Escolha id="repete" aberto={aberto} setAberto={setAberto} valor={recorrenciaTipo} onChange={v => setRecorrenciaTipo(v || 'nenhuma')} opcoes={REPETE} />
                  </Prop>
                </div>

                <div className={styles.zona}>
                  {isRecorrente && <button type="button" onClick={() => setTela('pausar')}><Solar nome="restart-bold-duotone" size={17} />Parar de repetir</button>}
                  <button type="button" className={styles.zonaPerigo} onClick={() => { setError(''); setTela('confirmar') }}><Solar nome="trash-bin-trash-bold-duotone" size={17} />Excluir tarefa</button>
                </div>
                {error && <p className={styles.erro}>{error}</p>}
              </div>
            )}

            {/* ===== alcance da mudança (tarefa que repete) ===== */}
            {tela === 'escopo' && (
              <div className={`${styles.palco} ${styles.passo} ${styles.daDireita}`}>
                <div className={styles.opcoesGrandes}>
                  <button type="button" disabled={loading} onClick={() => rodar(() => onSaveThis(execucao.id, execucao.template_id, pendentes))}>
                    <b>Só esta</b><span>{pendentes && (pendentes.titulo !== (tmpl.titulo || '') || 'observacao' in pendentes || (pendentes.tipo_atividade_id || '') !== (tmpl.tipo_atividade_id || '') || pendentes.recorrencia_tipo !== tmpl.recorrencia_tipo) ? 'Nome, detalhes, tipo e repetição só mudam em todas' : `Muda apenas ${curta(execucao.data)}`}</span><Icon name="dir" size={18} />
                  </button>
                  <button type="button" disabled={loading} onClick={() => rodar(() => onSaveAll(execucao.template_id, pendentes))}>
                    <b>Esta e as próximas</b><span>Todas as repetições daqui para frente</span><Icon name="dir" size={18} />
                  </button>
                </div>
              </div>
            )}

            {/* ===== parar de repetir ===== */}
            {tela === 'pausar' && (
              <div className={`${styles.palco} ${styles.passo} ${styles.daDireita}`}>
                <p className={styles.textoConf}>A tarefa deixa de aparecer nas próximas semanas. O que já foi feito continua no histórico.</p>
              </div>
            )}

            {/* ===== confirmar exclusão: segurar para excluir ===== */}
            {tela === 'confirmar' && (
              <div className={`${styles.palco} ${styles.passo} ${styles.daDireita}`}>
                <div className={styles.alvo}>
                  <Solar nome="trash-bin-trash-bold-duotone" size={22} />
                  <span>{titulo || tmpl.titulo}</span>
                </div>
                <p className={styles.textoConf}>
                  {isRecorrente ? 'Ela repete, então todas as repetições e o histórico dela somem junto.' : 'Ela sai do quadro e não dá para desfazer.'}
                </p>
                {error && <p className={styles.erro}>{error}</p>}
              </div>
            )}

            {/* ===== excluindo: o título se desfaz letra por letra ===== */}
            {tela === 'excluindo' && (
              <div className={`${styles.palco} ${styles.desfaz}`}>
                <div className={styles.desfazTitulo} aria-hidden="true">
                  <span className={styles.corte} />
                  {(titulo || tmpl.titulo || '').split('').map((c, i) => (
                    <span key={i} className={styles.letra} style={{ '--i': i, '--x': `${((i * 37) % 23) - 11}px`, '--r': `${((i * 53) % 70) - 35}deg` }}>{c === ' ' ? '\u00a0' : c}</span>
                  ))}
                </div>
                <p className={styles.desfazTx}><Solar nome="trash-bin-trash-bold-duotone" size={18} />Agenda mais limpa</p>
              </div>
            )}

            {/* ===== rodapé: sempre dois botões iguais ===== */}
            {tela === 'editar' && (
              <div className={styles.acoes}>
                <button type="button" onClick={onClose}>Cancelar</button>
                <button type="button" className={styles.principal} onClick={salvar} disabled={loading}>{loading ? 'Salvando…' : 'Salvar'}</button>
              </div>
            )}
            {(tela === 'escopo') && (
              <div className={styles.acoes} style={{ gridTemplateColumns: '1fr' }}>
                <button type="button" onClick={() => setTela('editar')}>Voltar</button>
              </div>
            )}
            {tela === 'pausar' && (
              <div className={styles.acoes}>
                <button type="button" onClick={() => setTela('editar')}>Voltar</button>
                <button type="button" className={styles.principal} onClick={pausar} disabled={loading}>{loading ? 'Parando…' : 'Parar de repetir'}</button>
              </div>
            )}
            {tela === 'confirmar' && (
              <div className={styles.acoes}>
                <button type="button" onClick={() => { soltar(); setTela('editar') }}>Voltar</button>
                <button type="button" className={`${styles.segurar}${segurando ? ' ' + styles.segurando : ''}`} style={{ '--ms': SEGURAR_MS + 'ms' }}
                  onPointerDown={comecarSegurar} onPointerUp={soltar} onPointerLeave={soltar} onPointerCancel={soltar}
                  onKeyDown={e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) comecarSegurar() }} onKeyUp={soltar}>
                  <span className={styles.segurarFill} />
                  <span className={styles.segurarTx}>{segurando ? 'Continue segurando…' : 'Segure para excluir'}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
