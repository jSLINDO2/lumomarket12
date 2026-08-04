import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Star, ShieldCheck, Calendar, Package, Pencil, ThumbsUp, ThumbsDown, Minus } from 'lucide-react'
import Avatar from '../components/ui/Avatar.jsx'
import ProductCard from '../components/product/ProductCard.jsx'
import { useApp } from '../context/AppContext.jsx'
import { useStoreProfile } from '../hooks/useProducts.js'

function timeAgo(date) {
  const diff = Math.floor((Date.now() - new Date(date)) / 1000)
  if (diff < 3600) return `há ${Math.floor(diff / 60)} min`
  if (diff < 86400) return `há ${Math.floor(diff / 3600)}h`
  return new Date(date).toLocaleDateString('pt-BR')
}

function StarRow({ nota, size = 15 }) {
  return (
    <div style={{ display: 'flex', gap: 2 }}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Star key={i} size={size}
          fill={i < nota ? 'currentColor' : 'none'}
          className={i < nota ? 'text-neon' : 'text-tertiary'}
        />
      ))}
    </div>
  )
}

export default function StoreProfile() {
  const { storeId } = useParams()
  const { session } = useApp()
  const { store, reviews, salesCount, products, average, loading } = useStoreProfile(storeId)
  const [tab, setTab] = useState('reviews')

  if (loading) return <div className="container page-section"><p className="text-secondary">Carregando perfil...</p></div>
  if (!store) return (
    <div className="container page-section">
      <div className="empty-state" style={{ padding: '60px 20px' }}>
        <h3>Loja não encontrada</h3>
      </div>
    </div>
  )

  const isOwner = session?.user?.id === store.user_id

  // Calcula reputação
  const positivas = reviews.filter(r => r.nota >= 4).length
  const neutras = reviews.filter(r => r.nota === 3).length
  const negativas = reviews.filter(r => r.nota <= 2).length
  const pctPositivas = reviews.length > 0 ? Math.round((positivas / reviews.length) * 100) : 0

  return (
    <div>
      <div className="store-profile-banner" style={store.banner_url ? { backgroundImage: `url(${store.banner_url})` } : undefined} />

      <div className="container store-profile-layout">
        {/* Sidebar */}
        <aside className="store-profile-sidebar">
          <div className="card store-profile-card">
            <Avatar src={store.avatar_url} alt={store.nome_loja} size={72} />
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
              <h1 className="store-profile-name">{store.nome_loja}</h1>
              {store.verificado && <ShieldCheck size={16} className="text-neon" />}
            </div>

            {/* Nota geral */}
            <div style={{ textAlign: 'center', margin: '12px 0' }}>
              <div style={{ fontSize: 36, fontWeight: 800, lineHeight: 1 }}>{reviews.length > 0 ? average.toFixed(1) : '—'}</div>
              <StarRow nota={Math.round(average)} size={16} />
              <div className="text-tertiary" style={{ fontSize: 12, marginTop: 4 }}>
                {reviews.length} avaliação{reviews.length !== 1 ? 'ões' : ''}
                {reviews.length > 0 && <> · <span style={{ color: 'var(--success)' }}>{pctPositivas}% positivas</span></>}
              </div>
            </div>

            <div className="store-profile-meta">
              <Calendar size={13} />
              <span>Membro desde {new Date(store.created_at).toLocaleDateString('pt-BR')}</span>
            </div>

            {isOwner && (
              <Link to="/conta/configuracoes" className="btn btn-secondary btn-block" style={{ marginTop: 14 }}>
                <Pencil size={14} /> Editar perfil
              </Link>
            )}
          </div>

          {/* Stats */}
          <div className="store-profile-stats-grid">
            <div className="store-profile-stat-card">
              <span className="store-profile-stat-value">{salesCount}</span>
              <span className="store-profile-stat-label">Vendas</span>
            </div>
            <div className="store-profile-stat-card">
              <span className="store-profile-stat-value">{products.length}</span>
              <span className="store-profile-stat-label">Produtos</span>
            </div>
          </div>

          {/* Verificações */}
          {store.verificado && (
            <div className="card" style={{ padding: '16px 18px' }}>
              <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 12 }}>Verificações</h3>
              {['Email', 'Documentos'].map(v => (
                <div key={v} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border-subtle)', fontSize: 13.5 }}>
                  <span className="text-secondary">{v}</span>
                  <span style={{ color: 'var(--success)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
                    <ShieldCheck size={13} /> Verificado
                  </span>
                </div>
              ))}
            </div>
          )}
        </aside>

        {/* Main */}
        <main className="store-profile-main">
          <div className="dashboard-tabs">
            <button className={`dashboard-tab-btn ${tab === 'reviews' ? 'active' : ''}`} onClick={() => setTab('reviews')}>
              Avaliações {reviews.length > 0 && `(${reviews.length})`}
            </button>
            <button className={`dashboard-tab-btn ${tab === 'products' ? 'active' : ''}`} onClick={() => setTab('products')}>
              Produtos {products.length > 0 && `(${products.length})`}
            </button>
          </div>

          {tab === 'reviews' && (
            <>
              {/* Reputação */}
              {reviews.length > 0 && (
                <div className="store-reputation card">
                  <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Reputação</h3>
                  <div className="store-reputation-cards">
                    <div className="store-rep-card positive">
                      <ThumbsUp size={20} />
                      <span className="store-rep-num">{positivas}</span>
                      <span className="store-rep-label">Positivas</span>
                    </div>
                    <div className="store-rep-card neutral">
                      <Minus size={20} />
                      <span className="store-rep-num">{neutras}</span>
                      <span className="store-rep-label">Neutras</span>
                    </div>
                    <div className="store-rep-card negative">
                      <ThumbsDown size={20} />
                      <span className="store-rep-num">{negativas}</span>
                      <span className="store-rep-label">Negativas</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Lista de avaliações */}
              {reviews.length > 0 ? (
                <>
                  <h3 style={{ fontSize: 15, fontWeight: 700, margin: '20px 0 12px' }}>Últimas avaliações</h3>
                  <div className="store-reviews-grid">
                    {reviews.map(r => (
                      <div key={r.id} className="store-review-card card">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                          <p className="store-review-text">"{r.comentario}"</p>
                          <div className={`store-review-thumb ${r.nota >= 4 ? 'positive' : r.nota === 3 ? 'neutral' : 'negative'}`}>
                            {r.nota >= 4 ? <ThumbsUp size={14} /> : r.nota === 3 ? <Minus size={14} /> : <ThumbsDown size={14} />}
                          </div>
                        </div>
                        <div className="store-review-meta">
                          {r.products?.titulo && (
                            <span className="store-review-produto">Em: <span className="store-review-produto-nome">{r.products.titulo.slice(0, 30)}{r.products.titulo.length > 30 ? '...' : ''}</span></span>
                          )}
                          <span className="text-tertiary" style={{ fontSize: 12 }}>
                            {timeAgo(r.created_at)} · Recebida como vendedor
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="empty-state" style={{ padding: '40px 20px' }}>
                  <Star size={26} className="text-tertiary" style={{ marginBottom: 8 }} />
                  <h3 style={{ fontSize: 15 }}>Ainda sem avaliações</h3>
                  <p>As avaliações dos compradores aparecerão aqui.</p>
                </div>
              )}
            </>
          )}

          {tab === 'products' && (
            products.length > 0 ? (
              <div className="product-grid">
                {products.map(p => <ProductCard key={p.id} product={{ ...p, stores: store }} />)}
              </div>
            ) : (
              <div className="empty-state" style={{ padding: '40px 20px' }}>
                <Package size={26} className="text-tertiary" style={{ marginBottom: 8 }} />
                <h3 style={{ fontSize: 15 }}>Nenhum produto ativo no momento</h3>
              </div>
            )
          )}
        </main>
      </div>
    </div>
  )
}
