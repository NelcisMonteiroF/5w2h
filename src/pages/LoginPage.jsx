import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useApp } from '../context/AppContext'
import { EntrarGoogle } from '../components/auth/EntrarGoogle'
import { ligarFundoLogin } from '../components/auth/fundoLogin'
import { SB_URL, SB_KEY } from '../services/supabase'
import './login.css'

// Planos do Planejador: pensados por tamanho de equipe e quantidade de empresas do grupo
const PLANOS = [
  { id: 'essencial', nome: 'Essencial', preco: 0, lim: 'Até 3 pessoas', info: '1 empresa, semana e tarefas', curta: 'Grátis para sempre', cta: 'Criar conta grátis' },
  { id: 'equipe', nome: 'Equipe', preco: 59, lim: 'Até 15 pessoas', info: '3 empresas e projetos 5W2H', curta: 'R$ 59/mês, cancele quando quiser', cta: 'Assinar Equipe' },
  { id: 'grupo', nome: 'Grupo', preco: 149, lim: 'Sem limite', info: 'Empresas sem limite, metas e indicadores', curta: 'R$ 149/mês, cancele quando quiser', cta: 'Assinar Grupo' },
]

// Tela de entrada no mesmo padrão dos outros sistemas (Vinci, Ozy Assina, Cine Studio).
export function LoginPage() {
  const { login, loginComGoogle } = useAuth()
  const { refreshEmpresas, refreshUsuarios, refreshTipos } = useApp()
  const navigate = useNavigate()
  const arte = useRef(null)
  const [aba, setAba] = useState('criar')
  const [plano, setPlano] = useState('essencial')
  const [empresa, setEmpresa] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [verSenha, setVerSenha] = useState(false)
  const [loading, setLoading] = useState(false)
  const [loadingGoogle, setLoadingGoogle] = useState(false)
  const [error, setError] = useState('')
  const [criada, setCriada] = useState('')

  useEffect(() => ligarFundoLogin(arte.current), [])
  useEffect(() => { setError('') }, [aba])

  const p = PLANOS.find(x => x.id === plano)

  async function entrou() {
    await Promise.all([refreshEmpresas(), refreshUsuarios(), refreshTipos()])
    navigate('/planejador')
  }

  async function handleLogin(e) {
    e.preventDefault()
    if (!email || !password) { setError('Preencha e-mail e senha.'); return }
    setLoading(true); setError('')
    try {
      await login(email.trim(), password)
      await entrou()
    } catch (e) {
      setError(/invalid login credentials/i.test(e.message || '') ? 'E-mail ou senha incorretos.' : (e.message || 'E-mail ou senha incorretos.'))
    } finally { setLoading(false) }
  }

  async function handleCriar(e) {
    e.preventDefault()
    if (empresa.trim().length < 2) { setError('Informe o nome da empresa.'); return }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) { setError('Informe um e-mail válido.'); return }
    if (password.length < 6) { setError('A senha precisa de 6 caracteres ou mais.'); return }
    setLoading(true); setError('')
    try {
      const r = await fetch(`${SB_URL}/auth/v1/signup`, {
        method: 'POST',
        headers: { apikey: SB_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password, data: { empresa: empresa.trim(), plano } }),
      })
      const j = await r.json().catch(() => ({}))
      if (!r.ok) {
        const m = j.msg || j.error_description || j.message || ''
        throw new Error(/registered|exists/i.test(m) ? 'Este e-mail já tem conta. Use a aba Entrar.' : /password/i.test(m) ? 'Escolha uma senha mais forte.' : 'Não foi possível criar a conta.')
      }
      setCriada(email.trim())
    } catch (e) { setError(e.message) } finally { setLoading(false) }
  }

  async function handleGoogle(idToken) {
    setLoadingGoogle(true); setError('')
    try { await loginComGoogle(idToken); await entrou() }
    catch (e) { setError(e.message || 'Não foi possível entrar com o Google.') }
    finally { setLoadingGoogle(false) }
  }

  const senha = (
    <div className="gate-field gate-password">
      <label htmlFor="senha"><span>Senha</span></label>
      <input id="senha" type={verSenha ? 'text' : 'password'} autoComplete={aba === 'criar' ? 'new-password' : 'current-password'}
        placeholder={aba === 'criar' ? 'Crie uma senha' : 'Sua senha'} value={password} onChange={e => setPassword(e.target.value)} />
      <button type="button" onClick={() => setVerSenha(v => !v)}>{verSenha ? 'Ocultar' : 'Mostrar'}</button>
    </div>
  )

  return (
    <main className="gate">
      <section className="gate-art" ref={arte} aria-label="Planejador, gestão de tarefas e projetos">
        <header className="gate-top">
          <a href="/login" className="gate-brand">
            <img src="/marca/planejador-logo-branco.svg" alt="Planejador" />
            <span>5W2H</span>
          </a>
        </header>
        <div className="gate-copy">
          <p className="gate-kicker">Gestão de tarefas e projetos</p>
          <h1><span>Planeje.</span> <span>Delegue.</span> <span className="last">Conclua.</span></h1>
          <p className="gate-description">Cada tarefa com o quê, por quê, onde, quando, quem, como e quanto, organizada na semana da equipe.</p>
        </div>
        <dl className="gate-spec">
          <div><dt>Semana</dt><dd>Tarefas por dia</dd></div>
          <div><dt>Projetos</dt><dd>Plano 5W2H completo</dd></div>
          <div><dt>Equipe</dt><dd>Responsável por tarefa</dd></div>
          <div><dt>Atrasadas</dt><dd>Nada fica para trás</dd></div>
        </dl>
      </section>

      <section className="gate-side" aria-label="Entrar no Planejador">
        <div className="gate-fit">
          <div className="gate-box">
            <div className="gate-seal" aria-hidden="true"><img src="/marca/planejador-simbolo.svg" alt="" /></div>

            <div className={`gate-tabs${aba === 'criar' ? ' on-criar' : ''}`} role="tablist">
              <button type="button" role="tab" aria-selected={aba === 'entrar'} onClick={() => setAba('entrar')}>Entrar</button>
              <button type="button" role="tab" aria-selected={aba === 'criar'} onClick={() => setAba('criar')}>Criar conta</button>
              <i aria-hidden="true" />
            </div>

            {error && <p className="alert" role="status" aria-live="polite">{error}</p>}

            {aba === 'criar' ? (
              criada ? (
                <div className="gate-panel gate-pronto">
                  <h2>Confira seu e-mail</h2>
                  <p className="gate-lead">Enviamos um link para <b>{criada}</b>. Confirme o endereço e entre com a senha que você criou.</p>
                  <button className="gate-btn" type="button" onClick={() => { setCriada(''); setAba('entrar') }}>
                    <span>Ir para Entrar</span><span className="gate-arrow" aria-hidden="true">→</span>
                  </button>
                </div>
              ) : (
                <form className="gate-panel" onSubmit={handleCriar} noValidate key="criar">
                  <h2 className="gate-h-criar">Crie sua conta</h2>
                  <div className="plans" role="radiogroup" aria-label="Plano">
                    {PLANOS.map(x => (
                      <button key={x.id} type="button" role="radio" aria-checked={plano === x.id} className={`plan${plano === x.id ? ' on' : ''}`} onClick={() => setPlano(x.id)}>
                        <b>{x.nome}</b>
                        <span className="price">{x.preco ? <><span className="cur">R$</span>{x.preco}<small>/mês</small></> : 'Grátis'}</span>
                        <span className="lim">{x.lim}</span>
                      </button>
                    ))}
                  </div>
                  <p className="plan-info" key={plano}>
                    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    <span className="lg">{p.info} · {p.preco ? `R$ ${p.preco}/mês, cancele quando quiser` : 'grátis para sempre'}</span>
                    <span className="sh">{p.curta}</span>
                  </p>
                  <div className="gate-fields">
                    <label className="gate-field">
                      <span>Nome da empresa</span>
                      <input autoComplete="organization" placeholder="Nome da empresa" maxLength={120} value={empresa} onChange={e => setEmpresa(e.target.value)} />
                    </label>
                    <label className="gate-field">
                      <span>E-mail</span>
                      <input type="email" inputMode="email" autoComplete="email" autoCapitalize="none" placeholder="voce@empresa.com.br" value={email} onChange={e => setEmail(e.target.value)} />
                    </label>
                    {senha}
                    <button className="gate-btn" type="submit" disabled={loading}>
                      <span>{loading ? 'Criando…' : p.cta}</span><span className="gate-arrow" aria-hidden="true">→</span>
                    </button>
                  </div>
                </form>
              )
            ) : (
              <form className="gate-panel" onSubmit={handleLogin} noValidate key="entrar">
                <h2>Entrar</h2>
                <div className="gate-fields">
                  <label className="gate-field">
                    <span>E-mail</span>
                    <input type="email" inputMode="email" autoComplete="username" autoCapitalize="none" placeholder="voce@exemplo.com" value={email} onChange={e => setEmail(e.target.value)} />
                  </label>
                  {senha}
                  <button className="gate-btn" type="submit" disabled={loading || loadingGoogle}>
                    <span>{loading ? 'Entrando…' : 'Entrar'}</span><span className="gate-arrow" aria-hidden="true">→</span>
                  </button>
                </div>
                <div className="gate-or">ou</div>
                <EntrarGoogle onToken={handleGoogle} onErro={setError} ocupado={loadingGoogle} />
              </form>
            )}
          </div>
        </div>
      </section>
    </main>
  )
}
