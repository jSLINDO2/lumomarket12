import { Link } from 'react-router-dom'
import { ShieldCheck, Zap, Star } from 'lucide-react'
import Logo from '../components/ui/Logo.jsx'

export default function AuthLayout({ children }) {
  return (
    <div className="auth-layout">
      <div className="auth-panel">
        <div className="auth-panel-content">
          <Link to="/">
            <Logo size={32} />
          </Link>
          <h2 className="auth-panel-title">
            Compre e venda contas digitais com total segurança.
          </h2>
          <ul className="auth-panel-list">
            <li><ShieldCheck size={17} /> Vendedores verificados com histórico público</li>
            <li><Zap size={17} /> Entrega automática para a maioria dos produtos</li>
            <li><Star size={17} /> Avaliação real de compradores anteriores</li>
          </ul>
        </div>
        <div className="auth-panel-glow" />
      </div>
      <div className="auth-form-side">
        <div className="auth-form-box">{children}</div>
      </div>
    </div>
  )
}
