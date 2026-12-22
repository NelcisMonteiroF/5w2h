import { useLayoutEffect, useRef } from 'react'

/*
  Campo que cresce com o texto: nomes longos quebram de linha e aparecem inteiros, sem cortar nem rolar.
  Por padrão é um título (Enter não quebra linha); com `linhas`, aceita várias linhas (detalhes).
*/
export function CampoTitulo({ campo, value, onChange, linhas = 0, ...resto }) {
  const proprio = useRef(null)
  const ref = campo || proprio

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const ajustar = () => { el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px' }
    ajustar()
    // a janela muda de largura ao abrir: mede de novo só quando a largura muda
    let largura = el.offsetWidth
    const ro = new ResizeObserver(() => { if (el.offsetWidth !== largura) { largura = el.offsetWidth; ajustar() } })
    ro.observe(el)
    return () => ro.disconnect()
  }, [value]) // eslint-disable-line

  function mudar(e) {
    if (!linhas && /[\r\n]/.test(e.target.value)) e.target.value = e.target.value.replace(/\s*[\r\n]+\s*/g, ' ')
    onChange(e)
  }

  return (
    <textarea ref={ref} rows={linhas || 1} value={value} onChange={mudar}
      onKeyDown={linhas ? undefined : e => { if (e.key === 'Enter') e.preventDefault() }} {...resto} />
  )
}
