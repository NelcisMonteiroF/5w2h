import { useEffect, useRef } from 'react'

/*
  Fundo vivo das janelas: um campo de ladrilhos com cantos assimétricos (o desenho da marca).
  Tudo o que acontece na janela solta uma onda que atravessa o campo:
    onda({ x, y, cor, forca, largura, vel })  — de qualquer lugar do app
    festa()                                    — comemoração (tarefa criada)
  Parado, não redesenha nada (custo zero).
*/
const CORES = { azul: [77, 155, 255], branco: [255, 255, 255], ouro: [255, 190, 40], vermelho: [255, 82, 70] }

export function onda(d = {}) { window.dispatchEvent(new CustomEvent('fundo:onda', { detail: d })) }
export function festa() {
  const cx = innerWidth / 2, cy = innerHeight / 2
  onda({ x: cx, y: cy, cor: 'azul', forca: 1.2, vel: 1.1, largura: 70 })
  setTimeout(() => onda({ x: cx, y: cy, cor: 'ouro', forca: 1.1, vel: .9, largura: 60 }), 180)
  setTimeout(() => onda({ x: 0, y: innerHeight, cor: 'azul', forca: .9, vel: 1.3, largura: 90 }), 420)
  setTimeout(() => onda({ x: innerWidth, y: 0, cor: 'ouro', forca: .9, vel: 1.3, largura: 90 }), 560)
}

export function FundoVivo() {
  const tela = useRef(null)

  useEffect(() => {
    const cv = tela.current
    const ctx = cv.getContext('2d')
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const PASSO = 30, LADO = 22
    let w = 0, h = 0, dpr = 1, ondas = [], raf = 0

    function medir() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      w = innerWidth; h = innerHeight
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      desenhar(performance.now())
    }

    function desenhar(agora) {
      ctx.clearRect(0, 0, w, h)
      ondas = ondas.filter(o => (agora - o.t0) < o.vida)
      const cols = Math.ceil(w / PASSO) + 1, lins = Math.ceil(h / PASSO) + 1
      const offX = (w - (cols - 1) * PASSO) / 2, offY = (h - (lins - 1) * PASSO) / 2
      for (let j = 0; j < lins; j++) {
        for (let i = 0; i < cols; i++) {
          const x = offX + i * PASSO, y = offY + j * PASSO
          let e = 0, cor = CORES.branco
          for (const o of ondas) {
            const t = agora - o.t0
            const raio = t * o.vel
            const d = Math.hypot(x - o.x, y - o.y)
            const anel = d - raio
            const v = o.forca * Math.exp(-(anel * anel) / (2 * o.largura * o.largura)) * Math.max(0, 1 - t / o.vida) * (anel < 0 ? 1 : .6)
            if (v > e) { e = v; cor = CORES[o.cor] || CORES.azul }
          }
          e = Math.min(1, e)
          const s = LADO * (.55 + .45 * e)
          const a = .06 + e * .8
          const r = 3 + e * 5
          ctx.fillStyle = `rgba(${cor[0]},${cor[1]},${cor[2]},${a})`
          ctx.beginPath()
          ctx.roundRect(x - s / 2, y - s / 2, s, s, [r * 2, r * .5, r * 2, r * .5])
          ctx.fill()
        }
      }
      if (ondas.length && !still) raf = requestAnimationFrame(desenhar)
      else raf = 0
    }

    function receber(ev) {
      const d = ev.detail || {}
      ondas.push({
        x: d.x ?? w / 2, y: d.y ?? h / 2, cor: d.cor || 'azul',
        forca: d.forca ?? .8, largura: d.largura ?? 46, vel: d.vel ?? .9,
        vida: d.vida ?? 1700, t0: performance.now(),
      })
      if (ondas.length > 10) ondas.shift()
      if (!raf) raf = requestAnimationFrame(desenhar)
    }
    // todo clique dentro da cena vira uma onda a partir do ponto clicado
    function clique(e) { receber({ detail: { x: e.clientX, y: e.clientY, cor: 'azul', forca: .75, largura: 40, vel: 1 } }) }

    medir()
    window.addEventListener('resize', medir)
    window.addEventListener('fundo:onda', receber)
    window.addEventListener('pointerdown', clique, true)
    // entrada: uma onda nasce do centro quando a janela abre
    receber({ detail: { cor: 'azul', forca: 1, largura: 60, vel: 1.2 } })
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', medir)
      window.removeEventListener('fundo:onda', receber)
      window.removeEventListener('pointerdown', clique, true)
    }
  }, [])

  return <canvas ref={tela} aria-hidden="true" style={{ position: 'fixed', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }} />
}
