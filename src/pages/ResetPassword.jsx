import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Lock, Eye, EyeOff, AlertCircle, CheckCircle2 } from 'lucide-react'
import AuthLayout from '../layouts/AuthLayout.jsx'
import { useApp } from '../context/AppContext.jsx'

export default function ResetPassword() {
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const { updatePassword } = useApp()
  const navigate = useNavigate()

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (password !== confirmPassword) {
      setError('As senhas não coincidem.')
      return
    }

    setLoading(true)
    const { error } = await updatePassword(password)
    setLoading(false)

    if (error) {
      setError(error.message)
      return
    }
    setDone(true)
    setTimeout(() => navigate('/login'), 2500)
  }

  if (done) {
    return (
      <AuthLayout>
        <div className="auth-success">
          <CheckCircle2 size={36} className="text-neon" />
          <h1 className="auth-form-title" style={{ marginTop: 16 }}>Senha redefinida</h1>
          <p className="auth-form-subtitle">Sua senha foi alterada com sucesso. Redirecionando para o login...</p>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout>
      <h1 className="auth-form-title">Criar nova senha</h1>
      <p className="auth-form-subtitle">Escolha uma nova senha para sua conta LumoMarket.</p>

      {error && (
        <div className="auth-error">
          <AlertCircle size={15} /> {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="auth-form">
        <div>
          <label className="field-label" htmlFor="password">Nova senha</label>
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

        <div>
          <label className="field-label" htmlFor="confirmPassword">Confirmar nova senha</label>
          <div className="input-icon-wrap">
            <Lock size={16} className="input-icon" />
            <input
              id="confirmPassword"
              type={showPassword ? 'text' : 'password'}
              className="input"
              placeholder="Repita a senha"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              minLength={8}
              style={{ paddingLeft: 40 }}
            />
          </div>
        </div>

        <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={loading}>
          {loading ? 'Salvando...' : 'Salvar nova senha'}
        </button>
      </form>

      <p className="auth-form-footer">
        <Link to="/login" className="auth-form-link">Voltar para o login</Link>
      </p>
    </AuthLayout>
  )
}
