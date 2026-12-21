/**
 * "Continuar com Google", igual aos outros sistemas da Ozy (Vinci, Ozy Assina, Cine).
 * O botão oficial do Google vem num iframe da ponte do Vinci (domínio liberado no Google),
 * transparente por cima do nosso botão; a janela "Escolha uma conta" abre sem sair da tela
 * e o token volta por postMessage, só desta origem.
 */
import { useEffect, useRef, useState } from 'react'

const PONTE = 'https://vinci.ozycompany.com.br'

function LogoG() {
  return (
    <svg className="g-logo" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.8 6C12.3 13.4 17.7 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.1 24.6c0-1.6-.1-3.1-.4-4.6H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17z" />
      <path fill="#FBBC05" d="M10.4 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.8-6C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.7l7.8-6z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.3 0-11.7-3.9-13.6-9.8l-7.8 6C6.6 42.6 14.6 48 24 48z" />
    </svg>
  )
}

export function EntrarGoogle({ onToken, onErro, ocupado }) {
  const caixa = useRef(null)
  const [src, setSrc] = useState('')
  const [falhou, setFalhou] = useState(false)
  const [pronto, setPronto] = useState(false)
  const retorno = useRef({ onToken, onErro })
  retorno.current = { onToken, onErro }

  useEffect(() => {
    const w = Math.round(Math.min(400, caixa.current?.clientWidth || 320))
    setSrc(`${PONTE}/entrar-google?para=planejador&w=${w}`)
    function aoReceber(ev) {
      if (ev.origin !== PONTE || !ev.data?.ozyGoogle) return
      if (ev.data.error) { setFalhou(true); return }
      if (ev.data.ready) { setPronto(true); return }
      if (typeof ev.data.credential === 'string') retorno.current.onToken(ev.data.credential)
    }
    window.addEventListener('message', aoReceber)
    return () => window.removeEventListener('message', aoReceber)
  }, [])

  return (
    <div className="gwrap" ref={caixa}>
      <button
        type="button"
        className="gate-btn ghost"
        disabled={ocupado}
        onClick={() => retorno.current.onErro(
          falhou
            ? 'Não foi possível carregar o login do Google. Verifique a internet.'
            : 'O login com Google ainda não foi liberado para este endereço. Entre com e-mail e senha.'
        )}
      >
        <LogoG />{ocupado ? 'Entrando…' : 'Continuar com Google'}
      </button>
      {src && !falhou && !ocupado && (
        <div className="gsi-camada" style={pronto ? undefined : { pointerEvents: 'none' }}>
          <iframe src={src} title="Continuar com Google" allow="identity-credentials-get" />
        </div>
      )}
    </div>
  )
}
