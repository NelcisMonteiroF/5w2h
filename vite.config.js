import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// Cores da Ozy: o código é escrito no azul do Planejador (versão do Nelcis) e, só na montagem
// da Ozy (VITE_OZY), o azul vira o vermelho da marca. Como "atrasado" e "excluir" já eram
// vermelhos, na Ozy eles viram âmbar para não se confundirem com a marca.
const CORES_OZY = [
  // vermelho de atraso -> âmbar (antes do azul, para não pegar o vermelho novo)
  [/#e5352b/gi, '#b45309'],
  [/229, ?53, ?43/g, '180, 83, 9'],
  [/\[255, 82, 70\]/g, '[255, 160, 50]'],
  // azul -> vermelho da Ozy
  [/#026aea/gi, '#d10a1e'],
  [/%23026aea/gi, '%23d10a1e'],
  [/2, ?106, ?234/g, '209, 10, 30'],
  [/#0558c4|#0560d2/gi, '#a80817'],
  [/#eef5ff/gi, '#fff1f2'],
  [/#b3d2f9/gi, '#f5b5bb'],
  [/#7fb6ff/gi, '#ff8a94'],
  [/\[77, 155, 255\]/g, '[232, 40, 58]'],
  [/vec3\(0\.008, 0\.416, 0\.918\)/g, 'vec3(0.820, 0.039, 0.118)'],
  [/vec3\(0\.30, 0\.62, 1\.0\)/g, 'vec3(0.95, 0.22, 0.28)'],
]

const coresOzy = () => ({
  name: 'cores-ozy',
  enforce: 'pre',
  transform(codigo, id) {
    const arq = id.split('?')[0].replace(/\\/g, '/')
    if (!arq.includes('/src/') || arq.includes('/node_modules/') || !/\.(css|jsx?)$/.test(arq)) return null
    const novo = CORES_OZY.reduce((t, [de, para]) => t.replace(de, para), codigo)
    return novo === codigo ? null : { code: novo, map: null }
  },
})

export default defineConfig(({ mode }) => {
  const ozy = !!(process.env.VITE_OZY || loadEnv(mode, process.cwd(), 'VITE_').VITE_OZY)
  return {
    plugins: [ozy && coresOzy(), react()],
    resolve: {
      alias: {
        '@': '/src',
      },
    },
  }
})
