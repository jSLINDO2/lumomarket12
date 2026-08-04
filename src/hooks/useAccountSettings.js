import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabaseClient.js'
import { useApp } from '../context/AppContext.jsx'

/**
 * Busca o pedido de verificação de documento do usuário logado (se existir).
 */
export function useVerification() {
  const { session } = useApp()
  const [verification, setVerification] = useState(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    if (!session?.user) {
      setVerification(null)
      setLoading(false)
      return
    }
    setLoading(true)
    const { data, error } = await supabase
      .from('verificacoes_documento')
      .select('*')
      .eq('user_id', session.user.id)
      .maybeSingle()

    if (error) console.error('Erro ao carregar verificação:', error.message)
    setVerification(data || null)
    setLoading(false)
  }, [session?.user])

  useEffect(() => { load() }, [load])

  return { verification, loading, reload: load }
}

/**
 * Envia (ou reenvia) o pedido de verificação de documento.
 * `file` é o arquivo de upload (imagem ou PDF do documento).
 * Se já existir um pedido pendente/rejeitado, é atualizado (upsert).
 */
export async function submitVerification({ userId, form, file, selfieFile, existingId }) {
  let documentoUrl = form.documento_url || null
  let selfieUrl = form.selfie_documento_url || null

  if (file) {
    const ext = file.name.split('.').pop()
    const path = `${userId}/documento.${ext}`
    const { error: uploadError } = await supabase.storage
      .from('documentos-verificacao')
      .upload(path, file, { upsert: true })

    if (uploadError) return { error: uploadError }
    documentoUrl = path
  }

  if (selfieFile) {
    const ext = selfieFile.name.split('.').pop()
    const path = `${userId}/selfie-documento.${ext}`
    const { error: uploadError } = await supabase.storage
      .from('documentos-verificacao')
      .upload(path, selfieFile, { upsert: true })

    if (uploadError) return { error: uploadError }
    selfieUrl = path
  }

  if (!documentoUrl) {
    return { error: { message: 'Envie uma foto ou PDF do documento.' } }
  }
  if (!selfieUrl) {
    return { error: { message: 'Envie uma foto sua segurando o documento.' } }
  }

  const payload = {
    user_id: userId,
    nome_completo: form.nome_completo,
    cpf: form.cpf,
    tipo_documento: form.tipo_documento,
    documento_url: documentoUrl,
    selfie_documento_url: selfieUrl,
    endereco: form.endereco,
    cidade: form.cidade,
    estado: form.estado,
    cep: form.cep,
    status: 'pendente',
    observacao_admin: null,
    reviewed_by: null,
    reviewed_at: null,
  }

  const query = existingId
    ? supabase.from('verificacoes_documento').update(payload).eq('id', existingId)
    : supabase.from('verificacoes_documento').insert(payload)

  const { data, error } = await query.select().single()
  return { data, error }
}

/**
 * Gera uma URL temporária e assinada para visualizar um arquivo do
 * bucket privado de documentos (admin revisando, ou o próprio usuário).
 */
export async function getVerificationFileUrl(path) {
  if (!path) return null
  const { data, error } = await supabase.storage
    .from('documentos-verificacao')
    .createSignedUrl(path, 300) // válida por 5 minutos
  if (error) {
    console.error('Erro ao gerar link do documento:', error.message)
    return null
  }
  return data.signedUrl
}

/**
 * Lista todas as verificações de documento pendentes de análise,
 * para a tela de aprovação do admin.
 */
export async function listPendingVerifications() {
  const { data, error } = await supabase
    .from('verificacoes_documento')
    .select('*')
    .eq('status', 'pendente')
    .order('created_at', { ascending: true })
  return { data: data || [], error }
}

export async function resolveVerification({ verificationId, status, observacaoAdmin, reviewerId }) {
  const { data, error } = await supabase
    .from('verificacoes_documento')
    .update({
      status,
      observacao_admin: observacaoAdmin || null,
      reviewed_by: reviewerId,
      reviewed_at: new Date().toISOString(),
    })
    .eq('id', verificationId)
    .select()
    .single()
  return { data, error }
}

