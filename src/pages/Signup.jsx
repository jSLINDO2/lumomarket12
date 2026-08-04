import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Mail, Lock, User, Eye, EyeOff, AlertCircle, MailCheck } from 'lucide-react'
import AuthLayout from '../layouts/AuthLayout.jsx'
import { useApp } from '../context/AppContext.jsx'
import { validateDisplayName } from '../lib/displayName.js'

function translateAuthError(error) {
  const message = error?.message || error?.error_description || error?.toString?.() || ''
  if (!message || message === '{}' || message === '[object Object]') {
    return 'Não foi possível criar a conta. Verifique sua conexão e tente novamente.'
  }
  if (message.includes('already registered') || message.includes('already exists')) {
    return 'Esse e-mail já está cadastrado. Tente entrar na sua conta.'
  }
  if (message.includes('Password should be at least')) return 'A senha precisa ter no mínimo 8 caracteres.'
  if (message.includes('Unable to validate email address')) return 'Esse e-mail não parece válido.'
  if (message.includes('Failed to fetch') || message.includes('NetworkError')) {
    return 'Não foi possível conectar ao servidor. Verifique sua internet e tente novamente.'
  }
  return message
}

export default function Signup() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [accepted, setAccepted] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [emailSent, setEmailSent] = useState(false)
  const { signUp } = useApp()

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    const nameError = validateDisplayName(name)
    if (nameError) {
      setError(nameError)
      return
    }

    setLoading(true)

    const { error } = await signUp({ nome: name, email, password })

    setLoading(false)
    if (error) {
      console.error('Erro de cadastro:', error)
      setError(translateAuthError(error))
      return
    }
    setEmailSent(true)
  }

  if (emailSent) {
    return (
      <AuthLayout>
        <div className="auth-success">
          <MailCheck size={36} className="text-neon" />
          <h1 className="auth-form-title" style={{ marginTop: 16 }}>Confirme seu e-mail</h1>
          <p className="auth-form-subtitle">
            Enviamos um link de confirmação para <strong>{email}</strong>. Abra o e-mail e clique no link para
            ativar sua conta — você só conseguirá entrar na LumoMarket depois de confirmar.
          </p>
          <Link to="/login" className="btn btn-secondary btn-block" style={{ marginTop: 8 }}>
            Voltar para o login
          </Link>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout>
      <h1 className="auth-form-title">Criar conta na LumoMarket</h1>
      <p className="auth-form-subtitle">Leva menos de um minuto para começar a comprar ou vender.</p>

      {error && (
        <div className="auth-error">
          <AlertCircle size={15} /> {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="auth-form">
        <div>
          <label className="field-label" htmlFor="name">Nome de usuário</label>
          <div className="input-icon-wrap">
            <User size={16} className="input-icon" />
            <input
              id="name"
              type="text"
              className="input"
              placeholder="Ex: MinhaLoja2026"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              maxLength={30}
              style={{ paddingLeft: 40 }}
            />
          </div>
          <p className="settings-hint" style={{ marginTop: 6 }}>
            Esse será o nome da sua loja e perfil na LumoMarket. Use apenas letras, números e espaços.
          </p>
        </div>

        <div>
          <label className="field-label" htmlFor="email">E-mail</label>
          <div className="input-icon-wrap">
            <Mail size={16} className="input-icon" />
            <input
              id="email"
              type="email"
              className="input"
              placeholder="seuemail@exemplo.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              style={{ paddingLeft: 40 }}
            />
          </div>
        </div>

        <div>
          <label className="field-label" htmlFor="password">Senha</label>
          <div className="input-icon-wrap">
            <Lock size={16} className="input-icon" />
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              className="input"
              placeholder="Mínimo 8 caracteres"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              style={{ paddingLeft: 40, paddingRight: 40 }}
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

        <label className="auth-checkbox">
          <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} required />
          Eu li e aceito os <Link to="#" className="auth-form-link">Termos de Uso</Link> e a <Link to="#" className="auth-form-link">Política de Privacidade</Link>
        </label>

        <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={loading}>
          {loading ? 'Criando conta...' : 'Criar minha conta'}
        </button>
      </form>

      <p className="auth-form-footer">
        Já tem uma conta? <Link to="/login" className="auth-form-link">Entrar</Link>
      </p>
    </AuthLayout>
  )
}
