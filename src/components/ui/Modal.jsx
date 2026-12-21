import { useEffect } from 'react'
import { Icon } from './Icon'
import styles from './Modal.module.css'

export function Modal({ isOpen, onClose, title, children, maxWidth = 520, cabecalho = null }) {
  useEffect(() => {
    if (!isOpen) return
    const esc = e => { if (e.key === 'Escape') onClose?.() }
    document.addEventListener('keydown', esc)
    return () => document.removeEventListener('keydown', esc)
  }, [isOpen, onClose])

  if (!isOpen) return null

  return (
    <div className={styles.overlay} onMouseDown={e => { if (e.target === e.currentTarget) onClose?.() }}>
      <div className={styles.modal} style={{ maxWidth }} role="dialog" aria-modal="true" aria-label={title}>
        {cabecalho || <h2 className={styles.title}>{title}</h2>}
        {onClose && (
          <button type="button" className={`${styles.fechar}${cabecalho ? ' ' + styles.fecharClaro : ''}`} onClick={onClose} aria-label="Fechar">
            <Icon name="fechar" size={20} />
          </button>
        )}
        {children}
      </div>
    </div>
  )
}

export function ModalActions({ children }) {
  return <div className={styles.actions}>{children}</div>
}
