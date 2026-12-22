import { useEffect, useRef, useState } from 'react'
import { Janela } from '../ui/Janela'
import { Icon } from '../ui/Icon'
import { CampoTitulo } from '../ui/CampoTitulo'
import { onda, festa } from '../ui/FundoVivo'
import { firstWord } from '../../utils/stringUtils'
import { Prop } from '../planejador/TarefaModal'
import base from '../planejador/TarefaModal.module.css'
import s from './PessoaJanela.module.css'

/*
  Nova pessoa, na mesma janela em etapas da Nova tarefa: quem é, o que pode fazer, onde atua.
  A senha já vem pronta, e no fim o acesso aparece inteiro para copiar: depois disso ninguém mais consegue vê-la.
*/
const EXEMPLOS = ['Maria Silva', 'João Pereira', 'Ana Costa', 'Lucas Rocha']
const FUNCOES = [
  { id: 'colaborador', nome: 'Colaborador', tx: 'Acompanha e conclui as próprias tarefas.' },
  { id: 'gestor', nome: 'Gestor', tx: 'Acompanha a equipe toda, cria projetos e cadastra pessoas.' },
  { id: 'admin', nome: 'Administrador', tx: 'Faz tudo, inclusive empresas e ajustes.' },
]
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// 3 blocos de 4, sem letras e números que se confundem (i, l, 1, o, 0)
function novaSenha() {
  const abc = 'abcdefghjkmnpqrstuvwxyz23456789'
  const saida = []
  while (saida.length < 12) {
    for (const n of crypto.getRandomValues(new Uint8Array(24))) if (n < 248 && saida.length < 12) saida.push(abc[n % 31])
  }
  return saida.join('').match(/.{4}/g).join('-')
}

