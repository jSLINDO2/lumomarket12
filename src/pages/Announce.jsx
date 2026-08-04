import { Link } from 'react-router-dom'
import { Megaphone, ShieldCheck, Zap, TrendingUp, ArrowRight } from 'lucide-react'
import { useApp } from '../context/AppContext.jsx'

export default function Announce() {
  const { isLoggedIn } = useApp()

  return (
    <div className="container page-section announce-page">
      <div className="announce-header">
        <span className="eyebrow" style={{ marginBottom: 14, display: 'inline-flex' }}>
          <Megaphone size={13} /> Para vendedores
        </span>
        <h1>Anuncie suas contas digitais na LumoMarket</h1>
        <p>Venda contas digitais com segurança, suporte e pagamento garantido.</p>
      </div>

      <div className="announce-perks">
        <div className="announce-perk">
          <ShieldCheck size={22} />
          <div className="announce-perk-title">Pagamento garantido</div>
          <div className="announce-perk-desc">Receba com segurança após a confirmação da entrega</div>
        </div>
        <div className="announce-perk">
          <Zap size={22} />
          <div className="announce-perk-title">Entrega automática</div>
          <div className="announce-perk-desc">Configure entrega instantânea e venda 24 horas por dia</div>
        </div>
        <div className="announce-perk">
          <TrendingUp size={22} />
          <div className="announce-perk-title">Alcance real</div>
          <div className="announce-perk-desc">Apareça para compradores filtrando por categoria, país e tipo de conta</div>
        </div>
      </div>

      <div className="card" style={{ padding: 32, textAlign: 'center' }}>
        {isLoggedIn ? (
          <>
            <h3 style={{ fontSize: 18, marginBottom: 10 }}>Pronto para cadastrar seu primeiro anúncio?</h3>
            <p className="text-secondary" style={{ fontSize: 14, marginBottom: 24 }}>
              Acesse seu painel de vendedor para cadastrar produtos, gerenciar estoque e acompanhar vendas.
            </p>
            <Link to="/vendedor" className="btn btn-primary btn-lg">
              Ir para o painel do vendedor <ArrowRight size={16} />
            </Link>
          </>
        ) : (
          <>
            <h3 style={{ fontSize: 18, marginBottom: 10 }}>Crie sua conta para começar a vender</h3>
            <p className="text-secondary" style={{ fontSize: 14, marginBottom: 24 }}>
              Você precisa de uma conta LumoMarket para anunciar. Leva menos de um minuto para começar.
            </p>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
              <Link to="/cadastro" className="btn btn-primary btn-lg">Criar conta gratuita</Link>
              <Link to="/login" className="btn btn-secondary btn-lg">Já tenho conta</Link>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
