import { useState, useEffect } from 'react'
import {
  LayoutDashboard, Users, Store, Package, CheckSquare, ShoppingBag, Tags,
  DollarSign, TrendingUp, Calendar, CalendarDays, Trophy, Flame, ShieldAlert, Wallet, LifeBuoy, BadgeCheck,
} from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import DashboardLayout from '../layouts/DashboardLayout.jsx'
import { categories } from '../data/mockData.js'
import { useAdminData, updateProductStatus, updateOrderStatus, suspendProduct, reactivateProduct } from '../hooks/useAdminData.js'
import { supabase } from '../lib/supabaseClient.js'
import { listOpenMediations, resolveMediation } from '../hooks/useOrderChat.js'
import { listPendingWithdrawals, resolveWithdrawal, listPendingVerifications, resolveVerification, getVerificationFileUrl } from '../hooks/useAccountSettings.js'
import { listAllTickets, respondTicket, closeTicket } from '../hooks/useNotifications.js'
import { useApp } from '../context/AppContext.jsx'

function formatPrice(value) {
  return Number(value || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

const NAV_ITEMS_BASE = [
  { to: '/admin', label: 'Visão geral', icon: LayoutDashboard },
  { to: '/admin/usuarios', label: 'Usuários', icon: Users },
  { to: '/admin/vendedores', label: 'Vendedores', icon: Store },
  { to: '/admin/produtos', label: 'Produtos', icon: Package },
  { to: '/admin/aprovacoes', label: 'Aprovar anúncios', icon: CheckSquare },
  { to: '/admin/verificacoes', label: 'Verificações', icon: BadgeCheck },
  { to: '/admin/confirmar-pix', label: 'Confirmar Pix', icon: Wallet },
  { to: '/admin/saques', label: 'Processar Saques', icon: DollarSign },
  { to: '/admin/mediacoes', label: 'Mediações', icon: ShieldAlert },
  { to: '/admin/tickets', label: 'Tickets', icon: LifeBuoy },
  { to: '/admin/pedidos', label: 'Pedidos', icon: ShoppingBag },
  { to: '/admin/categorias', label: 'Categorias', icon: Tags },
]

const PATH_TO_TAB = {
  '/admin': 'overview',
  '/admin/usuarios': 'users',
  '/admin/vendedores': 'sellers',
  '/admin/produtos': 'products',
  '/admin/aprovacoes': 'approvals',
  '/admin/verificacoes': 'verifications',
  '/admin/confirmar-pix': 'pixConfirm',
  '/admin/saques': 'withdrawals',
  '/admin/mediacoes': 'mediations',
  '/admin/tickets': 'tickets',
  '/admin/pedidos': 'orders',
  '/admin/categorias': 'categories',
}

export default function AdminDashboard() {
  const { session } = useApp()
  const location = useLocation()
  const [tab, setTab] = useState(PATH_TO_TAB[location.pathname] || 'overview')
  const [search, setSearch] = useState('')
  const { orders, users, stores, products, loading, reload, stats } = useAdminData()
  const [mediations, setMediations] = useState([])
  const [mediationsLoading, setMediationsLoading] = useState(true)
  const [withdrawals, setWithdrawals] = useState([])
  const [withdrawalsLoading, setWithdrawalsLoading] = useState(true)
  const [tickets, setTickets] = useState([])
  const [ticketsLoading, setTicketsLoading] = useState(true)
  const [verifications, setVerifications] = useState([])
  const [verificationsLoading, setVerificationsLoading] = useState(true)

  useEffect(() => {
    const nextTab = PATH_TO_TAB[location.pathname]
    if (nextTab) setTab(nextTab)
  }, [location.pathname])

  async function loadMediations() {
    setMediationsLoading(true)
    const { data } = await listOpenMediations()
    setMediations(data)
    setMediationsLoading(false)
  }

  async function loadWithdrawals() {
    setWithdrawalsLoading(true)
    const { data } = await listPendingWithdrawals()
    setWithdrawals(data)
    setWithdrawalsLoading(false)
  }

  async function loadTickets() {
    setTicketsLoading(true)
    const { data } = await listAllTickets()
    setTickets(data)
    setTicketsLoading(false)
  }

  async function loadVerifications() {
    setVerificationsLoading(true)
    const { data } = await listPendingVerifications()
    setVerifications(data)
    setVerificationsLoading(false)
  }

  useEffect(() => { loadMediations(); loadWithdrawals(); loadTickets(); loadVerifications() }, [])

  async function handleViewVerificationFile(path) {
    const url = await getVerificationFileUrl(path)
    if (url) window.open(url, '_blank', 'noopener,noreferrer')
    else window.alert('Não foi possível abrir o arquivo. Tente novamente.')
  }

  async function handleApproveVerification(verificationId) {
    const { error } = await resolveVerification({ verificationId, status: 'aprovado', reviewerId: session?.user?.id })
    if (!error) loadVerifications()
  }

  async function handleRejectVerification(verificationId) {
    const motivo = window.prompt('Motivo da rejeição (visível para o usuário):')
    if (motivo === null) return
    const { error } = await resolveVerification({
      verificationId, status: 'rejeitado',
      observacaoAdmin: motivo || 'Documento ilegível ou inconsistente. Envie novamente.',
      reviewerId: session?.user?.id,
    })
    if (!error) loadVerifications()
  }

  async function handleRespondTicket(ticketId) {
    const resposta = window.prompt('Sua resposta para o usuário:')
    if (!resposta || !resposta.trim()) return
    const { error } = await respondTicket({ ticketId, respostaAdmin: resposta.trim(), adminId: session?.user?.id })
    if (!error) loadTickets()
  }

  async function handleCloseTicket(ticketId) {
    const { error } = await closeTicket(ticketId)
    if (!error) loadTickets()
  }

  async function handleSuspendProduct(productId) {
    const motivo = window.prompt('Motivo da suspensão (visível para o vendedor):')
    if (!motivo || !motivo.trim()) return
    const { error } = await suspendProduct(productId, motivo.trim())
    if (!error) reload()
  }

  async function handleReactivateProduct(productId) {
    const { error } = await reactivateProduct(productId)
    if (!error) reload()
  }

  async function handleResolve(mediationId, veredito) {
    const { error } = await resolveMediation({ mediationId, veredito })
    if (!error) {
      loadMediations()
      reload()
    }
  }

  async function handleResolveWithdrawal(withdrawalId, status) {
    const observacaoAdmin = status === 'rejeitado'
      ? window.prompt('Motivo da rejeição (visível para o vendedor):') || 'Não foi possível processar.'
      : null
    const { error } = await resolveWithdrawal({ withdrawalId, status, observacaoAdmin })
    if (!error) loadWithdrawals()
  }

  const pendingProducts = products.filter((p) => p.status === 'pendente')
  const pendingPixOrders = orders.filter((o) => o.aguardando_confirmacao_manual && o.status_pagamento !== 'pago')
  const openTicketsCount = tickets.filter((t) => t.status === 'aberto').length

  const navCounts = {
    '/admin/aprovacoes': pendingProducts.length,
    '/admin/verificacoes': verifications.length,
    '/admin/confirmar-pix': pendingPixOrders.length,
    '/admin/saques': withdrawals.length,
    '/admin/mediacoes': mediations.length,
    '/admin/tickets': openTicketsCount,
  }
  const navItems = NAV_ITEMS_BASE.map((item) => ({ ...item, count: navCounts[item.to] }))

  async function confirmPixPayment(orderId) {
    const { error } = await updateOrderStatus(orderId, {
      status_pagamento: 'pago',
      aguardando_confirmacao_manual: false,
    })
    if (!error) reload()
  }

  async function rejectPixPayment(orderId) {
    const { error } = await updateOrderStatus(orderId, {
      aguardando_confirmacao_manual: false,
    })
    if (!error) reload()
  }

  async function approveProduct(id) {
    const { error } = await updateProductStatus(id, 'ativo')
    if (!error) reload()
  }
  async function rejectProduct(id) {
    const motivo = window.prompt('Motivo da rejeição (visível para o vendedor):')
    if (motivo === null) return // admin cancelou o prompt
    const { error } = await supabase
      .from('products')
      .update({ status: 'rejeitado', observacao_admin: motivo || 'Não atende às diretrizes da plataforma.' })
      .eq('id', id)
    if (!error) reload()
  }

  const filteredUsers = users.filter((u) =>
    u.nome?.toLowerCase().includes(search.toLowerCase()) || u.email?.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <DashboardLayout title="Painel admin" navItems={navItems}>
      <div className="dashboard-header">
        <div>
          <h1>Painel administrativo</h1>
          <p className="text-secondary">Visão financeira e operacional completa da LumoMarket.</p>
        </div>
      </div>

      {loading ? (
        <p className="text-secondary">Carregando dados...</p>
      ) : (
        <>
          <div className="stat-grid">
            <StatCard icon={DollarSign} label="Faturamento total" value={formatPrice(stats.faturamentoTotal)} />
            <StatCard icon={Calendar} label="Faturamento hoje" value={formatPrice(stats.faturamentoHoje)} />
            <StatCard icon={CalendarDays} label="Faturamento semana" value={formatPrice(stats.faturamentoSemana)} />
            <StatCard icon={TrendingUp} label="Faturamento mês" value={formatPrice(stats.faturamentoMes)} />
          </div>
          <div className="stat-grid">
            <StatCard icon={ShoppingBag} label="Total de pedidos" value={stats.totalPedidos} />
            <StatCard icon={ShoppingBag} label="Pedidos pagos" value={stats.pedidosPagos} />
            <StatCard icon={ShoppingBag} label="Pedidos pendentes" value={stats.pedidosPendentes} />
            <StatCard icon={ShoppingBag} label="Reembolsados" value={stats.pedidosReembolsados} />
          </div>
          <div className="stat-grid">
            <StatCard icon={DollarSign} label="Taxas da LumoMarket" value={formatPrice(stats.totalTaxas)} />
            <StatCard icon={DollarSign} label="Total para vendedores" value={formatPrice(stats.totalVendedores)} />
            <StatCard icon={Users} label="Usuários" value={users.length} />
            <StatCard icon={Store} label="Vendedores" value={stores.length} />
          </div>

          {tab === 'overview' && (
            <>
              <div className="dashboard-section-title">
                <h2><Trophy size={15} className="text-neon" style={{ display: 'inline', marginRight: 6 }} />Ranking de vendedores</h2>
              </div>
              <RankingTable ranking={stats.rankingVendedores} />

              <div className="dashboard-section-title" style={{ marginTop: 32 }}>
                <h2><Flame size={15} className="text-neon" style={{ display: 'inline', marginRight: 6 }} />Produtos mais vendidos</h2>
              </div>
              <ProductRankingTable ranking={stats.produtosMaisVendidos} />
            </>
          )}

          {tab === 'users' && (
            <>
              <div className="dashboard-search">
                <input placeholder="Buscar por nome ou e-mail..." value={search} onChange={(e) => setSearch(e.target.value)} />
              </div>
              <div className="dashboard-table-wrap scroll">
                <table className="dashboard-table">
                  <thead>
                    <tr><th>Nome</th><th>E-mail</th><th>Tipo</th><th>Desde</th><th>E-mail confirmado</th></tr>
                  </thead>
                  <tbody>
                    {filteredUsers.map((u) => (
                      <tr key={u.id}>
                        <td className="cell-strong">{u.nome}</td>
                        <td>{u.email}</td>
                        <td>{u.tipo_conta}</td>
                        <td>{new Date(u.created_at).toLocaleDateString('pt-BR')}</td>
                        <td>
                          <span className={`badge ${u.email_confirmado ? 'badge-verified' : 'badge-warning'}`}>
                            {u.email_confirmado ? 'Confirmado' : 'Pendente'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {tab === 'sellers' && (
            <div className="dashboard-table-wrap scroll">
              <table className="dashboard-table">
                <thead>
                  <tr><th>Loja</th><th>Verificado</th><th>Desde</th></tr>
                </thead>
                <tbody>
                  {stores.map((s) => (
                    <tr key={s.id}>
                      <td className="cell-strong">{s.nome_loja}</td>
                      <td>
                        <span className={`badge ${s.verificado ? 'badge-verified' : 'badge-warning'}`}>
                          {s.verificado ? 'Verificado' : 'Em análise'}
                        </span>
                      </td>
                      <td>{new Date(s.created_at).toLocaleDateString('pt-BR')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'products' && (
            <AllProductsTable
              products={products}
              onSuspend={handleSuspendProduct}
              onReactivate={handleReactivateProduct}
            />
          )}

          {tab === 'approvals' && (
            <PendingProductsTable products={pendingProducts} onApprove={approveProduct} onReject={rejectProduct} />
          )}

          {tab === 'verifications' && (
            <VerificationsTable
              verifications={verifications}
              loading={verificationsLoading}
              onViewFile={handleViewVerificationFile}
              onApprove={handleApproveVerification}
              onReject={handleRejectVerification}
            />
          )}

          {tab === 'pixConfirm' && (
            <PixConfirmationTable orders={pendingPixOrders} onConfirm={confirmPixPayment} onReject={rejectPixPayment} />
          )}

          {tab === 'withdrawals' && (
            <WithdrawalsAdminTable
              withdrawals={withdrawals}
              loading={withdrawalsLoading}
              onProcess={(id) => handleResolveWithdrawal(id, 'processado')}
              onReject={(id) => handleResolveWithdrawal(id, 'rejeitado')}
            />
          )}

          {tab === 'mediations' && (
            <MediationsTable mediations={mediations} loading={mediationsLoading} onResolve={handleResolve} />
          )}

          {tab === 'tickets' && (
            <TicketsTable tickets={tickets} loading={ticketsLoading} onRespond={handleRespondTicket} onClose={handleCloseTicket} />
          )}

          {tab === 'orders' && <OrdersTable orders={orders} />}

          {tab === 'categories' && (
            <div className="dashboard-table-wrap scroll">
              <table className="dashboard-table">
                <thead>
                  <tr><th>Categoria</th><th>Descrição</th><th>Anúncios ativos</th></tr>
                </thead>
                <tbody>
                  {categories.map((c) => (
                    <tr key={c.id}>
                      <td className="cell-strong">{c.name}</td>
                      <td style={{ whiteSpace: 'normal', maxWidth: 320 }}>{c.description}</td>
                      <td>{products.filter((p) => p.categoria === c.id && p.status === 'ativo').length}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </DashboardLayout>
  )
}

function WithdrawalsAdminTable({ withdrawals, loading, onProcess, onReject }) {
  if (loading) return <p className="text-secondary">Carregando...</p>

  if (withdrawals.length === 0) {
    return (
      <div className="empty-state" style={{ padding: '40px 20px' }}>
        <DollarSign size={28} className="text-tertiary" style={{ marginBottom: 10 }} />
        <h3 style={{ fontSize: 15 }}>Nenhum saque pendente</h3>
        <p style={{ fontSize: 13 }}>
          Solicitações de saque dos vendedores aparecem aqui. Faça a transferência Pix manualmente
          para a chave informada e depois marque como processado.
        </p>
      </div>
    )
  }

  return (
    <div className="dashboard-table-wrap scroll">
      <table className="dashboard-table">
        <thead>
          <tr><th>Loja</th><th>Valor</th><th>Chave Pix</th><th>Solicitado em</th><th>Ações</th></tr>
        </thead>
        <tbody>
          {withdrawals.map((w) => (
            <tr key={w.id}>
              <td className="cell-strong">{w.stores?.nome_loja || 'Loja removida'}</td>
              <td className="cell-mono">{formatPrice(w.valor)}</td>
              <td className="cell-mono">{w.chave_pix}</td>
              <td>{new Date(w.created_at).toLocaleString('pt-BR')}</td>
              <td>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button className="btn btn-primary btn-sm" onClick={() => onProcess(w.id)}>
                    Marcar como pago
                  </button>
                  <button className="btn btn-ghost btn-sm" onClick={() => onReject(w.id)}>
                    Rejeitar
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function PixConfirmationTable({ orders, onConfirm, onReject }) {
  if (orders.length === 0) {
    return (
      <div className="empty-state" style={{ padding: '40px 20px' }}>
        <Wallet size={28} className="text-tertiary" style={{ marginBottom: 10 }} />
        <h3 style={{ fontSize: 15 }}>Nenhum Pix aguardando confirmação</h3>
        <p style={{ fontSize: 13 }}>
          Quando um comprador clicar em "já paguei" no checkout, o pedido aparece aqui para você
          conferir o extrato e confirmar manualmente.
        </p>
      </div>
    )
  }

  return (
    <div className="dashboard-table-wrap scroll">
      <table className="dashboard-table">
        <thead>
          <tr><th>Pedido</th><th>Valor</th><th>Comprador</th><th>Criado em</th><th>Ações</th></tr>
        </thead>
        <tbody>
          {orders.map((o) => (
            <tr key={o.id}>
              <td className="cell-mono">{o.id.slice(0, 8)}</td>
              <td className="cell-mono">{formatPrice(o.valor_total)}</td>
              <td className="cell-mono">{o.buyer_id.slice(0, 8)}</td>
              <td>{new Date(o.created_at).toLocaleString('pt-BR')}</td>
              <td>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button className="btn btn-primary btn-sm" onClick={() => onConfirm(o.id)}>
                    Confirmar recebido
                  </button>
                  <button className="btn btn-ghost btn-sm" onClick={() => onReject(o.id)}>
                    Não recebido
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function StatCard({ icon: Icon, label, value }) {
  return (
    <div className="stat-card">
      <div className="stat-card-label"><Icon size={14} /> {label}</div>
      <div className="stat-card-value">{value}</div>
    </div>
  )
}

function RankingTable({ ranking }) {
  if (ranking.length === 0) {
    return <p className="text-secondary" style={{ fontSize: 13.5 }}>Ainda não há vendas pagas para gerar o ranking.</p>
  }
  return (
    <div className="dashboard-table-wrap scroll">
      <table className="dashboard-table">
        <thead><tr><th>#</th><th>Loja</th><th>Total vendido</th></tr></thead>
        <tbody>
          {ranking.map((r, i) => (
            <tr key={r.storeId}>
              <td className="cell-mono">{i + 1}</td>
              <td className="cell-strong">{r.nomeLoja}</td>
              <td className="cell-mono">{formatPrice(r.total)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function ProductRankingTable({ ranking }) {
  if (ranking.length === 0) {
    return <p className="text-secondary" style={{ fontSize: 13.5 }}>Ainda não há vendas pagas para gerar este ranking.</p>
  }
  return (
    <div className="dashboard-table-wrap scroll">
      <table className="dashboard-table">
        <thead><tr><th>#</th><th>Produto</th><th>Vendas</th></tr></thead>
        <tbody>
          {ranking.map((r, i) => (
            <tr key={r.productId}>
              <td className="cell-mono">{i + 1}</td>
              <td className="cell-strong" style={{ maxWidth: 320, whiteSpace: 'normal' }}>{r.titulo}</td>
              <td className="cell-mono">{r.vendas}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function VerificationsTable({ verifications, loading, onViewFile, onApprove, onReject }) {
  if (loading) return <p className="text-secondary">Carregando...</p>

  if (verifications.length === 0) {
    return (
      <div className="empty-state" style={{ padding: '40px 20px' }}>
        <BadgeCheck size={28} className="text-tertiary" style={{ marginBottom: 10 }} />
        <h3 style={{ fontSize: 15 }}>Nenhuma verificação pendente</h3>
        <p style={{ fontSize: 13 }}>Pedidos de verificação de identidade aparecem aqui para você revisar os documentos.</p>
      </div>
    )
  }

  return (
    <div className="dashboard-table-wrap scroll">
      <table className="dashboard-table">
        <thead>
          <tr><th>Nome</th><th>CPF</th><th>Documento</th><th>Enviado em</th><th>Arquivos</th><th>Ações</th></tr>
        </thead>
        <tbody>
          {verifications.map((v) => (
            <tr key={v.id}>
              <td className="cell-strong">{v.nome_completo}</td>
              <td className="cell-mono">{v.cpf}</td>
              <td>{v.tipo_documento}</td>
              <td>{new Date(v.created_at).toLocaleDateString('pt-BR')}</td>
              <td>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <button className="btn btn-secondary btn-sm" onClick={() => onViewFile(v.documento_url)}>
                    Ver documento
                  </button>
                  <button className="btn btn-secondary btn-sm" onClick={() => onViewFile(v.selfie_documento_url)} disabled={!v.selfie_documento_url}>
                    Ver selfie
                  </button>
                </div>
              </td>
              <td>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <button className="btn btn-primary btn-sm" onClick={() => onApprove(v.id)}>Aprovar</button>
                  <button className="btn btn-ghost btn-sm" onClick={() => onReject(v.id)}>Rejeitar</button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

const ALL_PRODUCTS_STATUS_META = {
  ativo: { label: 'Ativo', className: 'badge-verified' },
  pausado: { label: 'Pausado (vendedor)', className: 'badge-neutral' },
  suspenso: { label: 'Suspenso pela LumoMarket', className: 'badge-danger' },
  pendente: { label: 'Em análise', className: 'badge-warning' },
  rejeitado: { label: 'Rejeitado', className: 'badge-danger' },
  rascunho: { label: 'Rascunho', className: 'badge-neutral' },
}

function AllProductsTable({ products, onSuspend, onReactivate }) {
  if (products.length === 0) {
    return (
      <div className="empty-state" style={{ padding: '40px 20px' }}>
        <Package size={28} className="text-tertiary" style={{ marginBottom: 10 }} />
        <h3 style={{ fontSize: 15 }}>Nenhum produto cadastrado ainda</h3>
      </div>
    )
  }

  return (
    <div className="dashboard-table-wrap scroll">
      <table className="dashboard-table">
        <thead>
          <tr><th>Anúncio</th><th>Categoria</th><th>Preço</th><th>Status</th><th>Ações</th></tr>
        </thead>
        <tbody>
          {products.map((p) => {
            const meta = ALL_PRODUCTS_STATUS_META[p.status] || { label: p.status, className: 'badge-neutral' }
            return (
              <tr key={p.id}>
                <td className="cell-strong" style={{ maxWidth: 260, whiteSpace: 'normal' }}>
                  {p.titulo}
                  {p.status === 'suspenso' && p.observacao_admin && (
                    <div className="text-tertiary" style={{ fontSize: 11.5, marginTop: 2 }}>
                      Motivo: {p.observacao_admin}
                    </div>
                  )}
                </td>
                <td>{p.categoria}</td>
                <td className="cell-mono">{formatPrice(p.preco)}</td>
                <td><span className={`badge ${meta.className}`}>{meta.label}</span></td>
                <td>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <Link to={`/produto/${p.id}`} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">
                      Ver
                    </Link>
                    {p.status === 'suspenso' ? (
                      <button className="btn btn-primary btn-sm" onClick={() => onReactivate(p.id)}>Reativar</button>
                    ) : p.status === 'ativo' ? (
                      <button className="btn btn-ghost btn-sm" onClick={() => onSuspend(p.id)}>Suspender</button>
                    ) : null}
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function PendingProductsTable({ products, onApprove, onReject }) {
  if (products.length === 0) {
    return (
      <div className="empty-state" style={{ padding: '40px 20px' }}>
        <CheckSquare size={28} className="text-neon" style={{ marginBottom: 10 }} />
        <h3 style={{ fontSize: 15 }}>Tudo revisado</h3>
        <p style={{ fontSize: 13 }}>Não há anúncios pendentes de aprovação no momento.</p>
      </div>
    )
  }
  return (
    <div className="dashboard-table-wrap scroll">
      <table className="dashboard-table">
        <thead><tr><th>Anúncio</th><th>Preço</th><th>Enviado em</th><th>Ações</th></tr></thead>
        <tbody>
          {products.map((p) => (
            <tr key={p.id}>
              <td className="cell-strong" style={{ whiteSpace: 'normal', maxWidth: 280 }}>{p.titulo}</td>
              <td className="cell-mono">{formatPrice(p.preco)}</td>
              <td>{new Date(p.created_at).toLocaleDateString('pt-BR')}</td>
              <td>
                <div style={{ display: 'flex', gap: 6 }}>
                  <Link to={`/produto/${p.id}`} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">
                    Ver anúncio
                  </Link>
                  <button className="btn btn-primary btn-sm" onClick={() => onApprove(p.id)}>Aprovar</button>
                  <button className="btn btn-ghost btn-sm" onClick={() => onReject(p.id)}>Rejeitar</button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

const TICKET_STATUS_META = {
  aberto: { label: 'Aberto', className: 'badge-warning' },
  respondido: { label: 'Respondido', className: 'badge-verified' },
  fechado: { label: 'Fechado', className: 'badge-neutral' },
}

function TicketsTable({ tickets, loading, onRespond, onClose }) {
  if (loading) return <p className="text-secondary">Carregando...</p>

  if (tickets.length === 0) {
    return (
      <div className="empty-state" style={{ padding: '40px 20px' }}>
        <LifeBuoy size={28} className="text-tertiary" style={{ marginBottom: 10 }} />
        <h3 style={{ fontSize: 15 }}>Nenhum ticket de suporte</h3>
      </div>
    )
  }

  return (
    <div className="dashboard-table-wrap scroll">
      <table className="dashboard-table">
        <thead>
          <tr><th>Usuário</th><th>Categoria</th><th>Assunto</th><th>Status</th><th>Aberto em</th><th>Ações</th></tr>
        </thead>
        <tbody>
          {tickets.map((t) => {
            const meta = TICKET_STATUS_META[t.status] || TICKET_STATUS_META.aberto
            return (
              <tr key={t.id}>
                <td>{t.profiles?.nome || t.profiles?.email || '—'}</td>
                <td style={{ textTransform: 'capitalize' }}>{t.categoria}</td>
                <td style={{ maxWidth: 220, whiteSpace: 'normal' }}>
                  <strong>{t.assunto}</strong>
                  <div className="text-tertiary" style={{ fontSize: 12 }}>{t.descricao}</div>
                </td>
                <td><span className={`badge ${meta.className}`}>{meta.label}</span></td>
                <td>{new Date(t.created_at).toLocaleDateString('pt-BR')}</td>
                <td>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {t.status !== 'fechado' && (
                      <button className="btn btn-primary btn-sm" onClick={() => onRespond(t.id)}>
                        {t.resposta_admin ? 'Responder de novo' : 'Responder'}
                      </button>
                    )}
                    {t.status !== 'fechado' && (
                      <button className="btn btn-ghost btn-sm" onClick={() => onClose(t.id)}>Fechar</button>
                    )}
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function MediationsTable({ mediations, loading, onResolve }) {
  if (loading) return <p className="text-secondary">Carregando...</p>

  if (mediations.length === 0) {
    return (
      <div className="empty-state" style={{ padding: '40px 20px' }}>
        <ShieldAlert size={28} className="text-tertiary" style={{ marginBottom: 10 }} />
        <h3 style={{ fontSize: 15 }}>Nenhuma mediação aberta</h3>
        <p style={{ fontSize: 13 }}>Disputas abertas por compradores aparecem aqui para você dar o veredito.</p>
      </div>
    )
  }

  return (
    <div className="dashboard-table-wrap scroll">
      <table className="dashboard-table">
        <thead>
          <tr><th>Pedido</th><th>Produto</th><th>Valor</th><th>Motivo</th><th>Aberta em</th><th>Ações</th></tr>
        </thead>
        <tbody>
          {mediations.map((m) => (
            <tr key={m.id}>
              <td className="cell-mono">{m.order_id.slice(0, 8)}</td>
              <td style={{ maxWidth: 220, whiteSpace: 'normal' }}>{m.orders?.products?.titulo || '—'}</td>
              <td className="cell-mono">{formatPrice(m.orders?.valor_total)}</td>
              <td style={{ maxWidth: 280, whiteSpace: 'normal' }}>{m.motivo}</td>
              <td>{new Date(m.created_at).toLocaleDateString('pt-BR')}</td>
              <td>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <Link to={`/pedido/${m.order_id}/chat`} className="btn btn-ghost btn-sm">Ver chat</Link>
                  <button className="btn btn-primary btn-sm" onClick={() => onResolve(m.id, 'reembolso_comprador')}>
                    Reembolsar comprador
                  </button>
                  <button className="btn btn-secondary btn-sm" onClick={() => onResolve(m.id, 'liberacao_vendedor')}>
                    Liberar vendedor
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

const STATUS_LABELS = {
  pendente: { label: 'Pendente', className: 'badge-warning' },
  pago: { label: 'Pago', className: 'badge-verified' },
  cancelado: { label: 'Cancelado', className: 'badge-neutral' },
  reembolsado: { label: 'Reembolsado', className: 'badge-danger' },
}

function OrdersTable({ orders }) {
  if (orders.length === 0) {
    return <p className="text-secondary" style={{ fontSize: 13.5 }}>Ainda não há pedidos registrados.</p>
  }
  return (
    <div className="dashboard-table-wrap scroll">
      <table className="dashboard-table">
        <thead>
          <tr><th>Pedido</th><th>Valor total</th><th>Taxa LumoMarket</th><th>Vendedor</th><th>Status</th><th>Data</th></tr>
        </thead>
        <tbody>
          {orders.map((o) => {
            const status = STATUS_LABELS[o.status_pagamento] || STATUS_LABELS.pendente
            return (
              <tr key={o.id}>
                <td className="cell-mono">{o.id.slice(0, 8)}</td>
                <td className="cell-mono">{formatPrice(o.valor_total)}</td>
                <td className="cell-mono">{formatPrice(o.taxa_lumomarket)}</td>
                <td className="cell-mono">{formatPrice(o.valor_vendedor)}</td>
                <td><span className={`badge ${status.className}`}>{status.label}</span></td>
                <td>{new Date(o.created_at).toLocaleDateString('pt-BR')}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
