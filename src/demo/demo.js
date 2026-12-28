/**
 * Modo demonstração — SÓ no localhost (npm run dev). Nunca vai para o build de produção.
 * Intercepta as chamadas ao Supabase e responde com dados de exemplo guardados no
 * localStorage, sem tocar no banco real. Entrar: http://localhost:5191/?demo
 * Sair: botão "Sair" do sistema (apaga a sessão e os dados de exemplo).
 */
const CHAVE_DB = 'planejador_demo_db'
const CHAVE_LIGADO = 'planejador_demo'
const TOKEN = 'demo-token'

export function demoLigado() {
  return localStorage.getItem(CHAVE_LIGADO) === '1'
}

// ---------- dados de exemplo ----------
function dia(offset) {
  const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + offset)
  return d.toISOString().slice(0, 10)
}
function segundaMais(n) {
  const d = new Date(); const w = d.getDay()
  d.setDate(d.getDate() - w + (w === 0 ? -6 : 1) + n); d.setHours(12, 0, 0, 0)
  return d.toISOString().slice(0, 10)
}

function semear() {
  const agora = Date.now()
  let seq = 0
  const ts = () => new Date(agora - 100000 + (seq++) * 1000).toISOString()
  const G = 'g1'
  const db = {
    grupos: [{ id: G, nome: 'Grupo Demonstração', created_at: ts() }],
    usuarios: [
      { id: 'u1', nome: 'Usuário Demo', email: 'demo@planejador.local', role: 'admin', grupo_id: G, created_at: ts() },
      { id: 'u2', nome: 'Ana Souza', email: 'ana@exemplo.com', role: 'gestor', grupo_id: G, created_at: ts() },
      { id: 'u3', nome: 'Bruno Lima', email: 'bruno@exemplo.com', role: 'colaborador', grupo_id: G, created_at: ts() },
      { id: 'u4', nome: 'Carla Dias', email: 'carla@exemplo.com', role: 'colaborador', grupo_id: G, created_at: ts() },
    ],
    empresas: [
      { id: 'e1', grupo_id: G, nome: 'Matriz', cor: '#534AB7', ativo: true, created_at: ts() },
      { id: 'e2', grupo_id: G, nome: 'Filial Sul', cor: '#0B6E4F', ativo: true, created_at: ts() },
    ],
    tipos_atividade: [
      { id: 't1', grupo_id: G, nome: 'Reunião', cor: '#534AB7', ativo: true, created_at: ts() },
      { id: 't2', grupo_id: G, nome: 'Visita', cor: '#0B6E4F', ativo: true, created_at: ts() },
      { id: 't3', grupo_id: G, nome: 'Ligação', cor: '#B07010', ativo: true, created_at: ts() },
      { id: 't4', grupo_id: G, nome: 'Relatório', cor: '#D94040', ativo: true, created_at: ts() },
    ],
    projetos: [
      { id: 'p1', grupo_id: G, empresa_id: 'e1', nome: 'Lançamento do produto X', descricao: 'Colocar o produto X no mercado até o fim do trimestre.', status: 'ativo', cor: '#534AB7', data_inicio: dia(-20), data_fim: dia(40), created_at: ts() },
      { id: 'p2', grupo_id: G, empresa_id: 'e2', nome: 'Reforma da loja Sul', descricao: 'Reformar a fachada e o salão da filial.', status: 'ativo', cor: '#0B6E4F', data_inicio: dia(-10), data_fim: dia(25), created_at: ts() },
    ],
    metas: [
      { id: 'm1', projeto_id: 'p1', grupo_id: G, nome: 'Faturamento', tipo: 'moeda', valor_meta: 150000, valor_atual: 62000, created_at: ts() },
      { id: 'm2', projeto_id: 'p1', grupo_id: G, nome: 'Clientes novos', tipo: 'numero', valor_meta: 40, valor_atual: 17, created_at: ts() },
      { id: 'm3', projeto_id: 'p2', grupo_id: G, nome: 'Obra concluída', tipo: 'percentual', valor_meta: 100, valor_atual: 35, created_at: ts() },
    ],
    pq: [
      { id: 'pq1', projeto_id: 'p1', grupo_id: G, texto: 'Aumentar o faturamento com uma linha nova', ordem: 1, created_at: ts() },
      { id: 'pq2', projeto_id: 'p2', grupo_id: G, texto: 'Atrair mais clientes para a loja', ordem: 1, created_at: ts() },
    ],
    oq: [
      { id: 'oq1', pq_id: 'pq1', projeto_id: 'p1', grupo_id: G, texto: 'Definir preço e embalagem', ordem: 1, created_at: ts() },
      { id: 'oq2', pq_id: 'pq1', projeto_id: 'p1', grupo_id: G, texto: 'Campanha de lançamento', ordem: 2, created_at: ts() },
      { id: 'oq3', pq_id: 'pq2', projeto_id: 'p2', grupo_id: G, texto: 'Nova fachada', ordem: 1, created_at: ts() },
    ],
    como: [
      { id: 'c1', oq_id: 'oq1', projeto_id: 'p1', grupo_id: G, texto: 'Pesquisar preços da concorrência', responsavel_id: 'u2', status: 'concluido', tipo_prazo: 'data', data_prazo: dia(-6), depende_de: null, ordem: 1, created_at: ts() },
      { id: 'c2', oq_id: 'oq1', projeto_id: 'p1', grupo_id: G, texto: 'Aprovar arte da embalagem', responsavel_id: 'u3', status: 'em_andamento', tipo_prazo: 'data', data_prazo: dia(2), depende_de: 'c1', ordem: 2, created_at: ts() },
      { id: 'c3', oq_id: 'oq2', projeto_id: 'p1', grupo_id: G, texto: 'Contratar fotos do produto', responsavel_id: 'u4', status: 'pendente', tipo_prazo: 'data', data_prazo: dia(-2), depende_de: null, ordem: 1, created_at: ts() },
      { id: 'c4', oq_id: 'oq3', projeto_id: 'p2', grupo_id: G, texto: 'Fechar orçamento com a empreiteira', responsavel_id: 'u2', status: 'pendente', tipo_prazo: 'data', data_prazo: dia(5), depende_de: null, ordem: 1, created_at: ts() },
    ],
    tarefas_template: [],
    tarefas_execucao: [],
    notificacoes: [
      { id: 'n1', usuario_id: 'u1', titulo: 'Tarefa atrasada', mensagem: 'Contratar fotos do produto passou do prazo.', lida: false, created_at: ts() },
      { id: 'n2', usuario_id: 'u1', titulo: 'Bem-vindo', mensagem: 'Este é o modo demonstração do Planejador.', lida: false, created_at: ts() },
    ],
  }
  // tarefas da semana (segunda = 0 ... sexta = 4)
  const tarefas = [
    ['Reunião de alinhamento da semana', 'e1', 't1', 'p1', 'u1', 0, 'semanal', 'concluido'],
    ['Ligar para fornecedores de embalagem', 'e1', 't3', 'p1', 'u3', 0, 'nenhuma', 'concluido'],
    ['Visitar a obra da loja Sul', 'e2', 't2', 'p2', 'u2', 1, 'nenhuma', 'concluido'],
    ['Relatório de vendas', 'e1', 't4', null, 'u4', 1, 'nenhuma', 'concluido'],
    ['Aprovar arte da embalagem', 'e1', 't1', 'p1', 'u3', 2, 'nenhuma', 'pendente'],
    ['Conferir estoque', 'e2', 't4', null, 'u4', 3, 'nenhuma', 'pendente'],
    ['Reunião com a empreiteira', 'e2', 't1', 'p2', 'u2', 3, 'nenhuma', 'concluido'],
    ['Fechamento da semana', 'e1', 't4', null, 'u1', 4, 'nenhuma', 'pendente'],
  ]
  tarefas.forEach(([titulo, emp, tipo, proj, user, d, rec, status], i) => {
    const data = segundaMais(d)
    db.tarefas_template.push({ id: `tt${i}`, grupo_id: G, empresa_id: emp, projeto_id: proj, criado_por: 'u1', usuario_responsavel_id: user, titulo, tipo: rec === 'nenhuma' ? 'pontual' : 'recorrente', tipo_atividade_id: tipo, observacao: '', recorrencia_tipo: rec, recorrente: rec !== 'nenhuma', data_pontual: data, ativo: true, como_id: null, created_at: ts() })
    db.tarefas_execucao.push({ id: `te${i}`, template_id: `tt${i}`, projeto_id: proj, usuario_id: user, empresa_id: emp, grupo_id: G, data, status, como_id: null, created_at: ts() })
  })
  // uma tarefa atrasada da semana passada (aparece em Atrasadas)
  db.tarefas_template.push({ id: 'ttA', grupo_id: G, empresa_id: 'e1', projeto_id: 'p1', criado_por: 'u1', usuario_responsavel_id: 'u3', titulo: 'Enviar proposta ao cliente', tipo: 'pontual', tipo_atividade_id: 't3', observacao: '', recorrencia_tipo: 'nenhuma', recorrente: false, data_pontual: segundaMais(-3), ativo: true, como_id: null, created_at: ts() })
  db.tarefas_execucao.push({ id: 'teA', template_id: 'ttA', projeto_id: 'p1', usuario_id: 'u3', empresa_id: 'e1', grupo_id: G, data: segundaMais(-3), status: 'pendente', como_id: null, created_at: ts() })
  return db
}

