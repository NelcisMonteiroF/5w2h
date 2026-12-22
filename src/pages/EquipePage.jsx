import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { useApp } from '../context/AppContext'
import { useModal } from '../hooks/useModal'
import { useToast } from '../hooks/useToast'
import { Cabecalho } from '../components/layout/Cabecalho'
import { Icon } from '../components/ui/Icon'
import { initials } from '../utils/stringUtils'
import { UsuarioModal as UsuarioModalSimples } from '../components/equipe/UsuarioModal'
import { PessoaJanela } from '../components/equipe/PessoaJanela'
import { Toast } from '../components/ui/Toast'
import { Spinner } from '../components/ui/Spinner'
import { Button } from '../components/ui/Button'
import { createUsuario } from '../services/usuarioService'
import { canManage, canAdmin } from '../utils/calcUtils'

const OZY = !!import.meta.env.VITE_OZY
const UsuarioModal = OZY ? PessoaJanela : UsuarioModalSimples

export function EquipePage() {
  const { token, profile } = useAuth()
  const { usuarios, refreshUsuarios, empresas } = useApp()
  const usuarioModal = useModal()
  const { toast, showToast } = useToast()
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    setLoading(true)
    refreshUsuarios().finally(() => setLoading(false))
  }, [])

  async function handleSave(data) {
    await createUsuario({ ...data, grupo_id: profile.grupo_id }, token)
    await refreshUsuarios()
    if (!OZY) showToast('Pessoa cadastrada', true)
  }

  const PAPEL = { superadmin: 'Superadmin', admin: 'Administrador', gestor: 'Gestor', colaborador: 'Colaborador' }
  return (
    <main className="pagina">
      <Cabecalho titulo="Equipe" apoio={`${usuarios.length} pessoa${usuarios.length === 1 ? '' : 's'}`}>
        {canManage(profile?.role) && (
          <button type="button" className="btn primario" onClick={usuarioModal.open}><Icon name="mais" size={17} />Nova pessoa</button>
        )}
      </Cabecalho>

      {loading ? <Spinner /> : usuarios.length === 0
        ? <div className="vazio"><b>Ninguém na equipe</b>Cadastre a primeira pessoa.</div>
        : (
          <div className="lista-agrupada">
            {usuarios.map(m => (
              <div key={m.id} className="linha-l">
                <span className="ini">{initials(m.nome)}</span>
                <div className="linha-corpo"><b>{m.nome}</b><span>{m.email}</span></div>
                <div className="linha-dir"><span>{PAPEL[m.role] || m.role}</span></div>
              </div>
            ))}
          </div>
        )
      }

      <UsuarioModal isOpen={usuarioModal.isOpen} onClose={usuarioModal.close} empresas={empresas} usuarios={usuarios} podeAdmin={canAdmin(profile?.role)} onSave={handleSave} />
      <Toast {...toast} />
    </main>
  )
}