import { useEffect, useRef } from 'react'

/*
  Menu principal com indicador em WebGL.
  - placa ativa: retângulo de cantos assimétricos desenhado por SDF, com linhas finas
    em movimento (mesma família do fundo do login) e brilho azul por baixo;
  - desliza com mola entre os itens e estica conforme a velocidade;
  - reflexo que acompanha o mouse sobre os itens.
*/

const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`

const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uT, uDpr, uHa;
uniform vec4 uA;   // placa ativa: x, y, w, h (px do dispositivo, origem embaixo)
uniform vec4 uH;   // reflexo do mouse
float sdRR(vec2 p, vec2 b, vec4 r){
  r.xy = (p.x > 0.0) ? r.xy : r.zw;
  r.x  = (p.y > 0.0) ? r.x  : r.y;
  vec2 q = abs(p) - b + r.x;
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r.x;
}
void main(){
  vec2 f = gl_FragCoord.xy;
  vec4 rad = vec4(3.0, 12.0, 12.0, 3.0) * uDpr;           // sup.dir, inf.dir, sup.esq, inf.esq
  float d = sdRR(f - (uA.xy + uA.zw * 0.5), uA.zw * 0.5, rad);
  float dentro = smoothstep(1.0, -1.0, d);

  vec2 q = f / uDpr;
  float onda = sin(q.x * 0.045 + uT * 1.4) * 0.5 + sin(q.y * 0.09 - uT * 1.1 + q.x * 0.02) * 0.5;
  float fio = abs(sin(q.y * 1.15 + sin(q.x * 0.07 + uT * 1.6) * 2.6 + uT * 0.6));
  float linha = smoothstep(0.9, 1.0, fio);
  vec3 azul = vec3(0.008, 0.416, 0.918);
  vec3 claro = vec3(0.30, 0.62, 1.0);
  vec3 cor = mix(azul, claro, 0.25 + 0.25 * onda) + linha * 0.16;
  float borda = smoothstep(2.0 * uDpr, 0.0, abs(d + 1.2 * uDpr)) * 0.35;   // fio de luz na borda
  cor += borda;

  float brilho = exp(-max(d, 0.0) / (4.0 * uDpr)) * (1.0 - dentro) * 0.18;

  float dh = sdRR(f - (uH.xy + uH.zw * 0.5), uH.zw * 0.5, rad);
  float reflexo = smoothstep(1.0, -1.0, dh) * uHa * (1.0 - dentro) * 0.06;

  vec3 c = cor * dentro + azul * brilho + vec3(0.04) * reflexo / max(reflexo, 0.0001) * step(0.0001, reflexo);
  float a = max(dentro, max(brilho * 0.9, reflexo));
  gl_FragColor = vec4(c, a);
}`

function mola(s, alvo, k = 0.24, amort = 0.62) {
  s.v = (s.v + (alvo - s.x) * k) * amort
  s.x += s.v
  return s
}

export function NavegacaoGL({ abas, ativa, onIr, atrasadas }) {
  const caixa = useRef(null)
  const tela = useRef(null)
  const estado = useRef({ ativa, mouse: null })
  estado.current.ativa = ativa

  useEffect(() => {
    const cv = tela.current, box = caixa.current
    const gl = cv.getContext('webgl', { premultipliedAlpha: false, antialias: true, alpha: true })
    if (!gl) { box.classList.add('sem-gl'); return }

    const sh = (tipo, src) => { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); return s }
    const pg = gl.createProgram()
    gl.attachShader(pg, sh(gl.VERTEX_SHADER, VERT))
    gl.attachShader(pg, sh(gl.FRAGMENT_SHADER, FRAG))
    gl.linkProgram(pg)
    if (!gl.getProgramParameter(pg, gl.LINK_STATUS)) { box.classList.add('sem-gl'); return }
    gl.useProgram(pg)
    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    const loc = gl.getAttribLocation(pg, 'p')
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
    const U = n => gl.getUniformLocation(pg, n)
    const uRes = U('uRes'), uT = U('uT'), uDpr = U('uDpr'), uA = U('uA'), uH = U('uH'), uHa = U('uHa')

    const px = { x: 0, v: 0 }, pw = { x: 0, v: 0 }, hx = { x: 0, v: 0 }, hw = { x: 0, v: 0 }
    let ha = 0, primeiro = true, raf, dpr = 1, W = 0, Hh = 0

    function medir() {
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      const r = box.getBoundingClientRect()
      W = r.width; Hh = r.height
      cv.width = Math.round(W * dpr); cv.height = Math.round(Hh * dpr)
      cv.style.width = W + 'px'; cv.style.height = Hh + 'px'
      gl.viewport(0, 0, cv.width, cv.height)
    }
    function alvo(id) {
      const b = box.querySelector(`[data-aba="${id}"]`)
      if (!b) return null
      const rb = b.getBoundingClientRect(), r = box.getBoundingClientRect()
      return { x: rb.left - r.left, w: rb.width, top: rb.top - r.top, h: rb.height }
    }
    const ro = new ResizeObserver(medir); ro.observe(box); medir()

    const t0 = performance.now()
    let ultimo = 0
    function quadro(agora) {
      raf = requestAnimationFrame(quadro)
      if (document.hidden || agora - ultimo < 33) return
      ultimo = agora
      const a = alvo(estado.current.ativa)
      if (a) {
        if (primeiro) { px.x = a.x; pw.x = a.w; hx.x = a.x; hw.x = a.w; primeiro = false }
        mola(px, a.x); mola(pw, a.w)
        const m = estado.current.mouse
        const hAlvo = m ? alvo(m) : null
        if (hAlvo) { mola(hx, hAlvo.x, .22, .7); mola(hw, hAlvo.w, .22, .7) }
        ha += ((hAlvo && m !== estado.current.ativa ? 1 : 0) - ha) * 0.15
        const estica = Math.min(Math.abs(px.v) * 1.6, 60)
        const x = px.x - estica * (px.v > 0 ? 1 : 0) * 0.5, w = pw.x + estica
        const y = Hh - a.top - a.h
        gl.uniform2f(uRes, cv.width, cv.height)
        gl.uniform1f(uT, (agora - t0) / 1000)
        gl.uniform1f(uDpr, dpr)
        gl.uniform4f(uA, x * dpr, y * dpr, w * dpr, a.h * dpr)
        gl.uniform4f(uH, hx.x * dpr, y * dpr, hw.x * dpr, a.h * dpr)
        gl.uniform1f(uHa, ha)
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT)
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      }
    }
    raf = requestAnimationFrame(quadro)
    return () => { cancelAnimationFrame(raf); ro.disconnect() }
  }, [])

  return (
    <nav className="nav-gl" ref={caixa} aria-label="Seções" onMouseLeave={() => { estado.current.mouse = null }}>
      <canvas ref={tela} aria-hidden="true" />
      {abas.map(a => (
        <button
          key={a.id} type="button" data-aba={a.id}
          className={ativa === a.id ? 'on' : ''}
          aria-current={ativa === a.id ? 'page' : undefined}
          onMouseEnter={() => { estado.current.mouse = a.id }}
          onClick={() => onIr(a.id)}
        >
          {a.rotulo}
          {a.id === 'atrasadas' && atrasadas > 0 && <span className="n">{atrasadas}</span>}
        </button>
      ))}
    </nav>
  )
}
