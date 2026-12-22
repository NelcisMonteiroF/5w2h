import { calcPct, countAtrasadas, formatMetaValue } from '../../utils/calcUtils'
import { prazoProjeto } from '../../utils/prazoProjeto'
import { Icon } from '../ui/Icon'
import { Solar } from '../ui/Solar'
import styles from './ProjetoCard.module.css'

const STATUS = { ativo: 'Ativo', pausado: 'Pausado', concluido: 'Concluído' }

// Projeto = uma linha. O trilho mostra só o tempo (início → hoje → prazo); o que foi feito fica junto do percentual.
// As datas ficam acima do trilho e o "hoje" abaixo, preso às pontas: um nunca cobre o outro.
export function ProjetoCard({ projeto, comos, metas, onClick, onEditar, onExcluir, onCompartilhar, nova = false, ordem = 0 }) {
  const emp = projeto.empresas || null
  const pct = calcPct(comos)
  const total = comos.length
  const feitas = comos.filter(c => c.status === 'concluido').length
  const atrasadas = countAtrasadas(comos)

  const { inicio, fim, tempo, mostrarHoje, estado, situacao } = prazoProjeto(projeto, { pct, total, atrasadas })

  return (
    <article className={`${styles.linha} ${styles[estado]}${nova ? ' ' + styles.nova : ''}`} data-nova={nova || undefined} style={{ '--o': ordem, '--p': pct / 100, '--t': tempo }}
      onClick={onClick} tabIndex={0} onKeyDown={e => { if (e.key === 'Enter') onClick() }}>

      <div className={styles.quem}>
        <span className={styles.empresa}><i style={{ background: projeto.cor || 'var(--ink)' }} />{emp?.nome || 'Sem empresa'} · {STATUS[projeto.status] || 'Ativo'}</span>
        <h3 className={styles.nome}>{projeto.nome}</h3>
        {projeto.descricao && <p className={styles.desc}>{projeto.descricao}</p>}
      </div>

      <div className={styles.trilho}>
        <div className={styles.datas}><span>{inicio}</span><span>{fim}</span></div>
        <div className={styles.via}>
          <span className={styles.est} />
          <span className={styles.trecho}><i /></span>
          <span className={`${styles.est} ${styles.fim}`} />
          {mostrarHoje && <span className={styles.hoje} />}
        </div>
        <div className={styles.sit}><span>{mostrarHoje && <em>Hoje</em>}{situacao}</span></div>
      </div>

      <div className={styles.num}>
        <b>{pct}<small>%</small></b>
        <i className={styles.feito_} />
        <span>{feitas} de {total} atividade{total === 1 ? '' : 's'}</span>
      </div>

      {onEditar && (
        <div className={styles.botoes}>
        {onCompartilhar && (
          <button type="button" className={styles.editar} onClick={e => { e.stopPropagation(); onCompartilhar() }} onKeyDown={e => e.stopPropagation()} aria-label={`Compartilhar ${projeto.nome}`} title="Compartilhar com o cliente">
            <Icon name="compartilhar" size={16} />
          </button>
        )}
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
                <b>{formatMetaValue(m.tipo, m.valor_atual)}<small> de {formatMetaValue(m.tipo, m.valor_meta)}</small></b>
                <span className={styles.mBarra}><i /></span>
              </li>
            )
          })}
        </ul>
      )}
    </article>
  )
}
