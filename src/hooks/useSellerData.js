import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabaseClient.js'
import { useApp } from '../context/AppContext.jsx'
import { verificarConteudo, mensagemConteudoInapropriado } from '../lib/contentFilter.js'

/**
 * Busca a loja do vendedor logado (cria automaticamente uma loja vazia
 * na primeira vez que um usuário do tipo "vendedor" acessa o painel).
 */
export function useSellerStore() {
  const { session } = useApp()
  const [store, setStore] = useState(null)
  const [loading, setLoading] = useState(true)

  const loadStore = useCallback(async () => {
    if (!session?.user) {
      setStore(null)
      setLoading(false)
      return
    }
    setLoading(true)

    let { data, error } = await supabase
      .from('stores')
      .select('*')
      .eq('user_id', session.user.id)
      .maybeSingle()

    if (error) {
      // .maybeSingle() falha se vier mais de 1 linha (não deveria mais
      // acontecer com a constraint unique em stores.user_id, mas mantemos
      // este fallback defensivo). Busca a loja mais antiga manualmente.
      console.error('Erro ao buscar loja, tentando fallback:', error.message)
      const { data: rows } = await supabase
        .from('stores')
        .select('*')
        .eq('user_id', session.user.id)
        .order('created_at', { ascending: true })
        .limit(1)
      data = rows?.[0] || null
      error = null
    }

    setStore(data || null)
    setLoading(false)
  }, [session?.user])

  useEffect(() => { loadStore() }, [loadStore])

  return { store, loading, reload: loadStore }
}

/**
 * Cria a loja do usuário com o nome (e opcionalmente foto) escolhidos
 * na tela de onboarding, que aparece antes do primeiro acesso ao painel.
 */
export async function createStore(userId, { nomeLoja, avatarUrl }) {
  const check = verificarConteudo(nomeLoja)
  if (!check.ok) return { data: null, error: { message: mensagemConteudoInapropriado() } }

  const { data, error } = await supabase
    .from('stores')
    .insert({ user_id: userId, nome_loja: nomeLoja, avatar_url: avatarUrl || null })
    .select()
    .single()
  return { data, error }
}

/**
 * Faz upload da foto de perfil da loja para o bucket público
 * "imagens-produtos" (reaproveitado, em uma subpasta "avatares").
 */
export async function uploadStoreAvatar(userId, file) {
  const ext = file.name.split('.').pop()
  const path = `${userId}/avatar-${Date.now()}.${ext}`

  const { error: uploadError } = await supabase.storage
    .from('imagens-produtos')
    .upload(path, file, { upsert: false })

  if (uploadError) return { error: uploadError }

  const { data } = supabase.storage.from('imagens-produtos').getPublicUrl(path)
  return { url: data.publicUrl, error: null }
}

/**
 * Busca produtos, vendas e saldo da loja informada.
 */
export function useSellerData(storeId) {
  const [products, setProducts] = useState([])
  const [orders, setOrders] = useState([])
  const [balance, setBalance] = useState({ saldo_disponivel: 0, saldo_a_liberar: 0, saldo_bloqueado: 0 })
  const [loading, setLoading] = useState(true)

  const loadAll = useCallback(async () => {
    if (!storeId) return
    setLoading(true)

    const [productsRes, ordersRes, balanceRes] = await Promise.all([
      supabase.from('products').select('*').eq('store_id', storeId).order('created_at', { ascending: false }),
      supabase.from('orders').select('*').eq('store_id', storeId).order('created_at', { ascending: false }),
      supabase.from('store_balances').select('*').eq('store_id', storeId).maybeSingle(),
    ])

    setProducts(productsRes.data || [])
    setOrders(ordersRes.data || [])
    setBalance(balanceRes.data || { saldo_disponivel: 0, saldo_a_liberar: 0, saldo_bloqueado: 0 })
    setLoading(false)
  }, [storeId])

  useEffect(() => { loadAll() }, [loadAll])

  const today = new Date().toISOString().slice(0, 10)
  const firstDayOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString()

  const vendasHoje = orders
    .filter((o) => o.status_pagamento === 'pago' && o.created_at?.slice(0, 10) === today)
    .reduce((sum, o) => sum + Number(o.valor_vendedor), 0)

  const vendasMes = orders
    .filter((o) => o.status_pagamento === 'pago' && o.created_at >= firstDayOfMonth)
    .reduce((sum, o) => sum + Number(o.valor_vendedor), 0)

  const produtosAtivos = products.filter((p) => p.status === 'ativo').length
  const produtosVendidos = orders.filter((o) => o.status_pagamento === 'pago').length

  return {
    products,
    orders,
    balance,
    loading,
    reload: loadAll,
    stats: {
      vendasHoje,
      vendasMes,
      produtosAtivos,
      produtosVendidos,
    },
  }
}

