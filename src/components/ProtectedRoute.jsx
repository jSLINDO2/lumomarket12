import { Navigate, useLocation } from 'react-router-dom'
import { useApp } from '../context/AppContext.jsx'

// ============================================================
// ⚠️ MODO DE CONFIGURAÇÃO — DESATIVA TODAS AS PROTEÇÕES DE LOGIN
// ============================================================
// Enquanto isso estiver "true", QUALQUER PESSOA pode acessar
// checkout, meus pedidos, painel do vendedor e painel admin sem
// precisar entrar na conta. Isso é só para você terminar de
// configurar o site sem travar no cadastro/e-mail.
//
// 🔴 LEMBRE-SE DE VOLTAR PARA "false" ANTES DE DIVULGAR O SITE
// PARA O PÚBLICO — com isso em "true", não há nenhuma segurança
// de acesso ativa.
// ============================================================
const BYPASS_AUTH_FOR_SETUP = false

/**
 * Protege rotas com base no estado de autenticação.
 *
 * requireAuth: exige que o usuário esteja logado
 * requireEmailConfirmed: exige e-mail confirmado (implica requireAuth)
 * allowedRoles: lista de tipo_conta que podem acessar (ex: ['admin'])
 */
export default function ProtectedRoute({
  children,
  requireAuth = true,
  requireEmailConfirmed = true,
  allowedRoles = null,
}) {
  const { isLoggedIn, isEmailConfirmed, tipoConta, authLoading } = useApp()
  const location = useLocation()

  if (BYPASS_AUTH_FOR_SETUP) {
    return children
  }

  if (authLoading) {
    return (
      <div className="container page-section" style={{ textAlign: 'center', padding: '120px 20px' }}>
        <p className="text-secondary">Carregando...</p>
      </div>
    )
  }

  if (requireAuth && !isLoggedIn) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (requireAuth && requireEmailConfirmed && isLoggedIn && !isEmailConfirmed) {
    return <Navigate to="/confirmar-email" replace />
  }

  if (allowedRoles && !allowedRoles.includes(tipoConta)) {
    return <Navigate to="/" replace />
  }

  return children
}
