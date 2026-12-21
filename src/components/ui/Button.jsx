// Botão padrão (pílula). variant: primary | outline | danger | ghost ; size: md | sm
export function Button({ children, variant = 'primary', size = 'md', disabled, onClick, type = 'button', style }) {
  const cls = ['btn']
  if (variant === 'primary') cls.push('primario')
  if (variant === 'danger') cls.push('perigo')
  if (size === 'sm' || size === 'xs') cls.push('mini')
  return (
    <button type={type} className={cls.join(' ')} disabled={disabled} onClick={onClick} style={style}>
      {children}
    </button>
  )
}
