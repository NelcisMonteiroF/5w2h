import { Icon } from '../ui/Icon'
import styles from './TaskCard.module.css'

// Linha no estilo Lembretes: círculo de concluir, título, detalhes discretos embaixo.
export function TaskCard({ nova = false, ordem = 0, execucao, usuarios, currentUserId, canSeeAll, onToggle, onOpen }) {
  const tmpl = execucao.tarefas_template || {}
  const empresa = tmpl.empresas || null
  const proj = tmpl.projetos || null
  const tipo = tmpl.tipos_atividade || null
  const isDone = execucao.status === 'concluido'
  const isLate = execucao.isLate
  const isRecorrente = tmpl.recorrencia_tipo && tmpl.recorrencia_tipo !== 'nenhuma'
  const resp = canSeeAll ? usuarios.find(u => u.id === execucao.usuario_id) : null
  const quem = resp ? (resp.id === currentUserId ? 'Você' : resp.nome.split(' ')[0]) : null
  const detalhe = [proj?.nome || empresa?.nome, tipo?.nome].filter(Boolean).join(' · ')

  return (
    <article
      className={`${styles.task}${isDone ? ' ' + styles.done : ''}${isLate ? ' ' + styles.late : ''}${nova ? ' ' + styles.nova : ''}`}
      data-nova={nova || undefined}
      onClick={() => onOpen(execucao)}
      style={{ '--j': ordem }}
      tabIndex={0}
      onKeyDown={e => { if (e.key === 'Enter') onOpen(execucao) }}
    >
      <button
        type="button"
        className={styles.chk}
        onClick={e => { e.stopPropagation(); onToggle(execucao.id, execucao.status) }}
        aria-label={isDone ? 'Reabrir tarefa' : 'Concluir tarefa'}
        aria-pressed={isDone}
      >
        <Icon name="check" size={12} />
      </button>
      <div className={styles.corpo}>
        <h3 className={styles.titulo} title={tmpl.titulo || undefined}>{tmpl.titulo || 'Tarefa'}</h3>
        {detalhe && <p className={styles.meta}>{detalhe}</p>}
        {(isLate || quem || isRecorrente) && (
          <p className={styles.sinais}>
            {isLate && <span className={styles.atraso}>Atrasada</span>}
            {quem && <span className={styles.quem}>{quem}</span>}
            {isRecorrente && <span className={styles.rep}><Icon name="repete" size={12} /><span>{tmpl.recorrencia_tipo === 'mensal' ? 'Mensal' : 'Semanal'}</span></span>}
          </p>
        )}
      </div>
      {empresa?.cor && <span className={styles.marca} style={{ background: empresa.cor }} title={empresa.nome} />}
    </article>
  )
}