function lerDb() {
  try { const d = JSON.parse(localStorage.getItem(CHAVE_DB)); if (d) return d } catch {}
  const d = semear(); salvarDb(d); return d
}
function salvarDb(db) { localStorage.setItem(CHAVE_DB, JSON.stringify(db)) }

// ---------- mini PostgREST ----------
const FK = {
  empresas: ['empresa_id'], projetos: ['projeto_id'], tipos_atividade: ['tipo_atividade_id'],
  tarefas_template: ['template_id'], grupos: ['grupo_id'], usuarios: ['responsavel_id', 'usuario_id'],
}

function parseSelect(s) {
  // "*,a(x,b(y))" -> [{col:'*'},{rel:'a', cols:[...]}]
  const out = []; let i = 0
  function lista() {
    const itens = []
    while (i < s.length && s[i] !== ')') {
      let nome = ''
      while (i < s.length && !',()'.includes(s[i])) nome += s[i++]
      if (s[i] === '(') { i++; const cols = lista(); i++; itens.push({ rel: nome.trim(), cols }) }
      else itens.push({ col: nome.trim() })
      if (s[i] === ',') i++
    }
    return itens
  }
  out.push(...lista())
  return out
}

function projetar(db, tabela, row, campos) {
  if (!campos) return { ...row }
  const r = {}
  for (const c of campos) {
    if (c.col === '*') Object.assign(r, row)
    else if (c.col) r[c.col] = row[c.col] ?? null
    else if (c.rel) {
      const fk = (FK[c.rel] || []).find(k => k in row)
      const alvo = fk ? (db[c.rel] || []).find(x => x.id === row[fk]) : null
      r[c.rel] = alvo ? projetar(db, c.rel, alvo, c.cols) : null
    }
  }
  return r
}

