import { useState, useEffect } from 'react'
import {
  User, Lock, Bell, ShieldCheck, Upload, AlertCircle, CheckCircle2,
  Clock, XCircle, Eye, EyeOff,
} from 'lucide-react'
import DashboardLayout from '../layouts/DashboardLayout.jsx'
import Avatar from '../components/ui/Avatar.jsx'
import { useApp } from '../context/AppContext.jsx'
import { useVerification, submitVerification, updateProfile, uploadProfileAvatar } from '../hooks/useAccountSettings.js'
import { validateDisplayName } from '../lib/displayName.js'
import {
  LayoutDashboard, Package, ShoppingBag, Wallet,
} from 'lucide-react'

const NAV_ITEMS = [
  { to: '/vendedor', label: 'Visão geral', icon: LayoutDashboard },
  { to: '/vendedor/produtos', label: 'Meus produtos', icon: Package },
  { to: '/vendedor/vendas', label: 'Vendas', icon: ShoppingBag },
  { to: '/vendedor/saldo', label: 'Saldo', icon: Wallet },
]

const TABS = [
  { id: 'perfil', label: 'Perfil', icon: User },
  { id: 'seguranca', label: 'Segurança', icon: Lock },
  { id: 'notificacoes', label: 'Notificações', icon: Bell },
  { id: 'verificacao', label: 'Verificação', icon: ShieldCheck },
]

export default function Settings() {
  const [tab, setTab] = useState('perfil')

  return (
    <DashboardLayout title="Configurações" navItems={NAV_ITEMS}>
      <div className="dashboard-header">
        <div>
          <h1>Configurações</h1>
          <p className="text-secondary">Gerencie suas preferências e informações de conta.</p>
        </div>
      </div>

      <div className="dashboard-tabs">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            className={`dashboard-tab-btn ${tab === id ? 'active' : ''}`}
            onClick={() => setTab(id)}
          >
            <Icon size={14} style={{ marginRight: 6, verticalAlign: -2 }} />
            {label}
          </button>
        ))}
      </div>

      {tab === 'perfil' && <ProfileTab />}
      {tab === 'seguranca' && <SecurityTab />}
      {tab === 'notificacoes' && <NotificationsTab />}
      {tab === 'verificacao' && <VerificationTab />}
    </DashboardLayout>
  )
}

// ============================================================
// ABA: PERFIL
// ============================================================
function ProfileTab() {
  const { profile, session, reloadProfile } = useApp()
  const [nome, setNome] = useState(profile?.nome || '')
  const [telefone, setTelefone] = useState(profile?.telefone || '')
  const [saving, setSaving] = useState(false)
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const [feedback, setFeedback] = useState(null)

  useEffect(() => {
    setNome(profile?.nome || '')
    setTelefone(profile?.telefone || '')
  }, [profile])

  async function handleAvatarSelect(e) {
    const file = e.target.files?.[0]
    if (!file) return
    setFeedback(null)
    setUploadingAvatar(true)
    const { error } = await uploadProfileAvatar(session.user.id, file)
    setUploadingAvatar(false)
    if (error) {
      setFeedback({ type: 'error', text: 'Não foi possível enviar a foto: ' + error.message })
      return
    }
    reloadProfile()
    setFeedback({ type: 'success', text: 'Foto de perfil atualizada.' })
  }

  async function handleSave(e) {
    e.preventDefault()
    setFeedback(null)

    const nameError = validateDisplayName(nome)
    if (nameError) {
      setFeedback({ type: 'error', text: nameError })
      return
    }

    setSaving(true)
    const { error } = await updateProfile(session.user.id, { nome, telefone })
    setSaving(false)
    if (error) {
      setFeedback({ type: 'error', text: 'Não foi possível salvar. Tente novamente.' })
      return
    }
    reloadProfile()
    setFeedback({ type: 'success', text: 'Perfil atualizado.' })
  }

  return (
    <div className="settings-card">
      <h2 className="settings-card-title">Informações do perfil</h2>

      <div className="settings-avatar-row">
        <label className="settings-avatar-upload">
          <Avatar src={profile?.avatar_url} alt={profile?.nome} size={64} />
          <span className="settings-avatar-upload-overlay">
            {uploadingAvatar ? '...' : <Upload size={16} />}
          </span>
          <input
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            onChange={handleAvatarSelect}
            disabled={uploadingAvatar}
          />
        </label>
        <div>
          <p className="settings-hint" style={{ marginTop: 0 }}>
            Clique na foto para enviar uma nova. JPG, PNG ou WEBP, até 10MB.
          </p>
        </div>
      </div>

      {feedback && (
        <div className={feedback.type === 'error' ? 'auth-error' : 'settings-success'}>
          {feedback.type === 'error' ? <AlertCircle size={15} /> : <CheckCircle2 size={15} />}
          {feedback.text}
        </div>
      )}

      <form className="auth-form" onSubmit={handleSave} style={{ maxWidth: 440 }}>
        <div>
          <label className="field-label">Nome completo</label>
          <input className="input" value={nome} onChange={(e) => setNome(e.target.value)} required maxLength={30} />
        </div>

        <div>
          <label className="field-label">E-mail</label>
          <input className="input" value={profile?.email || ''} disabled />
          <p className="settings-hint">Para alterar o e-mail, entre em contato com o suporte.</p>
        </div>

        <div>
          <label className="field-label">Telefone</label>
          <input
            className="input"
            placeholder="(00) 00000-0000"
            value={telefone}
            onChange={(e) => setTelefone(e.target.value)}
          />
        </div>

        <button type="submit" className="btn btn-primary" disabled={saving} style={{ alignSelf: 'flex-start' }}>
          {saving ? 'Salvando...' : 'Salvar alterações'}
        </button>
      </form>
    </div>
  )
}

