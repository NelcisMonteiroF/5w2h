import { dk, todayStr } from '../../utils/dateUtils'
import { tarefaAtrasada } from '../../utils/calcUtils'
import { DayColumn } from './DayColumn'
import styles from './WeekBoard.module.css'

export function WeekBoard({ dates, diaAtivo, arrastar, execucoes, usuarios, currentUserId, canSeeAll, canAdd, selectedEmpresa, filteredUsers, novas, onToggle, onOpenTask, onAdd }) {
  const today = todayStr()
  const hasUserFilter = Object.keys(filteredUsers).length > 0

  // sábado e domingo ocupam o quadro só quando têm tarefa ou são hoje (no celular a faixa mostra os sete dias)
  const noQuadro = d => ![0, 6].includes(d.getDay()) || dk(d) === today || execucoes.some(e => e.data === dk(d))

  return (
    <div className={styles.board} {...arrastar} style={{ '--n': dates.filter(noQuadro).length }}>
      {dates.map((d, i) => {
        if (!noQuadro(d) && dk(d) !== diaAtivo) return null
        const dateStr = dk(d)
        const isToday = dateStr === today

        const dayExecs = execucoes
          .filter(e => {
            if (e.data !== dateStr) return false
            if (!canSeeAll && e.usuario_id !== currentUserId) return false
            if (selectedEmpresa) {
              const empId = e.empresa_id || e.tarefas_template?.empresa_id
              if (empId !== selectedEmpresa) return false
            }
            if (hasUserFilter && !filteredUsers[e.usuario_id]) return false
            return true
          })
          .map(e => ({ ...e, isLate: tarefaAtrasada(e, today) }))

        return (
          <DayColumn
            key={dateStr}
            date={d}
            index={i}
            isToday={isToday}
            ativo={dateStr === diaAtivo}
            soCelular={!noQuadro(d)}
            execucoes={dayExecs}
            usuarios={usuarios}
            currentUserId={currentUserId}
            canSeeAll={canSeeAll}
            canAdd={canAdd}
            novas={novas}
            onToggle={onToggle}
            onOpenTask={onOpenTask}
            onAdd={() => onAdd(dateStr)}
          />
        )
      })}
    </div>
  )
}
