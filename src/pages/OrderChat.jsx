import { useState, useRef, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Send, ShieldAlert, ArrowLeft, ShieldCheck, Clock, X } from 'lucide-react'
import { useApp } from '../context/AppContext.jsx'
import { useOrderChat, sendOrderMessage, openMediation, cancelMediation } from '../hooks/useOrderChat.js'
import Avatar from '../components/ui/Avatar.jsx'
import { verificarConteudo, mensagemConteudoInapropriado } from '../lib/contentFilter.js'

function formatPrice(value) {
  return Number(value || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

export default function OrderChat() {
  const { orderId } = useParams()
  const { session } = useApp()
  const { order, messages, mediation, loading, reload } = useOrderChat(orderId)
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [showMediationForm, setShowMediationForm] = useState(false)
  const [cancelingMediation, setCancelingMediation] = useState(false)
  const scrollRef = useRef(null)

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages.length])

  if (loading) {
    return <div className="container page-section"><p className="text-secondary">Carregando conversa...</p></div>
  }

  if (!order) {
    return (
      <div className="container page-section">
        <div className="empty-state" style={{ padding: '60px 20px' }}>
          <h3>Pedido não encontrado</h3>
          <p>Você não tem acesso a esta conversa, ou o pedido não existe.</p>
        </div>
      </div>
    )
  }

  const userId = session?.user?.id
  const isBuyer = order.buyer_id === userId
  const pagamentoConfirmado = order.status_pagamento === 'pago'

  async function handleSend(e) {
    e.preventDefault()
    if (!text.trim()) return

    const check = verificarConteudo(text.trim())
    if (!check.ok) {
      window.alert(mensagemConteudoInapropriado())
      return
    }

    setSending(true)
    const { error } = await sendOrderMessage({ orderId, senderId: userId, conteudo: text.trim() })
    setSending(false)
    if (!error) setText('')
  }

  async function handleCancelMediation() {
    const confirmado = window.confirm('Cancelar esta mediação? O pedido volta ao fluxo normal.')
    if (!confirmado) return
    setCancelingMediation(true)
    const { error } = await cancelMediation(mediation.id)
    setCancelingMediation(false)
    if (error) {
      window.alert('Não foi possível cancelar a mediação: ' + error.message)
      return
    }
    reload()
  }

  return (
    <div className="container page-section" style={{ paddingTop: 28, maxWidth: 720 }}>
      <Link to="/conta/pedidos" className="chat-back-link">
        <ArrowLeft size={15} /> Voltar aos pedidos
      </Link>

      <div className="chat-header">
        <div>
          <h1 style={{ fontSize: 18, marginBottom: 2 }}>{order.products?.titulo || 'Pedido'}</h1>
          <p className="text-tertiary" style={{ fontSize: 12.5 }}>
            Pedido #{order.id.slice(0, 8)} · {formatPrice(order.valor_total)}
          </p>
        </div>
        {mediation?.status === 'aberta' && (
          <span className="badge badge-danger"><ShieldAlert size={12} style={{ marginRight: 4 }} /> Em mediação</span>
        )}
        {mediation?.status === 'resolvida' && (
          <span className="badge badge-verified"><ShieldCheck size={12} style={{ marginRight: 4 }} /> Mediação resolvida</span>
        )}
        {mediation?.status === 'cancelada' && (
          <span className="badge badge-neutral">Mediação cancelada</span>
        )}
      </div>

      <div className="chat-participants">
        <div className="chat-participant">
          <Avatar src={order.buyer?.avatar_url} alt={order.buyer?.nome} size={24} />
          <span>{order.buyer?.nome || 'Comprador'}</span>
          <span className="text-tertiary" style={{ fontSize: 11 }}>Comprador</span>
        </div>
        <div className="chat-participant">
          <Avatar src={order.seller?.avatar_url} alt={order.seller?.nome} size={24} />
          <span>{order.seller?.nome || 'Vendedor'}</span>
          <span className="text-tertiary" style={{ fontSize: 11 }}>Vendedor</span>
        </div>
      </div>

      {mediation?.status === 'aberta' && (
        <div className="auth-error" style={{ alignItems: 'flex-start', marginBottom: 16 }}>
          <Clock size={15} style={{ marginTop: 2 }} />
          <span>
            Uma mediação foi aberta para este pedido. O valor da venda foi bloqueado e a equipe da LumoMarket
            vai analisar a conversa para dar um veredito.
          </span>
        </div>
      )}

      {mediation?.status === 'resolvida' && (
        <div className="settings-success" style={{ alignItems: 'flex-start' }}>
          <ShieldCheck size={15} style={{ marginTop: 2 }} />
          <span>
            {mediation.veredito === 'reembolso_comprador'
              ? 'A mediação foi resolvida a favor do comprador. O valor foi reembolsado.'
              : 'A mediação foi resolvida a favor do vendedor. O valor foi liberado.'}
          </span>
        </div>
      )}

      <div className="chat-box" ref={scrollRef}>
        {!pagamentoConfirmado ? (
          <div className="empty-state" style={{ padding: '40px 20px' }}>
            <Clock size={32} className="text-tertiary" style={{ marginBottom: 12 }} />
            <h3 style={{ fontSize: 15 }}>Chat disponível após o pagamento</h3>
            <p style={{ fontSize: 13 }}>A conversa com o vendedor será liberada assim que o pagamento for confirmado.</p>
          </div>
        ) : messages.length === 0 ? (
          <div className="empty-state" style={{ padding: '40px 20px' }}>
            <p style={{ fontSize: 13 }}>Nenhuma mensagem ainda. Diga olá para começar a conversa.</p>
          </div>
        ) : (
          messages.map((m) => (
            <ChatBubble
              key={m.id}
              message={m}
              isMine={m.sender_id === userId}
              sender={m.sender_id === order.buyer_id ? order.buyer : order.seller}
            />
          ))
        )}
      </div>

      <form className="chat-input-row" onSubmit={handleSend}>
        <input
          className="input"
          placeholder={pagamentoConfirmado ? 'Escreva uma mensagem...' : 'Chat bloqueado até o pagamento ser confirmado'}
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={!pagamentoConfirmado || mediation?.status === 'resolvida'}
        />
        <button type="submit" className="btn btn-primary" disabled={sending || !text.trim() || !pagamentoConfirmado || mediation?.status === 'resolvida'}>
          <Send size={15} />
        </button>
      </form>

      {(isBuyer || order.seller_id === userId) && pagamentoConfirmado && !mediation && (
        <button className="btn btn-ghost btn-sm" style={{ marginTop: 14 }} onClick={() => setShowMediationForm(true)}>
          <ShieldAlert size={14} /> Abrir mediação
        </button>
      )}

      {mediation?.status === 'aberta' && mediation.aberto_por === userId && (
        <button className="btn btn-ghost btn-sm" style={{ marginTop: 14 }} onClick={handleCancelMediation} disabled={cancelingMediation}>
          <X size={14} /> {cancelingMediation ? 'Cancelando...' : 'Cancelar mediação (resolvemos no chat)'}
        </button>
      )}

      {showMediationForm && (
        <MediationModal
          orderId={orderId}
          userId={userId}
          onClose={() => setShowMediationForm(false)}
          onOpened={reload}
        />
      )}
    </div>
  )
}

