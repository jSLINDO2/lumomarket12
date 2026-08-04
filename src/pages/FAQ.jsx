import { useState } from 'react'
import { HelpCircle, ChevronDown } from 'lucide-react'

const PERGUNTAS = [
  {
    categoria: 'Compras',
    items: [
      { p: 'Como faço para comprar?', r: 'Encontre o produto desejado, clique em "Comprar", efetue o pagamento via Pix e aguarde a confirmação. Após o pagamento ser confirmado, você receberá os dados de acesso automaticamente (entrega automática) ou pelo chat do pedido (entrega manual).' },
      { p: 'O pagamento é seguro?', r: 'Sim. Todo pagamento é processado via Pix e o valor fica retido na plataforma até a entrega ser confirmada. Se houver algum problema, você pode abrir uma mediação e nossa equipe analisará o caso.' },
      { p: 'O que acontece se o produto não for entregue?', r: 'Você tem até 48 horas após a confirmação do pagamento para reportar um problema. Ao abrir uma mediação, nossa equipe analisa o caso e pode realizar o reembolso integral se comprovada a irregularidade.' },
      { p: 'Posso confiar nos vendedores?', r: 'Todos os vendedores com o selo de verificado passaram por um processo de verificação de identidade. Além disso, as avaliações dos compradores anteriores ficam visíveis no perfil de cada vendedor para que você possa tomar uma decisão informada.' },
      { p: 'Em quanto tempo recebo o produto?', r: 'Produtos com entrega automática são entregues imediatamente após a confirmação do pagamento. Produtos com entrega manual dependem do tempo de resposta do vendedor, que geralmente responde em minutos.' },
    ]
  },
  {
    categoria: 'Vendas',
    items: [
      { p: 'Como começo a vender?', r: 'Crie uma conta, acesse o painel de vendas, configure sua loja e cadastre seu primeiro produto. Após aprovação da nossa equipe, seu produto ficará visível para os compradores.' },
      { p: 'Quando recebo o dinheiro das vendas?', r: 'O saldo fica retido por um período de segurança após a venda (geralmente 7 dias), para proteger o comprador. Após esse período, o valor fica disponível para saque via Pix.' },
      { p: 'Qual é a taxa cobrada?', r: 'A taxa varia conforme o plano do vendedor. Consulte a página de planos para ver as taxas atuais. Quanto maior o volume de vendas, menor a taxa.' },
      { p: 'Preciso verificar minha identidade para vender?', r: 'A verificação de identidade não é obrigatória para anunciar, mas é necessária para solicitar saques. Além disso, vendedores verificados transmitem mais confiança e tendem a vender mais.' },
    ]
  },
  {
    categoria: 'Segurança',
    items: [
      { p: 'Como a LumoMarket protege minha conta?', r: 'Usamos criptografia em todas as comunicações (HTTPS), senhas armazenadas com hash seguro, e Row Level Security no banco de dados — o que significa que cada usuário só acessa seus próprios dados, mesmo tecnicamente.' },
      { p: 'O que fazer se suspeitar de golpe?', r: 'Entre em contato imediatamente com nossa Central de Suporte. Nunca faça pagamentos fora da plataforma ou compartilhe dados de acesso com vendedores. Transações feitas fora da LumoMarket não têm proteção.' },
      { p: 'Meus dados financeiros ficam armazenados?', r: 'Não armazenamos dados de cartão de crédito. Pagamentos são feitos via Pix, e apenas a chave Pix informada para saque fica armazenada de forma segura.' },
    ]
  },
]

function Accordion({ pergunta, resposta }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="faq-item" onClick={() => setOpen(v => !v)}>
      <div className="faq-question">
        <span>{pergunta}</span>
        <ChevronDown size={16} style={{ flexShrink: 0, transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
      </div>
      {open && <div className="faq-answer">{resposta}</div>}
    </div>
  )
}

export default function FAQ() {
  return (
    <div className="container page-section" style={{ maxWidth: 780, paddingTop: 40, paddingBottom: 60 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
        <HelpCircle size={28} style={{ color: 'var(--blue-primary)' }} />
        <h1 style={{ fontSize: 26, fontWeight: 800 }}>Perguntas Frequentes</h1>
      </div>
      <p className="text-secondary" style={{ marginBottom: 36 }}>Tire suas dúvidas sobre como funciona a LumoMarket.</p>

      {PERGUNTAS.map(cat => (
        <div key={cat.categoria} style={{ marginBottom: 36 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 14, color: 'var(--blue-primary)' }}>{cat.categoria}</h2>
          <div className="faq-list">
            {cat.items.map(item => (
              <Accordion key={item.p} pergunta={item.p} resposta={item.r} />
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
