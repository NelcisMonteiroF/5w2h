import { TaskCard } from './TaskCard'
import { Icon } from '../ui/Icon'
import styles from './DayColumn.module.css'

const NOMES = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo']

// Uma estação do trilho. O trecho de trilho do dia ganha a cor da situação:
// azul = tudo feito · vermelho = tem atraso · cinza = em aberto
export function DayColumn({ date, index, isToday, ativo, soCelular, execucoes, usuarios, currentUserId, canSeeAll, canAdd, novas, onToggle, onOpenTask, onAdd }) {
  const total = execucoes.length
  const feitas = execucoes.filter(e => e.status === 'concluido').length
  const atraso = execucoes.some(e => e.isLate)
  const estado = atraso ? 'atraso' : total > 0 && feitas === total ? 'feito' : 'aberto'

  return (
    <section
      className={[styles.col, styles[estado], isToday ? styles.hoje : '', ativo ? styles.ativo : '', soCelular ? styles.soCelular : ''].join(' ')}
      style={{ '--i': index, '--p': total ? feitas / total : 0 }}
      aria-label={`${NOMES[index]}, dia ${date.getDate()}: ${feitas} de ${total} feitas`}
    >
      <span className={styles.nome}>{NOMES[index]}{isToday && <em> · hoje</em>}</span>
      <div className={styles.trilho} aria-hidden="true">
        <span className={styles.trecho}><i /></span>
        <span className={styles.estacao} />
      </div>
      <div className={styles.linha}>
        <b className={styles.data}>{date.getDate()}</b>
        {total > 0 && <span className={styles.conta}>{feitas}/{total}</span>}
      </div>

      <div className={styles.ramal}>
        {execucoes.map((ex, j) => (
          <TaskCard
            key={ex.id}
            ordem={j}
            nova={!!novas?.has(ex.template_id)}
            execucao={ex}
            usuarios={usuarios}
            currentUserId={currentUserId}
            canSeeAll={canSeeAll}
            onToggle={onToggle}
            onOpen={onOpenTask}
          />
        ))}
        {total === 0 && <p className={styles.vazio}>Livre</p>}
        {canAdd && (
          <button type="button" className={styles.add} onClick={onAdd}>
            <Icon name="mais" size={14} />Nova tarefa
          </button>
        )}
      </div>
    </section>
  )
}
