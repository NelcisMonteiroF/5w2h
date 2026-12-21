import { Icon } from './Icon'
import styles from './Toast.module.css'

export function Toast({ message, visible, ok }) {
  return (
    <div className={[styles.toast, visible ? styles.show : ''].join(' ')} role="status" aria-live="polite">
      {ok && <span className={styles.ok}><Icon name="check" size={16} /></span>}
      {message}
    </div>
  )
}
