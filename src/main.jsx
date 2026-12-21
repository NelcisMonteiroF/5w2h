import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { AppProvider } from './context/AppContext'
import { App } from './App'
import './styles/variables.css'
import './styles/global.css'

async function iniciar() {
  // Modo demonstração: só no localhost (npm run dev); some do build de produção.
  if (import.meta.env.DEV) {
    const demo = await import('./demo/demo.js')
    if (new URLSearchParams(location.search).has('demo')) {
      demo.entrarNaDemo()
      history.replaceState(null, '', '/planejador')
    }
    demo.instalarDemo(import.meta.env.VITE_SUPABASE_URL)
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