export function PessoaJanela({ isOpen, onClose, empresas, usuarios = [], podeAdmin, onSave }) {
  const passos = [
    { id: 'quem', r: 'Quem', q: 'Quem vai entrar?', forma: 'oque' },
    { id: 'funcao', r: 'Função', q: 'O que essa pessoa pode fazer?', forma: 'onde' },
    ...(empresas.length > 1 ? [{ id: 'onde', r: 'Empresas', q: 'Em quais empresas ela atua?', forma: 'quando' }] : []),
  ]
  const [passo, setPasso] = useState(0)
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [role, setRole] = useState('colaborador')
  const [emps, setEmps] = useState([])
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState(null)
  const [tremer, setTremer] = useState(0)
  const [exemplo, setExemplo] = useState(0)
  const [pronto, setPronto] = useState(false)
  const [copiado, setCopiado] = useState(false)
  const cNome = useRef(null)
  const cEmail = useRef(null)
  const cSenha = useRef(null)
  const cAcesso = useRef(null)
  const campos = { nome: cNome, email: cEmail, senha: cSenha }

  function limpar() {
    setPasso(0); setNome(''); setEmail(''); setSenha(novaSenha()); setRole('colaborador')
    setEmps(empresas.length === 1 ? [empresas[0].id] : [])
    setSalvando(false); setErro(null); setPronto(false); setCopiado(false)
  }
  useEffect(() => { if (isOpen) limpar() }, [isOpen]) // eslint-disable-line
  useEffect(() => {
    if (!isOpen || nome) return
    const t = setInterval(() => setExemplo(x => (x + 1) % EXEMPLOS.length), 2600)
    return () => clearInterval(t)
  }, [isOpen, nome])
  useEffect(() => {
    if (!isOpen || pronto) return
    if (passo > 0) { onda({ cor: 'azul', forca: 1, largura: 64, vel: 1.25 }); return }
    const t = setTimeout(() => (campos[erro?.campo] || cNome).current?.focus(), 150)
    return () => clearTimeout(t)
  }, [isOpen, passo, pronto]) // eslint-disable-line

  const atual = passos[Math.min(passo, passos.length - 1)]
  const ultimo = passo >= passos.length - 1
  const mail = email.trim().toLowerCase()

  function validar() {
    if (nome.trim().length < 2) return { campo: 'nome', tx: 'Escreva o nome da pessoa.' }
    if (!EMAIL.test(mail)) return { campo: 'email', tx: 'Digite um e-mail válido.' }
    const ja = usuarios.find(u => (u.email || '').toLowerCase() === mail)
    if (ja) return { campo: 'email', tx: `Este e-mail já é de ${ja.nome}.` }
    if (senha.trim().length < 6) return { campo: 'senha', tx: 'A senha precisa de 6 caracteres ou mais.' }
    return null
  }
  function falhar(e) { setErro(e); setTremer(t => t + 1); campos[e.campo]?.current?.focus() }
  const mudar = fn => e => { fn(e.target.value); setErro(null) }
  function irPara(i) {
    if (salvando) return
    if (i > 0) { const e = validar(); if (e) { setPasso(0); return falhar(e) } }
    setErro(null); setPasso(i)
  }
  const marcar = id => setEmps(l => l.includes(id) ? l.filter(x => x !== id) : [...l, id])
  const todas = emps.length === empresas.length

  async function salvar() {
    const e = validar()
    if (e) { setPasso(0); return falhar(e) }
    setSalvando(true); setErro(null)
    try {
      await onSave({ nome: nome.trim(), email: mail, senha: senha.trim(), role, empresa_ids: emps })
      setPronto(true); festa()
    } catch (x) {
      const tx = x instanceof TypeError ? 'Sem conexão agora. Tente de novo.' : x.message || 'Não foi possível cadastrar agora. Tente de novo.'
      const campo = /e-mail/i.test(tx) ? 'email' : /senha/i.test(tx) ? 'senha' : null
      if (campo) setPasso(0)
      falhar({ campo, tx })
    } finally { setSalvando(false) }
  }

  const primeiro = firstWord(nome.trim())
  const acesso = `Olá, ${primeiro}! Seu acesso ao Planejador:\n\nEndereço: ${location.origin}\n\nE-mail: ${mail}\n\nSenha: ${senha.trim()}`
  const podeEnviar = !!navigator.share && window.matchMedia('(pointer: coarse)').matches
  async function entregar() {
    if (podeEnviar) {
      try { await navigator.share({ text: acesso }); setCopiado(true); return } catch (e) { if (e.name === 'AbortError') return }
    }
    try { await navigator.clipboard.writeText(acesso); setCopiado(true) } catch {
      // sem permissão para copiar: deixa tudo selecionado para copiar à mão
      const r = document.createRange(); r.selectNodeContents(cAcesso.current)
      const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r)
    }
  }
  const rotuloEntregar = podeEnviar ? (copiado ? 'Enviar de novo' : 'Enviar acesso') : copiado ? 'Acesso copiado' : 'Copiar acesso'

  const err = c => erro?.campo === c
  const enter = fn => e => { if (e.key === 'Enter') { e.preventDefault(); fn() } }

  return (
    <Janela aberto={isOpen} onClose={onClose} travar={pronto || salvando}
      titulo={pronto ? `${primeiro} já pode entrar` : atual.q}
      forma={pronto ? 'criada' : atual.forma}
      kicker={pronto ? 'Pessoa cadastrada' : (
        <ol className={`${base.trilho} ${s.etapas}`}>
          {passos.map((p, i) => (
            <li key={p.id} className={[i < passo ? base.feito : '', i === passo ? base.agora : ''].join(' ')}>
              <button type="button" onClick={() => irPara(i)} aria-current={i === passo ? 'step' : undefined} aria-label={p.r}>
                <i><Icon name="check" size={10} /></i><span>{p.r}</span>
              </button>
            </li>
          ))}
        </ol>
      )}
      acoes={pronto ? [
        <button key="f" type="button" onClick={onClose}>Concluir</button>,
        <button key="c" type="button" className={base.principal} onClick={entregar}>{rotuloEntregar}</button>,
      ] : [
        <button key="v" type="button" disabled={salvando} onClick={() => passo === 0 ? onClose() : irPara(passo - 1)}>{passo === 0 ? 'Cancelar' : 'Voltar'}</button>,
        <button key="s" type="button" className={base.principal} disabled={salvando} onClick={() => ultimo ? salvar() : irPara(passo + 1)}>
          {salvando ? 'Cadastrando…' : ultimo ? 'Cadastrar pessoa' : 'Continuar'}
        </button>,
      ]}>

      {pronto ? <>
        <p className={s.nota}>Envie este acesso agora. Por segurança, a senha não aparece de novo.</p>
        <dl className={s.acesso} ref={cAcesso}>
          <div><dt>Endereço</dt><dd>{location.host}</dd></div>
          <div><dt>E-mail</dt><dd>{mail}</dd></div>
          <div><dt>Senha</dt><dd className={s.senha}>{senha.trim()}</dd></div>
        </dl>
        <button type="button" className={s.link} onClick={limpar}><Icon name="mais" size={15} />Cadastrar outra pessoa</button>
      </> : atual.id === 'quem' ? <>
        <div className={base.campoTitulo} data-tremer={err('nome')}>
          <CampoTitulo campo={cNome} value={nome} onChange={mudar(setNome)} maxLength={120} autoComplete="off" aria-label="Nome completo" aria-invalid={err('nome')}
            onKeyDown={enter(() => cEmail.current?.focus())} />
          {!nome && <span className={base.exemplo} key={exemplo} aria-hidden="true">{EXEMPLOS[exemplo]}</span>}
          <span className={base.risco} style={{ '--w': Math.min(1, nome.length / 24) }} />
        </div>
        <div className={`${base.props} ${s.props}`}>
          <Prop icone="user-id-bold-duotone" rotulo="E-mail para entrar">
            <input ref={cEmail} className={s.campo} type="email" inputMode="email" autoCapitalize="none" autoComplete="off" spellCheck={false} maxLength={200}
              value={email} onChange={mudar(setEmail)} placeholder="nome@empresa.com.br" aria-label="E-mail" aria-invalid={err('email')}
              onKeyDown={enter(() => irPara(1))} />
          </Prop>
          <Prop icone="verified-check-bold-duotone" rotulo="Senha de acesso">
            <div className={s.comBotao}>
              <input ref={cSenha} className={`${s.campo} ${s.senha}`} type="text" autoCapitalize="none" autoComplete="off" spellCheck={false} maxLength={100}
                value={senha} onChange={mudar(setSenha)} aria-label="Senha" aria-invalid={err('senha')}
                onKeyDown={enter(() => irPara(1))} />
              <button type="button" className={s.link} onClick={() => { setSenha(novaSenha()); setErro(null) }}><Icon name="repete" size={14} />Gerar outra</button>
            </div>
          </Prop>
        </div>
      </> : atual.id === 'funcao' ? (
        <ul className={`${base.pessoas} ${s.lista}`} role="radiogroup" aria-label="Função">
          {FUNCOES.filter(f => f.id !== 'admin' || podeAdmin).map(f => (
            <li key={f.id} className={role === f.id ? base.pessoaOn : ''}>
              <button type="button" role="radio" aria-checked={role === f.id} onClick={() => setRole(f.id)}>
                <i className={base.estacao}><Icon name="check" size={12} /></i>
                <span><b>{f.nome}</b>{f.tx}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : <>
        <div className={s.cab}>
          <p className={s.nota}>Opcional. Serve para organizar a equipe, não limita o que a pessoa vê.</p>
          <button type="button" className={s.link} onClick={() => setEmps(todas ? [] : empresas.map(e => e.id))}>{todas ? 'Desmarcar todas' : 'Marcar todas'}</button>
        </div>
        <ul className={`${base.pessoas} ${s.empresas}`}>
          {empresas.map(e => (
            <li key={e.id} className={emps.includes(e.id) ? base.pessoaOn : ''}>
              <button type="button" role="checkbox" aria-checked={emps.includes(e.id)} onClick={() => marcar(e.id)}>
                <i className={base.estacao}><Icon name="check" size={12} /></i><span>{e.nome}</span>
              </button>
            </li>
          ))}
        </ul>
      </>}
      {erro && !pronto && <p className={base.erro} key={'e' + tremer} role="alert">{erro.tx}</p>}
    </Janela>
  )
}