function passa(row, col, expr) {
  const v = row[col]
  const s = v === null || v === undefined ? null : String(v)
  if (expr === 'is.null') return v == null
  if (expr === 'not.is.null') return v != null
  const p = expr.indexOf('.'); const op = expr.slice(0, p); const val = decodeURIComponent(expr.slice(p + 1))
  switch (op) {
    case 'eq': return s === val
    case 'neq': return s !== val
    case 'lt': return s !== null && s < val
    case 'lte': return s !== null && s <= val
    case 'gt': return s !== null && s > val
    case 'gte': return s !== null && s >= val
    case 'in': return val.replace(/^\(|\)$/g, '').split(',').includes(s)
    default: return true
  }
}

// or=(a.eq.1,and(b.eq.2,c.lt.3)) como no PostgREST
function partes(t) {
  const r = []; let n = 0, a = ''
  for (const c of t) { if (c === '(') n++; if (c === ')') n--; if (c === ',' && !n) { r.push(a); a = '' } else a += c }
  return [...r, a]
}
function condicao(row, c) {
  const g = c.match(/^(and|or)\((.*)\)$/)
  if (g) return partes(g[2])[g[1] === 'or' ? 'some' : 'every'](x => condicao(row, x))
  const p = c.indexOf('.')
  return passa(row, c.slice(0, p), c.slice(p + 1))
}

function filtrar(rows, params) {
  return rows.filter(row => {
    for (const [k, v] of params) {
      if (['select', 'order', 'limit', 'offset'].includes(k)) continue
      if (k === 'or' ? !condicao(row, 'or' + v) : !passa(row, k, v)) return false
    }
    return true
  })
}

function ordenar(rows, order) {
  if (!order) return rows
  const regras = order.split(',').map(o => { const [c, dir] = o.split('.'); return [c, dir === 'desc' ? -1 : 1] })
  return [...rows].sort((a, b) => {
    for (const [c, d] of regras) {
      const x = a[c], y = b[c]
      if (x === y) continue
      if (x == null) return 1
      if (y == null) return -1
      return (x < y ? -1 : 1) * d
    }
    return 0
  })
}

const id = () => (crypto.randomUUID ? crypto.randomUUID() : 'x' + Math.random().toString(36).slice(2))
const json = (dados, status = 200) => new Response(dados === null ? null : JSON.stringify(dados), { status, headers: { 'Content-Type': 'application/json' } })

