import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CheckCircle2, AlertCircle, Loader2 } from 'lucide-react'
import AuthLayout from '../layouts/AuthLayout.jsx'
import { useApp } from '../context/AppContext.jsx'

export default function ConfirmEmail() {
  const { session, isEmailConfirmed, authLoading, reloadProfile } = useApp()
  const [status, setStatus] = useState('checking') // checking | confirmed | pending
  const navigate = useNavigate()

  useEffect(() => {
    if (authLoading) return

    if (!session) {
      setStatus('pending')
      return
    }

    reloadProfile()
    setStatus(isEmailConfirmed ? 'confirmed' : 'pending')
  }, [authLoading, session, isEmailConfirmed])

  useEffect(() => {
    if (status === 'confirmed') {
      const timer = setTimeout(() => navigate('/'), 2000)
      return () => clearTimeout(timer)
    }
  }, [status, navigate])

  return (
    <AuthLayout>
      <div className="auth-success">
        {status === 'checking' && (
          <>
            <Loader2 size={36} className="text-neon spin" />
            <h1 className="auth-form-title" style={{ marginTop: 16 }}>Confirmando seu e-mail...</h1>
            <p className="auth-form-subtitle">Aguarde só um instante.</p>
          </>
        )}
        {status === 'confirmed' && (
          <>
            <CheckCircle2 size={36} className="text-neon" />
            <h1 className="auth-form-title" style={{ marginTop: 16 }}>E-mail confirmado!</h1>
            <p className="auth-form-subtitle">Sua conta está ativa. Redirecionando para a página inicial...</p>
          </>
        )}
        {status === 'pending' && (
          <>
            <AlertCircle size={36} className="text-neon" />
            <h1 className="auth-form-title" style={{ marginTop: 16 }}>Confirmação pendente</h1>
            <p className="auth-form-subtitle">
              Não encontramos uma confirmação válida. Verifique se você clicou no link mais recente enviado por e-mail,
              ou entre na sua conta para reenviar a confirmação.
            </p>
            <Link to="/login" className="btn btn-secondary btn-block" style={{ marginTop: 8 }}>
              Ir para o login
            </Link>
          </>
        )}
      </div>
    </AuthLayout>
  )
}
