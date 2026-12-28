import { useEffect, useState } from 'react'
import { Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import { AppProvider, useApp } from './context/AppContext'
import { LoginPage } from './pages/LoginPage'
import { PlanejadorPage } from './pages/PlanejadorPage'
import { ProjetosPage } from './pages/ProjetosPage'
import { ProjetoDetalhePage } from './pages/ProjetoDetalhePage'
import { EquipePage } from './pages/EquipePage'
import { ConfigPage } from './pages/ConfigPage'
import { AtrasadasPage } from './pages/AtrasadasPage'
import { Barra } from './components/layout/Barra'
import { EmpresaModal } from './components/config/EmpresaModal'
import { Toast } from './components/ui/Toast'
import { useModal } from './hooks/useModal'
import { useToast } from './hooks/useToast'
import { useWeek } from './hooks/useWeek'
import { createEmpresa } from './services/empresaService'
import { sbFetch } from './services/supabase'
import { canManage, filtroTarefasAtrasadas, filtroComosAtrasados, semRepetir } from './utils/calcUtils'

function AppShell() {
  const { profile, token, user } = useAuth()
  const { refreshEmpresas } = useApp()
  const navigate = useNavigate()
  const location = useLocation()
  const semana = useWeek()
  const empresaModal = useModal()
  const { toast, showToast } = useToast()
  const [projetoDetalheId, setProjetoDetalheId] = useState(null)
  const [atrasadas, setAtrasadas] = useState(0)

  const ativa = location.pathname.replace('/', '').split('/')[0] || 'planejador'

  // contador de atrasadas no menu
  useEffect(() => {
    if (!token || !profile) return
    const meu = canManage(profile.role) ? '' : `&usuario_id=eq.${user?.id}`
    const meus = canManage(profile.role) ? '' : `&responsavel_id=eq.${user?.id}`
    const contar = () => Promise.all([
      sbFetch(`/rest/v1/tarefas_execucao?${filtroTarefasAtrasadas()}${meu}&select=id,como_id`, {}, token),
      sbFetch(`/rest/v1/como?${filtroComosAtrasados()}${meus}&select=id`, {}, token),
    ])
      .then(([t, c]) => setAtrasadas(Array.isArray(t) && Array.isArray(c) ? t.length + semRepetir(c, t).length : 0))
      .catch(() => {})
    contar()
    window.addEventListener('tarefas-mudaram', contar)
    return () => window.removeEventListener('tarefas-mudaram', contar)
  }, [token, profile, user, location.pathname])

  function ir(aba) {
    setProjetoDetalheId(null)
    navigate('/' + aba)
  }

  async function handleSaveEmpresa({ nome, cor }) {
    await createEmpresa({ grupo_id: profile.grupo_id, nome, cor }, token)
    await refreshEmpresas()
    showToast('Empresa criada', true)
  }

  return (
    <div className="app">
      <Barra
        ativa={ativa}
        onIr={ir}
        onNovaEmpresa={empresaModal.open}
        atrasadas={atrasadas}
      />

      <div className="conteudo">
        <Routes>
          <Route path="/planejador" element={<PlanejadorPage semana={semana} />} />
          <Route
            path="/projetos"
            element={
              projetoDetalheId
                ? <ProjetoDetalhePage projetoId={projetoDetalheId} onBack={() => setProjetoDetalheId(null)} />
                : <ProjetosPage onOpenProjeto={setProjetoDetalheId} />
            }
          />
          <Route path="/atrasadas" element={<AtrasadasPage />} />
          <Route path="/equipe" element={<EquipePage />} />
          <Route path="/config" element={<ConfigPage />} />
          <Route path="*" element={<Navigate to="/planejador" replace />} />
        </Routes>
      </div>

      <EmpresaModal isOpen={empresaModal.isOpen} onClose={empresaModal.close} onSave={handleSaveEmpresa} />
      <Toast {...toast} />
    </div>
  )
}

export function App() {
  const { token, profile, loading } = useAuth()

  if (loading) {
    return (
      <div className="loading" style={{ minHeight: '100vh' }}>
        <div className="spinner" />
      </div>
    )
  }

  const isAuthenticated = !!(token && profile)

  return (
    <Routes>
      <Route
        path="/login"
        element={isAuthenticated ? <Navigate to="/planejador" replace /> : <AppProvider><LoginPage /></AppProvider>}
      />
      <Route
        path="/*"
        element={!isAuthenticated ? <Navigate to="/login" replace /> : <AppProvider><AppShell /></AppProvider>}
      />
    </Routes>
  )
}
