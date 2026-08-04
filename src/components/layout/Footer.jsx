import { Link, useLocation } from 'react-router-dom'
import Logo from '../ui/Logo.jsx'
import { ShieldCheck, Lock, Zap, Users, MessageCircle } from 'lucide-react'

export default function Footer() {
  const location = useLocation()
  const isDashboard = location.pathname.startsWith('/vendedor') || location.pathname.startsWith('/admin')
  if (isDashboard) return null

  return (
    <footer className="site-footer">
      <div className="container">

        {/* Selos de confiança */}
        <div className="footer-trust-bar">
          <div className="footer-trust-item">
            <ShieldCheck size={20} style={{ color: 'var(--success)' }} />
            <div>
              <span className="footer-trust-title">Compra Protegida</span>
              <span className="footer-trust-sub">Mediação garantida em toda compra</span>
            </div>
          </div>
          <div className="footer-trust-item">
            <Zap size={20} style={{ color: '#f59e0b' }} />
            <div>
              <span className="footer-trust-title">Entrega Rápida</span>
              <span className="footer-trust-sub">Automática ou em minutos</span>
            </div>
          </div>
          <div className="footer-trust-item">
            <Lock size={20} style={{ color: 'var(--blue-primary)' }} />
            <div>
              <span className="footer-trust-title">Pagamento Seguro</span>
              <span className="footer-trust-sub">Via Pix com criptografia</span>
            </div>
          </div>
          <div className="footer-trust-item">
            <Users size={20} style={{ color: 'var(--blue-primary)' }} />
            <div>
              <span className="footer-trust-title">Vendedores Verificados</span>
              <span className="footer-trust-sub">Identidade confirmada</span>
            </div>
          </div>
          <div className="footer-trust-item">
            <MessageCircle size={20} style={{ color: '#34d399' }} />
            <div>
              <span className="footer-trust-title">Suporte Dedicado</span>
              <span className="footer-trust-sub">Equipe pronta para ajudar</span>
            </div>
          </div>
        </div>

        <div className="divider-glow" style={{ margin: '32px 0' }} />

        {/* Grid principal */}
        <div className="site-footer-grid">

          {/* SOBRE */}
          <div className="site-footer-brand">
            <Logo size={28} />
            <p className="text-secondary" style={{ marginTop: 14, maxWidth: 280, fontSize: 13.5, lineHeight: 1.7 }}>
              Somos a solução para o mercado digital, disponibilizando uma plataforma moderna que permite que o comprador receba pelo produto / serviço desejado, e que o vendedor receba para sua venda. Tudo isso com praticidade e segurança.
            </p>
            <div className="footer-lgpd-badge" style={{ marginTop: 14 }}>
              <Lock size={12} />
              <span>Protegido pela LGPD · Lei nº 13.709/2018</span>
            </div>
          </div>

          {/* ACESSO RÁPIDO */}
          <div>
            <h4 className="site-footer-heading">Acesso Rápido</h4>
            <ul className="site-footer-links">
              <li><Link to="/anunciar">Anunciar</Link></li>
              <li><Link to="/blog">Blog</Link></li>
              <li><Link to="/faq">Perguntas frequentes</Link></li>
              <li><Link to="/explorar">Categorias</Link></li>
              <li><Link to="/conta/suporte">Central de Ajuda</Link></li>
            </ul>
          </div>

          {/* COMO FUNCIONA */}
          <div>
            <h4 className="site-footer-heading">Como Funciona</h4>
            <ul className="site-footer-links">
              <li><Link to="/faq">Como funciona</Link></li>
              <li><Link to="/faq">Vantagens</Link></li>
              <li><Link to="/faq">Tarifas e prazos</Link></li>
              <li><Link to="/faq">Formas de pagamento</Link></li>
              <li><Link to="/conta/configuracoes">Verificador de contas</Link></li>
            </ul>
          </div>

          {/* INSTITUCIONAL */}
          <div>
            <h4 className="site-footer-heading">Institucional</h4>
            <ul className="site-footer-links">
              <li><Link to="/termos">Termos de uso</Link></li>
              <li><Link to="/faq">Programa de recompensa</Link></li>
              <li><Link to="/privacidade">Política de privacidade</Link></li>
              <li><Link to="/privacidade">Política de reembolso</Link></li>
              <li><Link to="/conta/suporte">Trabalhe conosco</Link></li>
            </ul>
          </div>

        </div>

        <div className="divider-glow" style={{ margin: '32px 0 24px' }} />

        <div className="site-footer-bottom">
          <span className="text-tertiary" style={{ fontSize: 13 }}>
            © 2026 LumoMarket. Todos os direitos reservados. Marketplace 100% brasileiro.
          </span>
          <div style={{ display: 'flex', gap: 16 }}>
            <Link to="/termos" className="text-tertiary" style={{ fontSize: 12.5 }}>Termos de Uso</Link>
            <Link to="/privacidade" className="text-tertiary" style={{ fontSize: 12.5 }}>Privacidade</Link>
            <Link to="/faq" className="text-tertiary" style={{ fontSize: 12.5 }}>FAQ</Link>
          </div>
        </div>

      </div>
    </footer>
  )
}
