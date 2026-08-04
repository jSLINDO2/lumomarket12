import { Routes, Route } from 'react-router-dom'
import { AppProvider } from './context/AppContext.jsx'
import MainLayout from './layouts/MainLayout.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'

import Home from './pages/Home.jsx'
import Explore from './pages/Explore.jsx'
import Product from './pages/Product.jsx'
import Auth from './pages/Auth.jsx'
import ForgotPassword from './pages/ForgotPassword.jsx'
import ResetPassword from './pages/ResetPassword.jsx'
import ConfirmEmail from './pages/ConfirmEmail.jsx'
import Cart from './pages/Cart.jsx'
import Checkout from './pages/Checkout.jsx'
import MyOrders from './pages/MyOrders.jsx'
import Announce from './pages/Announce.jsx'
import SellerDashboard from './pages/SellerDashboard.jsx'
import AdminDashboard from './pages/AdminDashboard.jsx'
import Settings from './pages/Settings.jsx'
import OrderChat from './pages/OrderChat.jsx'
import StoreProfile from './pages/StoreProfile.jsx'
import MyProfileRedirect from './pages/MyProfileRedirect.jsx'
import SupportTickets from './pages/SupportTickets.jsx'
import Account from './pages/Account.jsx'
import Withdrawals from './pages/Withdrawals.jsx'
import Notifications from './pages/Notifications.jsx'
import Terms from './pages/Terms.jsx'
import Privacy from './pages/Privacy.jsx'
import FAQ from './pages/FAQ.jsx'

// Estilos
import './styles/layout.css'
import './styles/home.css'
import './styles/product-card.css'
import './styles/filters.css'
import './styles/explore.css'
import './styles/account.css'
import './styles/product-page.css'
import './styles/how-it-works.css'
import './styles/sellers-testimonials.css'
import './styles/sections.css'
import './styles/auth.css'
import './styles/cart.css'
import './styles/checkout.css'
import './styles/account.css'
import './styles/dashboard.css'
import './styles/modal.css'
import './styles/misc.css'
import './styles/product-qa.css'
import './styles/settings.css'
import './styles/chat.css'
import './styles/wizard.css'
import './styles/store-profile.css'
import './styles/auth-unified.css'

export default function App() {
  return (
    <AppProvider>
      <Routes>
        {/* Páginas públicas com header/footer */}
        <Route path="/" element={<MainLayout><Home /></MainLayout>} />
        <Route path="/explorar" element={<MainLayout><Explore /></MainLayout>} />
        <Route path="/produto/:id" element={<MainLayout><Product /></MainLayout>} />
        <Route path="/carrinho" element={<MainLayout><Cart /></MainLayout>} />
        <Route path="/anunciar" element={<MainLayout><Announce /></MainLayout>} />

        {/* Checkout e pedidos exigem login + e-mail confirmado, mas qualquer tipo de conta */}
        <Route
          path="/checkout"
          element={
            <ProtectedRoute>
              <MainLayout><Checkout /></MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/conta"
          element={
            <ProtectedRoute>
              <MainLayout><Account /></MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/conta/notificacoes"
          element={
            <ProtectedRoute>
              <MainLayout><Notifications /></MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/conta/retiradas"
          element={
            <ProtectedRoute>
              <MainLayout><Withdrawals /></MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/conta/pedidos"
          element={
            <ProtectedRoute>
              <MainLayout><MyOrders /></MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/conta/configuracoes"
          element={
            <ProtectedRoute>
              <Settings />
            </ProtectedRoute>
          }
        />
        <Route
          path="/conta/suporte"
          element={
            <ProtectedRoute>
              <MainLayout><SupportTickets /></MainLayout>
            </ProtectedRoute>
          }
        />
        <Route path="/faq" element={<MainLayout><FAQ /></MainLayout>} />
        <Route path="/termos" element={<MainLayout><Terms /></MainLayout>} />
        <Route path="/privacidade" element={<MainLayout><Privacy /></MainLayout>} />
        <Route
          path="/pedido/:orderId/chat"
          element={
            <ProtectedRoute>
              <MainLayout><OrderChat /></MainLayout>
            </ProtectedRoute>
          }
        />
        <Route path="/loja/:storeId" element={<MainLayout><StoreProfile /></MainLayout>} />
        <Route
          path="/meu-perfil"
          element={
            <ProtectedRoute>
              <MainLayout><MyProfileRedirect /></MainLayout>
            </ProtectedRoute>
          }
        />

        {/* Autenticação (layout próprio, sem header/footer) */}
        <Route path="/login" element={<Auth />} />
        <Route path="/cadastro" element={<Auth />} />
        <Route path="/esqueci-senha" element={<ForgotPassword />} />
        <Route path="/redefinir-senha" element={<ResetPassword />} />
        <Route
          path="/confirmar-email"
          element={
            <ProtectedRoute requireEmailConfirmed={false}>
              <ConfirmEmail />
            </ProtectedRoute>
          }
        />

        {/* Painel de vendas: exige login + e-mail confirmado. Qualquer conta
            logada pode acessar — comprador e vendedor são o mesmo tipo de conta. */}
        {['/vendedor', '/vendedor/produtos', '/vendedor/vendas', '/vendedor/saldo'].map((path) => (
          <Route
            key={path}
            path={path}
            element={
              <ProtectedRoute>
                <SellerDashboard />
              </ProtectedRoute>
            }
          />
        ))}

        {/* Painel admin: exige login + e-mail confirmado + tipo_conta admin */}
        {[
          '/admin', '/admin/usuarios', '/admin/vendedores', '/admin/produtos',
          '/admin/aprovacoes', '/admin/verificacoes', '/admin/confirmar-pix', '/admin/saques', '/admin/mediacoes', '/admin/tickets', '/admin/pedidos', '/admin/categorias',
        ].map((path) => (
          <Route
            key={path}
            path={path}
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
        ))}

        {/* 404 simples */}
        <Route path="*" element={<MainLayout><NotFound /></MainLayout>} />
      </Routes>
    </AppProvider>
  )
}

function NotFound() {
  return (
    <div className="container page-section" style={{ textAlign: 'center', padding: '100px 20px' }}>
      <h1 style={{ fontSize: 64, marginBottom: 12 }} className="gradient-text">404</h1>
      <p className="text-secondary" style={{ marginBottom: 24 }}>Essa página não existe ou foi movida.</p>
      <a href="/" className="btn btn-primary">Voltar para o início</a>
    </div>
  )
}
