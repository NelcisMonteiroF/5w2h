import { useEffect, useRef, useState } from 'react'

/*
  Fundo do sistema: um escritório ilustrado (gerado em alta) com vida em código por cima.
  - o relógio da parede mostra a hora de verdade
  - o café solta vapor
  - nuvens atravessam a janela devagar
  - as luminárias respiram
  - a luz do dia segue o relógio: manhã quente, tarde clara, noite com as luminárias acesas
  - a cena acompanha o mouse em leve profundidade
  As coordenadas abaixo são da imagem original (1920 × 1088).
*/
const periodoDe = h => (h >= 18 || h < 6) ? 'noite' : h < 11 ? 'manha' : 'tarde'

export function Cenario() {
  const palco = useRef(null)
  const [agora, setAgora] = useState(new Date())
  const periodo = periodoDe(agora.getHours())

  useEffect(() => {
    const t = setInterval(() => setAgora(new Date()), 1000)
    return () => clearInterval(t)
  }, [])

  // profundidade: a cena se desloca um pouco contra o mouse
  useEffect(() => {
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (still) return
    let alvo = [0, 0], pos = [0, 0], raf = 0
    const mover = e => {
      alvo = [(e.clientX / innerWidth - .5) * -14, (e.clientY / innerHeight - .5) * -9]
      if (!raf) raf = requestAnimationFrame(passo)
    }
    function passo() {
      pos = [pos[0] + (alvo[0] - pos[0]) * .06, pos[1] + (alvo[1] - pos[1]) * .06]
      if (palco.current) palco.current.style.setProperty('--px', `${pos[0].toFixed(2)}px`), palco.current.style.setProperty('--py', `${pos[1].toFixed(2)}px`)
      raf = Math.abs(alvo[0] - pos[0]) + Math.abs(alvo[1] - pos[1]) > .05 ? requestAnimationFrame(passo) : 0
    }
    window.addEventListener('pointermove', mover, { passive: true })
    return () => { window.removeEventListener('pointermove', mover); cancelAnimationFrame(raf) }
  }, [])

  const s = agora.getSeconds(), m = agora.getMinutes() + s / 60, h = (agora.getHours() % 12) + m / 60

  return (
    <div className="cenario" data-periodo={periodo} aria-hidden="true">
      <div className="cen-palco" ref={palco}>
        <img src="/fundo/escritorio.jpg" alt="" className="cen-img" decoding="async" />
        <svg className="cen-vida" viewBox="0 0 1920 1088" preserveAspectRatio="xMidYMid slice">
          <defs>
            <clipPath id="cen-janela"><rect x="592" y="122" width="736" height="572" /></clipPath>
            <filter id="cen-nuvem" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="14" /></filter>
            <radialGradient id="cen-luz"><stop offset="0" stopColor="#ffd58a" stopOpacity=".75" /><stop offset="1" stopColor="#ffd58a" stopOpacity="0" /></radialGradient>
            <linearGradient id="cen-raio" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".55" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
          </defs>

          {/* nuvens que passam pela janela */}
          <g clipPath="url(#cen-janela)" filter="url(#cen-nuvem)" className="cen-nuvens">
            <g className="nuvem n1"><ellipse cx="0" cy="250" rx="150" ry="34" fill="#fff" opacity=".8" /><ellipse cx="70" cy="232" rx="80" ry="30" fill="#fff" opacity=".8" /></g>
            <g className="nuvem n2"><ellipse cx="0" cy="410" rx="190" ry="30" fill="#fff" opacity=".6" /><ellipse cx="-60" cy="395" rx="90" ry="26" fill="#fff" opacity=".6" /></g>
            <g className="nuvem n3"><ellipse cx="0" cy="170" rx="110" ry="22" fill="#fff" opacity=".7" /></g>
          </g>

          {/* faixa de luz que entra pela janela e varre o chão */}
          <polygon className="cen-raio" points="700,694 1220,694 1500,1088 420,1088" fill="url(#cen-raio)" />

          {/* luminárias respirando */}
          {[[410, 560, 0], [658, 535, 1.3], [1245, 522, .7], [1492, 556, 2]].map(([x, y, d], i) => (
            <ellipse key={i} className="cen-lampada" style={{ animationDelay: `${d}s` }} cx={x} cy={y + 40} rx="90" ry="70" fill="url(#cen-luz)" />
          ))}

          {/* relógio da parede com a hora certa (o mostrador está em perspectiva) */}
          <g transform="translate(335 331)">
            <ellipse rx="29" ry="60" fill="#fbfbfb" />
            <g transform="scale(.5 1)">
              <line className="cen-ponteiro" y2="-34" stroke="#0f1630" strokeWidth="9" strokeLinecap="round" transform={`rotate(${h * 30})`} />
              <line className="cen-ponteiro" y2="-50" stroke="#0f1630" strokeWidth="6" strokeLinecap="round" transform={`rotate(${m * 6})`} />
              <line y2="-52" stroke="#026aea" strokeWidth="3" strokeLinecap="round" transform={`rotate(${s * 6})`} />
            </g>
            <ellipse rx="3.5" ry="4" fill="#0f1630" />
          </g>

          {/* vapor do café */}
          <g className="cen-vapor" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round">
            <path className="v1" d="M1430 872 q-14 -24 0 -46 q14 -22 0 -46" />
            <path className="v2" d="M1452 868 q-14 -26 0 -50 q14 -24 0 -50" />
            <path className="v3" d="M1474 874 q-14 -22 0 -44 q14 -22 0 -44" />
          </g>
        </svg>
        <div className="cen-tinta" />
      </div>
      <div className="cen-veu" />
    </div>
  )
}
