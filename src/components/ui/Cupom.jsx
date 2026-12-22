import { useState } from 'react'
import s from './Cupom.module.css'

// Cupom de desconto (Planejador da Ozy). O código digitado vale mesmo sem clicar em "Aplicar":
// o servidor confere de novo na hora de abrir o pagamento.
export function Cupom({ valor, onChange, className = '' }) {
  const [msg, setMsg] = useState('')
  const [erro, setErro] = useState(false)
  const [ok, setOk] = useState(false)
  const [ocupado, setOcupado] = useState(false)

  async function aplicar() {
    if (ok) { onChange(''); setOk(false); setMsg(''); return }
    if (!valor) { setErro(true); setMsg('Digite o código do cupom.'); return }
    setOcupado(true); setErro(false); setMsg('Conferindo…')
    let j
    try {
      const r = await fetch('/api/cupom', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ codigo: valor }) })
      j = await r.json()
    } catch { j = { error: 'Sem conexão. Tente de novo.' } }
    setOcupado(false)
    setOk(!!j.ok); setErro(!j.ok)
    setMsg(j.ok ? j.resumo.charAt(0).toUpperCase() + j.resumo.slice(1) + '.' : j.error || 'Cupom não encontrado.')
  }

  return (
    <div className={`${s.cupom} ${className}`}>
      <div className={s.linha}>
        <input value={valor} readOnly={ok} maxLength={24} autoComplete="off" spellCheck={false} placeholder="Tem um cupom de desconto?" aria-label="Cupom de desconto"
          onChange={e => { onChange(e.target.value.toUpperCase().replace(/\s/g, '')); setMsg(''); setErro(false) }}
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); if (!ok) aplicar() } }} />
        <button type="button" onClick={aplicar} disabled={ocupado}>{ok ? 'Remover' : 'Aplicar'}</button>
      </div>
      {msg && <p className={erro ? s.erro : ''} role="status">{msg}</p>}
    </div>
  )
}
