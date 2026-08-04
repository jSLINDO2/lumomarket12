import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Settings, Megaphone, Ticket, ShoppingBag, MessageCircle, Eye, CheckCheck, ArrowDownUp } from 'lucide-react'
import { useNotifications } from '../hooks/useNotifications.js'

function timeAgo(date) {
  const diff = Math.floor((Date.now() - new Date(date)) / 1000)
  if (diff < 60) return 'agora mesmo'
  if (diff < 3600) return `há ${Math.floor(diff / 60)} minuto${Math.floor(diff / 60) > 1 ? 's' : ''}`
  if (diff < 86400) return `há ${Math.floor(diff / 3600)} hora${Math.floor(diff / 3600) > 1 ? 's' : ''}`
  return `há ${Math.floor(diff / 86400)} dia${Math.floor(diff / 86400) > 1 ? 's' : ''}`
}

const ABAS = [
  { id: 'todos', label: 'Todos', icon: null },
  { id: 'venda', label: 'Anúncios', icon: Megaphone },
  { id: 'ticket', label: 'Tickets', icon: Ticket },
  { id: 'compra', label: 'Vendas', icon: ShoppingBag },
  { id: 'pergunta', label: 'Chats', icon: MessageCircle },
]

const TIPO_ICON = {
  venda: ShoppingBag,
  compra: ShoppingBag,
  pergunta: Megaphone,
  ticket: Ticket,
}

const TIPO_BG = {
  venda: '#1a2a3a',
  compra: '#1a3a1a',
  pergunta: '#2a1a3a',
  ticket: '#3a2a1a',
}

export default function Notifications() {
  const { notifications, unreadCount, markAsRead, markAllAsRead, loading } = useNotifications()
  const [aba, setAba] = useState('todos')
  const [mostrarApenas, setMostrarApenas] = useState('todos') // 'todos' | 'nao_lidas'

  const filtradas = notifications.filter(n => {
    if (aba !== 'todos' && n.tipo !== aba) return false
    if (mostrarApenas === 'nao_lidas' && n.lida) return false
    return true
  })

  return (
    <div className="container page-section" style={{ paddingTop: 28, maxWidth: 1000 }}>
      {/* Cabeçalho */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 700, marginBottom: 4 }}>Central de notificações</h1>
          <p className="text-secondary" style={{ fontSize: 14 }}>Veja e gerencie as notificações da sua conta.</p>
        </div>
        <Link to="/conta/configuracoes" className="btn btn-secondary btn-sm">
          <Settings size={14} /> Configurações
        </Link>
      </div>

      {/* Abas */}
      <div className="notif-abas">
        {ABAS.map(a => {
          const Icon = a.icon
          return (
            <button
              key={a.id}
              className={`notif-aba ${aba === a.id ? 'active' : ''}`}
              onClick={() => setAba(a.id)}
            >
              {Icon && <Icon size={14} />} {a.label}
            </button>
          )
        })}
      </div>

      <div className="notif-toolbar">
        {/* Mostrar */}
        <div className="notif-mostrar">
          <button
            className={`notif-mostrar-btn ${mostrarApenas === 'todos' ? 'active' : ''}`}
            onClick={() => setMostrarApenas('todos')}
          >
            Mostrar
          </button>
          <button
            className={`notif-mostrar-btn ${mostrarApenas === 'nao_lidas' ? 'active' : ''}`}
            onClick={() => setMostrarApenas('nao_lidas')}
          >
            Não lidas {unreadCount > 0 && <span className="notif-count">{unreadCount}</span>}
          </button>
        </div>

        {/* Marcar todas */}
        {unreadCount > 0 && (
          <button className="notif-markall" onClick={markAllAsRead}>
            <Eye size={14} /> Marcar todos como lido
          </button>
        )}
      </div>

      {/* Lista */}
      {loading ? (
        <p className="text-secondary" style={{ marginTop: 40 }}>Carregando notificações...</p>
      ) : filtradas.length === 0 ? (
        <div className="empty-state" style={{ padding: '60px 20px' }}>
          <CheckCheck size={36} className="text-tertiary" style={{ marginBottom: 14 }} />
          <h3>Nenhuma notificação aqui</h3>
          <p>Quando houver novidades, elas aparecem aqui.</p>
        </div>
      ) : (
        <div className="notif-list">
          {filtradas.map(n => {
            const Icon = TIPO_ICON[n.tipo] || ShoppingBag
            const bg = TIPO_BG[n.tipo] || '#1a1a2e'
            return (
              <div
                key={n.id}
                className={`notif-item ${!n.lida ? 'unread' : ''}`}
                onClick={() => markAsRead(n.id)}
              >
                {/* Checkbox */}
                <div className="notif-checkbox" onClick={e => e.stopPropagation()}>
                  <input type="checkbox" onChange={() => markAsRead(n.id)} />
                </div>

                {/* Ícone */}
                <div className="notif-icon" style={{ background: bg }}>
                  <Icon size={16} />
                  {!n.lida && <span className="notif-dot" />}
                </div>

                {/* Conteúdo */}
                <div className="notif-content">
                  <div className="notif-titulo">
                    {n.titulo}
                    {n.link && (
                      <Link
                        to={n.link}
                        className="notif-link"
                        onClick={e => { e.stopPropagation(); markAsRead(n.id) }}
                      >
                        #{n.link.split('/').pop()?.slice(0, 7).toUpperCase()}
                      </Link>
                    )}
                  </div>

                  {/* Badge de status de entrega */}
                  {n.status_entrega && (
                    <span className={`notif-badge-entrega ${n.status_entrega === 'entregue' ? 'entregue' : 'aguardando'}`}>
                      {n.status_entrega === 'entregue' ? 'Entregue' : 'Aguardando entrega'}
                    </span>
                  )}

                  {n.mensagem && (
                    <p className="notif-mensagem">{n.mensagem}</p>
                  )}
                </div>

                {/* Tempo */}
                <span className="notif-tempo">{timeAgo(n.created_at)}</span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