function rest(caminho, metodo, corpo) {
  const db = lerDb()
  const [rota, qs = ''] = caminho.split('?')
  const tabela = rota.replace('/rest/v1/', '')
  if (!db[tabela]) db[tabela] = []
  const params = [...new URLSearchParams(qs).entries()]
  const sel = new URLSearchParams(qs).get('select')
  const campos = sel ? parseSelect(sel) : null

  if (metodo === 'GET') {
    let rows = ordenar(filtrar(db[tabela], params), new URLSearchParams(qs).get('order'))
    const lim = Number(new URLSearchParams(qs).get('limit')); if (lim) rows = rows.slice(0, lim)
    return json(rows.map(r => projetar(db, tabela, r, campos)))
  }
  if (metodo === 'POST') {
    const lista = (Array.isArray(corpo) ? corpo : [corpo]).map(o => ({ id: id(), created_at: new Date().toISOString(), ...o }))
    db[tabela].push(...lista); salvarDb(db)
    return json(lista, 201)
  }
  if (metodo === 'PATCH') {
    const alvo = filtrar(db[tabela], params)
    alvo.forEach(r => Object.assign(r, corpo)); salvarDb(db)
    return json(alvo)
  }
  if (metodo === 'DELETE') {
    const alvo = new Set(filtrar(db[tabela], params).map(r => r.id))
    db[tabela] = db[tabela].filter(r => !alvo.has(r.id))
    if (tabela === 'tarefas_template') db.tarefas_execucao = db.tarefas_execucao.filter(e => !alvo.has(e.template_id))
    salvarDb(db)
    return json(null, 204)
  }
  return json({ message: 'não suportado no modo demonstração' }, 400)
}

// ---------- liga ----------
export function instalarDemo(SB_URL) {
  const original = window.fetch.bind(window)
  const usuario = { id: 'u1', email: 'demo@planejador.local', role: 'authenticated' }
  window.fetch = async (url, opts = {}) => {
    const u = String(url)
    // na versão da Ozy o endereço é o do próprio site (SB_URL vazio)
    if (!demoLigado() || SB_URL == null || !u.startsWith(SB_URL || '/')) return original(url, opts)
    const caminho = u.slice(SB_URL.length)
    const metodo = (opts.method || 'GET').toUpperCase()
    let corpo = null
    try { corpo = opts.body ? JSON.parse(opts.body) : null } catch {}
    if (caminho.startsWith('/auth/v1/user')) return json(usuario)
    if (caminho.startsWith('/auth/v1/token')) return json({ access_token: TOKEN, refresh_token: TOKEN, user: usuario })
    if (caminho.startsWith('/auth/v1/logout')) {
      localStorage.removeItem(CHAVE_LIGADO); localStorage.removeItem(CHAVE_DB)
      return json(null, 204)
    }
    if (caminho.startsWith('/functions/v1/criar-usuario')) {
      const db = lerDb()
      const novo = { id: id(), nome: corpo.nome, email: corpo.email, role: corpo.role, grupo_id: corpo.grupo_id, created_at: new Date().toISOString() }
      db.usuarios.push(novo); salvarDb(db)
      return json({ ok: true, usuario: novo })
    }
    if (caminho.startsWith('/rest/v1/')) return rest(caminho, metodo, corpo)
    if (caminho.startsWith('/api/projeto/link')) {
      const db = lerDb(), links = db.links || (db.links = {})
      const l = links[corpo.projeto]
      if (corpo.acao === 'salvar') links[corpo.projeto] = { codigo: l?.codigo || 'demo-' + corpo.projeto, para: corpo.para, mostra: corpo.mostra, senha: corpo.comSenha ? corpo.senha || l?.senha : '', visitas: 0 }
      if (corpo.acao === 'desligar') delete links[corpo.projeto]
      salvarDb(db)
      const x = links[corpo.projeto]
      return json({ link: x ? { ...x, senha: !!x.senha, url: `${location.origin}/acompanhar/${x.codigo}` } : null })
    }
    if (caminho.startsWith('/api/acompanhar')) {
      const db = lerDb(), [pid, l] = Object.entries(db.links || {}).find(([, x]) => x.codigo === corpo.c) || []
      if (!l) return json({ error: 'Link desligado.' }, 404)
      if (l.senha && corpo.passe !== l.senha && corpo.senha !== l.senha) return json({ de: 'Empresa Demo', error: corpo.senha ? 'Senha incorreta.' : '' }, 401)
      const p = db.projetos.find(x => x.id === pid), m = l.mostra
      return json({ de: 'Empresa Demo', para: l.para, hoje: dia(0), passe: l.senha, projeto: { ...p, descricao: m.descricao ? p.descricao : null }, metas: m.metas ? db.metas.filter(x => x.projeto_id === pid) : [],
        pqs: db.pq.filter(x => x.projeto_id === pid).map(x => ({ texto: x.texto, oqs: db.oq.filter(o => o.pq_id === x.id).map(o => ({ texto: o.texto, comos: db.como.filter(c => c.oq_id === o.id).map(c => ({ texto: c.texto, status: c.status, prazo: c.data_prazo, quem: m.quem ? db.usuarios.find(u => u.id === c.responsavel_id)?.nome : null })) })) })) })
    }
    return json({ message: 'não suportado no modo demonstração' }, 400)
  }
}

export function entrarNaDemo() {
  localStorage.setItem(CHAVE_LIGADO, '1')
  localStorage.setItem('sb_token', TOKEN)
  localStorage.setItem('sb_refresh', TOKEN)
}
