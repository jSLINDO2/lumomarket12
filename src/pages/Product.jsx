import { useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import {
  ShieldCheck, Zap, Globe2, CheckCircle2, XCircle,
  ShoppingCart, ChevronRight, Star, Package, Clock,
} from 'lucide-react'
import Badge from '../components/ui/Badge.jsx'
import Avatar from '../components/ui/Avatar.jsx'
import PlanBadge from '../components/ui/PlanBadge.jsx'
import ProductQA from '../components/product/ProductQA.jsx'
import { categories } from '../data/mockData.js'
import { useApp } from '../context/AppContext.jsx'
import { useProduct, useProductReviews, useProductStats, useSellerTrustInfo, formatLastSeen } from '../hooks/useProducts.js'

function formatPrice(value) {
  return Number(value || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

export default function Product() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { addToCart, session } = useApp()
  const { product, loading } = useProduct(id)
  const { reviews: productReviews, average: ratingAverage, count: reviewCount } = useProductReviews(id)
  const { vendidos, disponiveis } = useProductStats(product)
  const { trust } = useSellerTrustInfo(product?.stores?.user_id)
  const lastSeen = formatLastSeen(trust?.last_seen_at)
  const [variantsOpen, setVariantsOpen] = useState(false)
  const [selectedVariantId, setSelectedVariantId] = useState(null)

  if (loading) return <div className="container page-section"><p className="text-secondary">Carregando produto...</p></div>

  if (!product) return (
    <div className="container page-section">
      <div className="empty-state">
        <h3>Produto não encontrado</h3>
        <p>Esse anúncio pode ter sido removido ou vendido.</p>
        <Link to="/explorar" className="btn btn-primary">Voltar para explorar</Link>
      </div>
    </div>
  )

  const store = product.stores
  const categoryLabel = categories.find((c) => c.id === product.categoria)?.name || product.categoria
  const isOwner = session?.user?.id === store?.user_id
  const isMultipla = product.modo_listagem === 'multipla'
  const variants = product.product_variants_public || []
  const activeVariant = isMultipla
    ? variants.find((v) => v.id === selectedVariantId) || null
    : null

  const displayPrice = activeVariant ? activeVariant.preco : product.preco
  const displayStock = activeVariant ? activeVariant.estoque : product.estoque

  function buildCartItem() {
    if (!activeVariant) return product
    return { ...product, variant_id: activeVariant.id, variant_nome: activeVariant.nome, preco: activeVariant.preco, estoque: activeVariant.estoque }
  }

  function handleBuyNow() {
    if (isMultipla && !activeVariant) return
    addToCart(buildCartItem())
    navigate('/checkout')
  }

  function handleAddToCart() {
    if (isMultipla && !activeVariant) return
    addToCart(buildCartItem())
  }

  const isOnline = lastSeen?.online

  return (
    <div className="container page-section" style={{ paddingTop: 24 }}>
      {/* Breadcrumb */}
      <nav className="breadcrumb" style={{ marginBottom: 16 }}>
        <Link to="/">Início</Link>
        <ChevronRight size={13} />
        <Link to="/explorar">Explorar</Link>
        <ChevronRight size={13} />
        <Link to={`/explorar?categoria=${product.categoria}`}>{categoryLabel}</Link>
      </nav>

      {/* Título e vendedor no topo */}
      <h1 className="product-page-title">{product.titulo}</h1>
      <div className="product-page-meta">
        <span className="text-secondary" style={{ fontSize: 14 }}>Vendido por</span>
        <Link to={`/loja/${store?.id}`} className="product-page-seller-link">
          <Avatar src={store?.avatar_url} alt={store?.nome_loja} size={20} />
          {store?.nome_loja}
        </Link>
        {reviewCount > 0 && (
          <div className="product-page-rating">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star key={i} size={13} fill={i < Math.round(ratingAverage) ? 'currentColor' : 'none'} className={i < Math.round(ratingAverage) ? 'text-neon' : 'text-tertiary'} />
            ))}
            <span className="text-secondary" style={{ fontSize: 13 }}>({ratingAverage.toFixed(1)})</span>
          </div>
        )}
        {vendidos > 0 && (
          <span className="product-page-sold-badge">
            <ShoppingCart size={12} /> {vendidos} vendidos
          </span>
        )}
      </div>

      <div className="product-page-grid">
        {/* ESQUERDA — imagem + descrição + avaliações */}
        <div>
          <div className="product-gallery-main">
            {product.imagem_url
              ? <img src={product.imagem_url} alt={product.titulo} />
              : <div className="product-card-media-placeholder" style={{ height: '100%' }} />
            }
          </div>

          <div className="product-description card" style={{ marginTop: 16 }}>
            <h3>Descrição</h3>
            <p style={{ whiteSpace: 'pre-line' }}>{product.descricao}</p>
          </div>

          {/* Status */}
          <div className="product-status-grid" style={{ marginTop: 12 }}>
            <StatusItem label="Entrega automática" active={product.entrega_tipo === 'automatica'} />
            <StatusItem label="Vendedor verificado" active={!!store?.verificado} />
          </div>

          {/* Perguntas */}
          <ProductQA productId={product.id} storeId={store?.id} isOwner={isOwner} storeInfo={store} />

          {/* Avaliações */}
          <div className="product-reviews card" style={{ marginTop: 16 }}>
            <div className="product-reviews-header">
              <h3>Avaliações {reviewCount > 0 && `(${reviewCount})`}</h3>
            </div>
            {productReviews.length > 0 ? (
              <div className="review-list">
                {productReviews.map((r) => (
                  <div className="review-item" key={r.id}>
                    <div className="review-item-stars">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} size={13} fill={i < r.nota ? 'currentColor' : 'none'} className={i < r.nota ? 'text-neon' : 'text-tertiary'} />
                      ))}
                      <span className="text-tertiary" style={{ fontSize: 11.5, marginLeft: 6 }}>
                        {new Date(r.created_at).toLocaleDateString('pt-BR')}
                      </span>
                    </div>
                    <p className="review-item-text">{r.comentario}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-secondary" style={{ fontSize: 14 }}>Este produto ainda não tem avaliações.</p>
            )}
          </div>
        </div>

        {/* DIREITA — buybox + vendedor */}
        <div className="product-buybox-wrap">

          {/* CARD VENDEDOR — topo da sidebar */}
          {store && (
            <div className="product-seller-card card" style={{ marginBottom: 12 }}>
              <div className="product-seller-card-top">
                <div style={{ position: 'relative', flexShrink: 0 }}>
                  <span className="seller-avatar">
                    <Avatar src={store.avatar_url} alt={store.nome_loja} size="100%" />
                  </span>
                  {isOnline && <span className="seller-online-dot" />}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="product-seller-name">
                    {store.nome_loja}
                    {store.verificado && <ShieldCheck size={14} className="text-neon" />}
                    {store.verificado && <span className="seller-verified-badge">Verificado</span>}
                  </div>
                  {reviewCount > 0 && (
                    <div className="product-seller-rating">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} size={12} fill={i < Math.round(ratingAverage) ? 'currentColor' : 'none'} className={i < Math.round(ratingAverage) ? 'text-neon' : 'text-tertiary'} />
                      ))}
                      <span style={{ fontSize: 12.5 }}>{ratingAverage.toFixed(1)} ({reviewCount} avaliações)</span>
                    </div>
                  )}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 4, fontSize: 13 }}>
                    {vendidos > 0 && (
                      <span className="text-secondary">
                        <Package size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                        {vendidos} vendas
                      </span>
                    )}
                    <span style={{ color: isOnline ? 'var(--success)' : 'var(--text-tertiary)', fontWeight: 600 }}>
                      {isOnline ? '● Online' : lastSeen?.label || 'Offline'}
                    </span>
                  </div>
                </div>
                <Link to={`/loja/${store.id}`} className="seller-profile-arrow">
                  <ChevronRight size={18} />
                </Link>
              </div>
            </div>
          )}

          {/* BUYBOX */}
          <div className="product-buybox card">

            {/* Accordion de variações */}
            {isMultipla && variants.length > 0 && (
              <div style={{ marginBottom: 12 }}>
                <button
                  type="button"
                  className="product-variant-accordion-btn"
                  onClick={() => setVariantsOpen(v => !v)}
                >
                  <div>
                    <span className="product-variant-accordion-label">Escolha um produto</span>
                    {activeVariant && (
                      <span className="product-variant-accordion-selected">
                        🔥 {activeVariant.nome}
                      </span>
                    )}
                  </div>
                  <ChevronRight size={16} style={{ transform: variantsOpen ? 'rotate(90deg)' : 'none', transition: 'transform 0.2s', flexShrink: 0 }} />
                </button>

                {variantsOpen && (
                  <div className="product-variant-cards" style={{ marginTop: 8 }}>
                    {variants.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        className={`product-variant-card ${selectedVariantId === v.id ? 'selected' : ''} ${v.estoque === 0 ? 'esgotado' : ''}`}
                        onClick={() => {
                          if (v.estoque > 0) {
                            setSelectedVariantId(v.id)
                            setVariantsOpen(false)
                          }
                        }}
                        disabled={v.estoque === 0}
                      >
                        <div className="product-variant-card-name">🔥 {v.nome}</div>
                        <div className="product-variant-card-price">{formatPrice(v.preco)}</div>
                        <div className="product-variant-card-stock">
                          {v.estoque === 0 ? 'Esgotado' : `${v.estoque} em estoque`}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Bloco de compra — muda conforme seleção */}
            {(!isMultipla || activeVariant) ? (
              <>
                {/* Preço */}
                <div className="product-buybox-price-row">
                  <span className="product-buybox-price">{formatPrice(displayPrice)}</span>
                </div>
                <p className="text-tertiary" style={{ fontSize: 12.5, marginBottom: 14 }}>
                  Pagamento via Pix · Confirmação em minutos
                </p>

                {/* Estoque */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14, fontSize: 13.5, color: 'var(--text-secondary)' }}>
                  <Zap size={14} style={{ color: 'var(--success)' }} />
                  {displayStock > 0
                    ? <span><strong style={{ color: 'var(--text-primary)' }}>{displayStock}</strong> unidade{displayStock !== 1 ? 's' : ''} disponível{displayStock !== 1 ? 'eis' : ''}</span>
                    : <span style={{ color: 'var(--danger)' }}>Sem estoque</span>
                  }
                </div>

                <button className="btn-comprar-agora" onClick={handleBuyNow} disabled={displayStock === 0}>
                  {displayStock === 0 ? 'Sem estoque' : 'COMPRAR'}
                </button>
                <button className="btn btn-secondary btn-block" onClick={handleAddToCart} disabled={displayStock === 0} style={{ marginTop: 8 }}>
                  <ShoppingCart size={15} /> Adicionar ao carrinho
                </button>
              </>
            ) : (
              /* Estado: nenhuma variação selecionada ainda */
              <div className="product-select-prompt">
                <Package size={36} className="text-tertiary" />
                <h4>Selecione um Produto</h4>
                <p className="text-tertiary">Escolha um dos produtos acima para continuar com a compra.</p>
                <button className="btn-comprar-agora" disabled style={{ marginTop: 8, opacity: 0.4 }}>
                  SELECIONE UM PRODUTO
                </button>
              </div>
            )}

            <div className="divider-glow" style={{ margin: '14px 0' }} />
            <div className="product-buybox-warranty">
              <ShieldCheck size={15} className="text-neon" style={{ flexShrink: 0 }} />
              <span>Toda compra na LumoMarket é protegida pela garantia da plataforma.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function StatusItem({ label, active }) {
  return (
    <div className={`status-item ${active ? 'is-active' : ''}`}>
      {active ? <CheckCircle2 size={17} /> : <XCircle size={17} />}
      <span>{label}</span>
    </div>
  )
}
