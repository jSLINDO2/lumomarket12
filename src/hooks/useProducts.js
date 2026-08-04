import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabaseClient.js'

/**
 * Busca produtos com status "ativo", juntando dados da loja vendedora.
 */
export function useProducts({ limit } = {}) {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let isMounted = true
    async function load() {
      setLoading(true)
      let query = supabase
        .from('products_public')
        .select('*, stores(id, nome_loja, verificado, user_id)')
        .eq('status', 'ativo')
        .order('plano', { ascending: false })
        .order('created_at', { ascending: false })

      if (limit) query = query.limit(limit)

      const { data, error } = await query
      if (isMounted) {
        if (error) console.error('Erro ao buscar produtos:', error.message)
        setProducts(data || [])
        setLoading(false)
      }
    }
    load()
    return () => { isMounted = false }
  }, [limit])

  return { products, loading }
}

/**
 * Busca produtos ativos de uma categoria específica.
 * Para 'redes_sociais', busca por todas as plataformas (tiktok, instagram, etc.)
 */
export function useProductsByCategory(categoria, limit = 8) {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let isMounted = true
    async function load() {
      setLoading(true)

      let query = supabase
        .from('products_public')
        .select('*, stores(id, nome_loja, verificado, avatar_url, user_id)')
        .eq('status', 'ativo')
        .order('plano', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(limit)

      if (categoria === 'redes_sociais') {
        // Redes sociais são salvas com o id da plataforma (tiktok, instagram, etc.)
        const ids = ['tiktok', 'instagram', 'youtube', 'twitch', 'twitter', 'kick', 'outras_redes', 'facebook']
        query = query.in('categoria', ids)
      } else {
        query = query.eq('categoria', categoria)
      }

      const { data, error } = await query
      if (isMounted) {
        if (error) console.error('Erro ao buscar produtos por categoria:', error.message)
        setProducts(data || [])
        setLoading(false)
      }
    }
    if (categoria) load()
    return () => { isMounted = false }
  }, [categoria, limit])

  return { products, loading }
}

/**
 * Busca produtos em destaque — ativos há mais tempo e ainda sem vendas.
 * Lógica: ordenados por created_at ASC (mais antigos primeiro),
 * que ainda estão ativos = precisam de visibilidade.
 */
export function useProductsDestaque(limit = 8) {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let isMounted = true
    async function load() {
      setLoading(true)
      const { data, error } = await supabase
        .from('products_public')
        .select('*, stores(id, nome_loja, verificado, avatar_url, user_id)')
        .eq('status', 'ativo')
        .order('created_at', { ascending: true })
        .limit(limit)

      if (isMounted) {
        if (error) console.error('Erro ao buscar destaques:', error.message)
        setProducts(data || [])
        setLoading(false)
      }
    }
    load()
    return () => { isMounted = false }
  }, [limit])

  return { products, loading }
}

/**
 * Busca os produtos mais vendidos na semana (últimos 7 dias).
 * Junta orders com produtos e conta vendas por produto.
 */
export function useProductsMaisPopulares(limit = 5) {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let isMounted = true
    async function load() {
      setLoading(true)
      const umaSemanaAtras = new Date()
      umaSemanaAtras.setDate(umaSemanaAtras.getDate() - 7)

      // Busca pedidos pagos da última semana
      const { data: orders, error: ordersError } = await supabase
        .from('orders')
        .select('product_id')
        .eq('status_pagamento', 'pago')
        .gte('created_at', umaSemanaAtras.toISOString())

      if (ordersError || !orders?.length) {
        // Se não houver vendas na semana, mostra os mais recentes
        const { data } = await supabase
          .from('products_public')
          .select('*, stores(id, nome_loja, verificado, avatar_url, user_id)')
          .eq('status', 'ativo')
          .order('created_at', { ascending: false })
          .limit(limit)
        if (isMounted) { setProducts(data || []); setLoading(false) }
        return
      }

      // Conta vendas por produto
      const contagem = {}
      orders.forEach(o => {
        contagem[o.product_id] = (contagem[o.product_id] || 0) + 1
      })

      // Ordena por mais vendido
      const idsOrdenados = Object.entries(contagem)
        .sort((a, b) => b[1] - a[1])
        .slice(0, limit)
        .map(([id]) => id)

      if (!idsOrdenados.length) {
        if (isMounted) { setProducts([]); setLoading(false) }
        return
      }

      const { data: prods } = await supabase
        .from('products_public')
        .select('*, stores(id, nome_loja, verificado, avatar_url, user_id)')
        .in('id', idsOrdenados)
        .eq('status', 'ativo')

      // Mantém a ordem por vendas e adiciona contagem
      const ordenados = idsOrdenados
        .map(id => {
          const p = prods?.find(p => p.id === id)
          return p ? { ...p, _vendas_semana: contagem[id] } : null
        })
        .filter(Boolean)

      if (isMounted) { setProducts(ordenados); setLoading(false) }
    }
    load()
    return () => { isMounted = false }
  }, [limit])

  return { products, loading }
}

