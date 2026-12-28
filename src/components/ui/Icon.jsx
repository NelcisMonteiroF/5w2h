// Ícones de traço (24px, stroke 1.8), sem fundo. Uso: <Icon name="semana" />
const P = {
  semana: <><rect x="3" y="4.5" width="18" height="16" rx="2.5" /><path d="M3 9.5h18M8 2.5v4M16 2.5v4" /><path d="m8.5 15 2.2 2.2L15.5 12.5" /></>,
  projetos: <><path d="M3 7.5a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /></>,
  atrasadas: <><circle cx="12" cy="13" r="8" /><path d="M12 9v4.5l2.5 1.5M9 2.5h6" /></>,
  equipe: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.6-3.4 3.2-5.5 6.5-5.5s5.9 2.1 6.5 5.5" /><path d="M16 4.8a3.5 3.5 0 0 1 0 6.4M18.5 14.8c1.6.8 2.7 2.6 3 5.2" /></>,
  config: <><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0" /><circle cx="16" cy="6" r="2" /><circle cx="10" cy="12" r="2" /><circle cx="18" cy="18" r="2" /></>,
  sino: <><path d="M6 9.5a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15.5 6 9.5" /><path d="M10 20.5a2.2 2.2 0 0 0 4 0" /></>,
  esq: <path d="m14.5 6-6 6 6 6" />,
  dir: <path d="m9.5 6 6 6-6 6" />,
  baixo: <path d="m6 9.5 6 6 6-6" />,
  mais: <path d="M12 5v14M5 12h14" />,
  busca: <><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></>,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  sair: <><path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" /><path d="M10 16.5 5.5 12 10 7.5M5.5 12H15" /></>,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  fechar: <path d="M6 6l12 12M18 6 6 18" />,
  repete: <><path d="M4 11a7.5 7.5 0 0 1 13-4.5L19.5 9" /><path d="M19.5 4v5h-5" /><path d="M20 13a7.5 7.5 0 0 1-13 4.5L4.5 15" /><path d="M4.5 20v-5h5" /></>,
  editar: <><path d="M4 20h4L19 9a2.1 2.1 0 0 0-4-4L4 16z" /><path d="m13.5 6.5 4 4" /></>,
  lixo: <><path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13" /></>,
  voltar: <path d="M19 12H5M11 6l-6 6 6 6" />,
  empresa: <><path d="M4 20V6.5L12 3l8 3.5V20" /><path d="M4 20h16M9 20v-5h6v5M8.5 9.5h1M14.5 9.5h1M8.5 12.5h1M14.5 12.5h1" /></>,
  pessoa: <><circle cx="12" cy="8" r="4" /><path d="M4.5 20.5c.8-4 3.8-6.5 7.5-6.5s6.7 2.5 7.5 6.5" /></>,
  compartilhar: <><circle cx="18" cy="5" r="2.8" /><circle cx="6" cy="12" r="2.8" /><circle cx="18" cy="19" r="2.8" /><path d="M8.5 10.6 15.5 6.4M8.5 13.4l7 4.2" /></>,
  filtro: <path d="M4 5h16l-6 7.5V19l-4 1.5v-8z" />,
  pontos: <path d="M5 12h.01M12 12h.01M19 12h.01" strokeWidth="3" />,
  tag: <><path d="M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7l8.3 8.3-8.7 8.7z" /><path d="M8 8h.01" /></>,
}

export function Icon({ name, size = 18, className, title }) {
  return (
    <svg
      className={className} width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
      aria-hidden={title ? undefined : 'true'} role={title ? 'img' : undefined}
    >
      {title && <title>{title}</title>}
      {P[name]}
    </svg>
  )
}
