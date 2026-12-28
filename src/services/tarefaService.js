import { sbFetch } from './supabase'
import { dk } from '../utils/dateUtils'

export async function getExecucoesByWeek(from, to, token) {
  const data = await sbFetch(
    `/rest/v1/tarefas_execucao?data=gte.${from}&data=lte.${to}&order=created_at.asc&select=*,tarefas_template(titulo,observacao,empresa_id,projeto_id,tipo_atividade_id,recorrencia_tipo,data_pontual,ativo,empresas(nome,cor),projetos(nome),tipos_atividade(nome))`,
    {},
    token
  )
  return Array.isArray(data) ? data : []
}

export async function getTemplatesRecorrentes(grupoId, token) {
  const data = await sbFetch(
    `/rest/v1/tarefas_template?grupo_id=eq.${grupoId}&recorrencia_tipo=neq.nenhuma&ativo=eq.true`,
    {},
    token
  )
  return Array.isArray(data) ? data : []
}

// Guarda a observação de conclusão na tarefa, com a data, sem apagar o que já estava escrito
export async function anotarConclusao(templateId, obs, token) {
  if (!obs || !templateId) return
  const quando = new Date().toLocaleDateString('pt-BR')
  const atual = await sbFetch(`/rest/v1/tarefas_template?id=eq.${templateId}&select=observacao`, {}, token)
  const antes = (Array.isArray(atual) && atual[0]?.observacao) || ''
  const observacao = `${antes ? antes + '\n' : ''}${quando} · concluída: ${obs}`
  await sbFetch(`/rest/v1/tarefas_template?id=eq.${templateId}`, { method: 'PATCH', body: JSON.stringify({ observacao }) }, token)
  return observacao
}

// o contador do menu escuta este aviso e se atualiza na hora
const avisarMudanca = () => window.dispatchEvent(new Event('tarefas-mudaram'))

export async function toggleExecucao(id, currentStatus, token) {
  const next = currentStatus === 'concluido' ? 'pendente' : 'concluido'
  await sbFetch(
    `/rest/v1/tarefas_execucao?id=eq.${id}`,
    { method: 'PATCH', body: JSON.stringify({ status: next }) },
    token
  )
  avisarMudanca()
  return next
}

// Find existing execution for template+date (avoid duplicates)
async function findExecucao(templateId, data, token) {
  const result = await sbFetch(
    `/rest/v1/tarefas_execucao?template_id=eq.${templateId}&data=eq.${data}&select=id,status`,
    {},
    token
  )
  return Array.isArray(result) && result.length > 0 ? result[0] : null
}

// Find execution by como_id (for bidirectional sync)
async function findExecucaoByComo(comoId, token) {
  const result = await sbFetch(
    `/rest/v1/tarefas_execucao?como_id=eq.${comoId}&select=id,status,data`,
    {},
    token
  )
  return Array.isArray(result) && result.length > 0 ? result[0] : null
}

// Find execucao template linked to a como
async function findTemplateByComo(comoId, token) {
  const result = await sbFetch(
    `/rest/v1/tarefas_template?como_id=eq.${comoId}&select=id`,
    {},
    token
  )
  return Array.isArray(result) && result.length > 0 ? result[0] : null
}

export async function createTarefaComExecucao(
  { grupo_id, empresa_id, projeto_id, criado_por, usuario_id, titulo, tipo_atividade_id,
    observacao, recorrencia_tipo, data_pontual },
  token
) {
  const tmplBody = {
    grupo_id, empresa_id, projeto_id, criado_por,
    usuario_responsavel_id: usuario_id,
    titulo, tipo: recorrencia_tipo !== 'nenhuma' ? 'recorrente' : 'pontual',
    tipo_atividade_id, observacao,
    recorrencia_tipo: recorrencia_tipo || 'nenhuma',
    recorrente: recorrencia_tipo !== 'nenhuma',
    data_pontual,
    ativo: true,
  }
  const tmplData = await sbFetch('/rest/v1/tarefas_template', { method: 'POST', body: JSON.stringify(tmplBody) }, token)
  const tmpl = Array.isArray(tmplData) ? tmplData[0] : tmplData
  if (!tmpl?.id) throw new Error('Erro ao criar template')

  // Check for duplicate before creating
  const existing = await findExecucao(tmpl.id, data_pontual, token)
  if (!existing) {
    await sbFetch(
      '/rest/v1/tarefas_execucao',
      {
        method: 'POST',
        body: JSON.stringify({
          template_id: tmpl.id, projeto_id, usuario_id,
          empresa_id, grupo_id, data: data_pontual, status: 'pendente',
        }),
      },
      token
    )
  }
  return tmpl
}

// Generates missing executions for recurring templates within a date range
export async function gerarExecucoesRecorrentes(grupoId, weekDates, token) {
  const templates = await getTemplatesRecorrentes(grupoId, token)
  if (!templates.length) return

  const from = dk(weekDates[0])
  const to = dk(weekDates[weekDates.length - 1])

  // Get existing executions in this range to avoid duplicates
  const existing = await sbFetch(
    `/rest/v1/tarefas_execucao?data=gte.${from}&data=lte.${to}&select=template_id,data`,
    {},
    token
  )
  const existingSet = new Set((existing || []).map(e => `${e.template_id}_${e.data}`))

  for (const tmpl of templates) {
    if (!tmpl.data_pontual) continue
    const baseDate = new Date(tmpl.data_pontual + 'T00:00:00')

    for (const weekDate of weekDates) {
      let matches = false
      if (tmpl.recorrencia_tipo === 'semanal') {
        matches = weekDate.getDay() === baseDate.getDay() && weekDate >= baseDate
      } else if (tmpl.recorrencia_tipo === 'mensal') {
        matches = weekDate.getDate() === baseDate.getDate() && weekDate >= baseDate
      }
      if (!matches) continue
      // sábado e domingo só daqui para frente: não cria tarefa já vencida em semana antiga
      if ([0, 6].includes(weekDate.getDay()) && dk(weekDate) < dk(new Date())) continue

      const dateStr = dk(weekDate)
      const key = `${tmpl.id}_${dateStr}`
      if (existingSet.has(key)) continue
      if (dateStr === tmpl.data_pontual) continue

      await sbFetch(
        '/rest/v1/tarefas_execucao',
        {
          method: 'POST',
          body: JSON.stringify({
            template_id: tmpl.id,
            projeto_id: tmpl.projeto_id,
            usuario_id: tmpl.usuario_responsavel_id,
            empresa_id: tmpl.empresa_id,
            grupo_id: grupoId,
            data: dateStr,
            status: 'pendente',
          }),
        },
        token
      )
      existingSet.add(key)
    }
  }
}

