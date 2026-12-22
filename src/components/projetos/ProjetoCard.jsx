import { calcPct, countAtrasadas, formatMetaValue } from '../../utils/calcUtils'
import { Icon } from '../ui/Icon'
import { Solar } from '../ui/Solar'
import styles from './ProjetoCard.module.css'

const STATUS = { ativo: 'Ativo', pausado: 'Pausado', concluido: 'Concluído' }
const fmt = d => d ? new Date(d + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace('.', '') : '—'
const DIA = 86400000

// Projeto = uma linha com o seu próprio trilho (início → prazo), marca de hoje e progresso.
export function ProjetoCard({ projeto, comos, metas, onClick, onEditar, onExcluir, nova = false, ordem = 0 }) {
  const emp = projeto.empresas || null
  const pct = calcPct(comos)
  const total = comos.length
  const feitas = comos.filter(c => c.status === 'concluido').length
  const atrasadas = countAtrasadas(comos)

  const ini = projeto.data_inicio ? new Date(projeto.data_inicio + 'T12:00:00') : (projeto.created_at ? new Date(projeto.created_at) : null)
  const fim = projeto.data_fim ? new Date(projeto.data_fim + 'T12:00:00') : null
  const hoje = new Date()
  const tempo = ini && fim && fim > ini ? Math.min(1, Math.max(0, (hoje - ini) / (fim - ini))) : null
  const dias = fim ? Math.ceil((fim - hoje) / DIA) : null
  const estado = atrasadas > 0 || (dias !== null && dias < 0) ? 'atraso' : pct === 100 ? 'feito' : 'aberto'
  const situacao = atrasadas > 0 ? `${atrasadas} atrasada${atrasadas > 1 ? 's' : ''}`
    : dias === null ? 'Sem prazo' : dias < 0 ? `${-dias} dias além do prazo` : dias === 0 ? 'Vence hoje' : `${dias} dias restantes`

  return (
    <article className={`${styles.linha} ${styles[estado]}${nova ? ' ' + styles.nova : ''}`} data-nova={nova || undefined} style={{ '--o': ordem, '--p': pct / 100, '--t': tempo ?? 0 }}
      onClick={onClick} tabIndex={0} onKeyDown={e => { if (e.key === 'Enter') onClick() }}>

      <div className={styles.quem}>
        <span className={styles.empresa}><i style={{ background: projeto.cor || 'var(--ink)' }} />{emp?.nome || 'Sem empresa'} · {STATUS[projeto.status] || 'Ativo'}</span>
        <h3 className={styles.nome}>{projeto.nome}</h3>
        {projeto.descricao && <p className={styles.desc}>{projeto.descricao}</p>}
      </div>

      <div className={styles.trilho}>
        <div className={styles.datas}><span>{fmt(projeto.data_inicio)}</span><span>{fmt(projeto.data_fim)}</span></div>
        <div className={styles.via}>
          <span className={styles.est} />
          <span className={styles.trecho}><i /></span>
          <span className={`${styles.est} ${styles.fim}`} />
          {tempo !== null && <span className={styles.hoje}><em>hoje</em></span>}
        </div>
        <div className={styles.sit}>{situacao}</div>
      </div>

      <div className={styles.num}>
        <b>{pct}<small>%</small></b>
        <span>{feitas} de {total} atividades</span>
      </div>

      {onEditar && (
        <div className={styles.botoes}>
        <button type="button" className={styles.editar} onClick={e => { e.stopPropagation(); onEditar() }} aria-label={`Editar ${projeto.nome}`} title="Editar">
          <Icon name="editar" size={16} />
        </button>
        {onExcluir && (
          <button type="button" className={`${styles.editar} ${styles.excluir}`} onClick={e => { e.stopPropagation(); onExcluir() }} onKeyDown={e => e.stopPropagation()} aria-label={`Excluir ${projeto.nome}`} title="Excluir">
            <Solar nome="trash-bin-trash-bold-duotone" size={17} />
          </button>
        )}
        </div>
      )}

      {metas.length > 0 && (
        <ul className={styles.metas}>
          {metas.map(m => {
            const p = m.valor_meta > 0 ? Math.min(100, Math.round((m.valor_atual / m.valor_meta) * 100)) : 0
            return (
              <li key={m.id} style={{ '--m': p / 100 }}>
                <span className={styles.mNome}>{m.nome}</span>
                <span className={styles.mBarra}><i /></span>
                <b>{formatMetaValue(m.tipo, m.valor_atual)}<small> / {formatMetaValue(m.tipo, m.valor_meta)}</small></b>
              </li>
            )
          })}
        </ul>
      )}
    </article>
  )
}
