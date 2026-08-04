import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import { QrCode, ShieldCheck, Copy, CheckCircle2, ChevronLeft, AlertCircle, Clock, CreditCard, FlaskConical } from 'lucide-react'
import { useApp } from '../context/AppContext.jsx'
import { supabase } from '../lib/supabaseClient.js'
import { generatePixPayload } from '../lib/pix.js'

function formatPrice(value) {
  return Number(value || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

export default function Checkout() {
  const { cartItems, cartTotal, clearCart, session } = useApp()
  const navigate = useNavigate()
  const [pixGenerated, setPixGenerated] = useState(false)
  const [copied, setCopied] = useState(false)
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState('')
  const [createdOrderIds, setCreatedOrderIds] = useState([])

  const [pixPayload, setPixPayload] = useState(null)
  const [paymentMethod, setPaymentMethod] = useState('pix')
  const [confirmingPayment, setConfirmingPayment] = useState(false)
  const [confirmError, setConfirmError] = useState('')

  const total = cartTotal

  if (cartItems.length === 0 && !pixGenerated) {
    return (
      <div className="container page-section">
        <div className="empty-state" style={{ padding: '100px 20px' }}>
          <h3>Seu carrinho está vazio</h3>
          <p>Adicione produtos ao carrinho antes de finalizar a compra.</p>
          <Link to="/explorar" className="btn btn-primary">Explorar produtos</Link>
        </div>
      </div>
    )
  }

  async function handleFinish() {
    if (!session?.user) {
      setError('É necessário estar logado para finalizar a compra. Crie uma conta ou entre para continuar.')
      return
    }

    setError('')
    setCreating(true)

    // Cria um pedido por item do carrinho via RPC segura — o servidor
    // busca o preço, vendedor e estoque reais no banco, em vez de
    // confiar no que o carrinho do navegador está enviando. Isso
    // impede a manipulação de preço pelo DevTools, e também trava
    // (FOR UPDATE) a linha do produto durante a checagem de estoque,
    // evitando que duas compras simultâneas vendam a mesma unidade.
    const orderIds = []
    for (const item of cartItems) {
      const { data, error } = await supabase.rpc('criar_pedido_seguro', {
        p_produto_id: item.id,
        p_variant_id: item.variant_id || null,
      })

      if (error) {
        setCreating(false)
        setError(`Não foi possível comprar "${item.titulo}": ${error.message}`)
        return
      }

      orderIds.push(data.id)
    }

    setCreating(false)
    setCreatedOrderIds(orderIds)

    // txid usa o início do primeiro id do pedido, para conseguir relacionar
    // o pagamento recebido no extrato com o(s) pedido(s) gerados aqui.
    const txid = 'LumoMarket' + orderIds[0].replace(/-/g, '').slice(0, 19).toUpperCase()
    setPixPayload(generatePixPayload({ amount: total, txid }))

    setPixGenerated(true)
  }

  async function handleConfirmPayment() {
    // Usa a RPC "informar_pagamento_pix" em vez de update direto na
    // tabela orders: o comprador nunca teve (nem deve ter) permissão
    // de UPDATE direto em orders — a RPC valida tudo no servidor e
    // confirma de verdade que o pedido foi marcado, em vez de fingir
    // sucesso quando o banco rejeita silenciosamente a operação.
    if (createdOrderIds.length === 0) {
      clearCart()
      navigate('/conta/pedidos')
      return
    }

    setConfirmingPayment(true)
    setConfirmError('')

    for (const orderId of createdOrderIds) {
      const { error } = await supabase.rpc('informar_pagamento_pix', { p_pedido_id: orderId })
      if (error) {
        console.error('Erro ao informar pagamento:', error.message)
        setConfirmError(
          'Não foi possível registrar que você já pagou. Tente novamente ou entre em contato com o suporte.'
        )
        setConfirmingPayment(false)
        return
      }
    }

    setConfirmingPayment(false)
    clearCart()
    navigate('/conta/pedidos')
  }

  function copyPixCode() {
    if (!pixPayload) return
    navigator.clipboard?.writeText(pixPayload)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (pixGenerated) {
    return (
      <div className="container page-section" style={{ maxWidth: 520, paddingTop: 48 }}>
        <div className="card pix-box">
          <span className="badge badge-verified" style={{ marginBottom: 18 }}>
            <ShieldCheck size={12} /> Pagamento seguro
          </span>
          <h2 style={{ fontSize: 22, marginBottom: 8 }}>Pague com Pix para concluir</h2>
          <p className="text-secondary" style={{ fontSize: 14, marginBottom: 24 }}>
            Escaneie o QR Code abaixo ou copie o código Pix. A confirmação costuma ocorrer em poucos minutos.
          </p>

          <div className="pix-qr-wrap">
            {pixPayload ? (
              <div className="pix-qr-placeholder" style={{ padding: 14 }}>
                <QRCodeSVG value={pixPayload} size={180} level="M" />
              </div>
            ) : (
              <div className="pix-qr-placeholder">
                <QrCode size={120} strokeWidth={1} />
              </div>
            )}
          </div>

          <div className="pix-amount">{formatPrice(total)}</div>

          <button className="btn btn-secondary btn-block" onClick={copyPixCode} style={{ marginTop: 16 }} disabled={!pixPayload}>
            {copied ? <CheckCircle2 size={16} className="text-neon" /> : <Copy size={16} />}
            {copied ? 'Código copiado!' : 'Copiar código Pix'}
          </button>

          {confirmError && (
            <div className="auth-error" style={{ marginTop: 12 }}>
              <AlertCircle size={15} /> {confirmError}
            </div>
          )}

          <button
            className="btn btn-primary btn-block btn-lg"
            onClick={handleConfirmPayment}
            style={{ marginTop: 12 }}
            disabled={confirmingPayment}
          >
            {confirmingPayment ? 'Registrando...' : 'Já paguei, ver meus pedidos'}
          </button>

          <div className="pix-manual-notice">
            <Clock size={14} />
            <span>
              Após o pagamento, a confirmação é feita manualmente pela nossa equipe em até algumas horas.
              Você pode acompanhar o status na área de pedidos.
            </span>
          </div>

          <p className="text-tertiary" style={{ fontSize: 12, textAlign: 'center', marginTop: 16 }}>
            Pedido protegido pela garantia LumoMarket. Em caso de problema, fale com o suporte pela área de pedidos.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="container page-section" style={{ paddingTop: 32 }}>
      <Link to="/carrinho" className="breadcrumb" style={{ marginBottom: 16 }}>
        <ChevronLeft size={14} /> Voltar ao carrinho
      </Link>
      <h1 className="explore-title" style={{ marginBottom: 28 }}>Finalizar compra</h1>

      {error && (
        <div className="auth-error" style={{ marginBottom: 20 }}>
          <AlertCircle size={15} /> {error}
        </div>
      )}

      <div className="checkout-layout">
        <div className="checkout-main">
          <div className="card checkout-section">
            <h3>Itens do pedido</h3>
            <div className="checkout-items">
              {cartItems.map((item) => (
                <div className="checkout-item" key={item.id}>
                  {item.imagem_url ? (
                    <img src={item.imagem_url} alt={item.titulo} />
                  ) : (
                    <div className="product-card-media-placeholder" style={{ width: 64, height: 48, borderRadius: 8, flexShrink: 0 }} />
                  )}
                  <div className="checkout-item-info">
                    <span className="cart-item-title" style={{ cursor: 'default' }}>
                      {item.titulo}{item.variant_nome ? ` — ${item.variant_nome}` : ''}
                    </span>
                    <span className="text-tertiary" style={{ fontSize: 12 }}>{item.stores?.nome_loja}</span>
                  </div>
                  <span className="cart-item-price">{formatPrice(item.preco)}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="card checkout-section">
            <h3>Forma de pagamento</h3>

            <button
              type="button"
              className={`checkout-payment-method checkout-payment-option ${paymentMethod === 'pix' ? 'active' : ''}`}
              onClick={() => setPaymentMethod('pix')}
            >
              <div className="checkout-payment-icon"><QrCode size={20} /></div>
              <div>
                <div style={{ fontWeight: 600, fontSize: 14.5 }}>Pix</div>
                <div className="text-tertiary" style={{ fontSize: 12.5 }}>Aprovação em poucos minutos</div>
              </div>
              {paymentMethod === 'pix' && (
                <span className="badge badge-verified" style={{ marginLeft: 'auto' }}>Selecionado</span>
              )}
            </button>

            <button
              type="button"
              className={`checkout-payment-method checkout-payment-option ${paymentMethod === 'cartao' ? 'active' : ''}`}
              onClick={() => setPaymentMethod('cartao')}
              style={{ marginTop: 10 }}
            >
              <div className="checkout-payment-icon"><CreditCard size={20} /></div>
              <div>
                <div style={{ fontWeight: 600, fontSize: 14.5 }}>
                  Cartão de crédito <span className="badge badge-warning" style={{ marginLeft: 6, fontSize: 10 }}>
                    <FlaskConical size={10} style={{ marginRight: 3, verticalAlign: -1 }} />Em teste
                  </span>
                </div>
                <div className="text-tertiary" style={{ fontSize: 12.5 }}>Ainda não disponível para compras reais</div>
              </div>
              {paymentMethod === 'cartao' && (
                <span className="badge badge-warning" style={{ marginLeft: 'auto' }}>Selecionado</span>
              )}
            </button>

            {paymentMethod === 'cartao' && (
              <div className="checkout-card-form-placeholder">
                <FlaskConical size={22} className="text-tertiary" />
                <p>
                  O pagamento por cartão está em fase de testes (ambiente sandbox) e ainda não processa
                  cobranças reais. Por enquanto, finalize sua compra com Pix.
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="cart-summary card">
          <h3>Resumo do pedido</h3>
          <div className="cart-summary-row">
            <span>Subtotal</span>
            <span>{formatPrice(cartTotal)}</span>
          </div>
          <div className="divider-glow" style={{ margin: '16px 0' }} />
          <div className="cart-summary-row cart-summary-total">
            <span>Total</span>
            <span>{formatPrice(total)}</span>
          </div>
          <button
            className="btn btn-primary btn-block btn-lg"
            style={{ marginTop: 18 }}
            onClick={handleFinish}
            disabled={creating || paymentMethod === 'cartao'}
          >
            {creating ? 'Gerando pagamento...' : paymentMethod === 'cartao' ? 'Cartão indisponível no momento' : 'Finalizar compra com Pix'}
          </button>
          <div className="cart-summary-trust">
            <ShieldCheck size={14} /> Seus dados estão protegidos
          </div>
        </div>
      </div>
    </div>
  )
}
