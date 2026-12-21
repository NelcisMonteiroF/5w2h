import { calcPct, countAtrasadas, formatMetaValue } from '../../utils/calcUtils'
import { diasRestantes } from '../../utils/dateUtils'
import { Icon } from '../ui/Icon'
import styles from './ProjetoCard.module.css'

const STATUS = { ativo: 'Ativo', pausado: 'Pausado', concluido: 'Concluído' }

export function ProjetoCard({ projeto, comos, metas, onClick, onEditar }) {
  const emp = projeto.empresas || null
  const pct = calcPct(comos)
  const total = comos.length
  const feitas = comos.filter(c => c.status === 'concluido').length
  const atrasadas = countAtrasadas(comos)
  const dias = diasRestantes(projeto.data_fim)
  const prazo = projeto.data_fim ? new Date(projeto.data_fim + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }) : null

  return (
    <article className={styles.card} onClick={onClick} tabIndex={0} onKeyDown={e => { if (e.key === 'Enter') onClick() }}>
      <span className={styles.faixa} style={{ background: projeto.cor || 'var(--ink)' }} aria-hidden="true" />
      <header className={styles.topo}>
        <div className={styles.quem}>
          <span className={styles.empresa}>{emp?.nome || 'Sem empresa'}</span>
          <h3 className={styles.nome}>{projeto.nome}</h3>
        </div>
        {onEditar && (
          <button type="button" className="btn icone mini" onClick={e => { e.stopPropagation(); onEditar() }} aria-label={`Editar ${projeto.nome}`}>
            <Icon name="editar" size={15} />
          </button>
        )}
      </header>

      {projeto.descricao && <p className={styles.desc}>{projeto.descricao}</p>}

      <div className={styles.prog}>
        <div className={styles.progTopo}>
          <b>{pct}%</b>
          <span>{feitas} de {total} atividades</span>
        </div>
        <div className="prog-bar"><div className="prog-fill" style={{ width: `${pct}%` }} /></div>
      </div>

      <dl className={styles.dados}>
        <div><dt>Status</dt><dd>{STATUS[projeto.status] || 'Ativo'}</dd></div>
        <div><dt>Prazo</dt><dd>{prazo || '—'}</dd></div>
        <div>
          <dt>Situação</dt>
          <dd className={atrasadas > 0 || (dias !== null && dias < 0) ? styles.ruim : ''}>
            {atrasadas > 0 ? `${atrasadas} atrasada${atrasadas > 1 ? 's' : ''}` : dias !== null && dias < 0 ? `${-dias} dias além` : dias !== null ? `${dias} dias restantes` : 'Em dia'}
          </dd>
        </div>
      </dl>

      {metas.length > 0 && (
        <ul className={styles.metas}>
          {metas.map(m => {
            const p = m.valor_meta > 0 ? Math.min(100, Math.round((m.valor_atual / m.valor_meta) * 100)) : 0
            return (
              <li key={m.id}>
                <div className={styles.metaTopo}>
                  <span>{m.nome}</span>
                  <b>{formatMetaValue(m.tipo, m.valor_atual)} <small>/ {formatMetaValue(m.tipo, m.valor_meta)}</small></b>
                </div>
                <div className={styles.metaBarra}><i style={{ width: `${p}%` }} /></div>
              </li>
            )
          })}
        </ul>
      )}
    </article>
  )
}
