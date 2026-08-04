// Lista de termos bloqueados no nome de usuário/loja. Mantida deliberadamente
// moderada — cobre ofensas e palavrões claros em português, sem bloquear
// palavras comuns do dia a dia que poderiam aparecer por coincidência.
const BLOCKED_TERMS = [
  'porra', 'caralho', 'merda', 'puta', 'putaria', 'foda', 'fudido', 'fdp',
  'arrombado', 'cuzao', 'cuzão', 'viado', 'corno', 'piranha', 'vagabunda',
  'vagabundo', 'desgraca', 'desgraça', 'cacete', 'pqp', 'vsf', 'vtnc',
  'idiota', 'imbecil', 'retardado', 'estupido', 'estúpido', 'admin',
  'administrador', 'suporte', 'lumomarket',
]

function normalize(text) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // remove acentos para comparar de forma mais robusta
}

/**
 * Valida um nome de usuário/loja. Retorna null se for válido, ou uma
 * mensagem de erro explicando o motivo da rejeição.
 */
export function validateDisplayName(name) {
  const trimmed = (name || '').trim()

  if (trimmed.length < 3) {
    return 'O nome precisa ter pelo menos 3 caracteres.'
  }
  if (trimmed.length > 30) {
    return 'O nome pode ter no máximo 30 caracteres.'
  }
  if (!/^[a-zA-Z0-9À-ÿ\s._-]+$/.test(trimmed)) {
    return 'Use apenas letras, números, espaços, ponto, hífen ou underline.'
  }

  const normalized = normalize(trimmed)
  const found = BLOCKED_TERMS.find((term) => normalized.includes(term))
  if (found) {
    return 'Esse nome não é permitido. Escolha outro nome de usuário.'
  }

  return null
}
