import { createStaticPix, hasError } from 'pix-utils'

// Chave Pix de recebimento da LumoMarket. Hoje é uma conta pessoa física com
// chave tipo e-mail, enquanto o CNPJ/conta PJ própria não está pronto.
// Quando migrar para a API automática do Sicoob (conta PJ), troque só
// este valor — o restante do checkout não precisa mudar.
export const PIX_KEY = 'pixgg@lumomarket.com.br'
export const PIX_MERCHANT_NAME = 'LumoMarket'
export const PIX_MERCHANT_CITY = 'DUQUE DE CAXIAS'

/**
 * Gera o payload Pix (BR Code / EMV) copia-e-cola para um valor e
 * identificador de transação (txid) específicos.
 * txid deve ter só letras/números, até 25 caracteres (regra do BR Code).
 */
export function generatePixPayload({ amount, txid }) {
  const safeTxid = (txid || 'LumoMarket').replace(/[^a-zA-Z0-9]/g, '').slice(0, 25) || 'LumoMarket'

  const pix = createStaticPix({
    merchantName: PIX_MERCHANT_NAME,
    merchantCity: PIX_MERCHANT_CITY,
    pixKey: PIX_KEY,
    transactionAmount: Number(amount),
    txid: safeTxid,
  })

  if (hasError(pix)) {
    console.error('Erro ao gerar payload Pix:', pix.details)
    return null
  }

  return pix.toBRCode()
}
