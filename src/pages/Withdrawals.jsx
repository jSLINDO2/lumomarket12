import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Search, ChevronDown, CheckCircle2, XCircle, Clock, Wallet } from 'lucide-react'
import { supabase } from '../lib/supabaseClient.js'
import { useApp } from '../context/AppContext.jsx'
import { requestWithdrawal } from '../hooks/useAccountSettings.js'

function formatPrice(value) {
  return Number(value || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

function formatDate(date) {
  return new Date(date).toLocaleString('pt-BR', {
    day: '2-digit', month: '2-digit', year: '2-digit',
    hour: '2-digit', minute: '2-digit'
  })
}

const STATUS_CONFIG = {
  pendente:   { label: 'Pendente',   icon: Clock,        color: '#f39c12', bg: '#2e1f0d' },
  processado: { label: 'Aprovado',   icon: CheckCircle2, color: '#2ecc71', bg: '#0d2e1a' },
  rejeitado:  { label: 'Cancelado',  icon: XCircle,      color: '#e74c3c', bg: '#2e0d0d' },
}

export default function Withdrawals() {
  const { session } = useApp()
  const [store, setStore] = useState(null)
  const [balance, setBalance] = useState(null)
  const [withdrawals, setWithdrawals] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [valor, setValor] = useState('')
  const [chavePix, setChavePix] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [filtroStatus, setFiltroStatus] = useState('todos')

  useEffect(() => { if (session?.user) load() }, [session])

  async function load() {
    setLoading(true)
    const { data: storeData } = await supabase
      .from('stores').select('*').eq('user_id', session.user.id).maybeSingle()
    if (!storeData) { setLoading(false); return }
    setStore(storeData)

    const [balanceRes, withdrawalsRes] = await Promise.all([
      supabase.from('store_balances').select('*').eq('store_id', storeData.id).maybeSingle(),
      supabase.from('withdrawal_requests').select('*').eq('store_id', storeData.id).order('created_at', { ascending: false }),
    ])
    setBalance(balanceRes.data)
    setWithdrawals(withdrawalsRes.data || [])
    setLoading(false)
  }

  async function handleSolicitar(e) {
    e.preventDefault()
    setError('')
    setSuccess('')
    const valorNum = Number(valor.replace(',', '.'))
    if (!valorNum || valorNum <= 0) { setError('Informe um valor válido.'); return }
    if (valorNum < 2) { setError('O valor mínimo de saque é R$ 2,00.'); return }
    if (!chavePix.trim()) { setError('Informe sua chave Pix.'); return }
    setSaving(true)
    const { error } = await requestWithdrawal({
      storeId: store.id,
      valor: valorNum,
      chavePix: chavePix.trim(),
    })
    setSaving(false)
    if (error) { setError(error.message || 'Não foi possível solicitar o saque.'); return }
    setSuccess('Saque solicitado com sucesso! Aguarde a aprovação.')
    setValor(''); setChavePix(''); setShowForm(false)
    load()
  }

  const saldoBloqueado = Number(balance?.saldo_bloqueado || 0)
  const saldoLiberar = Number(balance?.saldo_a_liberar || 0)
  const saldoDisponivel = Number(balance?.saldo_disponivel || 0)

  const filtered = filtroStatus === 'todos'
    ? withdrawals
    : withdrawals.filter(w => w.status === filtroStatus)

  if (loading) return <div className="container page-section"><p className="text-secondary">Carregando...</p></div>

  return (
    <div className="container page-section" style={{ paddingTop: 28, maxWidth: 900 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 6 }}>
        <Link to="/conta" className="chat-back-link" style={{ marginBottom: 0 }}>
          <ArrowLeft size={15} /> Conta
        </Link>
        <span className="text-tertiary">/</span>
        <span className="text-secondary" style={{ fontSize: 14 }}>Minhas retiradas</span>
      </div>

      <h1 style={{ fontSize: 26, fontWeight: 700, marginBottom: 4 }}>Minhas retiradas</h1>
      <p className="text-secondary" style={{ marginBottom: 24 }}>
        Acompanhe o andamento das suas retiradas e veja seu histórico.
      </p>

      {/* Cards de saldo */}
      <div className="withdrawals-cards">
        <div className="withdrawals-card">
          <div className="withdrawals-card-dot" style={{ background: '#f39c12' }} />
          <span className="withdrawals-card-label">A LIBERAR</span>
          <span className="withdrawals-card-value">{formatPrice(saldoLiberar)}</span>
          <span className="text-tertiary" style={{ fontSize: 12.5 }}>Aguardando liberação</span>
        </div>

        <div className="withdrawals-card blocked">
          <div className="withdrawals-card-dot" style={{ background: '#e74c3c' }} />
          <span className="withdrawals-card-label">BLOQUEADO</span>
          <span className="withdrawals-card-value" style={{ color: saldoBloqueado > 0 ? '#e74c3c' : undefined }}>
            {formatPrice(saldoBloqueado)}
          </span>
          <span className="text-tertiary" style={{ fontSize: 12.5 }}>Em mediação</span>
        </div>

        <div className="withdrawals-card available">
          <div className="withdrawals-card-dot" style={{ background: '#2ecc71' }} />
          <span className="withdrawals-card-label">DISPONÍVEL</span>
          <span className="withdrawals-card-value">{formatPrice(saldoDisponivel)}</span>
          <span className="text-tertiary" style={{ fontSize: 12.5 }}>Pronto para saque</span>
          <button
            className="btn btn-primary btn-sm"
            style={{ marginTop: 12, alignSelf: 'flex-start' }}
            onClick={() => setShowForm(true)}
            disabled={saldoDisponivel <= 0}
          >
            Sacar
          </button>
        </div>
      </div>

      {/* Formulário de saque */}
      {showForm && (
        <div className="card" style={{ padding: 20, marginBottom: 20 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Solicitar saque</h3>
          {error && <div className="auth-error" style={{ marginBottom: 12 }}>{error}</div>}
          <form onSubmit={handleSolicitar} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <label className="field-label">Valor (R$)</label>
              <input className="input" placeholder="Mínimo R$ 2,00" value={valor} onChange={e => setValor(e.target.value)} />
              <p className="settings-hint" style={{ marginTop: 4 }}>Valor mínimo para saque: R$ 2,00</p>
            </div>
            <div>
              <label className="field-label">Chave Pix</label>
              <input className="input" placeholder="CPF, e-mail, telefone ou chave aleatória" value={chavePix} onChange={e => setChavePix(e.target.value)} />
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Solicitando...' : 'Confirmar saque'}
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => { setShowForm(false); setError('') }}>
                Cancelar
              </button>
            </div>
          </form>
        </div>
      )}

      {success && (
        <div className="settings-success" style={{ marginBottom: 16 }}>
          <CheckCircle2 size={15} /> {success}
        </div>
      )}

      {/* Filtros */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
        {['todos', 'pendente', 'processado', 'rejeitado'].map(s => (
          <button
            key={s}
            className={`orders-filtro-btn ${filtroStatus === s ? 'active' : ''}`}
            style={filtroStatus === s ? { background: 'var(--blue-primary)', color: '#fff', borderColor: 'var(--blue-primary)' } : {}}
            onClick={() => setFiltroStatus(s)}
          >
            {s === 'todos' ? 'Todos' : STATUS_CONFIG[s]?.label}
          </button>
        ))}
      </div>

      {/* Lista de saques */}
      {filtered.length === 0 ? (
        <div className="empty-state" style={{ padding: '60px 20px' }}>
          <Wallet size={36} className="text-tertiary" style={{ marginBottom: 14 }} />
          <h3>Nenhum saque solicitado ainda</h3>
          <p>Quando você solicitar um saque, ele aparece aqui.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {filtered.map(w => {
            const cfg = STATUS_CONFIG[w.status] || STATUS_CONFIG.pendente
            const Icon = cfg.icon
            return (
              <div key={w.id} className="withdrawals-item" style={{ borderLeftColor: cfg.color }}>
                <div className="withdrawals-item-top">
                  <span className="withdrawals-item-id">#{w.id.slice(0, 6).toUpperCase()}</span>
                  <span className="withdrawals-item-badge" style={{ color: cfg.color, background: cfg.bg }}>
                    <Icon size={12} /> {cfg.label}
                  </span>
                </div>
                <div className="withdrawals-item-desc">
                  Retirada para chave Pix
                </div>
                <div className="withdrawals-item-details">
                  Para: <strong>{w.chave_pix}</strong> · Valor: <strong>{formatPrice(w.valor)}</strong>
                </div>
                <div className="withdrawals-item-date text-tertiary">
                  Solicitado em {formatDate(w.created_at)}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
