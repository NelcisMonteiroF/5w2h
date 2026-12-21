// Planejador da Ozy (VITE_OZY): o mesmo endereço do site, que repassa para o servidor da Ozy
export const SB_URL = import.meta.env.VITE_OZY ? '' : import.meta.env.VITE_SUPABASE_URL
export const SB_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY

export function getHeaders(token) {
  return {
    apikey: SB_KEY,
    Authorization: `Bearer ${token || SB_KEY}`,
    'Content-Type': 'application/json',
    Prefer: 'return=representation',
  }
}

async function tryRefreshToken() {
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
      return data.access_token
    }
  } catch (e) {}
  return null
}

export async function sbFetch(path, options = {}, token = null) {
  const makeRequest = (t) => fetch(`${SB_URL}${path}`, {
    ...options,
    headers: { ...getHeaders(t), ...(options.headers || {}) },
  })

  let res = await makeRequest(token)

  // If JWT expired, try to refresh and retry once
  if (res.status === 401) {
    const newToken = await tryRefreshToken()
    if (newToken) {
      res = await makeRequest(newToken)
    }
  }

  if (!res.ok && res.status !== 204) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.message || err.error || err.msg || `HTTP ${res.status}`)
  }
  if (res.status === 204) return null
  return res.json()
}
