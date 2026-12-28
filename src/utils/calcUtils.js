import { diasRestantes, todayStr } from './dateUtils'

export function calcPct(comos) {
  if (!comos.length) return 0
  return Math.round(comos.filter(c => c.status === 'concluido').length / comos.length * 100)
}

// atrasada = marcada assim pela pessoa, ou pendente com o dia já vencido
export function tarefaAtrasada(e, hoje = todayStr()) {
  return e.status === 'atrasado' || (e.status === 'pendente' && !!e.data && e.data < hoje)
}
// a mesma regra como filtro da API
export const filtroTarefasAtrasadas = (hoje = todayStr()) => `or=(status.eq.atrasado,and(status.eq.pendente,data.lt.${hoje}))`
export const filtroComosAtrasados = (hoje = todayStr()) => `or=(status.eq.atrasado,and(status.neq.concluido,data_prazo.lt.${hoje}))`

// a atividade que já está na semana é a mesma tarefa: fica só a da semana
export const semRepetir = (comos, tarefas) => { const ja = new Set(tarefas.map(t => t.como_id).filter(Boolean)); return comos.filter(c => !ja.has(c.id)) }

export function countAtrasadas(comos) {
  const today = todayStr()
  return comos.filter(c => c.status === 'atrasado' || (c.data_prazo && c.data_prazo < today && c.status !== 'concluido')).length
}

export function projetoCardStatus(comos, dataFim) {
  const atrasadas = countAtrasadas(comos)
  const dias = diasRestantes(dataFim)
  const diasClass = dias === null ? 'dok' : dias < 0 ? 'ddanger' : dias <= 7 ? 'dwarn' : 'dok'
  if (atrasadas > 0 || diasClass === 'ddanger') return diasClass === 'ddanger' ? 'pdanger' : 'pwarn'
  return 'pok'
}

export function formatMetaValue(tipo, valor) {
  if (tipo === 'moeda') return 'R$ ' + Number(valor).toLocaleString('pt-BR')
  if (tipo === 'tempo') return valor + 'h'
  if (tipo === 'percentual') return valor + '%'
  return String(valor)
}

export function canManage(role) {
  return ['superadmin', 'admin', 'gestor'].includes(role)
}

// projeto que a pessoa pode mudar: quem gere muda todos; na versão da Ozy, quem criou muda o seu
export function podeProjeto(profile, projeto) {
  return canManage(profile?.role) || (!!import.meta.env.VITE_OZY && !!projeto && !!profile?.id && projeto.criado_por === profile.id)
}

export function canAdmin(role) {
  return ['superadmin', 'admin'].includes(role)
}