/**
 * Solicita um saque. A política RLS no banco já garante que isso só
 * funciona se houver verificação aprovada e saldo suficiente — aqui
 * tratamos o erro retornado e traduzimos para o usuário.
 */
export async function requestWithdrawal({ storeId, valor, chavePix }) {
  const { data, error } = await supabase.rpc('solicitar_saque', {
    p_store_id: storeId,
    p_valor: valor,
    p_chave_pix: chavePix,
  })
  return { data, error }
}

/**
 * Lista as solicitações de saque da loja informada, mais recentes primeiro.
 */
export async function listWithdrawals(storeId) {
  const { data, error } = await supabase
    .from('withdrawal_requests')
    .select('*')
    .eq('store_id', storeId)
    .order('created_at', { ascending: false })
  return { data: data || [], error }
}

/**
 * Lista TODAS as solicitações de saque pendentes, de qualquer loja —
 * usado na tela "Processar Saques" do painel admin.
 */
export async function listPendingWithdrawals() {
  const { data, error } = await supabase
    .from('withdrawal_requests')
    .select('*, stores(nome_loja)')
    .eq('status', 'pendente')
    .order('created_at', { ascending: true })
  return { data: data || [], error }
}

/**
 * Marca um saque como processado (admin já fez a transferência manual)
 * ou rejeitado (algo impediu o pagamento; o valor volta a ficar disponível).
 */
export async function resolveWithdrawal({ withdrawalId, status, observacaoAdmin }) {
  const { data, error } = await supabase
    .from('withdrawal_requests')
    .update({
      status,
      observacao_admin: observacaoAdmin || null,
      reviewed_at: new Date().toISOString(),
    })
    .eq('id', withdrawalId)
    .select()
    .single()
  return { data, error }
}

/**
 * Atualiza campos simples do perfil (nome, telefone).
 */
// Campos que o usuário comum pode editar no próprio perfil. Qualquer
// outro campo (tipo_conta, email_confirmado, etc) é administrativo e
// NUNCA deve ser aceito aqui — mesmo que o banco já tenha um trigger
// bloqueando isso (prevent_self_promotion), esta é uma segunda camada
// de defesa no próprio código.
const SAFE_PROFILE_FIELDS = ['nome', 'telefone', 'avatar_url']

export async function updateProfile(userId, payload) {
  const safePayload = Object.fromEntries(
    Object.entries(payload).filter(([key]) => SAFE_PROFILE_FIELDS.includes(key))
  )
  const { data, error } = await supabase
    .from('profiles')
    .update(safePayload)
    .eq('user_id', userId)
    .select()
    .single()
  return { data, error }
}

/**
 * Faz upload da foto de perfil e já atualiza o avatar tanto em
 * profiles quanto em stores (se a loja existir), para manter a mesma
 * imagem em todos os lugares: Header, Configurações e perfil público.
 */
export async function uploadProfileAvatar(userId, file) {
  const ext = file.name.split('.').pop()
  const path = `${userId}/profile-avatar-${Date.now()}.${ext}`

  const { error: uploadError } = await supabase.storage
    .from('imagens-produtos')
    .upload(path, file, { upsert: false })

  if (uploadError) return { error: uploadError }

  const { data } = supabase.storage.from('imagens-produtos').getPublicUrl(path)
  const avatarUrl = data.publicUrl

  const [profileRes, storeRes] = await Promise.all([
    supabase.from('profiles').update({ avatar_url: avatarUrl }).eq('user_id', userId),
    supabase.from('stores').update({ avatar_url: avatarUrl }).eq('user_id', userId),
  ])

  if (profileRes.error) return { error: profileRes.error }
  // Erro na loja não é crítico (usuário pode ainda não ter loja) — ignora silenciosamente.

  return { url: avatarUrl, error: null }
}

