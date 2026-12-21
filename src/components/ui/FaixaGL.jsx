import { useEffect, useRef } from 'react'

/*
  Fios de luz em WebGL, em fundo claro. `ordem` (0..1) é o quanto o plano já está organizado:
  em 0 os fios ficam soltos e embaralhados; a cada etapa eles se alinham e, em 1, viram uma linha só
  (na altura do trilho de etapas). `energia` muda a cada tecla/clique e faz os fios vibrarem.
*/
const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'
const FS = `
precision highp float;
uniform vec2 r; uniform float t, o, k, linhaY, dpr; uniform vec2 m;
float h(float n){ return fract(sin(n * 91.7) * 43758.5453); }
void main(){
  vec2 px = gl_FragCoord.xy;
  float x = px.x / r.x;
  float desordem = 1. - o;
  float borda = smoothstep(0., .12, x) * smoothstep(1., .88, x);
  float puxa = exp(-pow((x - m.x) * 5., 2.)) * m.y;
  vec3 cor = vec3(1.);
  float soma = 0.;
  for (int i = 0; i < 16; i++) {
    float fi = float(i);
    float a1 = h(fi + 1.), a2 = h(fi + 7.), a3 = h(fi + 13.);
    float y = linhaY;
    y += (a1 - .5) * 70. * dpr * desordem;
    y += sin(x * (4. + a2 * 7.) + t * (.35 + a3 * .5) + a1 * 6.28) * (6. + 30. * desordem) * dpr * (.35 + .65 * borda);
    y += sin(x * 26. + t * 9. + fi) * k * 7. * dpr;
    y += puxa * 18. * dpr * (a2 - .5) * desordem;
    float w = (.55 + a3 * .7) * dpr;
    float d = abs(px.y - y);
    float fio = smoothstep(w + 1.2 * dpr, 0., d);
    float brilho = smoothstep(14. * dpr, 0., d) * .07;
    float azul = step(.55, a2);
    vec3 c = mix(vec3(.043, .043, .051), vec3(.008, .416, .918), azul);
    float forca = (.18 + .5 * azul) * (.55 + .45 * borda) + o * .25;
    cor = mix(cor, c, clamp(fio * forca + brilho * azul, 0., 1.));
    soma += fio;
  }
  float nucleo = smoothstep(2.2 * dpr, 0., abs(px.y - linhaY)) * o * o * borda;
  cor = mix(cor, vec3(.008, .416, .918), nucleo * .9);
  gl_FragColor = vec4(cor, 1.);
}`

export function FaixaGL({ className, ordem = 0, energia, linha = 24, children }) {
  const caixa = useRef(null)
  const alvo = useRef({ ordem, k: 0, linha })

  useEffect(() => { alvo.current.ordem = ordem }, [ordem])
  useEffect(() => { alvo.current.linha = linha }, [linha])
  useEffect(() => { alvo.current.k = 1 }, [energia])

  useEffect(() => {
    const box = caixa.current
    const cv = document.createElement('canvas')
    cv.setAttribute('aria-hidden', 'true')
    Object.assign(cv.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', display: 'block' })
    box.prepend(cv)
    const gl = cv.getContext('webgl', { antialias: true })
    if (!gl) { cv.remove(); return }
    const sh = (tp, src) => { const x = gl.createShader(tp); gl.shaderSource(x, src); gl.compileShader(x); return x }
    const pg = gl.createProgram()
    gl.attachShader(pg, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pg, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pg)
    if (!gl.getProgramParameter(pg, gl.LINK_STATUS)) { cv.remove(); return }
    gl.useProgram(pg)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    const loc = gl.getAttribLocation(pg, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
    const U = n => gl.getUniformLocation(pg, n)
    const u = { r: U('r'), t: U('t'), o: U('o'), k: U('k'), y: U('linhaY'), dpr: U('dpr'), m: U('m') }
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    let o = alvo.current.ordem, vo = 0, k = 0, mx = .5, mxA = .5, mf = 0, mfA = 0, raf, ult = 0
    const t0 = performance.now()
    const mover = e => { const b = box.getBoundingClientRect(); mxA = (e.clientX - b.left) / b.width; mfA = 1 }
    const sair = () => { mfA = 0 }
    box.addEventListener('pointermove', mover, { passive: true })
    box.addEventListener('pointerleave', sair)
    function quadro(agora) {
      raf = requestAnimationFrame(quadro)
      if (document.hidden || agora - ult < 16) return
      ult = agora
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr)
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h }
      // mola: os fios "assentam" com um leve balanço
      vo = (vo + (alvo.current.ordem - o) * .06) * .86; o += vo
      if (alvo.current.k) { k = Math.min(1.2, k + alvo.current.k * .5); alvo.current.k = 0 }
      k *= .9
      mx += (mxA - mx) * .1; mf += (mfA - mf) * .06
      gl.viewport(0, 0, w, h)
      gl.uniform2f(u.r, w, h); gl.uniform1f(u.t, still ? 0 : (agora - t0) / 1000)
      gl.uniform1f(u.o, Math.max(0, Math.min(1.08, o))); gl.uniform1f(u.k, k)
      gl.uniform1f(u.y, alvo.current.linha * dpr); gl.uniform1f(u.dpr, dpr); gl.uniform2f(u.m, mx, mf)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    }
    raf = requestAnimationFrame(quadro)
    return () => { cancelAnimationFrame(raf); box.removeEventListener('pointermove', mover); box.removeEventListener('pointerleave', sair); cv.remove() }
  }, [])

  return <div ref={caixa} className={className} style={{ position: 'relative', overflow: 'hidden' }}>{children}</div>
}