/**
 * Busca as avaliações mais recentes de toda a plataforma.
 */
export function useRecentReviews(limit = 3) {
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let isMounted = true
    async function load() {
      setLoading(true)
      const { data, error } = await supabase
        .from('reviews')
        .select('*, products(titulo, imagem_url), stores(nome_loja)')
        .order('created_at', { ascending: false })
        .limit(limit)

      if (isMounted) {
        if (error) console.error('Erro ao buscar avaliações:', error.message)
        setReviews(data || [])
        setLoading(false)
      }
    }
    load()
    return () => { isMounted = false }
  }, [limit])

  return { reviews, loading }
}

/** Busca um único produto pelo id, incluindo dados da loja. */
export function useProduct(productId) {
  const [product, setProduct] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let isMounted = true
    async function load() {
      if (!productId) return
      setLoading(true)
      const { data, error } = await supabase
        .from('products_public')
        .select('*, stores(id, nome_loja, verificado, avatar_url, user_id, created_at), product_variants_public(*)')
        .eq('id', productId)
        .maybeSingle()

      if (isMounted) {
        if (error) console.error('Erro ao buscar produto:', error.message)
        setProduct(data || null)
        setLoading(false)
      }
    }
    load()
    return () => { isMounted = false }
  }, [productId])

  return { product, loading }
}

/** Busca lojas verificadas para a seção "Vendedores verificados". */
export function useVerifiedStores(limit = 4) {
  const [stores, setStores] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      setLoading(true)
      const { data } = await supabase
        .from('stores')
        .select('*')
        .eq('verificado', true)
        .order('created_at', { ascending: false })
        .limit(limit)
      setStores(data || [])
      setLoading(false)
    }
    load()
  }, [limit])

  return { stores, loading }
}

/**
 * Perfil público de uma loja/vendedor: dados da loja, estatísticas
 * (vendas concluídas, avaliações) e as avaliações recebidas em
 * qualquer produto dessa loja.
 */
export function useStoreProfile(storeId) {
  const [store, setStore] = useState(null)
  const [reviews, setReviews] = useState([])
  const [salesCount, setSalesCount] = useState(0)
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let isMounted = true
    async function load() {
      if (!storeId) return
      setLoading(true)

      const [storeRes, reviewsRes, salesRes, productsRes] = await Promise.all([
        supabase.from('stores').select('*').eq('id', storeId).maybeSingle(),
        supabase.from('reviews').select('*, products(titulo)').eq('store_id', storeId).order('created_at', { ascending: false }),
        supabase.from('orders').select('id', { count: 'exact', head: true }).eq('store_id', storeId).eq('status_pagamento', 'pago'),
        supabase.from('products_public').select('*').eq('store_id', storeId).eq('status', 'ativo').order('created_at', { ascending: false }),
      ])

      if (isMounted) {
        setStore(storeRes.data || null)
        setReviews(reviewsRes.data || [])
        setSalesCount(salesRes.count || 0)
        setProducts(productsRes.data || [])
        setLoading(false)
      }
    }
    load()
    return () => { isMounted = false }
  }, [storeId])

  const average = reviews.length > 0
    ? reviews.reduce((sum, r) => sum + r.nota, 0) / reviews.length
    : 0

  return { store, reviews, salesCount, products, average, loading }
}

