import { useState, useEffect, useRef } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { Search, Megaphone, LogOut, LayoutDashboard, Bell, ChevronDown, ShoppingCart, Menu, X, Moon, Sun, ShoppingBag, MessageCircle, HelpCircle, Volume2, Eye } from 'lucide-react'
import Logo from '../ui/Logo.jsx'
import Avatar from '../ui/Avatar.jsx'
import CategoriesModal from './CategoriesModal.jsx'
import { useApp } from '../../context/AppContext.jsx'
import { useNotifications, notificationTypeLabel } from '../../hooks/useNotifications.js'
import { createPortal } from 'react-dom'

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [accountMenuOpen, setAccountMenuOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [notifTab, setNotifTab] = useState('venda')
  const [categoriesOpen, setCategoriesOpen] = useState(false)
  const [query, setQuery] = useState('')
  const navigate = useNavigate()
  const location = useLocation()
  const { cartItems, isLoggedIn, profile, signOut, theme, toggleTheme } = useApp()
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications()

  const notifRef = useRef(null)
  const accountRef = useRef(null)

  useEffect(() => {
    if (!notifOpen) return
    function handleClickOutside(e) {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [notifOpen])

  useEffect(() => {
    if (!accountMenuOpen) return
    function handleClickOutside(e) {
      if (accountRef.current && !accountRef.current.contains(e.target)) {
        setAccountMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [accountMenuOpen])

  const mobileMenuRef = useRef(null)
  const menuBtnRef = useRef(null)

  useEffect(() => {
    if (!menuOpen) return
    function handleClickOutside(e) {
      const insidePanel = mobileMenuRef.current && mobileMenuRef.current.contains(e.target)
      const insideBtn = menuBtnRef.current && menuBtnRef.current.contains(e.target)
      if (!insidePanel && !insideBtn) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [menuOpen])

  const isDashboard = location.pathname.startsWith('/vendedor') || location.pathname.startsWith('/admin')
  if (isDashboard) return null

  const dashboardPath = profile?.tipo_conta === 'admin' ? '/admin' : '/vendedor'

  function handleSearch(e) {
    e.preventDefault()
    navigate(query ? `/explorar?q=${encodeURIComponent(query)}` : '/explorar')
  }

  async function handleSignOut() {
    await signOut()
    setAccountMenuOpen(false)
    navigate('/')
  }

  return (
    <>
      <header className="site-header-new">
        <div className="site-header-new-inner">

          {/* Logo */}
          <Link to="/" className="site-header-logo">
            <Logo size={30} />
          </Link>

          {/* Busca centralizada */}
          <form className="site-header-search" onSubmit={handleSearch}>
            <Search size={16} className="site-header-search-icon" />
            <input
              type="search"
              placeholder="Anúncio, usuário ou categoria..."
              value={query}
              onChange={e => setQuery(e.target.value)}
            />
            <button type="submit" className="site-header-search-btn">Buscar</button>
          </form>

          {/* Ações direita */}
          <div className="site-header-new-actions">

            {/* Categorias */}
            <button className="site-header-new-btn" onClick={() => setCategoriesOpen(true)}>
              Categorias <ChevronDown size={13} />
            </button>

            {/* Anunciar */}
            <Link to="/anunciar" className="site-header-announce-btn">
              <Megaphone size={15} /> Anunciar
            </Link>

            {/* Sino */}
            {isLoggedIn && (
              <div className="site-header-icon-wrap" ref={notifRef}>
                <button
                  className="site-header-icon-btn"
                  onClick={() => { setNotifOpen(v => !v); setAccountMenuOpen(false) }}
                  aria-label="Notificações"
                >
                  <Bell size={18} />
                  {unreadCount > 0 && <span className="site-header-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>}
                </button>
                {notifOpen && (
                  <NotifDropdown
                    notifications={notifications}
                    activeTab={notifTab}
                    setActiveTab={setNotifTab}
                    markAsRead={markAsRead}
                    close={() => setNotifOpen(false)}
                  />
                )}
              </div>
            )}

            {/* Carrinho */}
            <div className="site-header-icon-wrap">
              <Link to="/conta/pedidos" className="site-header-icon-btn" aria-label="Pedidos">
                <ShoppingCart size={18} />
                {cartItems > 0 && <span className="site-header-badge">{cartItems}</span>}
              </Link>
            </div>

            {/* Tema */}
            <button className="site-header-icon-btn" onClick={toggleTheme} aria-label="Alternar tema">
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            {/* Conta */}
            {isLoggedIn ? (
              <div className="site-header-icon-wrap" ref={accountRef}>
                <button
                  className="site-header-avatar-btn"
                  onClick={() => { setAccountMenuOpen(v => !v); setNotifOpen(false) }}
                >
                  <Avatar src={profile?.avatar_url} alt={profile?.nome} size={32} />
                </button>
                {accountMenuOpen && (
                  <div className="header-account-dropdown">
                    <Link to="/conta" className="header-account-dropdown-header" onClick={() => setAccountMenuOpen(false)}>
                      <Avatar src={profile?.avatar_url} alt={profile?.nome} size={36} />
                      <div>
                        <div className="header-account-dropdown-name">{profile?.nome || 'Conta'}</div>
                        <div className="header-account-dropdown-email">Ver minha conta</div>
                      </div>
                    </Link>
                    <Link to="/meu-perfil" onClick={() => setAccountMenuOpen(false)}>Meu perfil</Link>
                    <Link to="/conta/pedidos" onClick={() => setAccountMenuOpen(false)}>Meus pedidos</Link>
                    <Link to="/conta" onClick={() => setAccountMenuOpen(false)}>Configurações</Link>
                    <Link to="/conta/suporte" onClick={() => setAccountMenuOpen(false)}>Central de suporte</Link>
                    <Link to={dashboardPath} onClick={() => setAccountMenuOpen(false)}>
                      <LayoutDashboard size={14} style={{ marginRight: 6 }} /> Painel
                    </Link>
                    <button onClick={handleSignOut}>
                      <LogOut size={14} style={{ marginRight: 6 }} /> Sair
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link to="/login" className="site-header-new-btn">Entrar</Link>
                <Link to="/cadastro" className="site-header-announce-btn">Cadastrar</Link>
              </>
            )}

            {/* Menu mobile */}
            <button className="site-header-icon-btn header-menu-btn" ref={menuBtnRef} onClick={() => setMenuOpen(v => !v)}>
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>

          </div>
        </div>

        {/* Menu mobile */}
        {menuOpen && (
          <div className="mobile-menu" ref={mobileMenuRef}>
            <form onSubmit={handleSearch} className="header-search-mobile">
              <Search size={15} />
              <input placeholder="Buscar..." value={query} onChange={e => setQuery(e.target.value)} />
            </form>
            <Link to="/" onClick={() => setMenuOpen(false)}>Início</Link>
            <Link to="/explorar" onClick={() => setMenuOpen(false)}>Explorar</Link>
            <Link to="/anunciar" onClick={() => setMenuOpen(false)}>Anunciar</Link>
            <Link to="/faq" onClick={() => setMenuOpen(false)}>Como funciona</Link>
            {isLoggedIn ? (
              <>
                <Link to="/conta" onClick={() => setMenuOpen(false)}>Minha conta</Link>
                <Link to="/conta/pedidos" onClick={() => setMenuOpen(false)}>Meus pedidos</Link>
                <button onClick={() => { handleSignOut(); setMenuOpen(false) }}>Sair</button>
              </>
            ) : (
              <>
                <Link to="/login" onClick={() => setMenuOpen(false)}>Entrar</Link>
                <Link to="/cadastro" onClick={() => setMenuOpen(false)}>Cadastrar</Link>
              </>
            )}
          </div>
        )}
      </header>

      {categoriesOpen && createPortal(
        <CategoriesModal onClose={() => setCategoriesOpen(false)} />,
        document.body
      )}
    </>
  )
}

// ==============================================================
// Componente do Dropdown de Notificações com abas laterais
// ==============================================================

function tempoRelativo(date) {
  const diff = Math.floor((Date.now() - new Date(date)) / 1000)
  if (diff < 60) return 'agora'
  if (diff < 3600) return `há ${Math.floor(diff / 60)} min`
  if (diff < 86400) return `há ${Math.floor(diff / 3600)} horas`
  const dias = Math.floor(diff / 86400)
  return `há ${dias} dia${dias > 1 ? 's' : ''}`
}

const NOTIF_TABS = [
  { id: 'venda',     icon: ShoppingBag,   label: 'Vendas',       tipos: ['venda'] },
  { id: 'compra',    icon: ShoppingCart,  label: 'Compras',      tipos: ['compra'] },
  { id: 'pergunta',  icon: HelpCircle,    label: 'Perguntas',    tipos: ['pergunta'] },
  { id: 'mensagem',  icon: MessageCircle, label: 'Mensagens',    tipos: ['mensagem', 'ticket'] },
  { id: 'sistema',   icon: Volume2,       label: 'Sistema',      tipos: ['sistema', 'aviso'] },
]

function NotifDropdown({ notifications, activeTab, setActiveTab, markAsRead, close }) {
  const tabConfig = NOTIF_TABS.find(t => t.id === activeTab) || NOTIF_TABS[0]
  const filtered = notifications.filter(n => tabConfig.tipos.includes(n.tipo))

  return (
    <div className="notif-panel">
      {/* Sidebar de abas */}
      <div className="notif-sidebar">
        {NOTIF_TABS.map(tab => {
          const Icon = tab.icon
          const count = notifications.filter(n => tab.tipos.includes(n.tipo) && !n.lida).length
          return (
            <button
              key={tab.id}
              className={`notif-tab ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
              title={tab.label}
            >
              <Icon size={18} />
              {count > 0 && <span className="notif-tab-badge">{count > 9 ? '9+' : count}</span>}
            </button>
          )
        })}
      </div>

      {/* Lista de notificações */}
      <div className="notif-content">
        <div className="notif-list">
          {filtered.length === 0 ? (
            <div className="notif-empty">
              <Bell size={32} style={{ opacity: 0.3, marginBottom: 8 }} />
              <p>Nenhuma notificação em {tabConfig.label.toLowerCase()}</p>
            </div>
          ) : (
            filtered.slice(0, 20).map(n => (
              <Link
                key={n.id}
                to={n.link || '#'}
                className={`notif-item ${n.lida ? '' : 'unread'}`}
                onClick={() => { markAsRead(n.id); close() }}
              >
                <div className="notif-item-body">
                  <h4 className="notif-item-title">{n.titulo}</h4>
                  {n.mensagem && <p className="notif-item-msg">{n.mensagem}</p>}
                  <span className="notif-item-time">{tempoRelativo(n.created_at)}</span>
                </div>
                <button className="notif-item-eye" aria-label="Ver">
                  <Eye size={15} />
                </button>
              </Link>
            ))
          )}
        </div>

        <Link to="/conta/notificacoes" className="notif-footer" onClick={close}>
          Ver central de notificações
        </Link>
      </div>
    </div>
  )
}
