import { Lock } from 'lucide-react'

export default function Privacy() {
  return (
    <div className="container page-section" style={{ maxWidth: 780, paddingTop: 40, paddingBottom: 60 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
        <Lock size={28} style={{ color: 'var(--blue-primary)' }} />
        <h1 style={{ fontSize: 26, fontWeight: 800 }}>Política de Privacidade</h1>
      </div>
      <p className="text-secondary" style={{ marginBottom: 32, fontSize: 13.5 }}>
        Última atualização: julho de 2026 · Em conformidade com a LGPD (Lei nº 13.709/2018)
      </p>

      {[
        {
          titulo: '1. Dados coletados',
          texto: 'Coletamos os seguintes dados ao usar a LumoMarket: nome, e-mail e senha para autenticação; dados de verificação de identidade (documento e foto) para vendedores que solicitam saque; histórico de transações; mensagens do chat de pedidos; e dados de navegação (logs de acesso, IP).'
        },
        {
          titulo: '2. Como usamos seus dados',
          texto: 'Seus dados são usados exclusivamente para: operar a plataforma e processar transações; verificar identidades e prevenir fraudes; enviar notificações relacionadas à sua conta e pedidos; cumprir obrigações legais. Não vendemos nem compartilhamos seus dados com terceiros para fins publicitários.'
        },
        {
          titulo: '3. Compartilhamento de dados',
          texto: 'Compartilhamos dados apenas quando necessário: com o vendedor/comprador envolvido na transação (nome e informações necessárias para a entrega); com autoridades competentes quando exigido por lei; com prestadores de serviço essenciais (ex: processamento de pagamentos), sempre sob acordos de confidencialidade.'
        },
        {
          titulo: '4. Segurança dos dados',
          texto: 'Utilizamos criptografia em trânsito (HTTPS/TLS), armazenamento seguro com Row Level Security (RLS) no banco de dados, e controles de acesso rigorosos. Senhas nunca são armazenadas em texto puro. Realizamos auditorias de segurança regulares na plataforma.'
        },
        {
          titulo: '5. Seus direitos (LGPD)',
          texto: 'Conforme a Lei Geral de Proteção de Dados, você tem direito a: confirmar a existência de tratamento dos seus dados; acessar seus dados; corrigir dados incompletos ou desatualizados; solicitar a exclusão dos seus dados; revogar o consentimento a qualquer momento. Para exercer esses direitos, acesse as Configurações da sua conta ou entre em contato com nosso suporte.'
        },
        {
          titulo: '6. Cookies',
          texto: 'Usamos apenas cookies essenciais para manter sua sessão ativa e lembrar suas preferências de tema. Não usamos cookies de rastreamento publicitário.'
        },
        {
          titulo: '7. Retenção de dados',
          texto: 'Dados de transações são mantidos por 5 anos conforme exigência fiscal brasileira. Dados da conta são excluídos em até 30 dias após a solicitação de exclusão, exceto quando há obrigação legal de retenção.'
        },
        {
          titulo: '8. Contato do encarregado (DPO)',
          texto: 'Para questões relacionadas à privacidade e proteção de dados, entre em contato através da Central de Suporte da plataforma.'
        },
      ].map(s => (
        <div key={s.titulo} style={{ marginBottom: 28 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>{s.titulo}</h2>
          <p style={{ fontSize: 14.5, lineHeight: 1.7, color: 'var(--text-secondary)' }}>{s.texto}</p>
        </div>
      ))}
    </div>
  )
}