// ============================================================
// ABA: SEGURANÇA
// ============================================================
function SecurityTab() {
  const { updatePassword } = useApp()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState(null)

  async function handleSubmit(e) {
    e.preventDefault()
    setFeedback(null)
    if (password.length < 8) {
      setFeedback({ type: 'error', text: 'A senha precisa ter no mínimo 8 caracteres.' })
      return
    }
    if (password !== confirm) {
      setFeedback({ type: 'error', text: 'As senhas não coincidem.' })
      return
    }
    setSaving(true)
    const { error } = await updatePassword(password)
    setSaving(false)
    if (error) {
      setFeedback({ type: 'error', text: 'Não foi possível atualizar a senha. Tente novamente.' })
      return
    }
    setPassword('')
    setConfirm('')
    setFeedback({ type: 'success', text: 'Senha atualizada com sucesso.' })
  }

  return (
    <div className="settings-card">
      <h2 className="settings-card-title">Alterar senha</h2>

      {feedback && (
        <div className={feedback.type === 'error' ? 'auth-error' : 'settings-success'}>
          {feedback.type === 'error' ? <AlertCircle size={15} /> : <CheckCircle2 size={15} />}
          {feedback.text}
        </div>
      )}

      <form className="auth-form" onSubmit={handleSubmit} style={{ maxWidth: 440 }}>
        <div>
          <label className="field-label">Nova senha</label>
          <div className="input-icon-wrap">
            <input
              type={showPassword ? 'text' : 'password'}
              className="input"
              placeholder="Mínimo 8 caracteres"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={{ paddingRight: 40 }}
              required
              minLength={8}
            />
            <button
              type="button"
              className="input-icon-toggle"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <div>
          <label className="field-label">Confirmar nova senha</label>
          <input
            type={showPassword ? 'text' : 'password'}
            className="input"
            placeholder="Repita a nova senha"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
            minLength={8}
          />
        </div>

        <button type="submit" className="btn btn-primary" disabled={saving} style={{ alignSelf: 'flex-start' }}>
          {saving ? 'Salvando...' : 'Definir senha'}
        </button>
      </form>
    </div>
  )
}

// ============================================================
// ABA: NOTIFICAÇÕES
// ============================================================
const NOTIFICATION_OPTIONS = [
  { key: 'mensagens', label: 'Mensagens e perguntas', sub: 'Quando alguém responde ou faz uma pergunta pública no seu produto' },
  { key: 'pedidos', label: 'Atualizações de pedidos', sub: 'Status de pagamento e entrega das suas compras e vendas' },
  { key: 'saldo', label: 'Saldo e saques', sub: 'Quando um valor é liberado ou um saque é processado' },
  { key: 'marketing', label: 'Novidades e promoções', sub: 'Comunicados gerais da LumoMarket' },
]