export async function createProduct(storeId, payload) {
  const { data, error } = await supabase
    .from('products')
    .insert({ ...payload, store_id: storeId })
    .select()
    .single()
  return { data, error }
}

export async function updateProduct(productId, payload) {
  const { data, error } = await supabase
    .from('products')
    .update(payload)
    .eq('id', productId)
    .select()
    .single()
  return { data, error }
}

export async function deleteProduct(productId) {
  const { error } = await supabase.from('products').delete().eq('id', productId)
  return { error }
}

/**
 * Busca a taxa atual da LumoMarket (%), usada para mostrar ao vendedor
 * quanto ele recebe líquido ao cadastrar um produto.
 */
export async function fetchPlatformFee() {
  const { data, error } = await supabase
    .from('platform_config')
    .select('taxa_lumomarket')
    .eq('id', 1)
    .maybeSingle()
  if (error || !data) return 9 // fallback razoável se a leitura falhar
  return Number(data.taxa_lumomarket)
}

/**
 * Busca a configuração dos planos de visibilidade (Prata/Ouro/Diamante),
 * com taxa e descrição de cada um — usado na etapa de cadastro do anúncio.
 */
export async function fetchPlanConfig() {
  const { data, error } = await supabase
    .from('plan_config')
    .select('*')
  if (error || !data) {
    // Fallback se a tabela ainda não existir (migração não rodada)
    return [
      { plano: 'prata', taxa_percentual: 9.99, descricao: 'Visibilidade padrão nas categorias' },
      { plano: 'ouro', taxa_percentual: 11.99, descricao: 'Destaque na página principal e mais visibilidade' },
      { plano: 'diamante', taxa_percentual: 12.99, descricao: 'Destaque na página principal, destaque nas pesquisas e máxima visibilidade' },
    ]
  }
  const order = { prata: 0, ouro: 1, diamante: 2 }
  return data.sort((a, b) => order[a.plano] - order[b.plano])
}

/**
 * Substitui todas as variações de um produto pela lista informada.
 * Mais simples que tentar diffar item a item: apaga as antigas e insere
 * as novas — adequado porque o formulário sempre envia a lista completa.
 */
export async function replaceProductVariants(productId, variants) {
  const { error: deleteError } = await supabase
    .from('product_variants')
    .delete()
    .eq('product_id', productId)
  if (deleteError) return { error: deleteError }

  if (variants.length === 0) return { error: null }

  const rows = variants.map((v, i) => ({
    product_id: productId,
    nome: v.nome,
    preco: Number(v.preco),
    estoque: Number(v.estoque),
    entrega_dados: v.entrega_dados || null,
    ordem: i,
  }))

  const { error } = await supabase.from('product_variants').insert(rows)
  return { error }
}

export async function fetchProductVariants(productId) {
  const { data, error } = await supabase
    .from('product_variants')
    .select('*')
    .eq('product_id', productId)
    .order('ordem', { ascending: true })
  return { data: data || [], error }
}

/**
 * Faz upload da imagem de capa do produto para o bucket público
 * "imagens-produtos" e retorna a URL pública para salvar em
 * products.imagem_url.
 */
export async function uploadProductImage(userId, file) {
  const ext = file.name.split('.').pop()
  const path = `${userId}/${Date.now()}.${ext}`

  const { error: uploadError } = await supabase.storage
    .from('imagens-produtos')
    .upload(path, file, { upsert: false })

  if (uploadError) return { error: uploadError }

  const { data } = supabase.storage.from('imagens-produtos').getPublicUrl(path)
  return { url: data.publicUrl, error: null }
}
