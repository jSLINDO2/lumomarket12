import { FileText } from 'lucide-react'

export default function Terms() {
  return (
    <div className="container page-section" style={{ maxWidth: 780, paddingTop: 40, paddingBottom: 60 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
        <FileText size={28} style={{ color: 'var(--blue-primary)' }} />
        <h1 style={{ fontSize: 26, fontWeight: 800 }}>Termos de Uso</h1>
      </div>
      <p className="text-secondary" style={{ marginBottom: 32, fontSize: 13.5 }}>Última atualização: julho de 2026</p>

      {[
        {
          titulo: '1. Aceitação dos termos',
          texto: 'Ao acessar ou usar a plataforma LumoMarket, você concorda com estes Termos de Uso. Se você não concordar com qualquer parte destes termos, não poderá usar nossos serviços. A LumoMarket reserva-se o direito de modificar estes termos a qualquer momento, com aviso prévio aos usuários cadastrados.'
        },
        {
          titulo: '2. Sobre a plataforma',
          texto: 'A LumoMarket é um marketplace brasileiro que conecta compradores e vendedores de contas digitais, incluindo contas de redes sociais, jogos e serviços digitais. Atuamos como intermediários e não somos responsáveis diretamente pelo conteúdo dos anúncios, mas garantimos um ambiente seguro para as transações.'
        },
        {
          titulo: '3. Cadastro e responsabilidades do usuário',
          texto: 'Para usar a plataforma, você deve ter 18 anos ou mais (ou 16 anos com autorização dos pais/responsáveis). Você é responsável por manter a confidencialidade da sua senha e por todas as atividades realizadas na sua conta. Informações falsas no cadastro podem resultar em suspensão imediata.'
        },
        {
          titulo: '4. Regras para vendedores',
          texto: 'Vendedores devem garantir que possuem o direito de vender os produtos anunciados. É proibido anunciar contas obtidas de forma ilegal, fraudulenta ou que violem os termos de serviço das plataformas originais. Anúncios com informações falsas, enganosas ou conteúdo inapropriado serão removidos sem aviso prévio.'
        },
        {
          titulo: '5. Proteção ao comprador',
          texto: 'A LumoMarket oferece um sistema de mediação para disputas entre compradores e vendedores. Caso o produto recebido não corresponda ao anunciado, o comprador tem até 48 horas após a entrega para abrir uma mediação. A LumoMarket analisará cada caso individualmente e poderá realizar o reembolso quando comprovada a irregularidade.'
        },
        {
          titulo: '6. Taxas e pagamentos',
          texto: 'A plataforma cobra uma taxa sobre cada venda realizada, conforme o plano do vendedor. Pagamentos são realizados exclusivamente via Pix. O saldo do vendedor fica retido por um período de segurança antes de ser liberado para saque, garantindo proteção ao comprador.'
        },
        {
          titulo: '7. Conteúdo proibido',
          texto: 'É estritamente proibido: conteúdo adulto ou impróprio, atividades ilegais, fraudes, golpes, spam, linguagem ofensiva, discriminatória ou que incite ódio. A violação dessas regras resultará em banimento permanente e, quando aplicável, notificação às autoridades competentes.'
        },
        {
          titulo: '8. Limitação de responsabilidade',
          texto: 'A LumoMarket não se responsabiliza por perdas decorrentes de uso não autorizado da conta do usuário, falhas de terceiros (incluindo as plataformas das contas vendidas) ou eventos fora do nosso controle. Nossa responsabilidade está limitada ao valor da transação em questão.'
        },
        {
          titulo: '9. Contato',
          texto: 'Para dúvidas, reclamações ou sugestões relacionadas a estes termos, entre em contato através da Central de Suporte da plataforma.'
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
