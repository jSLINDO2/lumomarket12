import { Link, useNavigate } from 'react-router-dom'
import { Trash2, ShoppingCart, ArrowRight, ShieldCheck } from 'lucide-react'
import { useApp } from '../context/AppContext.jsx'

function formatPrice(value) {
  return Number(value || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

export default function Cart() {
  const { cartItems, removeFromCart, cartTotal } = useApp()
  const navigate = useNavigate()

  if (cartItems.length === 0) {
    return (
      <div className="container page-section">
        <div className="empty-state" style={{ padding: '100px 20px' }}>
          <ShoppingCart size={40} className="text-tertiary" style={{ marginBottom: 16 }} />
          <h3>Seu carrinho está vazio</h3>
          <p>Explore nosso catálogo e encontre a conta digital ideal para você.</p>
          <Link to="/explorar" className="btn btn-primary">Explorar produtos</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="container page-section" style={{ paddingTop: 36 }}>
      <h1 className="explore-title" style={{ marginBottom: 28 }}>Seu carrinho</h1>

      <div className="cart-layout">
        <div className="cart-items">
          {cartItems.map((item) => (
            <div className="cart-item card" key={item.id + (item.variant_id || '')}>
              {item.imagem_url ? (
                <img src={item.imagem_url} alt={item.titulo} className="cart-item-img" />
              ) : (
                <div className="cart-item-img product-card-media-placeholder" />
              )}
              <div className="cart-item-info">
                <Link to={`/produto/${item.id}`} className="cart-item-title">
                  {item.titulo}{item.variant_nome ? ` — ${item.variant_nome}` : ''}
                </Link>
                <span className="text-tertiary" style={{ fontSize: 12.5 }}>
                  Vendido por {item.stores?.nome_loja || 'Vendedor'}
                </span>
              </div>
              <div className="cart-item-price">{formatPrice(item.preco)}</div>
              <button
                className="cart-item-remove"
                onClick={() => removeFromCart(item.id, item.variant_id)}
                aria-label="Remover do carrinho"
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>

        <div className="cart-summary card">
          <h3>Resumo do pedido</h3>
          <div className="cart-summary-row">
            <span>Subtotal ({cartItems.length} {cartItems.length === 1 ? 'item' : 'itens'})</span>
            <span>{formatPrice(cartTotal)}</span>
          </div>
          <div className="cart-summary-row">
            <span>Taxa de processamento</span>
            <span className="text-neon">Grátis</span>
          </div>
          <div className="divider-glow" style={{ margin: '16px 0' }} />
          <div className="cart-summary-row cart-summary-total">
            <span>Total</span>
            <span>{formatPrice(cartTotal)}</span>
          </div>
          <button className="btn btn-primary btn-block btn-lg" style={{ marginTop: 18 }} onClick={() => navigate('/checkout')}>
            Ir para o checkout <ArrowRight size={16} />
          </button>
          <div className="cart-summary-trust">
            <ShieldCheck size={14} /> Compra protegida com garantia LumoMarket
          </div>
        </div>
      </div>
    </div>
  )
}
