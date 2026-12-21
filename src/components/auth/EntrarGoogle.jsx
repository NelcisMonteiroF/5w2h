/**
 * "Continuar com Google", igual aos outros sistemas da Ozy.
 * O botão oficial do Google vem num iframe da ponte do Vinci (domínio liberado no Google),
 * transparente por cima do nosso botão; a janela "Escolha uma conta" abre sem sair da tela
 * e o token volta por postMessage, só desta origem.
 */
import { useEffect, useRef, useState } from 'react'
import styles from './EntrarGoogle.module.css'

const PONTE = 'https://vinci.ozycompany.com.br'

function LogoG() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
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
    <div className={styles.caixa} ref={caixa}>
      <button
        type="button"
        className={styles.botao}
        disabled={ocupado}
        onClick={() => retorno.current.onErro(
          falhou
            ? 'Não foi possível carregar o login do Google. Verifique a internet.'
            : 'O login com Google ainda não foi liberado para este endereço. Entre com e-mail e senha.'
        )}
      >
        {ocupado ? <span className={styles.spinner} aria-label="entrando" /> : <><LogoG />Continuar com Google</>}
      </button>
      {src && !falhou && !ocupado && (
        <div className={styles.camada} style={pronto ? undefined : { pointerEvents: 'none' }}>
          <iframe src={src} title="Continuar com Google" allow="identity-credentials-get" />
        </div>
      )}
    </div>
  )
}
