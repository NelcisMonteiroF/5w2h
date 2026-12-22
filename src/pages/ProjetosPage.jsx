import { useState, useEffect, useCallback, useRef } from 'react'
import { useAuth } from '../context/AuthContext'
import { useApp } from '../context/AppContext'
import { useModal } from '../hooks/useModal'
import { useToast } from '../hooks/useToast'
import { ProjetoCard } from '../components/projetos/ProjetoCard'
import { ProjetoModal as ProjetoModalSimples } from '../components/projetos/ProjetoModal'
import { ProjetoJanela } from '../components/projetos/ProjetoJanela'
import { ProjetoExcluir } from '../components/projetos/ProjetoExcluir'
import { Toast } from '../components/ui/Toast'
import { Spinner } from '../components/ui/Spinner'
import { Button } from '../components/ui/Button'
import {
  getProjetos, createProjeto, createMeta, updateProjeto, deleteProjeto,
  updateMeta, deleteMeta, getComosByProjeto, getMetas,
} from '../services/projetoService'
import { canManage } from '../utils/calcUtils'
import { Solar } from '../components/ui/Solar'
import { ListaSuspensa } from '../components/ui/ListaSuspensa'
import { Icon } from '../components/ui/Icon'

const OZY = !!import.meta.env.VITE_OZY
const ProjetoModal = OZY ? ProjetoJanela : ProjetoModalSimples

export function ProjetosPage({ onOpenProjeto }) {
  const { token, profile } = useAuth()
  const { empresas, selectedEmpresa } = useApp()
  const [filtroStatus, setFiltroStatus] = useState(null)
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
    try {
    for (const m of metas) {
      await createMeta({ projeto_id: proj.id, grupo_id: profile.grupo_id, nome: m.nome, tipo: m.tipo, valor_meta: m.valor_meta, valor_atual: 0 }, token)
    }
    } catch (e) {
      // sem as metas o projeto ficaria pela metade e tentar de novo criaria outro igual
      if (OZY) await deleteProjeto(proj.id, token).catch(() => {})
      throw e
    }
    if (!OZY) showToast('Projeto criado!', true)
    criado.current = { id: proj.id, status }
    await load()
    return proj
  }

  // ao fechar a janela, a lista mostra onde o projeto entrou
  const criado = useRef(null)
  const [novo, setNovo] = useState(null)
  function fecharNovo() {
    novoModal.close()
    const c = criado.current
    criado.current = null
    if (!OZY || !c) return
    if (filtroStatus && filtroStatus !== c.status) setFiltroStatus(null)
    setNovo(c.id)
  }
  useEffect(() => {
    if (!novo || loading) return
    const mostrar = setTimeout(() => document.querySelector('[data-nova]')?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 60)
    const fim = setTimeout(() => setNovo(null), 4400)
    return () => { clearTimeout(mostrar); clearTimeout(fim) }
  }, [novo, loading])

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

  const [excluir, setExcluir] = useState(null)
  async function handleExcluir(id) {
    await deleteProjeto(id, token)
    await load()
  }

  function openEdit(p) {
    setEditingProjeto(p)
    setEditingMetas(projetoData[p.id]?.metas || [])
    editModal.open()
  }

  const lista = projetos
    .filter(p => !selectedEmpresa || p.empresa_id === selectedEmpresa)
    .filter(p => !filtroStatus || (p.status || 'ativo') === filtroStatus)
  const ativos = projetos.filter(p => (p.status || 'ativo') === 'ativo').length

  return (
    <main className="pagina">
      <header className="topo-p">
        <h1 className="titulo-p"><b>Projetos</b><span>{ativos} ativo{ativos === 1 ? '' : 's'}</span></h1>
        <div className="acoes-p">
          <ListaSuspensa
            rotulo="Status" todos="Todos" alinhar="dir" classe="seletor"
            opcoes={[{ valor: 'ativo', rotulo: 'Ativos' }, { valor: 'pausado', rotulo: 'Pausados' }, { valor: 'concluido', rotulo: 'Concluídos' }]}
            valor={filtroStatus} onChange={setFiltroStatus}
            gatilho={({ resumo, aberta }) => <>
              <span className="sel-ic"><Solar nome="filter-bold-duotone" size={32} /></span>
              <span className="sel-tx"><b>{resumo}</b><em>Status</em></span>
              <span className={`sel-seta${aberta ? ' on' : ''}`}><Icon name="baixo" size={14} /></span>
            </>}
          />
          {canManage(profile?.role) && (
            <button type="button" className="nova-link" onClick={novoModal.open}><Icon name="mais" size={16} />Novo projeto</button>
          )}
        </div>
      </header>

      {loading ? <Spinner /> : lista.length === 0
        ? <div className="vazio"><b>Nenhum projeto aqui</b>Crie o primeiro projeto e monte o plano com por quê, o quê e como.</div>
        : (
          <div className="lista-projetos">
            {lista.map((p, i) => (
              <ProjetoCard
                key={p.id}
                ordem={i}
                nova={p.id === novo}
                projeto={p}
                comos={projetoData[p.id]?.comos || []}
                metas={projetoData[p.id]?.metas || []}
                onClick={() => onOpenProjeto(p.id)}
                onEditar={canManage(profile?.role) ? () => openEdit(p) : null}
                onExcluir={OZY && canManage(profile?.role) ? () => setExcluir(p) : null}
              />
            ))}
          </div>
        )
      }

      <ProjetoModal
        isOpen={novoModal.isOpen}
        onClose={fecharNovo}
        empresas={empresas}
        empresaPadrao={selectedEmpresa}
        onAbrir={onOpenProjeto}
        onSave={handleCreate}
      />

      <ProjetoModal
        isOpen={editModal.isOpen}
        onClose={() => { editModal.close(); setEditingProjeto(null) }}
        empresas={empresas}
        projeto={editingProjeto}
        metasIniciais={editingMetas}
        onSave={handleEdit}
        onExcluir={() => { const p = editingProjeto; editModal.close(); setEditingProjeto(null); setExcluir(p) }}
      />

      {OZY && (
        <ProjetoExcluir projeto={excluir} atividades={projetoData[excluir?.id]?.comos.length} metas={projetoData[excluir?.id]?.metas.length}
          onClose={() => setExcluir(null)} onExcluir={handleExcluir} />
      )}

      <Toast {...toast} />
    </main>
  )
}
