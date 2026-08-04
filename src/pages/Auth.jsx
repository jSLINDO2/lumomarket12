import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { Mail, Lock, User, Eye, EyeOff, AlertCircle, MailCheck } from 'lucide-react'
import Logo from '../components/ui/Logo.jsx'
import { useApp } from '../context/AppContext.jsx'
import { validateDisplayName } from '../lib/displayName.js'

function translateAuthError(error) {
  const message = error?.message || error?.error_description || error?.toString?.() || ''
  if (!message || message === '{}' || message === '[object Object]') {
    return 'Não foi possível concluir. Verifique sua conexão e tente novamente.'
  }
  if (message.includes('Invalid login credentials')) return 'E-mail ou senha incorretos.'
  if (message.includes('Email not confirmed')) return 'Confirme seu e-mail antes de entrar. Verifique sua caixa de entrada.'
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

export default function Auth() {
  const location = useLocation()
  const [tab, setTab] = useState(location.pathname === '/cadastro' ? 'signup' : 'login')

  return (
    <div className="auth-bg-page">
      <div className="auth-bg-overlay" />
      <div className="auth-card-wrap">
        <Link to="/" className="auth-card-logo">
          <Logo size={32} />
        </Link>

        <div className="auth-card">
          <div className="auth-tabs">
            <button className={`auth-tab-btn ${tab === 'login' ? 'active' : ''}`} onClick={() => setTab('login')}>
              Entrar
            </button>
            <button className={`auth-tab-btn ${tab === 'signup' ? 'active' : ''}`} onClick={() => setTab('signup')}>
              Cadastrar
            </button>
          </div>

          <div className="auth-card-body">
            {tab === 'login' ? <LoginForm /> : <SignupForm />}
          </div>
        </div>
      </div>
    </div>
  )
}

function LoginForm() {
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
      setError(translateAuthError(error))
      return
    }
    navigate('/')
  }

  return (
    <>
      <h1 className="auth-form-title">Acesse sua conta</h1>
      <p className="auth-form-subtitle">Entre para comprar, vender e acompanhar seus pedidos.</p>

      {error && <div className="auth-error"><AlertCircle size={15} /> {error}</div>}

      <form onSubmit={handleSubmit} className="auth-form">
        <div>
          <label className="field-label" htmlFor="login-email">E-mail</label>
          <div className="input-icon-wrap">
            <Mail size={16} className="input-icon" />
            <input
              id="login-email" type="email" className="input"
              placeholder="seuemail@exemplo.com"
              value={email} onChange={(e) => setEmail(e.target.value)}
              required style={{ paddingLeft: 40 }}
            />
          </div>
        </div>

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <label className="field-label" htmlFor="login-password">Senha</label>
            <Link to="/esqueci-senha" className="auth-form-link" style={{ fontSize: 12.5 }}>Esqueceu a senha?</Link>
          </div>
          <div className="input-icon-wrap">
            <Lock size={16} className="input-icon" />
            <input
              id="login-password" type={showPassword ? 'text' : 'password'} className="input"
              placeholder="••••••••"
              value={password} onChange={(e) => setPassword(e.target.value)}
              required style={{ paddingLeft: 40, paddingRight: 40 }}
            />
            <button type="button" className="input-icon-toggle" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}>
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={loading}>
          {loading ? 'Entrando...' : 'Entrar'}
        </button>
      </form>

      <SocialButtons />
    </>
  )
}

function SignupForm() {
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
      setError(translateAuthError(error))
      return
    }
    setEmailSent(true)
  }

  if (emailSent) {
    return (
      <div className="auth-success">
        <MailCheck size={36} className="text-neon" />
        <h1 className="auth-form-title" style={{ marginTop: 16 }}>Confirme seu e-mail</h1>
        <p className="auth-form-subtitle">
          Enviamos um link de confirmação para <strong>{email}</strong>. Abra o e-mail e clique no link para
          ativar sua conta.
        </p>
      </div>
    )
  }

  return (
    <>
      <h1 className="auth-form-title">Criar conta</h1>
      <p className="auth-form-subtitle">Leva menos de um minuto para começar a comprar ou vender.</p>

      {error && <div className="auth-error"><AlertCircle size={15} /> {error}</div>}

      <form onSubmit={handleSubmit} className="auth-form">
        <div>
          <label className="field-label" htmlFor="signup-name">Nome de usuário</label>
          <div className="input-icon-wrap">
            <User size={16} className="input-icon" />
            <input
              id="signup-name" type="text" className="input"
              placeholder="Ex: MinhaLoja2026"
              value={name} onChange={(e) => setName(e.target.value)}
              required maxLength={30} style={{ paddingLeft: 40 }}
            />
          </div>
        </div>

        <div>
          <label className="field-label" htmlFor="signup-email">E-mail</label>
          <div className="input-icon-wrap">
            <Mail size={16} className="input-icon" />
            <input
              id="signup-email" type="email" className="input"
              placeholder="seuemail@exemplo.com"
              value={email} onChange={(e) => setEmail(e.target.value)}
              required style={{ paddingLeft: 40 }}
            />
          </div>
        </div>

        <div>
          <label className="field-label" htmlFor="signup-password">Senha</label>
          <div className="input-icon-wrap">
            <Lock size={16} className="input-icon" />
            <input
              id="signup-password" type={showPassword ? 'text' : 'password'} className="input"
              placeholder="Mínimo 8 caracteres"
              value={password} onChange={(e) => setPassword(e.target.value)}
              required minLength={8} style={{ paddingLeft: 40, paddingRight: 40 }}
            />
            <button type="button" className="input-icon-toggle" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}>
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

      <SocialButtons />
    </>
  )
}

/**
 * Botões de login social. Google já funciona de verdade (Supabase OAuth).
 * Discord segue desabilitado/informativo até configurar OAuth no console
 * do Discord e no Supabase.
 */
function SocialButtons() {
  const { signInWithGoogle } = useApp()
  const [googleError, setGoogleError] = useState('')
  const [googleLoading, setGoogleLoading] = useState(false)

  async function handleGoogle() {
    setGoogleError('')
    setGoogleLoading(true)
    const { error } = await signInWithGoogle()
    if (error) {
      setGoogleLoading(false)
      setGoogleError(translateAuthError(error))
    }
    // sem erro: o navegador é redirecionado pro Google, não sobra nada pra fazer aqui
  }

  return (
    <>
      <div className="auth-divider"><span>ou continue com</span></div>
      {googleError && <div className="auth-error"><AlertCircle size={15} /> {googleError}</div>}
      <div className="auth-social-row">
        <button type="button" className="btn btn-secondary btn-block" onClick={handleGoogle} disabled={googleLoading}>
          <svg width="16" height="16" viewBox="0 0 24 24"><path fill="currentColor" d="M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z" /></svg>
          {googleLoading ? 'Redirecionando...' : 'Google'}
        </button>
        <button type="button" className="btn btn-secondary btn-block" disabled title="Em breve">
          <svg width="16" height="16" viewBox="0 0 24 24"><path fill="currentColor" d="M20.317 4.37a19.79 19.79 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.076.076 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03z" /></svg>
          Discord
        </button>
      </div>
    </>
  )
}
