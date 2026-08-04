// ============================================================
// LumoMarket — Conteúdo institucional estático
//
// Todo dado de usuário (produtos, vendedores, pedidos, saldo, avaliações)
// agora vem do Supabase em tempo real — ver src/hooks/useProducts.js,
// src/hooks/useSellerData.js e src/hooks/useAdminData.js.
//
// Este arquivo guarda apenas conteúdo fixo da interface que não depende
// de banco de dados: categorias disponíveis para anúncio/filtro, os
// passos de "como funciona" e depoimentos de marketing.
// ============================================================

// ---- Categorias ----
// LumoMarket vende contas de redes sociais em geral. Cada rede é sua própria
// categoria; atributos como "loja ativa", "monetizada" ou "Live Estúdio"
// são filtros dentro da busca (ver FilterSidebar / página Explorar),
// não categorias separadas.
export const categories = [
  { id: 'instagram', name: 'Instagram', icon: 'Camera', description: 'Contas Instagram com seguidores, engajamento e nicho definidos' },
  { id: 'tiktok', name: 'TikTok', icon: 'Music2', description: 'Contas TikTok — use os filtros para achar loja ativa, Live Estúdio ou monetização' },
  { id: 'youtube', name: 'YouTube', icon: 'SquarePlay', description: 'Canais com inscritos, monetização e histórico de vídeos' },
  { id: 'discord', name: 'Discord', icon: 'MessageSquare', description: 'Servidores e contas com membros, boosts e cargos configurados' },
  { id: 'twitch', name: 'Twitch', icon: 'Tv', description: 'Contas e canais com seguidores e afiliação/parceria' },
  { id: 'kwai', name: 'Kwai', icon: 'Video', description: 'Contas Kwai com seguidores e monetização' },
]

// Atributos filtráveis específicos do TikTok.
// Ainda não existem como colunas na tabela "products" — quando forem
// adicionadas (ex: tiktok_shop, live_estudio, monetizado), os filtros
// que usam estes ids passam a funcionar automaticamente.
export const tiktokAttributes = [
  { id: 'tiktokShop', label: 'Loja ativa (TikTok Shop)' },
  { id: 'liveEstudio', label: 'Live Estúdio PC liberado' },
  { id: 'monetized', label: 'Monetização ativa' },
]

// ---- Como funciona (institucional) ----
export const howItWorks = [
  { title: 'Escolha sua conta', description: 'Filtre por categoria, país, seguidores e recursos ativos até achar a conta ideal.', icon: 'Search' },
  { title: 'Pague com Pix', description: 'Finalize a compra com Pix e tenha a confirmação processada em poucos minutos.', icon: 'QrCode' },
  { title: 'Receba o acesso', description: 'Entrega automática ou acompanhada pelo vendedor, direto na sua área de pedidos.', icon: 'PackageCheck' },
  { title: 'Conte com a garantia', description: 'Todo pedido tem prazo de garantia e suporte dedicado caso algo não esteja certo.', icon: 'ShieldCheck' },
]

// ---- Depoimentos ----
// Mantidos vazios — quando a LumoMarket tiver avaliações reais de clientes,
// substitua por uma busca à tabela "reviews" do Supabase.
export const testimonials = []
