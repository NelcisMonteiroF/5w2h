import { dk, todayStr } from '../../utils/dateUtils'
import { tarefaAtrasada } from '../../utils/calcUtils'
import s from './FaixaDias.module.css'

const NOMES = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']

// Celular: os sete dias da semana numa faixa; o traço embaixo mostra se há algo a fazer (vermelho: atrasado).
export function FaixaDias({ dates, execucoes, ativo, onDia }) {
  const hoje = todayStr()
  return (
    <div className={s.faixa} role="tablist" aria-label="Dias da semana">
      {dates.map((d, i) => {
        const dia = dk(d), l = execucoes.filter(e => e.data === dia)
        const abertas = l.filter(e => e.status !== 'concluido').length, atraso = l.some(e => tarefaAtrasada(e))
        const situacao = atraso ? 'com atraso' : abertas ? `${abertas} a fazer` : l.length ? 'tudo feito' : 'livre'
        return (
          <button key={dia} type="button" role="tab" aria-selected={dia === ativo} aria-label={`${NOMES[i]} ${d.getDate()}, ${situacao}`}
            className={`${s.dia}${dia === ativo ? ' ' + s.on : ''}${dia === hoje ? ' ' + s.hoje : ''}`} onClick={() => onDia(dia)}>
            <span>{dia === hoje ? 'Hoje' : NOMES[i]}</span>
            <b>{d.getDate()}</b>
            <i className={atraso ? s.atraso : abertas ? s.aberto : ''} />
          </button>
        )
      })}
    </div>
  )
}
