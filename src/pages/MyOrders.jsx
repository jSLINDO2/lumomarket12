import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Package, Eye, AlertCircle, Star, Search, ChevronDown, Landmark } from 'lucide-react'
import { supabase } from '../lib/supabaseClient.js'
import { useApp } from '../context/AppContext.jsx'
import { submitReview } from '../hooks/useProducts.js'

function formatPrice(value) {
  return Number(value || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

function formatDate(date) {
  return new Date(date).toLocaleString('pt-BR', {
    day: '2-digit', month: '2-digit', year: '2-digit',
    hour: '2-digit', minute: '2-digit'
  })
}

// Status do pedido — badge + cor da barra lateral
const STATUS_CONFIG = {
  pago: { label: 'Finalizado', badgeClass: 'orders-badge-pago', barColor: '#2ecc71' },
  pendente: { label: 'Aguardando pagamento', badgeClass: 'orders-badge-pendente', barColor: '#f39c12' },
  cancelado: { label: 'Pagamento expirado', badgeClass: 'orders-badge-cancelado', barColor: '#e74c3c' },
  reembolsado: { label: 'Reembolsado', badgeClass: 'orders-badge-reembolsado', barColor: '#9b59b6' },
}

const FILTROS = [
  { id: 'Código do pedido', label: 'Código do pedido' },
  { id: 'Pagamento', label: 'Pagamento' },
  { id: 'Pedido', label: 'Pedido' },
  { id: 'Avaliação', label: 'Avaliação' },
  { id: 'Vendedor', label: 'Vendedor' },
  { id: 'Período', label: 'Período' },
]

export default function MyOrders() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [reviewingOrder, setReviewingOrder] = useState(null)
  const [busca, setBusca] = useState('')
  const { session } = useApp()

  async function load() {
    if (!session?.user) { setOrders([]); setLoading(false); return }
    setLoading(true)
    const { data } = await supabase
      .from('orders')
      .select('*, products(titulo, imagem_url), reviews(id), produto_entregas(dados_entrega, status)')
      .eq('buyer_id', session.user.id)
      .order('created_at', { ascending: false })
    setOrders(data || [])
    setLoading(false)
  }

  useEffect(() => { load() }, [session?.user])

  async function handleReportProblem(orderId) {
    if (!window.confirm('Reportar um problema com a entrega deste pedido?')) return
    const { error } = await supabase.rpc('comprador_reporta_problema_entrega', { p_pedido_id: orderId })
    if (error) { window.alert('Erro: ' + error.message); return }
    load()
  }

  const filtered = orders.filter(o => {
    if (!busca) return true
    return o.id.toLowerCase().includes(busca.toLowerCase()) ||
      o.products?.titulo?.toLowerCase().includes(busca.toLowerCase())
  })

  return (
    <div className="container page-section" style={{ paddingTop: 32 }}>
      <h1 style={{ fontSize: 26, fontWeight: 700, marginBottom: 4 }}>Minhas compras</h1>
      <p className="text-secondary" style={{ marginBottom: 24 }}>Acompanhe seus pedidos e o status de cada compra.</p>

      {/* Filtros */}
      <div className="orders-filtros">
        <div className="orders-busca">
          <Search size={15} />
          <input
            placeholder="Código do pedido"
            value={busca}
            onChange={e => setBusca(e.target.value)}
          />
        </div>
        {FILTROS.slice(1).map(f => (
          <button key={f.id} className="orders-filtro-btn">
            {f.label} <ChevronDown size={13} />
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-secondary" style={{ marginTop: 40 }}>Carregando pedidos...</p>
      ) : filtered.length === 0 ? (
        <div className="empty-state" style={{ padding: '70px 20px' }}>
          <Package size={36} className="text-tertiary" style={{ marginBottom: 14 }} />
          <h3>Nenhum pedido encontrado</h3>
          <p>Quando você comprar algo, aparece aqui.</p>
          <Link to="/explorar" className="btn btn-primary">Explorar produtos</Link>
        </div>
      ) : (
        <div className="orders-new-list">
          {filtered.map(order => {
            const cfg = order.aguardando_confirmacao_manual
              ? { label: 'Confirmando pagamento', badgeClass: 'orders-badge-pendente', barColor: '#f39c12' }
              : STATUS_CONFIG[order.status_pagamento] || STATUS_CONFIG.pendente

            const entregaAutomatica = order.produto_entregas?.find(e => e.status === 'entregue')
            const shortId = '#' + order.id.slice(0, 7).toUpperCase()

            return (
              <div key={order.id}>
                <div className="orders-new-card" style={{ '--bar-color': cfg.barColor }}>
                  <div className="orders-new-card-bar" />
                  <div className="orders-new-card-body">
                    {/* Linha superior: código + badge + Ver pedido */}
                    <div className="orders-new-card-top">
                      <div className="orders-new-card-top-left">
                        <span className="orders-new-code">{shortId}</span>
                        <span className={`orders-new-badge ${cfg.badgeClass}`}>{cfg.label}</span>
                      </div>
                      <Link to={`/pedido/${order.id}/chat`} className="btn btn-secondary btn-sm">
                        <Eye size={14} /> Ver pedido
                      </Link>
                    </div>

                    {/* Produto */}
                    <div className="orders-new-produto">
                      <span className="orders-new-qty">1 x</span>
                      <span className="orders-new-titulo">
                        {order.products?.titulo || 'Produto removido'}
                      </span>
                      <span className="orders-new-preco">{formatPrice(order.valor_total)}</span>
                    </div>

                    {/* Pagamento (se pago) */}
                    {order.status_pagamento === 'pago' && (
                      <div className="orders-new-pagamento">
                        <div className="orders-new-pagamento-icon">
                          <Landmark size={14} />
                        </div>
                        <div>
                          <span className="orders-new-pagamento-label">Pix</span>
                          <span className="orders-new-pagamento-status pago">● Aprovado</span>
                        </div>
                      </div>
                    )}

                    {/* Rodapé: data + valor + ações */}
                    <div className="orders-new-footer">
                      <span className="text-tertiary" style={{ fontSize: 13 }}>
                        {formatDate(order.created_at)}
                        {order.status_pagamento === 'pago'
                          ? ` | Total: ${formatPrice(order.valor_total)}`
                          : ` | Subtotal: ${formatPrice(order.valor_total)}`
                        }
                      </span>
                      <div className="orders-new-acoes">
                        {order.status_pagamento === 'pago' && order.status_entrega === 'aguardando' && (
                          <button className="btn btn-ghost btn-sm" onClick={() => handleReportProblem(order.id)}>
                            <AlertCircle size={13} /> Problema
                          </button>
                        )}
                        {order.status_pagamento === 'pago' && (order.reviews?.length ?? 0) === 0 && (
                          <button className="btn btn-ghost btn-sm" onClick={() => setReviewingOrder(order)}>
                            <Star size={13} /> Avaliar
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Credencial entregue */}
                    {entregaAutomatica && (
                      <CredentialBox dados={entregaAutomatica.dados_entrega} />
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {reviewingOrder && (
        <ReviewModal
          order={reviewingOrder}
          buyerId={session.user.id}
          onClose={() => setReviewingOrder(null)}
          onSubmitted={load}
        />
      )}
    </div>
  )
}

function CredentialBox({ dados }) {
  const [copied, setCopied] = useState(false)
  function handleCopy() {
    navigator.clipboard?.writeText(dados)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  return (
    <div className="orders-credential-box">
      <pre className="orders-credential-pre">{dados}</pre>
      <button type="button" className="btn btn-secondary btn-sm" onClick={handleCopy}>
        {copied ? 'Copiado!' : 'Copiar dados'}
      </button>
    </div>
  )
}

function ReviewModal({ order, buyerId, onClose, onSubmitted }) {
  const [nota, setNota] = useState(5)
  const [comentario, setComentario] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (comentario.trim().length < 5) { setError('Escreva um comentário mais detalhado.'); return }
    setSaving(true)
    const { error } = await submitReview({
      orderId: order.id, productId: order.product_id,
      storeId: order.store_id, buyerId, nota, comentario: comentario.trim(),
    })
    setSaving(false)
    if (error) { setError('Não foi possível enviar. Tente novamente.'); return }
    onSubmitted(); onClose()
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={e => e.stopPropagation()}>
        <h2 style={{ fontSize: 18, marginBottom: 4 }}>Avaliar compra</h2>
        <p className="text-secondary" style={{ fontSize: 13, marginBottom: 20 }}>{order.products?.titulo}</p>
        {error && <div className="auth-error"><AlertCircle size={15} /> {error}</div>}
        <form className="auth-form" onSubmit={handleSubmit}>
          <div>
            <label className="field-label">Sua nota</label>
            <div className="review-star-picker">
              {[1,2,3,4,5].map(n => (
                <button key={n} type="button" onClick={() => setNota(n)}>
                  <Star size={26} fill={n <= nota ? 'currentColor' : 'none'} className={n <= nota ? 'text-neon' : 'text-tertiary'} />
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="field-label">Comentário</label>
            <textarea className="input" rows={4} required
              placeholder="Conte como foi sua experiência"
              value={comentario} onChange={e => setComentario(e.target.value)} />
          </div>
          <div className="modal-actions">
            <button type="button" className="btn btn-secondary btn-block" onClick={onClose}>Cancelar</button>
            <button type="submit" className="btn btn-primary btn-block" disabled={saving}>
              {saving ? 'Enviando...' : 'Enviar avaliação'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