export async function desativarRecorrencia(templateId, token) {
  await sbFetch(
    `/rest/v1/tarefas_template?id=eq.${templateId}`,
    { method: 'PATCH', body: JSON.stringify({ ativo: false, recorrencia_tipo: 'nenhuma' }) },
    token
  )
}

export async function excluirTarefaCompleta(templateId, token) {
  await sbFetch(`/rest/v1/tarefas_template?id=eq.${templateId}`, { method: 'DELETE' }, token)
  avisarMudanca()
}

export async function updateExecucao(execId, fields, token) {
  await sbFetch(
    `/rest/v1/tarefas_execucao?id=eq.${execId}`,
    { method: 'PATCH', body: JSON.stringify(fields) },
    token
  )
  avisarMudanca()
}

// Tarefa que não repete: nome, detalhes, tipo, empresa, projeto e repetição ficam no modelo, não na execução
export async function updateTemplateUnico(templateId, { titulo, observacao, empresa_id, tipo_atividade_id, projeto_id, usuario_id, recorrencia_tipo, data }, token) {
  const repete = !!recorrencia_tipo && recorrencia_tipo !== 'nenhuma'
  await sbFetch(
    `/rest/v1/tarefas_template?id=eq.${templateId}`,
    {
      method: 'PATCH',
      body: JSON.stringify({
        titulo, observacao, empresa_id, tipo_atividade_id, projeto_id,
        data_pontual: data, recorrencia_tipo, recorrente: repete,
        ...(repete ? { usuario_responsavel_id: usuario_id } : {}),
      })
    },
    token
  )
}

export async function updateTemplateAndFuture(templateId, execId, { titulo, observacao, empresa_id, tipo_atividade_id, projeto_id, usuario_id, recorrencia_tipo, data }, token) {
  await sbFetch(
    `/rest/v1/tarefas_template?id=eq.${templateId}`,
    {
      method: 'PATCH',
      body: JSON.stringify({
        titulo, observacao, empresa_id, tipo_atividade_id, projeto_id,
        usuario_responsavel_id: usuario_id,
        recorrencia_tipo,
        recorrente: recorrencia_tipo !== 'nenhuma',
        data_pontual: data,
      })
    },
    token
  )
  const today = dk(new Date())
  await sbFetch(
    `/rest/v1/tarefas_execucao?template_id=eq.${templateId}&data=gte.${today}`,
    { method: 'PATCH', body: JSON.stringify({ usuario_id, empresa_id, projeto_id }) },
    token
  )
}

// Sync COMO status to planejador (when marking done in project)
export async function syncComoStatusToCalendar(comoId, status, token) {
  const exec = await findExecucaoByComo(comoId, token)
  if (exec) {
    await sbFetch(
      `/rest/v1/tarefas_execucao?id=eq.${exec.id}`,
      { method: 'PATCH', body: JSON.stringify({ status }) },
      token
    )
  }
  avisarMudanca()
}

// Sync planejador execution status to COMO (when marking done in calendar)
export async function syncExecucaoStatusToComo(execucao, status, token) {
  if (!execucao.como_id) return
  await sbFetch(
    `/rest/v1/como?id=eq.${execucao.como_id}`,
    { method: 'PATCH', body: JSON.stringify({ status }) },
    token
  )
  avisarMudanca()
}

// Create/update calendar entry for a COMO (no duplicates)
export async function syncComoToCalendar({ grupo_id, empresa_id, projeto_id, criado_por, responsavel_id, texto, data_prazo, como_id }, token) {
  // Check if template already exists for this como
  if (como_id) {
    const existingExec = await findExecucaoByComo(como_id, token)
    if (existingExec) {
      // Already exists — just update status if needed
      return existingExec
    }
  }

  const tmplBody = {
    grupo_id, empresa_id, projeto_id, criado_por,
    usuario_responsavel_id: responsavel_id,
    titulo: texto, tipo: 'pontual',
    recorrencia_tipo: 'nenhuma',
    data_pontual: data_prazo, ativo: true,
  }
  const tmplData = await sbFetch('/rest/v1/tarefas_template', { method: 'POST', body: JSON.stringify(tmplBody) }, token)
  const tmpl = Array.isArray(tmplData) ? tmplData[0] : tmplData
  if (!tmpl?.id) return

  // Check for duplicate execution
  const existing = await findExecucao(tmpl.id, data_prazo, token)
  if (!existing) {
    await sbFetch(
      '/rest/v1/tarefas_execucao',
      {
        method: 'POST',
        body: JSON.stringify({
          template_id: tmpl.id, projeto_id,
          usuario_id: responsavel_id, empresa_id,
          grupo_id, data: data_prazo, status: 'pendente',
          como_id: como_id || null,
        }),
      },
      token
    )
  }
}
