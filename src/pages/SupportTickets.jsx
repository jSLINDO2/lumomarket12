import { useState } from 'react'
import { Link } from 'react-router-dom'
import { LifeBuoy, Send, Clock, CheckCircle2, XCircle, ChevronLeft, AlertCircle } from 'lucide-react'
import { useApp } from '../context/AppContext.jsx'
import { useMyTickets, createSupportTicket } from '../hooks/useNotifications.js'

const CATEGORIA_LABELS = {
  pagamento: 'Pagamento',
  conta: 'Conta',
  produto: 'Produto',
  outro: 'Outro',
}

const STATUS_META = {
  aberto: { label: 'Aberto', icon: Clock, className: 'badge-warning' },
  respondido: { label: 'Respondido', icon: CheckCircle2, className: 'badge-verified' },
  fechado: { label: 'Fechado', icon: XCircle, className: 'badge-neutral' },
}

export default function SupportTickets() {
  const { session } = useApp()
  const { tickets, loading, reload } = useMyTickets()
  const [showForm, setShowForm] = useState(false)

  return (
    <div className="container page-section">
      <Link to="/" className="chat-back-link">
        <ChevronLeft size={15} /> Voltar
      </Link>

      <div className="dashboard-header">
        <div>
          <h1><LifeBuoy size={20} style={{ marginRight: 8, verticalAlign: -3 }} />Central de suporte</h1>
          <p className="text-secondary">Abra um ticket e nossa equipe responde por aqui.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(true)}>
          Abrir novo ticket
        </button>
      </div>

      {loading ? (
        <p className="text-secondary">Carregando...</p>
      ) : tickets.length === 0 ? (
        <div className="empty-state" style={{ padding: '50px 20px' }}>
          <LifeBuoy size={28} className="text-tertiary" style={{ marginBottom: 10 }} />
          <h3 style={{ fontSize: 15 }}>Nenhum ticket aberto</h3>
          <p style={{ fontSize: 13 }}>Precisa de ajuda? Abra um ticket e a equipe da LumoMarket vai te responder.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {tickets.map((t) => {
            const meta = STATUS_META[t.status]
            const Icon = meta.icon
            return (
              <div className="card" key={t.id} style={{ padding: 18 }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, marginBottom: 8 }}>
                  <div>
                    <span className="badge badge-neutral" style={{ marginRight: 8 }}>{CATEGORIA_LABELS[t.categoria]}</span>
                    <strong style={{ fontSize: 14 }}>{t.assunto}</strong>
                  </div>
                  <span className={`badge ${meta.className}`}>
                    <Icon size={12} style={{ marginRight: 4, verticalAlign: -2 }} />
                    {meta.label}
                  </span>
                </div>
                <p className="text-secondary" style={{ fontSize: 13.5, marginBottom: t.resposta_admin ? 12 : 0 }}>
                  {t.descricao}
                </p>
                {t.resposta_admin && (
                  <div className="settings-success" style={{ alignItems: 'flex-start' }}>
                    <CheckCircle2 size={15} style={{ marginTop: 2 }} />
                    <div>
                      <strong style={{ display: 'block', marginBottom: 2, fontSize: 12.5 }}>Resposta da equipe:</strong>
                      <span style={{ fontSize: 13 }}>{t.resposta_admin}</span>
                    </div>
                  </div>
                )}
                <p className="text-tertiary" style={{ fontSize: 11.5, marginTop: 10 }}>
                  Aberto em {new Date(t.created_at).toLocaleDateString('pt-BR')}
                </p>
              </div>
            )
          })}
        </div>
      )}

      {showForm && (
        <NewTicketModal userId={session.user.id} onClose={() => setShowForm(false)} onCreated={reload} />
      )}
    </div>
  )
}

function NewTicketModal({ userId, onClose, onCreated }) {
  const [categoria, setCategoria] = useState('pagamento')
  const [assunto, setAssunto] = useState('')
  const [descricao, setDescricao] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (assunto.trim().length < 3 || descricao.trim().length < 10) {
      setError('Preencha o assunto e descreva o problema com mais detalhes.')
      return
    }
    setSaving(true)
    const { error } = await createSupportTicket({ userId, categoria, assunto: assunto.trim(), descricao: descricao.trim() })
    setSaving(false)
    if (error) {
      setError('Não foi possível enviar o ticket. Tente novamente.')
      return
    }
    onCreated()
    onClose()
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <h2 style={{ fontSize: 18, marginBottom: 4 }}>Abrir ticket de suporte</h2>
        <p className="text-secondary" style={{ fontSize: 13, marginBottom: 20 }}>
          Descreva seu problema e nossa equipe responde o quanto antes.
        </p>

        {error && <div className="auth-error"><AlertCircle size={15} /> {error}</div>}

        <form className="auth-form" onSubmit={handleSubmit}>
          <div>
            <label className="field-label">Categoria</label>
            <select className="select" value={categoria} onChange={(e) => setCategoria(e.target.value)}>
              <option value="pagamento">Pagamento</option>
              <option value="conta">Conta</option>
              <option value="produto">Produto</option>
              <option value="outro">Outro</option>
            </select>
          </div>
          <div>
            <label className="field-label">Assunto</label>
            <input
              className="input" required
              placeholder="Resuma o problema em poucas palavras"
              value={assunto} onChange={(e) => setAssunto(e.target.value)}
            />
          </div>
          <div>
            <label className="field-label">Descrição</label>
            <textarea
              className="input" rows={5} required
              placeholder="Explique com detalhes o que aconteceu"
              value={descricao} onChange={(e) => setDescricao(e.target.value)}
            />
          </div>
          <div className="modal-actions">
            <button type="button" className="btn btn-secondary btn-block" onClick={onClose}>Cancelar</button>
            <button type="submit" className="btn btn-primary btn-block" disabled={saving}>
              <Send size={14} /> {saving ? 'Enviando...' : 'Enviar ticket'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
