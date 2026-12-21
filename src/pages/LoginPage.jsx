import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useApp } from '../context/AppContext'
import { EntrarGoogle } from '../components/auth/EntrarGoogle'
import styles from './LoginPage.module.css'

const METODO = [
  ['O quê', 'a ação a ser feita'],
  ['Por quê', 'o motivo e o resultado esperado'],
  ['Onde', 'o local ou a área'],
  ['Quando', 'o prazo de cada etapa'],
  ['Quem', 'o responsável'],
  ['Como', 'o passo a passo'],
  ['Quanto', 'o custo envolvido'],
]

function Marca({ claro }) {
  return (
    <div className={`${styles.marca} ${claro ? styles.marcaClara : ''}`}>
      <span className={styles.dots} aria-hidden="true">
        <span className={`${styles.dot} ${styles.d1}`} />
        <span className={`${styles.dot} ${styles.d2}`} />
      </span>
      <strong>Planejador</strong>
    </div>
  )
}

function Olho({ aberto }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
      {!aberto && <path d="M3 3l18 18" />}
    </svg>
  )
}

export function LoginPage() {
  const { login, loginComGoogle } = useAuth()
  const { refreshEmpresas, refreshUsuarios, refreshTipos } = useApp()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [verSenha, setVerSenha] = useState(false)
  const [loading, setLoading] = useState(false)
  const [loadingGoogle, setLoadingGoogle] = useState(false)
  const [error, setError] = useState('')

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
    <main className={styles.page}>
      <section className={styles.lado} aria-label="Sobre o Planejador">
        <Marca claro />
        <div className={styles.ladoTexto}>
          <h2>Cada tarefa com as 7 perguntas respondidas.</h2>
          <ol className={styles.metodo}>
            {METODO.map(([t, d], i) => (
              <li key={t}>
                <span className={styles.num}>{String(i + 1).padStart(2, '0')}</span>
                <strong>{t}</strong>
                <span className={styles.desc}>{d}</span>
              </li>
            ))}
          </ol>
        </div>
        <p className={styles.ladoRodape}>Método 5W2H · semana, projetos e equipe num só lugar</p>
      </section>

      <section className={styles.painel}>
        <div className={styles.form}>
          <div className={styles.marcaMobile}><Marca /></div>

          <div className={styles.titulo}>
            <h1>Entrar</h1>
            <span>com a conta Google ou e-mail e senha</span>
          </div>

          <EntrarGoogle onToken={handleGoogle} onErro={setError} ocupado={loadingGoogle} />

          <div className={styles.ou}><span>ou entre com e-mail</span></div>

          <form onSubmit={handleLogin} noValidate>
            <label className={styles.rotulo} htmlFor="email">E-mail</label>
            <input
              id="email" className={styles.campo} type="email" inputMode="email"
              value={email} onChange={e => setEmail(e.target.value)}
              placeholder="seu@email.com" autoComplete="username" autoCapitalize="none"
            />

            <label className={styles.rotulo} htmlFor="senha">Senha</label>
            <div className={styles.senha}>
              <input
                id="senha" className={styles.campo} type={verSenha ? 'text' : 'password'}
                value={password} onChange={e => setPassword(e.target.value)}
                placeholder="Sua senha" autoComplete="current-password"
              />
              <button
                type="button" className={styles.olho} onClick={() => setVerSenha(v => !v)}
                aria-label={verSenha ? 'Ocultar senha' : 'Mostrar senha'}
              >
                <Olho aberto={verSenha} />
              </button>
            </div>

            {error && <div className={styles.error} role="alert">{error}</div>}

            <button className={styles.btn} type="submit" disabled={loading || loadingGoogle}>
              {loading ? 'Entrando…' : 'Entrar'}
            </button>
          </form>

          <p className={styles.ajuda}>Sem acesso? Peça ao administrador da sua empresa para cadastrar o seu e-mail.</p>
        </div>
      </section>
    </main>
  )
}
