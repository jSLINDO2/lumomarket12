import { useState, useEffect } from 'react'
import {
  LayoutDashboard, Package, ShoppingBag, Wallet, Plus, Pencil,
  Star, Trash2, Clock, AlertCircle, ShieldCheck, CheckCircle2, XCircle, MessageCircle,
} from 'lucide-react'
import DashboardLayout from '../layouts/DashboardLayout.jsx'
import { useApp } from '../context/AppContext.jsx'
import { useSellerStore, useSellerData, updateProduct, deleteProduct } from '../hooks/useSellerData.js'
import { useVerification, requestWithdrawal, listWithdrawals } from '../hooks/useAccountSettings.js'
import ProductWizard from '../components/product/ProductWizard.jsx'
import PlanBadge from '../components/ui/PlanBadge.jsx'
import { Link, useLocation } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient.js'

function formatPrice(value) {
  return Number(value || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

const NAV_ITEMS = [
  { to: '/vendedor', label: 'Visão geral', icon: LayoutDashboard },
  { to: '/vendedor/produtos', label: 'Meus produtos', icon: Package },
  { to: '/vendedor/vendas', label: 'Vendas', icon: ShoppingBag },
  { to: '/vendedor/saldo', label: 'Saldo', icon: Wallet },
]

const PATH_TO_TAB = {
  '/vendedor': 'overview',
  '/vendedor/produtos': 'products',
  '/vendedor/vendas': 'sales',
  '/vendedor/saldo': 'balance',
}

export default function SellerDashboard() {
  const location = useLocation()
  const [tab, setTab] = useState(PATH_TO_TAB[location.pathname] || 'overview')
  const [showNewProductForm, setShowNewProductForm] = useState(false)
  const [editingProduct, setEditingProduct] = useState(null)
  const { profile } = useApp()
  const { store, loading: storeLoading } = useSellerStore()
  const { products, orders, balance, loading: dataLoading, reload, stats } = useSellerData(store?.id)

  // Mantém a aba sincronizada quando o usuário navega pelos links da sidebar
  // (cliques nos botões internos das abas mudam só o state, sem mudar a URL —
  // por isso este efeito só precisa reagir a mudanças de rota, não o contrário).
  useEffect(() => {
    const nextTab = PATH_TO_TAB[location.pathname]
    if (nextTab) setTab(nextTab)
  }, [location.pathname])

  const loading = storeLoading || dataLoading

  async function removeProduct(id) {
    const { error } = await deleteProduct(id)
    if (!error) reload()
  }

  async function toggleStatus(id, currentStatus) {
    // Rascunho ou rejeitado: enviar para análise do admin.
    // Ativo/pausado: alternar livremente entre os dois (não exige nova aprovação).
    let next
    if (currentStatus === 'rascunho' || currentStatus === 'rejeitado') {
      next = 'pendente'
    } else if (currentStatus === 'ativo') {
      next = 'pausado'
    } else if (currentStatus === 'pausado') {
      next = 'ativo'
    } else {
      return // 'pendente': aguardando o admin, vendedor não pode mudar
    }
    const { error } = await updateProduct(id, { status: next })
    if (!error) reload()
  }

  async function handleConfirmDelivery(orderId) {
    const { error } = await supabase.rpc('vendedor_confirma_entrega', { p_pedido_id: orderId })
    if (error) {
      window.alert('Não foi possível confirmar a entrega: ' + error.message)
      return
    }
    reload()
  }

  return (
    <DashboardLayout title="Painel de vendas" navItems={NAV_ITEMS}>
      <div className="dashboard-header">
        <div>
          <h1>Painel de vendas</h1>
          <p className="text-secondary">
            {store?.nome_loja ? `Loja: ${store.nome_loja}` : 'Gerencie seus anúncios, estoque e vendas em um só lugar.'}
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowNewProductForm(true)} disabled={!store}>
          <Plus size={16} /> Cadastrar produto
        </button>
      </div>

      {loading ? (
        <p className="text-secondary">Carregando dados da loja...</p>
      ) : !store ? (
        <div className="empty-state" style={{ padding: '50px 20px' }}>
          <h3>Não foi possível carregar sua loja</h3>
          <p>Tente recarregar a página. Se o problema continuar, entre em contato com o suporte.</p>
        </div>
      ) : (
        <>
          <div className="stat-grid">
            <StatCard
              icon={Wallet}
              label="Saldo disponível"
              value={formatPrice(balance.saldo_disponivel)}
              sub={`+ ${formatPrice(balance.saldo_a_liberar)} a liberar`}
            />
            <StatCard icon={ShoppingBag} label="Vendas hoje" value={formatPrice(stats.vendasHoje)} />
            <StatCard icon={Package} label="Produtos ativos" value={stats.produtosAtivos} />
            <StatCard icon={Star} label="Vendas no mês" value={formatPrice(stats.vendasMes)} />
          </div>

          <div className="dashboard-tabs">
            <button className={`dashboard-tab-btn ${tab === 'overview' ? 'active' : ''}`} onClick={() => setTab('overview')}>Visão geral</button>
            <button className={`dashboard-tab-btn ${tab === 'products' ? 'active' : ''}`} onClick={() => setTab('products')}>Meus produtos</button>
            <button className={`dashboard-tab-btn ${tab === 'sales' ? 'active' : ''}`} onClick={() => setTab('sales')}>Vendas</button>
            <button className={`dashboard-tab-btn ${tab === 'balance' ? 'active' : ''}`} onClick={() => setTab('balance')}>Saldo</button>
          </div>

          {tab === 'overview' && (
            <>
              <div className="dashboard-section-title"><h2>Pedidos recentes</h2></div>
              <SalesTable orders={orders.slice(0, 6)} onConfirmDelivery={handleConfirmDelivery} />
            </>
          )}

          {tab === 'products' && (
            <>
              <div className="dashboard-section-title">
                <h2>Meus produtos ({products.length})</h2>
              </div>
              {products.length === 0 ? (
                <EmptyProducts onAdd={() => setShowNewProductForm(true)} />
              ) : (
                <div className="dashboard-table-wrap scroll">
                  <table className="dashboard-table">
                    <thead>
                      <tr>
                        <th>Produto</th>
                        <th>Categoria</th>
                        <th>Plano</th>
                        <th>Preço</th>
                        <th>Estoque</th>
                        <th>Status</th>
                        <th>Ações</th>
                      </tr>
                    </thead>
                    <tbody>
                      {products.map((p) => (
                        <tr key={p.id}>
                          <td className="cell-strong" style={{ maxWidth: 280, whiteSpace: 'normal' }}>{p.titulo}</td>
                          <td>{p.categoria}</td>
                          <td><PlanBadge plano={p.plano} showPrata /></td>
                          <td className="cell-mono">{formatPrice(p.preco)}</td>
                          <td>{p.estoque}</td>
                          <td>
                            <button
                              className={`badge ${PRODUCT_STATUS_META[p.status]?.className || 'badge-neutral'}`}
                              onClick={() => toggleStatus(p.id, p.status)}
                              disabled={p.status === 'pendente' || p.status === 'suspenso'}
                              style={{ border: 'none', cursor: (p.status === 'pendente' || p.status === 'suspenso') ? 'default' : 'pointer' }}
                            >
                              {PRODUCT_STATUS_META[p.status]?.label || p.status}
                            </button>
                            {(p.status === 'rejeitado' || p.status === 'suspenso') && p.observacao_admin && (
                              <div className="text-tertiary" style={{ fontSize: 11, marginTop: 4, maxWidth: 180 }}>
                                Motivo: {p.observacao_admin}
                              </div>
                            )}
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: 6 }}>
                              <button className="btn btn-ghost btn-sm" title="Editar" onClick={() => setEditingProduct(p)}>
                                <Pencil size={14} />
                              </button>
                              <button className="btn btn-ghost btn-sm" title="Remover" onClick={() => removeProduct(p.id)}>
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

          {tab === 'sales' && (
            <>
              <div className="dashboard-section-title"><h2>Histórico de vendas</h2></div>
              <SalesTable orders={orders} onConfirmDelivery={handleConfirmDelivery} />
            </>
          )}

          {tab === 'balance' && (
            <BalanceTab store={store} balance={balance} />
          )}
        </>
      )}

      {showNewProductForm && store && (
        <ProductWizard
          storeId={store.id}
          onClose={() => setShowNewProductForm(false)}
          onSaved={reload}
        />
      )}

      {editingProduct && (
        <ProductWizard
          storeId={store.id}
          product={editingProduct}
          onClose={() => setEditingProduct(null)}
          onSaved={reload}
        />
      )}
    </DashboardLayout>
  )
}

function BalanceTab({ store, balance }) {
  const { session } = useApp()
  const { verification, loading: verifLoading } = useVerification()
  const [withdrawals, setWithdrawals] = useState([])
  const [loadingWithdrawals, setLoadingWithdrawals] = useState(true)
  const [showForm, setShowForm] = useState(false)

  async function loadWithdrawals() {
    if (!store?.id) return
    setLoadingWithdrawals(true)
    const { data } = await listWithdrawals(store.id)
    setWithdrawals(data)
    setLoadingWithdrawals(false)
  }

  useEffect(() => { loadWithdrawals() }, [store?.id])

  const isApproved = verification?.status === 'aprovado'

  return (
    <>
      <div className="dashboard-section-title">
        <h2>Saldo e saques</h2>
      </div>

      {!verifLoading && !isApproved && (
        <div className="auth-error" style={{ alignItems: 'flex-start', marginBottom: 18 }}>
          <ShieldCheck size={16} style={{ marginTop: 2 }} />
          <span>
            Para solicitar saques, você precisa verificar sua identidade primeiro.{' '}
            <Link to="/conta/configuracoes" className="auth-form-link">Enviar documentos de verificação</Link>
          </span>
        </div>
      )}

      <div className="balance-cards-grid">
        <div className="balance-card">
          <span className="balance-card-label">Bloqueado</span>
          <span className="balance-card-value" style={{ color: 'var(--danger, #E5484D)' }}>
            {formatPrice(balance.saldo_bloqueado)}
          </span>
          {Number(balance.saldo_bloqueado) > 0 && (
            <span className="settings-hint" style={{ marginTop: 4 }}>Em mediação</span>
          )}
        </div>

        <div className="balance-card">
          <span className="balance-card-label">A Liberar</span>
          <span className="balance-card-value">{formatPrice(balance.saldo_a_liberar)}</span>
        </div>

        <div className="balance-card balance-card-highlight">
          <span className="balance-card-label">Disponível</span>
          <span className="balance-card-value">{formatPrice(balance.saldo_disponivel)}</span>
          <button
            className="btn btn-primary btn-sm balance-card-action"
            disabled={!isApproved || Number(balance.saldo_disponivel) <= 0}
            onClick={() => setShowForm(true)}
          >
            <Wallet size={14} /> Retirar
          </button>
        </div>
      </div>

      {isApproved && Number(balance.saldo_disponivel) <= 0 && (
        <p className="settings-hint" style={{ marginBottom: 18 }}>Você ainda não tem saldo disponível para sacar.</p>
      )}

      <div className="dashboard-section-title" style={{ marginTop: 24 }}>
        <h2>Solicitações de saque</h2>
      </div>
      <WithdrawalsTable withdrawals={withdrawals} loading={loadingWithdrawals} />

      {showForm && (
        <WithdrawalModal
          storeId={store.id}
          userId={session.user.id}
          maxValue={Number(balance.saldo_disponivel)}
          onClose={() => setShowForm(false)}
          onCreated={loadWithdrawals}
        />
      )}
    </>
  )
}

const WITHDRAWAL_STATUS_META = {
  pendente: { label: 'Em análise', icon: Clock, className: 'badge-warning' },
  processado: { label: 'Processado', icon: CheckCircle2, className: 'badge-verified' },
  rejeitado: { label: 'Rejeitado', icon: XCircle, className: 'badge-danger' },
}

function WithdrawalsTable({ withdrawals, loading }) {
  if (loading) return <p className="text-secondary">Carregando...</p>

  if (withdrawals.length === 0) {
    return (
      <div className="empty-state" style={{ padding: '40px 20px' }}>
        <Wallet size={28} className="text-tertiary" style={{ marginBottom: 10 }} />
        <h3 style={{ fontSize: 15 }}>Nenhum saque solicitado ainda</h3>
      </div>
    )
  }

  return (
    <div className="dashboard-table-wrap scroll">
      <table className="dashboard-table">
        <thead>
          <tr>
            <th>Data</th>
            <th>Valor</th>
            <th>Chave Pix</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {withdrawals.map((w) => {
            const meta = WITHDRAWAL_STATUS_META[w.status] || WITHDRAWAL_STATUS_META.pendente
            const Icon = meta.icon
            return (
              <tr key={w.id}>
                <td>{new Date(w.created_at).toLocaleDateString('pt-BR')}</td>
                <td className="cell-mono">{formatPrice(w.valor)}</td>
                <td className="cell-mono">{w.chave_pix}</td>
                <td>
                  <span className={`badge ${meta.className}`}>
                    <Icon size={12} style={{ marginRight: 4, verticalAlign: -2 }} />
                    {meta.label}
                  </span>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function WithdrawalModal({ storeId, userId, maxValue, onClose, onCreated }) {
  const [valor, setValor] = useState('')
  const [chavePix, setChavePix] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    const valorNum = Number(valor)
    if (!valorNum || valorNum <= 0) {
      setError('Informe um valor válido.')
      return
    }
    if (valorNum > maxValue) {
      setError(`O valor não pode ser maior que o saldo disponível (${formatPrice(maxValue)}).`)
      return
    }

    setSaving(true)
    const { error } = await requestWithdrawal({ storeId, userId, valor: valorNum, chavePix })
    setSaving(false)

    if (error) {
      setError('Não foi possível solicitar o saque. Verifique seus dados de verificação e tente novamente.')
      return
    }
    onCreated()
    onClose()
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <h2 style={{ fontSize: 18, marginBottom: 4 }}>Solicitar saque</h2>
        <p className="text-secondary" style={{ fontSize: 13, marginBottom: 20 }}>
          Saldo disponível: <strong>{formatPrice(maxValue)}</strong>
        </p>

        {error && <div className="auth-error"><AlertCircle size={15} /> {error}</div>}

        <form className="auth-form" onSubmit={handleSubmit}>
          <div>
            <label className="field-label">Valor (R$)</label>
            <input
              className="input" type="number" step="0.01" min="0.01" max={maxValue} required
              placeholder="0,00"
              value={valor} onChange={(e) => setValor(e.target.value)}
            />
          </div>
          <div>
            <label className="field-label">Chave Pix</label>
            <input
              className="input" required
              placeholder="CPF, e-mail, telefone ou chave aleatória"
              value={chavePix} onChange={(e) => setChavePix(e.target.value)}
            />
          </div>
          <div className="modal-actions">
            <button type="button" className="btn btn-secondary btn-block" onClick={onClose}>Cancelar</button>
            <button type="submit" className="btn btn-primary btn-block" disabled={saving}>
              {saving ? 'Enviando...' : 'Confirmar saque'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function StatCard({ icon: Icon, label, value, sub }) {
  return (
    <div className="stat-card">
      <div className="stat-card-label"><Icon size={14} /> {label}</div>
      <div className="stat-card-value">{value}</div>
      {sub && <div className="stat-card-sub">{sub}</div>}
    </div>
  )
}

function EmptyProducts({ onAdd }) {
  return (
    <div className="empty-state" style={{ padding: '60px 20px' }}>
      <Package size={32} className="text-tertiary" style={{ marginBottom: 14 }} />
      <h3>Você ainda não tem produtos</h3>
      <p>Cadastre seu primeiro anúncio para começar a vender na LumoMarket.</p>
      <button className="btn btn-primary" onClick={onAdd}>
        <Plus size={15} /> Cadastrar produto
      </button>
    </div>
  )
}

const PRODUCT_STATUS_META = {
  rascunho: { label: 'Enviar para análise', className: 'badge-neutral' },
  pendente: { label: 'Em análise', className: 'badge-warning' },
  ativo: { label: 'Ativo', className: 'badge-verified' },
  pausado: { label: 'Pausado', className: 'badge-neutral' },
  rejeitado: { label: 'Rejeitado — reenviar', className: 'badge-danger' },
  suspenso: { label: 'Suspenso pela LumoMarket', className: 'badge-danger' },
}

const STATUS_LABELS = {
  pendente: { label: 'Pendente', className: 'badge-warning' },
  pago: { label: 'Pago', className: 'badge-verified' },
  cancelado: { label: 'Cancelado', className: 'badge-neutral' },
  reembolsado: { label: 'Reembolsado', className: 'badge-danger' },
}

const DELIVERY_STATUS_META = {
  aguardando: { label: 'Aguardando', className: 'badge-neutral' },
  entregue: { label: 'Entregue', className: 'badge-verified' },
  problema: { label: 'Problema reportado', className: 'badge-danger' },
}

function SalesTable({ orders, onConfirmDelivery }) {
  if (orders.length === 0) {
    return (
      <div className="empty-state" style={{ padding: '50px 20px' }}>
        <Clock size={28} className="text-tertiary" style={{ marginBottom: 10 }} />
        <h3 style={{ fontSize: 15 }}>Nenhuma venda ainda</h3>
        <p style={{ fontSize: 13 }}>Suas vendas vão aparecer aqui assim que tiver o primeiro pedido.</p>
      </div>
    )
  }
  return (
    <div className="dashboard-table-wrap scroll">
      <table className="dashboard-table">
        <thead>
          <tr>
            <th>Pedido</th>
            <th>Valor total</th>
            <th>Sua parte</th>
            <th>Data</th>
            <th>Pagamento</th>
            <th>Entrega</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {orders.map((o) => {
            const status = STATUS_LABELS[o.status_pagamento] || STATUS_LABELS.pendente
            const entregaMeta = DELIVERY_STATUS_META[o.status_entrega] || DELIVERY_STATUS_META.aguardando
            return (
              <tr key={o.id}>
                <td className="cell-mono">{o.id.slice(0, 8)}</td>
                <td className="cell-mono">{formatPrice(o.valor_total)}</td>
                <td className="cell-mono">{formatPrice(o.valor_vendedor)}</td>
                <td>{new Date(o.created_at).toLocaleDateString('pt-BR')}</td>
                <td><span className={`badge ${status.className}`}>{status.label}</span></td>
                <td><span className={`badge ${entregaMeta.className}`}>{entregaMeta.label}</span></td>
                <td>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {o.status_pagamento === 'pago' && o.status_entrega !== 'entregue' && (
                      <button className="btn btn-secondary btn-sm" onClick={() => onConfirmDelivery(o.id)}>
                        Confirmar entrega
                      </button>
                    )}
                    <Link to={`/pedido/${o.id}/chat`} className="btn btn-ghost btn-sm" title="Chat">
                      <MessageCircle size={14} />
                    </Link>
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
