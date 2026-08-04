import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Mail, AlertCircle, MailCheck, ChevronLeft } from 'lucide-react'
import AuthLayout from '../layouts/AuthLayout.jsx'
import { useApp } from '../context/AppContext.jsx'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const { resetPassword } = useApp()

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)

    const { error } = await resetPassword(email)

    setLoading(false)
    if (error) {
      setError(error.message)
      return
    }
    setSent(true)
  }

  if (sent) {
    return (
      <AuthLayout>
        <div className="auth-success">
          <MailCheck size={36} className="text-neon" />
          <h1 className="auth-form-title" style={{ marginTop: 16 }}>Verifique seu e-mail</h1>
          <p className="auth-form-subtitle">
            Se houver uma conta cadastrada com <strong>{email}</strong>, enviamos um link para você redefinir a senha.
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
      <Link to="/login" className="breadcrumb" style={{ marginBottom: 20 }}>
        <ChevronLeft size={14} /> Voltar para o login
      </Link>
      <h1 className="auth-form-title">Esqueceu sua senha?</h1>
      <p className="auth-form-subtitle">Digite seu e-mail e enviaremos um link para você criar uma nova senha.</p>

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

        <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={loading}>
          {loading ? 'Enviando...' : 'Enviar link de recuperação'}
        </button>
      </form>
    </AuthLayout>
  )
}