function NotificationsTab() {
  // Preferências mantidas em memória nesta versão inicial — ainda não há
  // tabela própria no banco. Persistir de verdade é um próximo passo.
  const [prefs, setPrefs] = useState({ mensagens: true, pedidos: true, saldo: true, marketing: false })

  function toggle(key) {
    setPrefs((p) => ({ ...p, [key]: !p[key] }))
  }

  return (
    <div className="settings-card">
      <h2 className="settings-card-title">Preferências de notificação por e-mail</h2>
      <p className="settings-hint" style={{ marginBottom: 18 }}>
        Escolha quais avisos você quer receber por e-mail. Notificações importantes de segurança da conta são sempre enviadas.
      </p>

      <div className="settings-toggle-list">
        {NOTIFICATION_OPTIONS.map(({ key, label, sub }) => (
          <div className="settings-toggle-row" key={key}>
            <div>
              <div className="settings-toggle-label">{label}</div>
              <div className="settings-toggle-sub">{sub}</div>
            </div>
            <button
              role="switch"
              aria-checked={prefs[key]}
              className={`settings-switch ${prefs[key] ? 'on' : ''}`}
              onClick={() => toggle(key)}
            >
              <span className="settings-switch-knob" />
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}

// ============================================================
// ABA: VERIFICAÇÃO
// ============================================================
const STATUS_META = {
  pendente: { label: 'Em análise', icon: Clock, className: 'badge-warning' },
  aprovado: { label: 'Aprovado', icon: CheckCircle2, className: 'badge-verified' },
  rejeitado: { label: 'Rejeitado', icon: XCircle, className: 'badge-danger' },
}

function VerificationTab() {
  const { session } = useApp()
  const { verification, loading, reload } = useVerification()

  if (loading) {
    return <div className="settings-card"><p className="text-secondary">Carregando...</p></div>
  }

  // Aprovado: mostra os dados em modo leitura, igual ao "Dados de Verificação" de referência.
  if (verification?.status === 'aprovado') {
    return (
      <div className="settings-card">
        <div className="settings-status-header">
          <h2 className="settings-card-title" style={{ marginBottom: 0 }}>Verificação de identidade</h2>
          <StatusBadge status="aprovado" />
        </div>
        <p className="settings-hint" style={{ marginBottom: 20 }}>
          Sua identidade foi verificada. Você já pode solicitar saques. Para atualizar esses dados, entre em contato com o suporte.
        </p>
        <ReadOnlyVerificationFields data={verification} />
      </div>
    )
  }

  // Pendente: aguardando aprovação do admin, formulário bloqueado.
  if (verification?.status === 'pendente') {
    return (
      <div className="settings-card">
        <div className="settings-status-header">
          <h2 className="settings-card-title" style={{ marginBottom: 0 }}>Verificação de identidade</h2>
          <StatusBadge status="pendente" />
        </div>
        <p className="settings-hint" style={{ marginBottom: 20 }}>
          Recebemos seus documentos e eles estão em análise. Isso costuma levar até 1 dia útil.
          Você pode continuar comprando e vendendo normalmente — apenas o saque fica bloqueado até a aprovação.
        </p>
        <ReadOnlyVerificationFields data={verification} />
      </div>
    )
  }

  // Sem pedido, ou rejeitado: mostra (e permite preencher) o formulário.
  return (
    <div className="settings-card">
      <div className="settings-status-header">
        <h2 className="settings-card-title" style={{ marginBottom: 0 }}>Verificação de identidade</h2>
        {verification?.status === 'rejeitado' && <StatusBadge status="rejeitado" />}
      </div>

      <p className="settings-hint" style={{ marginBottom: 16 }}>
        Você pode comprar e vender livremente sem verificar sua identidade. A verificação é exigida apenas
        para <strong>sacar o saldo</strong> das suas vendas.
      </p>

      {verification?.status === 'rejeitado' && (
        <div className="auth-error" style={{ marginBottom: 16 }}>
          <AlertCircle size={15} />
          {verification.observacao_admin || 'Seus documentos foram rejeitados. Revise os dados e envie novamente.'}
        </div>
      )}

      <VerificationForm
        userId={session.user.id}
        existing={verification}
        onSubmitted={reload}
      />
    </div>
  )
}

function StatusBadge({ status }) {
  const meta = STATUS_META[status]
  if (!meta) return null
  const Icon = meta.icon
  return (
    <span className={`badge ${meta.className}`}>
      <Icon size={12} style={{ marginRight: 4, verticalAlign: -2 }} />
      {meta.label}
    </span>
  )
}

function ReadOnlyVerificationFields({ data }) {
  return (
    <div className="settings-readonly-grid">
      <ReadOnlyField label="Nome completo" value={data.nome_completo} />
      <ReadOnlyField label="CPF" value={data.cpf} />
      <ReadOnlyField label="Tipo de documento" value={data.tipo_documento} />
      <ReadOnlyField label="Endereço" value={data.endereco} />
      <ReadOnlyField label="Cidade" value={data.cidade} />
      <ReadOnlyField label="Estado" value={data.estado} />
      <ReadOnlyField label="CEP" value={data.cep} />
    </div>
  )
}

function ReadOnlyField({ label, value }) {
  return (
    <div>
      <label className="field-label">{label}</label>
      <input className="input" value={value || '—'} disabled />
    </div>
  )
}

function VerificationForm({ userId, existing, onSubmitted }) {
  const [form, setForm] = useState({
    nome_completo: existing?.nome_completo || '',
    cpf: existing?.cpf || '',
    tipo_documento: existing?.tipo_documento || 'RG',
    endereco: existing?.endereco || '',
    cidade: existing?.cidade || '',
    estado: existing?.estado || '',
    cep: existing?.cep || '',
  })
  const [file, setFile] = useState(null)
  const [selfieFile, setSelfieFile] = useState(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  function setField(key, value) {
    setForm((f) => ({ ...f, [key]: value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (!file && !existing) {
      setError('Envie uma foto ou PDF do documento.')
      return
    }
    if (!selfieFile && !existing?.selfie_documento_url) {
      setError('Envie uma foto sua segurando o documento.')
      return
    }

    setSaving(true)
    const { error } = await submitVerification({
      userId,
      form,
      file,
      selfieFile,
      existingId: existing?.id,
    })
    setSaving(false)

    if (error) {
      setError(error.message || 'Não foi possível enviar a verificação. Tente novamente.')
      return
    }
    onSubmitted()
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit} style={{ maxWidth: 520 }}>
      {error && <div className="auth-error"><AlertCircle size={15} /> {error}</div>}

      <div className="settings-section-label">Dados pessoais</div>
      <div className="modal-grid-2">
        <div>
          <label className="field-label">Nome completo</label>
          <input
            className="input" required
            value={form.nome_completo}
            onChange={(e) => setField('nome_completo', e.target.value)}
          />
        </div>
        <div>
          <label className="field-label">CPF</label>
          <input
            className="input" required placeholder="000.000.000-00"
            value={form.cpf}
            onChange={(e) => setField('cpf', e.target.value)}
          />
        </div>
      </div>

      <div>
        <label className="field-label">Tipo de documento</label>
        <select
          className="select"
          value={form.tipo_documento}
          onChange={(e) => setField('tipo_documento', e.target.value)}
        >
          <option value="RG">RG</option>
          <option value="CNH">CNH</option>
          <option value="Passaporte">Passaporte</option>
        </select>
      </div>

      <div>
        <label className="field-label">Foto ou PDF do documento (frente e verso, se aplicável)</label>
        <label className="settings-file-drop">
          <Upload size={18} className="text-tertiary" />
          <span>{file ? file.name : existing ? 'Reenviar novo arquivo (opcional)' : 'Clique para selecionar um arquivo'}</span>
          <input
            type="file"
            accept="image/*,.pdf"
            style={{ display: 'none' }}
            onChange={(e) => setFile(e.target.files?.[0] || null)}
          />
        </label>
      </div>

      <div>
        <label className="field-label">Foto sua segurando o documento</label>
        <p className="settings-hint" style={{ marginTop: 0, marginBottom: 8 }}>
          Tire uma selfie segurando o mesmo documento ao lado do rosto, com o texto legível. Isso confirma que o documento é realmente seu.
        </p>
        <label className="settings-file-drop">
          <Upload size={18} className="text-tertiary" />
          <span>{selfieFile ? selfieFile.name : existing?.selfie_documento_url ? 'Reenviar nova foto (opcional)' : 'Clique para selecionar uma foto'}</span>
          <input
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            onChange={(e) => setSelfieFile(e.target.files?.[0] || null)}
          />
        </label>
      </div>

      <div className="settings-section-label">Endereço</div>
      <div>
        <label className="field-label">Endereço</label>
        <input
          className="input" required
          value={form.endereco}
          onChange={(e) => setField('endereco', e.target.value)}
        />
      </div>
      <div className="modal-grid-2">
        <div>
          <label className="field-label">Cidade</label>
          <input
            className="input" required
            value={form.cidade}
            onChange={(e) => setField('cidade', e.target.value)}
          />
        </div>
        <div>
          <label className="field-label">Estado</label>
          <input
            className="input" required
            value={form.estado}
            onChange={(e) => setField('estado', e.target.value)}
          />
        </div>
      </div>
      <div>
        <label className="field-label">CEP</label>
        <input
          className="input" required placeholder="00000-000"
          value={form.cep}
          onChange={(e) => setField('cep', e.target.value)}
        />
      </div>

      <button type="submit" className="btn btn-primary" disabled={saving} style={{ alignSelf: 'flex-start' }}>
        {saving ? 'Enviando...' : existing ? 'Reenviar verificação' : 'Enviar para verificação'}
      </button>
    </form>
  )
}
