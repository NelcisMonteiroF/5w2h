// Título grande com a frase de apoio na mesma linha + ações à direita.
export function Cabecalho({ titulo, apoio, children }) {
  return (
    <header className="cab">
      <div className="cab-titulo">
        <h1>{titulo}</h1>
        {apoio && <span className="apoio">{apoio}</span>}
      </div>
      {children && <div className="cab-acoes">{children}</div>}
    </header>
  )
}
