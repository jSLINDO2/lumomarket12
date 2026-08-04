import { Link, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { ArrowRight, Search, TrendingUp, Star, Package, BookOpen } from 'lucide-react'
import ProductCard from '../components/product/ProductCard.jsx'
import {
  useProductsByCategory,
  useProductsDestaque,
  useProductsMaisPopulares,
  useRecentReviews,
} from '../hooks/useProducts.js'
import { PLATAFORMAS_REDES_SOCIAIS } from '../data/categoryTree.js'

// Posts fictícios do blog — substituir por dados reais quando o blog existir
const BLOG_POSTS = [
  { id: 1, titulo: 'Como vender contas de TikTok com segurança', categoria: 'Dicas', data: '10 Jul 2026', emoji: '📱' },
  { id: 2, titulo: 'O que é entrega automática e como funciona?', categoria: 'Tutorial', data: '08 Jul 2026', emoji: '⚡' },
  { id: 3, titulo: 'Como identificar um vendedor confiável', categoria: 'Segurança', data: '05 Jul 2026', emoji: '🛡️' },
]

const REDES_POPULARES = [
  { id: 'tiktok', name: 'TikTok', logo: '/logos/tiktok.jpg' },
  { id: 'instagram', name: 'Instagram', logo: '/logos/instagram.jpg' },
  { id: 'youtube', name: 'YouTube', logo: '/logos/youtube.jpg' },
]

// Categorias populares — cards grandes verticais estilo GameMarket
const CATEGORIAS_POPULARES = [
  { id: 'tiktok', name: 'TikTok', logo: '/logos/tiktok.jpg', destaque: true },
  { id: 'instagram', name: 'Instagram', logo: '/logos/instagram.jpg' },
  { id: 'youtube', name: 'YouTube', logo: '/logos/youtube.jpg' },
]

function CatIcon({ item }) {
  return (
    <Link to={`/explorar?categoria=${item.id}`} className="home-cat-card">
      <div className="home-cat-icon">
        {item.logo ? <img src={item.logo} alt={item.name} /> : <span>{item.emoji || item.name[0]}</span>}
      </div>
      <span className="home-cat-name">{item.name}</span>
    </Link>
  )
}

function timeAgo(date) {
  const diff = Math.floor((Date.now() - new Date(date)) / 1000)
  if (diff < 3600) return `há ${Math.floor(diff / 60)} min`
  if (diff < 86400) return `há ${Math.floor(diff / 3600)}h`
  return new Date(date).toLocaleDateString('pt-BR')
}

export default function Home() {
  const [query, setQuery] = useState('')
  const navigate = useNavigate()

  // Hooks de dados reais
  const { products: redesProdutos, loading: redesLoading } = useProductsByCategory('redes_sociais', 8)
  const { products: emailsProdutos, loading: emailsLoading } = useProductsByCategory('emails', 8)
  const { products: destaqueProdutos, loading: destaqueLoading } = useProductsDestaque(8)
  const { products: popularesProducts, loading: popularesLoading } = useProductsMaisPopulares(5)
  const { reviews: recentReviews, loading: reviewsLoading } = useRecentReviews(3)
  const { products: robloxProdutos, loading: robloxLoading } = useProductsByCategory('roblox', 8)
  const { products: outrosProdutos, loading: outrosLoading } = useProductsByCategory('outros', 8)

  function handleSearch(e) {
    e.preventDefault()
    navigate(query.trim() ? `/explorar?q=${encodeURIComponent(query.trim())}` : '/explorar')
  }

  return (
    <div className="home-v2">

      {/* HERO */}
      <section className="hero-v2">
        <div className="hero-v2-glow hero-v2-glow-1" />
        <div className="hero-v2-glow hero-v2-glow-2" />
        <div className="container hero-v2-content">
          <div className="hero-v2-badge">✦ Marketplace de contas digitais do Brasil</div>
          <h1 className="hero-v2-title">
            Compre e venda contas
            <span className="hero-v2-title-gradient">com proteção total</span>
          </h1>
          <form className="hero-v2-search" onSubmit={handleSearch}>
            <Search size={18} className="hero-v2-search-icon" />
            <input
              type="text"
              placeholder="Buscar contas de TikTok, Instagram, YouTube..."
              value={query}
              onChange={e => setQuery(e.target.value)}
            />
            <button type="submit" className="btn btn-hero-neutral">Buscar</button>
          </form>
          <div className="hero-v2-btns">
            <Link to="/explorar" className="btn btn-hero-neutral btn-lg">Explorar contas</Link>
            <Link to="/anunciar" className="btn btn-ghost btn-lg">Quero vender</Link>
          </div>
        </div>
      </section>

      {/* 1. REDES SOCIAIS */}
      {!redesLoading && redesProdutos.length > 0 && (
        <section className="home-section container" style={{ paddingTop: 40 }}>
          <div className="home-section-header">
            <h2>Redes Sociais</h2>
          </div>
          <div className="product-grid home-grid-wide">
            {redesProdutos.map(p => <ProductCard key={p.id} product={p} />)}
          </div>
          <div style={{ textAlign: 'center', marginTop: 24 }}>
            <Link to="/explorar?categoria=redes_sociais" className="home-ver-mais">
              — VER MAIS —
            </Link>
          </div>
        </section>
      )}

      {/* 2. EMAILS */}
      <section className="home-section home-section-dark">
        <div className="container">
          <div className="home-section-header">
            <div>
              <h2>📧 Emails</h2>
              <p className="text-tertiary" style={{ fontSize: 13 }}>Gmail, Outlook, Yahoo e mais</p>
            </div>
            <Link to="/explorar?categoria=emails" className="home-section-link">Ver todos <ArrowRight size={14} /></Link>
          </div>
          {!emailsLoading && emailsProdutos.length > 0 ? (
            <div className="product-grid home-grid-wide">
              {emailsProdutos.map(p => <ProductCard key={p.id} product={p} />)}
            </div>
          ) : !emailsLoading && (
            <p className="text-tertiary" style={{ fontSize: 14 }}>Nenhum anúncio ativo nessa categoria ainda.</p>
          )}
        </div>
      </section>

      {/* 3. EM DESTAQUE */}
      <section className="home-section container">
        <div className="home-section-header">
          <div>
            <h2>⭐ Em Destaque</h2>
            <p className="text-tertiary" style={{ fontSize: 13 }}>Anúncios que merecem sua atenção</p>
          </div>
          <Link to="/explorar" className="home-section-link">Ver todos <ArrowRight size={14} /></Link>
        </div>
        {!destaqueLoading && destaqueProdutos.length > 0 ? (
          <div className="product-grid home-grid-wide">
            {destaqueProdutos.map(p => <ProductCard key={p.id} product={p} />)}
          </div>
        ) : !destaqueLoading && (
          <p className="text-tertiary" style={{ fontSize: 14 }}>Nenhum produto em destaque ainda.</p>
        )}
      </section>

      {/* 4. MAIS POPULARES */}
      {!popularesLoading && popularesProducts.length > 0 && (
        <section className="home-section home-section-dark">
          <div className="container">
            <div className="home-section-header">
              <div>
                <h2><TrendingUp size={18} style={{ verticalAlign: 'middle', marginRight: 8 }} />Mais Populares da Semana</h2>
                <p className="text-tertiary" style={{ fontSize: 13 }}>Os mais vendidos nos últimos 7 dias</p>
              </div>
              <Link to="/explorar" className="home-section-link">Ver todos <ArrowRight size={14} /></Link>
            </div>
            <div className="home-trending-list">
              {popularesProducts.map((p, i) => (
                <Link key={p.id} to={`/produto/${p.id}`} className="home-trending-item">
                  <span className="home-trending-num">{i + 1}</span>
                  {p.imagem_url
                    ? <img src={p.imagem_url} alt={p.titulo} className="home-trending-img" />
                    : <div className="home-trending-img" style={{ background: 'var(--bg-elevated-2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>📦</div>
                  }
                  <div className="home-trending-info">
                    <span className="home-trending-titulo">{p.titulo}</span>
                    <span className="home-trending-cat text-tertiary">
                      {p.stores?.nome_loja}
                      {p._vendas_semana && ` · ${p._vendas_semana} venda${p._vendas_semana > 1 ? 's' : ''} essa semana`}
                    </span>
                  </div>
                  <span className="home-trending-preco">R$ {Number(p.preco).toFixed(2).replace('.', ',')}+</span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 5. AVALIAÇÕES RECENTES */}
      {!reviewsLoading && recentReviews.length > 0 && (
        <section className="home-section container">
          <div className="home-section-header">
            <h2>💬 Avaliações Recentes</h2>
            <Link to="/explorar" className="home-section-link">Ver todas <ArrowRight size={14} /></Link>
          </div>
          <div className="home-reviews-grid">
            {recentReviews.map(r => (
              <div key={r.id} className="home-review-card card">
                <div className="home-review-header">
                  <div className="home-review-avatar">
                    {(r.comprador_nome || 'U')[0].toUpperCase()}
                  </div>
                  <div>
                    <div className="home-review-name">{r.comprador_nome || 'Comprador'}</div>
                    <div className="home-review-stars">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} size={12} fill={i < r.nota ? 'currentColor' : 'none'} className={i < r.nota ? 'text-neon' : 'text-tertiary'} />
                      ))}
                    </div>
                  </div>
                  <span className="home-review-time text-tertiary">{timeAgo(r.created_at)}</span>
                </div>
                <p className="home-review-text">"{r.comentario}"</p>
                {r.products?.titulo && (
                  <div className="home-review-product text-tertiary">
                    📦 {r.products.titulo.slice(0, 50)}{r.products.titulo.length > 50 ? '...' : ''}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 6. BLOG */}
      <section className="home-section home-section-dark">
        <div className="container">
          <div className="home-section-header">
            <div>
              <h2><BookOpen size={18} style={{ verticalAlign: 'middle', marginRight: 8 }} />Últimos posts no blog</h2>
              <p className="text-tertiary" style={{ fontSize: 13 }}>Dicas, tutoriais e novidades</p>
            </div>
            <Link to="/blog" className="home-section-link">Ver todos <ArrowRight size={14} /></Link>
          </div>
          <div className="home-blog-grid">
            {BLOG_POSTS.map(post => (
              <Link key={post.id} to="/blog" className="home-blog-card card">
                <div className="home-blog-emoji">{post.emoji}</div>
                <div className="home-blog-info">
                  <span className="home-blog-cat">{post.categoria}</span>
                  <h3 className="home-blog-titulo">{post.titulo}</h3>
                  <span className="home-blog-data text-tertiary">{post.data}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 7. ROBLOX */}
      {!robloxLoading && robloxProdutos.length > 0 && (
        <section className="home-section container">
          <div className="home-section-header">
            <div>
              <h2>⬜ Roblox</h2>
              <p className="text-tertiary" style={{ fontSize: 13 }}>Contas, itens e Robux</p>
            </div>
            <Link to="/explorar?categoria=roblox" className="home-section-link">Ver todos <ArrowRight size={14} /></Link>
          </div>
          <div className="product-grid home-grid-wide">
            {robloxProdutos.map(p => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}

      {/* 8. OUTROS ANÚNCIOS */}
      {!outrosLoading && outrosProdutos.length > 0 && (
        <section className="home-section home-section-dark">
          <div className="container">
            <div className="home-section-header">
              <div>
                <h2><Package size={18} style={{ verticalAlign: 'middle', marginRight: 8 }} />Outros Anúncios</h2>
                <p className="text-tertiary" style={{ fontSize: 13 }}>Assinaturas, serviços digitais e mais</p>
              </div>
              <Link to="/explorar" className="home-section-link">Ver todos <ArrowRight size={14} /></Link>
            </div>
            <div className="product-grid home-grid-wide">
              {outrosProdutos.map(p => <ProductCard key={p.id} product={p} />)}
            </div>
          </div>
        </section>
      )}

      {/* TRUST BAR */}
      <section className="home-section home-section-dark">
        <div className="container">
          <div className="home-trust-grid">
            {[
              { icon: '🛡️', titulo: 'Compra 100% Protegida', desc: 'Dinheiro de volta se não entregar' },
              { icon: '⚡', titulo: 'Entrega Imediata', desc: 'Receba os dados na hora' },
              { icon: '✅', titulo: 'Vendedores Verificados', desc: 'Identidade confirmada' },
              { icon: '🔒', titulo: 'Pagamento Seguro', desc: 'Pix com criptografia' },
              { icon: '💬', titulo: 'Suporte 24h', desc: 'Equipe pronta pra ajudar' },
            ].map(item => (
              <div key={item.titulo} className="home-trust-card">
                <span className="home-trust-icon">{item.icon}</span>
                <div>
                  <h3 className="home-trust-title">{item.titulo}</h3>
                  <p className="home-trust-desc">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA FINAL */}
      <section className="home-cta-section">
        <div className="home-cta-glow" />
        <div className="container home-cta-content">
          <h2>Pronto para começar?</h2>
          <p>Junte-se a milhares de brasileiros que já compram e vendem na LumoMarket.</p>
          <div className="hero-v2-btns">
            <Link to="/cadastro" className="btn btn-primary btn-lg">Criar conta grátis <ArrowRight size={16} /></Link>
            <Link to="/explorar" className="btn btn-secondary btn-lg">Explorar marketplace</Link>
          </div>
        </div>
      </section>

    </div>
  )
}
