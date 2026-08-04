import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Home, Bell, ShoppingCart, BarChart2, Wallet, Settings,
  HelpCircle, ChevronDown, ChevronRight, Eye, EyeOff,
  RefreshCw, CheckCircle2, User, LogOut, MessageCircle, ShieldCheck
} from 'lucide-react'
import { useApp } from '../context/AppContext.jsx'
import { supabase } from '../lib/supabaseClient.js'
import Avatar from '../components/ui/Avatar.jsx'

function formatPrice(value) {
  return Number(value || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

function formatDate(date) {
  return new Date(date).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' })
}

const FILTROS_VENDA = ['Hoje', 'Ontem', 'Esta semana', 'Este mês', 'Personalizado']

// Abrevia valores grandes: 18900 → 18,9k
function abreviarValor(valor) {
  if (valor >= 1000) return (valor / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + 'k≈'
  return valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })
}

export default function Account() {
  const { profile, session, signOut } = useApp()
  const navigate = useNavigate()
  const [saldoVisivel, setSaldoVisivel] = useState(true)
  const [filtroVenda, setFiltroVenda] = useState('Hoje')
  const [menuAberto, setMenuAberto] = useState({ compras: false, vendas: false, config: false })
  const [dados, setDados] = useState({ balance: null, orders: [], store: null, withdrawals: [] })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!session?.user) return
    load()
  }, [session])

  async function load() {
    setLoading(true)
    // Busca a loja do usuário
    const { data: store } = await supabase
      .from('stores')
      .select('*')
      .eq('user_id', session.user.id)
      .maybeSingle()

    if (!store) { setLoading(false); return }

    const [balanceRes, ordersRes, withdrawalsRes] = await Promise.all([
      supabase.from('store_balances').select('*').eq('store_id', store.id).maybeSingle(),
      supabase.from('orders').select('*').eq('store_id', store.id).eq('status_pagamento', 'pago').order('created_at', { ascending: false }),
      supabase.from('withdrawal_requests').select('*').eq('store_id', store.id).order('created_at', { ascending: false }).limit(5),
    ])

    setDados({
      balance: balanceRes.data,
      orders: ordersRes.data || [],
      store,
      withdrawals: withdrawalsRes.data || [],
    })
    setLoading(false)
  }

  // Filtra vendas conforme período selecionado
  const vendasFiltradas = dados.orders.filter(o => {
    const d = new Date(o.created_at)
    const hoje = new Date()
    if (filtroVenda === 'Hoje') return d.toDateString() === hoje.toDateString()
    if (filtroVenda === 'Ontem') {
      const ontem = new Date(hoje); ontem.setDate(hoje.getDate() - 1)
      return d.toDateString() === ontem.toDateString()
    }
    if (filtroVenda === 'Esta semana') {
      const semana = new Date(hoje); semana.setDate(hoje.getDate() - 7)
      return d >= semana
    }
    if (filtroVenda === 'Este mês') {
      return d.getMonth() === hoje.getMonth() && d.getFullYear() === hoje.getFullYear()
    }
    return true
  })

  const totalVendas = vendasFiltradas.reduce((s, o) => s + Number(o.valor_vendedor || 0), 0)

  function toggleMenu(key) {
    setMenuAberto(prev => ({ ...prev, [key]: !prev[key] }))
  }

  const saldoBloqueado = Number(dados.balance?.saldo_bloqueado || 0)
  const saldoLiberar = Number(dados.balance?.saldo_a_liberar || 0)
  const saldoDisponivel = Number(dados.balance?.saldo_disponivel || 0)

  return (
    <div className="account-page">

      {/* Sidebar */}
      <aside className="account-sidebar">
        <nav className="account-nav">
          <Link to="/conta" className="account-nav-item active">
            <Home size={17} /> Resumo
          </Link>

          <Link to="/conta/notificacoes" className="account-nav-item">
            <Bell size={17} /> Central de notificações
          </Link>

          {/* Compras */}
          <button className="account-nav-item account-nav-group" onClick={() => toggleMenu('compras')}>
            <ShoppingCart size={17} /> Compras
            <ChevronDown size={14} className={`account-nav-chevron ${menuAberto.compras ? 'open' : ''}`} />
          </button>
          {menuAberto.compras && (
            <div className="account-nav-sub">
              <Link to="/conta/pedidos" className="account-nav-sub-item">Minhas compras</Link>
              <Link to="/conta/favoritos" className="account-nav-sub-item">Meus favoritos</Link>
              <Link to="/conta/perguntas" className="account-nav-sub-item">Minhas perguntas</Link>
            </div>
          )}

          {/* Vendas */}
          <button className="account-nav-item account-nav-group" onClick={() => toggleMenu('vendas')}>
            <BarChart2 size={17} /> Vendas
            <ChevronDown size={14} className={`account-nav-chevron ${menuAberto.vendas ? 'open' : ''}`} />
          </button>
          {menuAberto.vendas && (
            <div className="account-nav-sub">
              <Link to="/vendedor/produtos" className="account-nav-sub-item">Meus anúncios</Link>
              <Link to="/vendedor/vendas" className="account-nav-sub-item">Minhas vendas</Link>
              <Link to="/conta/perguntas-recebidas" className="account-nav-sub-item">Perguntas recebidas</Link>
            </div>
          )}

          <Link to="/conta/retiradas" className="account-nav-item">
            <Wallet size={17} /> Minhas retiradas
          </Link>

          {/* Configuração */}
          <button className="account-nav-item account-nav-group" onClick={() => toggleMenu('config')}>
            <Settings size={17} /> Configuração
            <ChevronDown size={14} className={`account-nav-chevron ${menuAberto.config ? 'open' : ''}`} />
          </button>
          {menuAberto.config && (
            <div className="account-nav-sub">
              <Link to="/conta/configuracoes" className="account-nav-sub-item">Minha conta</Link>
              <Link to="/conta/configuracoes" className="account-nav-sub-item">Segurança</Link>
            </div>
          )}
        </nav>

        <div className="account-sidebar-bottom">
          <Link to="/conta/suporte" className="account-nav-item">
            <HelpCircle size={17} /> Central de ajuda
          </Link>
          <button className="account-nav-item account-nav-danger" onClick={async () => { await signOut(); navigate('/') }}>
            <LogOut size={17} /> Sair
          </button>
        </div>
      </aside>

      {/* Nav mobile — só aparece quando sidebar está escondida */}
      <div className="account-mobile-nav">
        <Link to="/conta" className="account-mobile-nav-item active"><Home size={16} /> Resumo</Link>
        <Link to="/conta/notificacoes" className="account-mobile-nav-item"><Bell size={16} /> Notificações</Link>
        <Link to="/conta/pedidos" className="account-mobile-nav-item"><ShoppingCart size={16} /> Compras</Link>
        <Link to="/conta/retiradas" className="account-mobile-nav-item"><Wallet size={16} /> Retiradas</Link>
        <Link to="/conta/configuracoes" className="account-mobile-nav-item"><Settings size={16} /> Config</Link>
      </div>

      {/* Conteúdo */}
      <main className="account-main">

        {/* Saudação */}
        <div className="account-welcome card">
          <div className="account-welcome-left">
            <Avatar src={profile?.avatar_url} alt={profile?.nome} size={52} />
            <div>
              <h2>Olá, {profile?.nome || 'Usuário'}.</h2>
              <p className="text-tertiary">Seja bem-vindo(a) à sua conta da LumoMarket!</p>
              <button className="account-toggle-saldo" onClick={() => setSaldoVisivel(v => !v)}>
                {saldoVisivel ? <Eye size={13} /> : <EyeOff size={13} />}
                {saldoVisivel ? 'Ocultar saldos' : 'Mostrar saldos'}
              </button>
            </div>
          </div>
          <Link to={`/loja/${dados.store?.id}`} className="btn btn-secondary btn-sm">
            <User size={14} /> Ver meu perfil
          </Link>
        </div>

        {/* Cards de saldo */}
        <div className="account-balance-cards" style={{ gridTemplateColumns: '1fr 1fr 1fr 1.4fr' }}>
          <div className="account-balance-card">
            <span className="account-balance-label">HEXAPOINTS</span>
            <span className="account-balance-value">
              {saldoVisivel ? '0' : '••••'}
              <RefreshCw size={13} className="account-balance-refresh" onClick={load} />
            </span>
          </div>

          <div className="account-balance-card">
            <span className="account-balance-label">BLOQUEADO (R$)</span>
            <span className="account-balance-value" style={{ color: saldoBloqueado > 0 ? 'var(--danger)' : undefined }}>
              {saldoVisivel ? abreviarValor(saldoBloqueado) : '••••••'}
              <RefreshCw size={13} className="account-balance-refresh" onClick={load} />
            </span>
          </div>

          <div className="account-balance-card">
            <span className="account-balance-label">À LIBERAR (R$)</span>
            <span className="account-balance-value">
              {saldoVisivel ? abreviarValor(saldoLiberar) : '••••••'}
              <RefreshCw size={13} className="account-balance-refresh" onClick={load} />
            </span>
          </div>

          <div className="account-balance-card highlight">
            <span className="account-balance-label">DISPONÍVEL (R$)</span>
            <div className="account-balance-row">
              <span className="account-balance-value">
                {saldoVisivel ? abreviarValor(saldoDisponivel) : '••••••'}
                <RefreshCw size={13} className="account-balance-refresh" onClick={load} />
              </span>
              <Link to="/conta/retiradas" className="btn btn-primary btn-sm">Retirar</Link>
            </div>
          </div>
        </div>

        <div className="account-grid-2">

          {/* Verificação — igual ao print: barra + ícone + texto + botão */}
          <div className="card account-card">
            <div className="account-verified-header">
              <span>Tudo validado!</span>
              <span className="account-verified-pct">
                <CheckCircle2 size={14} className="text-verified" /> 100%
              </span>
            </div>
            <div className="account-verified-bar">
              <div className="account-verified-bar-fill" style={{ width: '100%' }} />
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, marginTop: 14 }}>
              <div style={{ width: 38, height: 38, background: 'var(--success-soft, #0d2e1a)', borderRadius: 'var(--radius-sm)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <CheckCircle2 size={18} style={{ color: 'var(--success)' }} />
              </div>
              <p style={{ fontSize: 13.5, lineHeight: 1.5 }}>
                <strong>Parabéns!</strong> Seu perfil público e todos os seus anúncios terão os selos de usuário verificado pela LumoMarket!
              </p>
            </div>
            <Link to="/conta/configuracoes" className="btn btn-secondary btn-sm" style={{ marginTop: 14, width: 'fit-content' }}>
              Ver verificações
            </Link>
          </div>

          {/* Resumo de vendas */}
          <div className="card account-card">
            <h3 className="account-card-title">Resumo de vendas</h3>
            <div className="account-filtros">
              {FILTROS_VENDA.map(f => (
                <button
                  key={f}
                  className={`account-filtro-btn ${filtroVenda === f ? 'active' : ''}`}
                  onClick={() => setFiltroVenda(f)}
                >
                  {f}
                </button>
              ))}
            </div>
            <div className="account-vendas-total">
              <span className="account-vendas-valor">
                {saldoVisivel ? `R$ ${totalVendas.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}` : 'R$ ••••••'}
              </span>
              <span className="text-secondary" style={{ fontSize: 14, fontWeight: 600 }}>
                {vendasFiltradas.length} venda{vendasFiltradas.length !== 1 ? 's' : ''}
              </span>
            </div>
          </div>

        </div>

        {/* Verificador de contas */}
        <div className="card" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ width: 40, height: 40, background: 'var(--bg-elevated-2)', borderRadius: 'var(--radius-sm)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <ShieldCheck size={20} className="text-secondary" />
          </div>
          <div style={{ flex: 1 }}>
            <p style={{ fontWeight: 700, fontSize: 14.5, marginBottom: 2 }}>Verificador de contas</p>
            <p className="text-tertiary" style={{ fontSize: 13 }}>Uma segurança adicional exclusiva da LumoMarket, experimente!</p>
          </div>
          <Link to="/conta/configuracoes" className="btn btn-secondary btn-sm" style={{ flexShrink: 0 }}>
            Acessar verificador <ChevronRight size={14} />
          </Link>
        </div>

      </main>
    </div>
  )
}
