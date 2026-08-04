// ============================================================
// Árvore de categorização do anúncio (etapa 1 do wizard de cadastro)
// ============================================================

// Logos: `logoLocal` = arquivo em /public/logos/ (sem CDN)
//        `logoBg` = cor de fundo do ícone no tema escuro
//        `logoBgLight` = cor de fundo no tema claro
//        `logoDomain` = fallback Clearbit se não tiver logo local
export const GAMES = [
  { id: 'apex_legends', name: 'Apex Legends', logoDomain: 'ea.com' },
  { id: 'free_fire', name: 'Free Fire (FF)', logoLocal: '/logos/free_fire.jpg' },
  { id: 'minecraft', name: 'Minecraft', logoLocal: '/logos/minecraft.jpg' },
  { id: 'roblox', name: 'Roblox', logoLocal: '/logos/roblox.jpg', logoBg: '#1a1a2e', logoBgLight: '#e8e8e8' },
  { id: 'clash_royale', name: 'Clash Royale', logoDomain: 'supercell.com' },
  { id: 'fortnite', name: 'Fortnite', logoLocal: '/logos/fortnite.jpg' },
  { id: 'gta5', name: 'GTA V', logoLocal: '/logos/gta5.jpg', logoBg: '#000', logoBgLight: '#000' },
  { id: 'genshin_impact', name: 'Genshin Impact', logoDomain: 'hoyoverse.com' },
  { id: 'clash_of_clans', name: 'Clash of Clans', logoDomain: 'supercell.com' },
  { id: 'valorant', name: 'Valorant', logoLocal: '/logos/valorant.jpg' },
  { id: 'arc_raiders', name: 'Arc Raiders', logoDomain: 'embark-studios.com' },
  { id: 'hytale', name: 'Hytale', logoDomain: 'hytale.com' },
  { id: 'efootball', name: 'eFootball', logoLocal: '/logos/efootball.jpg' },
  { id: 'dragon_ball_legends', name: 'Dragon Ball Legends', logoDomain: 'bandainamcoent.com' },
  { id: 'brawl_stars', name: 'Brawl Stars', logoDomain: 'supercell.com' },
  { id: 'warzone', name: 'Warzone (COD)', logoDomain: 'callofduty.com' },
  { id: 'cod_mobile', name: 'Call of Duty Mobile', logoDomain: 'callofduty.com' },
  { id: 'lol_wild_rift', name: 'League of Legends: Wild Rift', logoDomain: 'riotgames.com' },
  { id: 'marvel_rivals', name: 'Marvel Rivals', logoDomain: 'marvelrivals.com' },
  { id: 'skullgirls', name: 'Skullgirls', logoDomain: 'skullgirls.com' },
  { id: 'league_of_legends', name: 'League of Legends', logoDomain: 'riotgames.com' },
  { id: 'overwatch', name: 'Overwatch 2', logoDomain: 'blizzard.com' },
]

export const SUBCATEGORIAS = [
  { id: 'assinaturas_premium', name: 'Assinaturas e Premium' },
  { id: 'cursos_treinamentos', name: 'Cursos e Treinamentos' },
  { id: 'discord', name: 'Discord' },
  { id: 'emails', name: 'Emails' },
  { id: 'gift_cards', name: 'Gift Cards' },
  { id: 'inteligencia_artificial', name: 'Inteligência Artificial' },
  { id: 'redes_sociais', name: 'Redes Sociais' },
  { id: 'servicos_digitais', name: 'Serviços Digitais' },
  { id: 'softwares_licencas', name: 'Softwares e Licenças' },
]

export const PLATAFORMAS_REDES_SOCIAIS = [
  { id: 'instagram', name: 'Instagram', logoLocal: '/logos/instagram.jpg' },
  { id: 'kick', name: 'Kick', logoDomain: 'kick.com' },
  { id: 'tiktok', name: 'TikTok', logoLocal: '/logos/tiktok.jpg', logoBg: '#000', logoBgLight: '#000' },
  { id: 'twitch', name: 'Twitch', logoDomain: 'twitch.tv' },
  { id: 'twitter', name: 'Twitter (X)', logoDomain: 'x.com' },
  { id: 'youtube', name: 'YouTube', logoLocal: '/logos/youtube.jpg', logoBg: '#000', logoBgLight: '#fff' },
  { id: 'outras_redes', name: 'Outras redes' },
]

export const TIPOS_ITEM = [
  { id: 'conta', name: 'Conta' },
  { id: 'gold', name: 'Gold' },
  { id: 'item', name: 'Item' },
  { id: 'outros', name: 'Outros' },
  { id: 'servicos', name: 'Serviços' },
]

export const PROCEDENCIAS = [
  { id: 'revenda', name: 'Revenda' },
  { id: 'criador', name: 'Criador da conta' },
]

export function buildCategoryPath(product) {
  if (!product) return []
  const parts = []

  if (product.tipo_anuncio_raiz === 'jogos') {
    parts.push('Jogos')
    if (product.jogo_nome) {
      const game = GAMES.find((g) => g.id === product.jogo_nome)
      parts.push(game?.name || product.jogo_nome)
    }
  } else if (product.tipo_anuncio_raiz === 'outros') {
    parts.push('Outros')
    if (product.subcategoria) {
      const sub = SUBCATEGORIAS.find((s) => s.id === product.subcategoria)
      parts.push(sub?.name || product.subcategoria)
    }
    if (product.subcategoria === 'redes_sociais' && product.plataforma) {
      const plat = PLATAFORMAS_REDES_SOCIAIS.find((p) => p.id === product.plataforma)
      parts.push(plat?.name || product.plataforma)
    }
  }

  if (product.tipo_item) {
    const item = TIPOS_ITEM.find((t) => t.id === product.tipo_item)
    parts.push(item?.name || product.tipo_item)
  }

  return parts
}
