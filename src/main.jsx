import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { AppProvider } from './context/AppContext'
import { App } from './App'
import './styles/variables.css'
import './styles/global.css'

async function iniciar() {
  // Entrada vinda do Ozy Forge: a sessão chega no endereço (#sessao=...) e é guardada aqui
  if (location.hash.startsWith('#sessao=')) {
    try {
      const b = location.hash.slice(8).replace(/-/g, '+').replace(/_/g, '/')
      const d = JSON.parse(decodeURIComponent(escape(atob(b))))
      if (d.a && d.r) { localStorage.setItem('sb_token', d.a); localStorage.setItem('sb_refresh', d.r) }
    } catch { /* passe inválido: segue para o login */ }
    history.replaceState(null, '', location.pathname)
  }
  // Modo demonstração: só no localhost (npm run dev); some do build de produção.
  if (import.meta.env.DEV) {
    const demo = await import('./demo/demo.js')
    if (new URLSearchParams(location.search).has('demo')) {
      demo.entrarNaDemo()
      history.replaceState(null, '', '/planejador')
    }
    demo.instalarDemo(import.meta.env.VITE_OZY ? '' : import.meta.env.VITE_SUPABASE_URL)
  }
  // link do projeto para o cliente: página pública, sem conta (só na Ozy)
  if (import.meta.env.VITE_OZY && location.pathname.startsWith('/acompanhar/')) {
    const { AcompanharPage } = await import('./pages/AcompanharPage')
    createRoot(document.getElementById('root')).render(<StrictMode><AcompanharPage /></StrictMode>)
    return
  }
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <BrowserRouter>
        <AuthProvider>
          <App />
        </AuthProvider>
      </BrowserRouter>
    </StrictMode>
  )
}

iniciar()
