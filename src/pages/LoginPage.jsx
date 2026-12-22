import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useApp } from '../context/AppContext'
import { EntrarGoogle } from '../components/auth/EntrarGoogle'
import { ligarFundoLogin } from '../components/auth/fundoLogin'
import { Cupom } from '../components/ui/Cupom'
import './login.css'

// Só duas opções: o teste grátis de 30 dias (completo, sem cartão) e o Premium
const PLANOS = [
  { id: 'teste', nome: 'Teste grátis', preco: 0, lim: 'Tudo do Premium', info: 'Sem cartão. No fim, você decide se assina', curta: '30 dias, sem cartão', cta: 'Começar teste grátis' },
  { id: 'grupo', nome: 'Premium', preco: 149, lim: 'Pessoas e empresas sem limite', info: 'A cobrança começa hoje, cancele quando quiser', curta: 'Cancele quando quiser', cta: 'Assinar Premium' },
]

// Tela de entrada no mesmo padrão dos outros sistemas (Vinci, Ozy Assina, Cine Studio).
export function LoginPage() {
  const { login, loginComGoogle, entrarComSessao } = useAuth()
  const { refreshEmpresas, refreshUsuarios, refreshTipos } = useApp()
  const navigate = useNavigate()
  const arte = useRef(null)
  const OZY = !!import.meta.env.VITE_OZY
  const [aba, setAba] = useState(OZY ? 'criar' : 'entrar')
  const [plano, setPlano] = useState('teste')
  const [cupom, setCupom] = useState('')
  const [empresa, setEmpresa] = useState('')
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [verSenha, setVerSenha] = useState(false)
  const [loading, setLoading] = useState(false)
  const [loadingGoogle, setLoadingGoogle] = useState(false)
  const [error, setError] = useState('')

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
    if (nome.trim().length < 2) { setError('Digite seu nome.'); return }
    if (empresa.trim().length < 2) { setError('Informe o nome da empresa.'); return }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) { setError('Informe um e-mail válido.'); return }
    if (password.length < 8) { setError('A senha precisa de pelo menos 8 caracteres.'); return }
    setLoading(true); setError('')
    try {
      // cria a conta no servidor da Ozy e já entra; plano pago segue para o pagamento no Stripe
      const r = await fetch('/api/conta', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nome: nome.trim(), empresa: empresa.trim(), email: email.trim(), senha: password, plano, cupom: plano === 'grupo' ? cupom : '' }),
      })
      const j = await r.json().catch(() => ({}))
      if (!r.ok || !j.access_token) throw new Error(j.error || 'Não foi possível criar a conta. Tente de novo.')
      await entrarComSessao(j)
      if (j.pagamento) { window.top.location.href = j.pagamento; return }
      if (j.aviso) sessionStorage.setItem('planejador_aviso', j.aviso)
      await entrou()
    } catch (e) { setError(e.message); setLoading(false) }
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
        placeholder={aba === 'criar' ? 'Crie uma senha (8 ou mais)' : 'Sua senha'} value={password} onChange={e => setPassword(e.target.value)} />
      <button type="button" onClick={() => setVerSenha(v => !v)}>{verSenha ? 'Ocultar' : 'Mostrar'}</button>
    </div>
  )

  return (
    <main className="gate">
      <section className="gate-art" ref={arte} aria-label="Planejador, gestão de tarefas e projetos">
        <header className="gate-top">
          <a href="/login" className="gate-brand">
            <img src="/marca/planejador-logo-branco.svg?v=3" alt="Planejador" />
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
            <div className="gate-seal" aria-hidden="true"><img src="/marca/planejador-simbolo.svg?v=3" alt="" /></div>

            {OZY && (
              <div className={`gate-tabs${aba === 'criar' ? ' on-criar' : ''}`} role="tablist">
                <button type="button" role="tab" aria-selected={aba === 'entrar'} onClick={() => setAba('entrar')}>Entrar</button>
                <button type="button" role="tab" aria-selected={aba === 'criar'} onClick={() => setAba('criar')}>Criar conta</button>
                <i aria-hidden="true" />
              </div>
            )}
            {error && <p className="alert" role="status" aria-live="polite">{error}</p>}

            {OZY && aba === 'criar' ? (
                <form className="gate-panel" onSubmit={handleCriar} noValidate key="criar">
                  <h2 className="gate-h-criar">Crie sua conta</h2>
                  <div className="plans" role="radiogroup" aria-label="Plano">
                    {PLANOS.map(x => (
                      <button key={x.id} type="button" role="radio" aria-checked={plano === x.id} className={`plan${plano === x.id ? ' on' : ''}`} onClick={() => setPlano(x.id)}>
                        <b>{x.nome}</b>
                        <span className="price">{x.preco ? <><span className="cur">R$</span>{x.preco}<small>/mês</small></> : '30 dias'}</span>
                        <span className="lim">{x.lim}</span>
                      </button>
                    ))}
                  </div>
                  <p className="plan-info" key={plano}>
                    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    <span className="lg">{p.info}</span>
                    <span className="sh">{p.curta}</span>
                  </p>
                  {plano === 'grupo' && <Cupom className="gate-cupom" valor={cupom} onChange={setCupom} />}
                  <div className="gate-fields">
                    <div className="gate-duo">
                      <label className="gate-field">
                        <span>Seu nome</span>
                        <input autoComplete="name" placeholder="Seu nome" maxLength={120} value={nome} onChange={e => setNome(e.target.value)} />
                      </label>
                      <label className="gate-field">
                        <span>Empresa</span>
                        <input autoComplete="organization" placeholder="Empresa" maxLength={120} value={empresa} onChange={e => setEmpresa(e.target.value)} />
                      </label>
                    </div>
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
                {!OZY && <p className="gate-legal">Sem acesso? Peça ao administrador para cadastrar o seu <span style={{ whiteSpace: 'nowrap' }}>e-mail</span>.</p>}
              </form>
            )}
          </div>
        </div>
      </section>
    </main>
  )
}