/** Busca avaliações de um produto específico. Tabela "reviews" ainda não existe
 *  no schema inicial — preparado para quando ela for criada. */
export function useProductReviews(productId) {
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let isMounted = true
    async function load() {
      if (!productId) return
      setLoading(true)
      const { data, error } = await supabase
        .from('reviews')
        .select('*')
        .eq('product_id', productId)
        .order('created_at', { ascending: false })

      if (isMounted) {
        if (error) console.error('Erro ao buscar avaliações:', error.message)
        setReviews(data || [])
        setLoading(false)
      }
    }
    load()
    return () => { isMounted = false }
  }, [productId])

  const average = reviews.length > 0
    ? reviews.reduce((sum, r) => sum + r.nota, 0) / reviews.length
    : 0

  return { reviews, loading, average, count: reviews.length }
}

export async function submitReview({ orderId, productId, storeId, buyerId, nota, comentario }) {
  const { data, error } = await supabase
    .from('reviews')
    .insert({ order_id: orderId, product_id: productId, store_id: storeId, buyer_id: buyerId, nota, comentario })
    .select()
    .single()
  return { data, error }
}

/**
 * Informações públicas de confiança sobre o vendedor (e-mail confirmado,
 * documento verificado, último acesso) — usadas no card "Vendedor" do
 * checkout e da página de produto.
 */
export function useSellerTrustInfo(sellerUserId) {
  const [trust, setTrust] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let isMounted = true
    async function load() {
      if (!sellerUserId) return
      setLoading(true)
      const { data, error } = await supabase
        .from('seller_trust_info')
        .select('*')
        .eq('user_id', sellerUserId)
        .maybeSingle()
      if (isMounted) {
        if (error) console.error('Erro ao buscar info do vendedor:', error.message)
        setTrust(data || null)
        setLoading(false)
      }
    }
    load()
    return () => { isMounted = false }
  }, [sellerUserId])

  return { trust, loading }
}

/**
 * Formata "último acesso" de forma legível: "Online agora" se foi
 * visto nos últimos 5 minutos, ou "há X tempo" caso contrário.
 */
export function formatLastSeen(lastSeenAt) {
  if (!lastSeenAt) return null
  const diffMs = Date.now() - new Date(lastSeenAt).getTime()
  const diffMin = Math.floor(diffMs / 60000)

  if (diffMin < 5) return { online: true, label: 'Online agora' }
  if (diffMin < 60) return { online: false, label: `há ${diffMin} min` }
  const diffHours = Math.floor(diffMin / 60)
  if (diffHours < 24) return { online: false, label: `há ${diffHours}h` }
  const diffDays = Math.floor(diffHours / 24)
  return { online: false, label: `há ${diffDays}d` }
}

/**
 * Estatísticas reais do produto: quantas unidades já foram vendidas
 * (pedidos pagos) e quanto ainda está disponível em estoque (somando
 * variações, se houver).
 */
export function useProductStats(product) {
  const [vendidos, setVendidos] = useState(0)
  const [loadingStats, setLoadingStats] = useState(true)

  useEffect(() => {
    let isMounted = true
    async function load() {
      if (!product?.id) return
      setLoadingStats(true)
      const { count, error } = await supabase
        .from('orders')
        .select('id', { count: 'exact', head: true })
        .eq('product_id', product.id)
        .eq('status_pagamento', 'pago')

      if (isMounted) {
        if (error) console.error('Erro ao buscar vendas do produto:', error.message)
        setVendidos(count || 0)
        setLoadingStats(false)
      }
    }
    load()
    return () => { isMounted = false }
  }, [product?.id])

  const disponiveis = product?.modo_listagem === 'multipla'
    ? (product.product_variants || []).reduce((sum, v) => sum + Number(v.estoque || 0), 0)
    : Number(product?.estoque || 0)

  return { vendidos, disponiveis, loadingStats }
}
