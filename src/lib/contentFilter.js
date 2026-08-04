/**
 * Filtro de conteúdo inapropriado — LumoMarket
 * Aplicado em tudo que é público: títulos, descrições, mensagens,
 * perguntas, respostas, nomes de loja, etc.
 */

const PALAVROES = [
  // Português
  'porra', 'merda', 'caralho', 'puta', 'viado', 'buceta', 'cu', 'fdp',
  'filho da puta', 'vai se foder', 'foda', 'fodase', 'foda-se', 'vsf',
  'puta que pariu', 'arrombado', 'arrombada', 'cuzao', 'cuzão',
  'bosta', 'desgraça', 'desgraçado', 'inferno', 'peste', 'safado',
  'safada', 'vagabundo', 'vagabunda', 'piranha', 'prostituta', 'puta merda',
  'corno', 'corna', 'otario', 'otário', 'idiota', 'imbecil', 'retardado',
  'burro', 'burra', 'lixo', 'inutil', 'inútil', 'estupido', 'estúpido',
  'vadia', 'pé de pato', 'babaca', 'broxa', 'canalha', 'escroto',
  'escrotа', 'lazaro', 'lazarento', 'nojento', 'nojenta', 'porco', 'porca',
  'putaria', 'putinha', 'rapariga', 'rola', 'siririca', 'xoxota', 'xota',
  'boceta', 'piroca', 'cacete', 'cacetada', 'pentelho', 'pinto', 'pau',
  'desgraçado', 'maldito', 'maldita', 'miseravel', 'miserável',

  // Inglês
  'fuck', 'shit', 'ass', 'bitch', 'cunt', 'dick', 'pussy',
  'asshole', 'bastard', 'damn', 'motherfucker', 'nigga', 'nigger',
  'whore', 'slut', 'cock', 'fag', 'faggot', 'retard', 'idiot',
]

// Normaliza o texto: remove acentos, lowercase, remove espaços extras
function normalizar(texto) {
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Verifica se o texto contém conteúdo inapropriado.
 * Retorna { ok: true } se passou, ou { ok: false, palavra: '...' } se bloqueado.
 */
export function verificarConteudo(texto) {
  if (!texto || typeof texto !== 'string') return { ok: true }

  const normalizado = normalizar(texto)
  const palavras = normalizado.split(' ')

  for (const palavrao of PALAVROES) {
    const palavraoNorm = normalizar(palavrao)
    // Verifica palavra exata e também se está contida no texto
    if (
      palavras.includes(palavraoNorm) ||
      normalizado.includes(palavraoNorm)
    ) {
      return { ok: false, palavra: palavrao }
    }
  }

  return { ok: true }
}

/**
 * Mensagem de erro padrão para o usuário.
 */
export function mensagemConteudoInapropriado() {
  return 'Seu texto contém conteúdo inapropriado. Por favor, revise antes de enviar.'
}
