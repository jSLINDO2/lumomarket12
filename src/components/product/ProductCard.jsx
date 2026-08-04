import { Link } from 'react-router-dom'
import { ShieldCheck, Star } from 'lucide-react'
import PlanBadge from '../ui/PlanBadge.jsx'
import Avatar from '../ui/Avatar.jsx'
import { useProductStats, useProductReviews } from '../../hooks/useProducts.js'

function formatPrice(value) {
  return Number(value || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

export default function ProductCard({ product }) {
  const store = product.stores
  const { count: reviewCount, average: rating } = useProductReviews(product.id)

  return (
    <Link to={`/produto/${product.id}`} className="product-card-v2">
      {/* Imagem */}
      <div className="product-card-v2-media">
        {product.imagem_url ? (
          <img src={product.imagem_url} alt={product.titulo} loading="lazy" />
        ) : (
          <div className="product-card-v2-placeholder">📦</div>
        )}
        {(product.plano === 'ouro' || product.plano === 'diamante') && (
          <span className="product-card-v2-plan">
            <PlanBadge plano={product.plano} />
          </span>
        )}
      </div>

      {/* Título */}
      <h3 className="product-card-v2-title">{product.titulo}</h3>

      {/* Botão de preço */}
      <div className="product-card-v2-price-btn">
        {formatPrice(product.preco)} <span style={{ opacity: 0.8, marginLeft: 2 }}>+</span>
      </div>

      {/* Vendedor + rating */}
      <div className="product-card-v2-seller">
        <Avatar src={store?.avatar_url} alt={store?.nome_loja} size={20} />
        <span className="product-card-v2-seller-name">{store?.nome_loja || 'Vendedor'}</span>
        {store?.verificado && <ShieldCheck size={13} style={{ color: 'var(--blue-primary)' }} />}
        {reviewCount > 0 && (
          <span className="product-card-v2-rating">({reviewCount})</span>
        )}
      </div>
    </Link>
  )
}
