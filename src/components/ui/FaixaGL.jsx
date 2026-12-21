import { useEffect, useRef } from 'react'

/*
  Faixa em WebGL para o topo das janelas: linhas de segurança (família do login)
  no marinho do logo com o azul da marca. Segue o mouse e dá um pulso quando `pulso` muda.
*/
const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'
const FS = `
precision mediump float;
uniform vec2 r; uniform float t, S, k; uniform vec2 m;
void main(){
  vec2 uv = gl_FragCoord.xy / r;
  vec2 p = (gl_FragCoord.xy - .5 * r) / S;
  vec2 c = p - vec2(.42 * r.x / S, -.9 * r.y / S);
  float d = length(c), g = atan(c.y, c.x);
  float w = d + .03 * sin(g * 11. + t * .3) + .02 * sin(g * 6. - t * .22) - k * .05;
  float a = smoothstep(.14, 0., abs(fract(w * 30.) - .5)) * .55 * smoothstep(2.6, .2, d);
  float y = p.y + .08 * sin(p.x * 3.5 + t * .35) + .04 * sin(p.x * 9. - t * .25);
  a += smoothstep(.08, 0., abs(fract(y * 11.) - .5)) * .12;
  float luz = exp(-pow(uv.x - m.x, 2.) * 6.) * .55 + k * .5;
  vec3 navy = vec3(.008, .078, .137);
  vec3 azul = vec3(.008, .416, .918);
  vec3 col = navy + azul * a * (.55 + luz) + vec3(.02, .06, .14) * (1. - uv.y);
  gl_FragColor = vec4(col, 1.);
}`

export function FaixaGL({ className, pulso, children }) {
  const caixa = useRef(null)
  const kRef = useRef(0)

  useEffect(() => { kRef.current = 1 }, [pulso])

  useEffect(() => {
    const box = caixa.current
    const cv = document.createElement('canvas')
    cv.setAttribute('aria-hidden', 'true')
    Object.assign(cv.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', display: 'block' })
    box.prepend(cv)
    const gl = cv.getContext('webgl', { antialias: false })
    if (!gl) { cv.remove(); box.style.background = '#021423'; return }
    const sh = (tp, src) => { const x = gl.createShader(tp); gl.shaderSource(x, src); gl.compileShader(x); return x }
    const pg = gl.createProgram()
    gl.attachShader(pg, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pg, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pg)
    if (!gl.getProgramParameter(pg, gl.LINK_STATUS)) { cv.remove(); box.style.background = '#021423'; return }
    gl.useProgram(pg)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    const loc = gl.getAttribLocation(pg, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
    const U = n => gl.getUniformLocation(pg, n)
    const uR = U('r'), uT = U('t'), uS = U('S'), uK = U('k'), uM = U('m')
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    let mx = .5, alvo = .5, k = 0, raf, ult = 0
    const t0 = performance.now()
    const mover = e => { const b = box.getBoundingClientRect(); alvo = (e.clientX - b.left) / b.width }
    box.addEventListener('pointermove', mover, { passive: true })
    function quadro(agora) {
      raf = requestAnimationFrame(quadro)
      if (document.hidden || agora - ult < 33) return
      ult = agora
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      const w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr)
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h }
      mx += (alvo - mx) * .08
      if (kRef.current) { k = Math.max(k, kRef.current); kRef.current = 0 }
      k *= .9
      gl.viewport(0, 0, w, h)
      gl.uniform2f(uR, w, h); gl.uniform1f(uT, still ? 0 : (agora - t0) / 1000); gl.uniform1f(uS, 260 * dpr)
      gl.uniform1f(uK, k); gl.uniform2f(uM, mx, .5)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    }
    raf = requestAnimationFrame(quadro)
    return () => { cancelAnimationFrame(raf); box.removeEventListener('pointermove', mover); cv.remove() }
  }, [])

  return <div ref={caixa} className={className} style={{ position: 'relative', overflow: 'hidden' }}>{children}</div>
}