function ChatBubble({ message, isMine, sender }) {
  const time = new Date(message.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  return (
    <div className={`chat-bubble-row ${isMine ? 'mine' : ''}`}>
      {!isMine && <Avatar src={sender?.avatar_url} alt={sender?.nome} size={22} />}
      <div className={`chat-bubble ${isMine ? 'mine' : ''}`}>
        <p>{message.conteudo}</p>
        <span className="chat-bubble-time">{time}</span>
      </div>
    </div>
  )
}

function MediationModal({ orderId, userId, onClose, onOpened }) {
  const [motivo, setMotivo] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (motivo.trim().length < 10) {
      setError('Explique o que aconteceu com mais detalhes (mínimo 10 caracteres).')
      return
    }
    setSaving(true)
    const { error } = await openMediation({ orderId, userId, motivo: motivo.trim() })
    setSaving(false)
    if (error) {
      setError('Não foi possível abrir a mediação. Tente novamente.')
      return
    }
    onOpened()
    onClose()
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <h2 style={{ fontSize: 18, marginBottom: 4 }}>Abrir mediação</h2>
        <p className="text-secondary" style={{ fontSize: 13, marginBottom: 20 }}>
          A equipe da LumoMarket vai analisar a conversa deste pedido e decidir entre reembolsar você ou liberar
          o valor para o vendedor. O saldo deste pedido fica bloqueado até a decisão.
        </p>

        {error && <div className="auth-error">{error}</div>}

        <form className="auth-form" onSubmit={handleSubmit}>
          <div>
            <label className="field-label">O que aconteceu?</label>
            <textarea
              className="input" rows={4} required
              placeholder="Descreva o problema com a conta, entrega ou atendimento do vendedor"
              value={motivo} onChange={(e) => setMotivo(e.target.value)}
            />
          </div>
          <div className="modal-actions">
            <button type="button" className="btn btn-secondary btn-block" onClick={onClose}>Cancelar</button>
            <button type="submit" className="btn btn-primary btn-block" disabled={saving}>
              {saving ? 'Enviando...' : 'Confirmar abertura'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
