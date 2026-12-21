/* Fundo do painel escuro da entrada: o mesmo dos outros sistemas (Vinci, Ozy Assina),
   linhas de segurança como cédula, em WebGL. Devolve a função que desliga. */
export function ligarFundoLogin(art) {
  const cv = document.createElement('canvas')
  cv.className = 'gate-gl'; cv.setAttribute('aria-hidden', 'true')
  art.prepend(cv)
  const still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches
  const gl = cv.getContext('webgl', { antialias: false, premultipliedAlpha: false })
  const semGL = () => { cv.remove(); art.style.background = 'repeating-radial-gradient(circle at 80% 85%,#0a0a0a 0 6px,#161616 6px 7px)'; return () => {} }
  if (!gl) return semGL()
  const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'
  const FS = [
    'precision mediump float;uniform vec2 r;uniform float t;uniform vec2 m;uniform float S;',
    'void main(){vec2 uv=gl_FragCoord.xy/r;vec2 h=.5*r/S;vec2 p=(gl_FragCoord.xy-.5*r)/S;float f=h.y*2.;float a=0.;',
    'vec2 c=p-vec2(.78*h.x,-.56*h.y);float d=length(c);float g=atan(c.y,c.x);',
    'float w=d+.03*sin(g*12.+t*.22)+.018*sin(g*7.-t*.16);',
    'a+=smoothstep(.13,0.,abs(fract(w*36.)-.5))*.20*smoothstep(1.3*f,.15*f,d);',
    'vec2 c2=p-vec2(-.95*h.x,.84*h.y);float d2=length(c2);float g2=atan(c2.y,c2.x);',
    'float w2=d2+.025*sin(g2*9.-t*.2);a+=smoothstep(.12,0.,abs(fract(w2*30.)-.5))*.10*smoothstep(1.*f,.1*f,d2);',
    'float y=p.y+.07*sin(p.x*4.+t*.28)+.04*sin(p.x*10.-t*.19);',
    'a+=smoothstep(.07,0.,abs(fract(y*14.)-.5))*.035;',
    'float s=exp(-pow((uv.x*.75+uv.y*.55)-(m.x*1.05+.15),2.)*14.);',
    'vec3 col=vec3(.035)+vec3(a)*(.55+1.1*s)+vec3(s*.09);',
    'gl_FragColor=vec4(col,1.);}',
  ].join('')
  const sh = (type, src) => { const x = gl.createShader(type); gl.shaderSource(x, src); gl.compileShader(x); return x }
  const prog = gl.createProgram()
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS))
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return semGL()
  gl.useProgram(prog)
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
  const loc = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
  const U = { r: gl.getUniformLocation(prog, 'r'), t: gl.getUniformLocation(prog, 't'), m: gl.getUniformLocation(prog, 'm'), S: gl.getUniformLocation(prog, 'S') }
  const mouse = [0.5, 0.5]; let goal = [0.5, 0.5]; const t0 = performance.now(); let raf = 0; let vivo = true
  const mover = e => {
    const bd = art.getBoundingClientRect()
    goal = [(e.clientX - bd.left) / bd.width, 1 - (e.clientY - bd.top) / bd.height]
  }
  art.addEventListener('pointermove', mover, { passive: true })
  function frame(now) {
    if (!vivo) return
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    const w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr)
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h }
    mouse[0] += (goal[0] - mouse[0]) * 0.06; mouse[1] += (goal[1] - mouse[1]) * 0.06
    gl.viewport(0, 0, w, h)
    gl.uniform2f(U.r, w, h); gl.uniform1f(U.t, (now - t0) / 1000); gl.uniform2f(U.m, mouse[0], mouse[1])
    gl.uniform1f(U.S, 300 * dpr)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    if (!still && !document.hidden) raf = requestAnimationFrame(frame)
  }
  const visivel = () => { if (!document.hidden && !still) { cancelAnimationFrame(raf); raf = requestAnimationFrame(frame) } }
  const redim = () => { if (still) requestAnimationFrame(frame) }
  document.addEventListener('visibilitychange', visivel)
  window.addEventListener('resize', redim)
  raf = requestAnimationFrame(frame)
  return () => {
    vivo = false; cancelAnimationFrame(raf)
    art.removeEventListener('pointermove', mover)
    document.removeEventListener('visibilitychange', visivel)
    window.removeEventListener('resize', redim)
    cv.remove()
  }
}
