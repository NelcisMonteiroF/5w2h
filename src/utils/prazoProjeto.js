import { todayStr } from './dateUtils'

const DIA = 86400000
const ler = d => new Date(d + 'T12:00:00')
const entre = (a, b) => Math.round((ler(b) - ler(a)) / DIA)
const n = (q, um, varios) => `${q} ${q === 1 ? um : varios}`

// "22 dez", ou "31 dez 2027" quando não é deste ano (ou quando pedir o ano)
export function dataCurta(d, comAno = d.slice(0, 4) !== todayStr().slice(0, 4)) {
  return ler(d).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', ...(comAno ? { year: 'numeric' } : {}) }).replace(/\.| de(?= )/g, '')
}

// Onde o projeto está no tempo: conta em dias inteiros, e só marca "hoje" entre o início e o prazo.
export function prazoProjeto({ data_inicio: ini, data_fim: fim, status }, { pct, total, atrasadas }, hoje = todayStr()) {
  const doisAnos = ini && fim && ini.slice(0, 4) !== fim.slice(0, 4) ? true : undefined
  const feito = status === 'concluido' || (total > 0 && pct === 100)
  const parado = status === 'pausado'
  const dias = fim ? entre(hoje, fim) : null
  const antes = !!ini && ini > hoje
  const passou = dias !== null && dias < 0

  const tempo = antes || !fim ? 0 : passou ? 1 : !ini ? 0 : fim > ini ? entre(ini, hoje) / entre(ini, fim) : 1
  const mostrarHoje = !feito && !parado && !antes && !passou && !!ini && !!fim && dias > 0
  const estado = feito ? 'feito' : !parado && (atrasadas > 0 || passou) ? 'atraso' : 'aberto'

  const prazo = passou ? `${n(-dias, 'dia', 'dias')} além do prazo`
    : antes ? (entre(hoje, ini) === 1 ? 'Começa amanhã' : `Começa em ${entre(hoje, ini)} dias`)
    : dias === null ? null : dias === 0 ? 'Vence hoje' : n(dias, 'dia restante', 'dias restantes')
  const situacao = status === 'concluido' ? 'Concluído' : feito ? 'Tudo feito' : parado ? 'Pausado'
    : [atrasadas > 0 && n(atrasadas, 'atrasada', 'atrasadas'), prazo].filter(Boolean).join(' · ') || 'Em andamento'

  return {
    inicio: ini ? dataCurta(ini, doisAnos) : 'Sem início', fim: fim ? dataCurta(fim, doisAnos) : 'Sem prazo',
    tempo, mostrarHoje, estado, situacao,
  }
}
