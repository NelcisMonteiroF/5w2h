import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '../context/AuthContext'
import { useApp } from '../context/AppContext'
import { useModal } from '../hooks/useModal'
import { useToast } from '../hooks/useToast'
import { ProjetoCard } from '../components/projetos/ProjetoCard'
import { ProjetoModal } from '../components/projetos/ProjetoModal'
import { Toast } from '../components/ui/Toast'
import { Spinner } from '../components/ui/Spinner'
import { Button } from '../components/ui/Button'
import {
  getProjetos, createProjeto, createMeta, updateProjeto,
  updateMeta, deleteMeta, getComosByProjeto, getMetas,
} from '../services/projetoService'
import { canManage } from '../utils/calcUtils'

export function ProjetosPage({ onOpenProjeto }) {
  const { token, profile } = useAuth()
  const { empresas } = useApp()
  const novoModal = useModal()
  const editModal = useModal()
  const { toast, showToast } = useToast()
  const [projetos, setProjetos] = useState([])
  const [projetoData, setProjetoData] = useState({})
  const [loading, setLoading] = useState(true)
  const [editingProjeto, setEditingProjeto] = useState(null)
  const [editingMetas, setEditingMetas] = useState([])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await getProjetos(token)
      setProjetos(data)
      const enriched = {}
      await Promise.all(data.map(async p => {
        const [comos, metas] = await Promise.all([
          getComosByProjeto(p.id, token),
          getMetas(p.id, token),
        ])
        enriched[p.id] = { comos, metas }
      }))
      setProjetoData(enriched)
    } catch (e) {
      showToast('Erro ao carregar projetos')
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => { load() }, [load])

  async function handleCreate({ nome, descricao, empresa_id, status, data_inicio, data_fim, cor, metas }) {
    const proj = await createProjeto({
      grupo_id: profile.grupo_id, empresa_id, nome, descricao, cor, status,
      data_inicio, data_fim, criado_por: profile.id,
    }, token)
    for (const m of metas) {
      await createMeta({ projeto_id: proj.id, grupo_id: profile.grupo_id, nome: m.nome, tipo: m.tipo, valor_meta: m.valor_meta, valor_atual: 0 }, token)
    }
    showToast('Projeto criado!', true)
    await load()
  }

  async function handleEdit({ nome, descricao, empresa_id, status, data_inicio, data_fim, cor, metas }) {
    await updateProjeto(editingProjeto.id, { nome, descricao, empresa_id, status, data_inicio, data_fim, cor }, token)

    const metasExistentes = editingMetas
    const metasNovas = metas.filter(m => !m.id || !m.isExisting)
    const metasUpdate = metas.filter(m => m.id && m.isExisting)
    const metasRemover = metasExistentes.filter(me => !metas.find(m => m.id === me.id && m.isExisting))

    for (const m of metasRemover) await deleteMeta(m.id, token)
    for (const m of metasUpdate) await updateMeta(m.id, { nome: m.nome, tipo: m.tipo, valor_meta: m.valor_meta, valor_atual: m.valor_atual }, token)
    for (const m of metasNovas) await createMeta({ projeto_id: editingProjeto.id, grupo_id: profile.grupo_id, nome: m.nome, tipo: m.tipo, valor_meta: m.valor_meta, valor_atual: m.valor_atual || 0 }, token)

    showToast('Projeto atualizado!', true)
    await load()
  }

  function openEdit(p) {
    setEditingProjeto(p)
    setEditingMetas(projetoData[p.id]?.metas || [])
    editModal.open()
  }

  if (loading) return <main><Spinner /></main>

  return (
    <main>
      <div className="section-hdr">
        <span className="section-title">Projetos</span>
        {canManage(profile?.role) && (
          <Button variant="outline" size="md" onClick={novoModal.open}>+ Novo projeto</Button>
        )}
      </div>

      {projetos.length === 0
        ? <div className="empty">Nenhum projeto ainda.</div>
        : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 12 }}>
            {projetos.map(p => (
              <div key={p.id} style={{ position: 'relative' }}>
                <ProjetoCard
                  projeto={p}
                  comos={projetoData[p.id]?.comos || []}
                  metas={projetoData[p.id]?.metas || []}
                  onClick={() => onOpenProjeto(p.id)}
                />
                {canManage(profile?.role) && (
                  <button
                    onClick={e => { e.stopPropagation(); openEdit(p) }}
                    style={{
                      position: 'absolute', top: 12, right: 12,
                      background: 'var(--surface)', border: '1px solid var(--border-md)',
                      borderRadius: 6, padding: '3px 8px', fontSize: 11,
                      color: 'var(--text-2)', cursor: 'pointer', fontFamily: 'Inter, sans-serif',
                    }}
                  >
                    ✎ Editar
                  </button>
                )}
              </div>
            ))}
          </div>
        )
      }

      <ProjetoModal
        isOpen={novoModal.isOpen}
        onClose={novoModal.close}
        empresas={empresas}
        onSave={handleCreate}
      />

      <ProjetoModal
        isOpen={editModal.isOpen}
        onClose={() => { editModal.close(); setEditingProjeto(null) }}
        empresas={empresas}
        projeto={editingProjeto}
        metasIniciais={editingMetas}
        onSave={handleEdit}
      />

      <Toast {...toast} />
    </main>
  )
}
