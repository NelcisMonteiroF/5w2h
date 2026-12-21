import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useApp } from '../context/AppContext'
import { EntrarGoogle } from '../components/auth/EntrarGoogle'
import { ligarFundoLogin } from '../components/auth/fundoLogin'
import './login.css'

// Tela de entrada no mesmo padrão dos outros sistemas (Vinci, Ozy Assina, Cine Studio).
export function LoginPage() {
  const { login, loginComGoogle } = useAuth()
  const { refreshEmpresas, refreshUsuarios, refreshTipos } = useApp()
  const navigate = useNavigate()
  const arte = useRef(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [verSenha, setVerSenha] = useState(false)
  const [loading, setLoading] = useState(false)
  const [loadingGoogle, setLoadingGoogle] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => ligarFundoLogin(arte.current), [])

  async function entrou() {
    await Promise.all([refreshEmpresas(), refreshUsuarios(), refreshTipos()])
    navigate('/planejador')
  }

  async function handleLogin(e) {
    e.preventDefault()
    if (!email || !password) { setError('Preencha e-mail e senha.'); return }
    setLoading(true)
    setError('')
    try {
      await login(email.trim(), password)
      await entrou()
    } catch (e) {
      setError(/invalid login credentials/i.test(e.message || '') ? 'E-mail ou senha incorretos.' : (e.message || 'E-mail ou senha incorretos.'))
    } finally {
      setLoading(false)
    }
  }

  async function handleGoogle(idToken) {
    setLoadingGoogle(true)
    setError('')
    try {
      await loginComGoogle(idToken)
      await entrou()
    } catch (e) {
      setError(e.message || 'Não foi possível entrar com o Google.')
    } finally {
      setLoadingGoogle(false)
    }
  }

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
            <h2>Entrar</h2>

            {error && <p className="alert" role="status" aria-live="polite">{error}</p>}

            <form className="gate-fields" onSubmit={handleLogin} noValidate>
              <label className="gate-field">
                <span>E-mail</span>
                <input
                  type="email" inputMode="email" autoComplete="username" autoCapitalize="none"
                  placeholder="voce@exemplo.com" value={email} onChange={e => setEmail(e.target.value)}
                />
              </label>
              <div className="gate-field gate-password">
                <label htmlFor="senha"><span>Senha</span></label>
                <input
                  id="senha" type={verSenha ? 'text' : 'password'} autoComplete="current-password"
                  placeholder="Sua senha" value={password} onChange={e => setPassword(e.target.value)}
                />
                <button type="button" onClick={() => setVerSenha(v => !v)}>{verSenha ? 'Ocultar' : 'Mostrar'}</button>
              </div>
              <button className="gate-btn" type="submit" disabled={loading || loadingGoogle}>
                <span>{loading ? 'Entrando…' : 'Entrar'}</span><span className="gate-arrow" aria-hidden="true">→</span>
              </button>
            </form>

            <div className="gate-or">ou</div>
            <EntrarGoogle onToken={handleGoogle} onErro={setError} ocupado={loadingGoogle} />

            <p className="gate-legal">Sem acesso? Peça ao administrador para cadastrar o seu <span style={{ whiteSpace: 'nowrap' }}>e-mail</span>.</p>
          </div>
        </div>
      </section>
    </main>
  )
}
