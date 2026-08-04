import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Mail, Lock, Eye, EyeOff, AlertCircle } from 'lucide-react'
import AuthLayout from '../layouts/AuthLayout.jsx'
import { useApp } from '../context/AppContext.jsx'

function translateAuthError(error) {
  const message = error?.message || error?.error_description || error?.toString?.() || ''
  if (!message || message === '{}' || message === '[object Object]') {
    return 'Não foi possível entrar. Verifique sua conexão e tente novamente.'
  }
  if (message.includes('Invalid login credentials')) return 'E-mail ou senha incorretos.'
  if (message.includes('Email not confirmed')) return 'Confirme seu e-mail antes de entrar. Verifique sua caixa de entrada.'
  if (message.includes('Failed to fetch') || message.includes('NetworkError')) {
    return 'Não foi possível conectar ao servidor. Verifique sua internet e tente novamente.'
  }
  return message
}

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { signIn } = useApp()
  const navigate = useNavigate()

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)

    const { error } = await signIn({ email, password })

    setLoading(false)
    if (error) {
      console.error('Erro de login:', error)
      setError(translateAuthError(error))
      return
    }
    navigate('/')
  }

  return (
    <AuthLayout>
      <h1 className="auth-form-title">Entrar na LumoMarket</h1>
      <p className="auth-form-subtitle">Acesse sua conta para comprar, vender e acompanhar pedidos.</p>

      {error && (
        <div className="auth-error">
          <AlertCircle size={15} /> {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="auth-form">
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
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <label className="field-label" htmlFor="password">Senha</label>
            <Link to="/esqueci-senha" className="auth-form-link" style={{ fontSize: 12.5 }}>Esqueceu a senha?</Link>
          </div>
          <div className="input-icon-wrap">
            <Lock size={16} className="input-icon" />
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              className="input"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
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

        <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={loading}>
          {loading ? 'Entrando...' : 'Entrar'}
        </button>
      </form>

      <p className="auth-form-footer">
        Ainda não tem conta? <Link to="/cadastro" className="auth-form-link">Cadastre-se gratuitamente</Link>
      </p>
    </AuthLayout>
  )
}
