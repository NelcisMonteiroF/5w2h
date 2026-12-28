import { RoleBadge } from '../ui/Badge'
import { Icon } from '../ui/Icon'

export function MembroRow({ membro, index }) {
  return (
    <div className="membro-row">
      <div className="membro-avatar" style={{ background: 'none', color: 'inherit' }}>
        <Icon name="pessoa" size={22} />
      </div>
      <div className="membro-info">
        <div className="membro-nome">{membro.nome}</div>
        <div className="membro-email">{membro.email}</div>
      </div>
      <RoleBadge role={membro.role} />
    </div>
  )
}
