import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { login as loginService, loginGoogle as loginGoogleService, logout as logoutService, getAuthUser, getProfile } from '../services/authService'

import { SB_URL, SB_KEY } from '../services/supabase'
import { desligarAparelho } from '../services/aparelhoService'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('sb_token'))
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  const loadProfile = useCallback(async (t, u) => {
    const p = await getProfile(u.id, t)
    setProfile(p)
    return p
  }, [])

  // Refresh token automatically
  const tryRefresh = useCallback(async () => {
    const refresh = localStorage.getItem('sb_refresh')
    if (!refresh) return null
    try {
      const res = await fetch(`${SB_URL}/auth/v1/token?grant_type=refresh_token`, {
        method: 'POST',
        headers: { apikey: SB_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: refresh }),
      })
      const data = await res.json()
      if (data.access_token) {
        localStorage.setItem('sb_token', data.access_token)
        if (data.refresh_token) localStorage.setItem('sb_refresh', data.refresh_token)
        setToken(data.access_token)
        return data.access_token
      }
    } catch (e) {}
    return null
  }, [])

  useEffect(() => {
    if (!token) { setLoading(false); return }
    getAuthUser(token)
      .then(async u => {
        if (!u?.id) throw new Error('invalid')
        setUser(u)
        await loadProfile(token, u)
      })
      .catch(async () => {
        // Try refresh before giving up
        const newToken = await tryRefresh()
        if (newToken) {
          try {
            const u = await getAuthUser(newToken)
            if (u?.id) {
              setUser(u)
              await loadProfile(newToken, u)
              setLoading(false)
              return
            }
          } catch (e) {}
        }
        localStorage.removeItem('sb_token')
        localStorage.removeItem('sb_refresh')
        setToken(null)
      })
      .finally(() => setLoading(false))
  }, []) // eslint-disable-line

  // Auto-refresh token every 50 minutes (tokens expire in 60min)
  useEffect(() => {
    if (!token) return
    const interval = setInterval(() => {
      tryRefresh()
    }, 50 * 60 * 1000)
    return () => clearInterval(interval)
  }, [token, tryRefresh])

  const login = async (email, password) => abrirSessao(await loginService(email, password))

  const loginComGoogle = async (idToken) => {
    const data = await loginGoogleService(idToken)
    const p = await getProfile(data.user.id, data.access_token).catch(() => null)
    if (!p) {
      // Conta Google sem cadastro no Planejador: não deixa a sessão aberta.
      await logoutService(data.access_token).catch(() => {})
      throw new Error(`A conta ${data.user.email || 'Google'} não tem acesso ao Planejador. Peça ao administrador para cadastrar este e-mail.`)
    }
    return abrirSessao(data)
  }

  const abrirSessao = async (data) => {
    localStorage.setItem('sb_token', data.access_token)
    if (data.refresh_token) localStorage.setItem('sb_refresh', data.refresh_token)
    setToken(data.access_token)
    setUser(data.user)
    const p = await loadProfile(data.access_token, data.user)
    return p
  }

  const logout = async () => {
    if (import.meta.env.VITE_OZY) await desligarAparelho(token)
    await logoutService(token)
    localStorage.removeItem('sb_token')
    localStorage.removeItem('sb_refresh')
    setToken(null)
    setUser(null)
    setProfile(null)
  }

  return (
    <AuthContext.Provider value={{ token, user, profile, loading, login, loginComGoogle, logout, tryRefresh, entrarComSessao: abrirSessao }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
