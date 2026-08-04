import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabaseClient.js'

export function useAdminData() {
  const [orders, setOrders] = useState([])
  const [users, setUsers] = useState([])
  const [stores, setStores] = useState([])
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)

  const loadAll = useCallback(async () => {
    setLoading(true)
    const [ordersRes, usersRes, storesRes, productsRes] = await Promise.all([
      supabase.from('orders').select('*').order('created_at', { ascending: false }),
      supabase.from('profiles').select('*').order('created_at', { ascending: false }),
      supabase.from('stores').select('*').order('created_at', { ascending: false }),
      supabase.from('products').select('*').order('created_at', { ascending: false }),
    ])

    setOrders(ordersRes.data || [])
    setUsers(usersRes.data || [])
    setStores(storesRes.data || [])
    setProducts(productsRes.data || [])
    setLoading(false)
  }, [])

  useEffect(() => { loadAll() }, [loadAll])

  const today = new Date().toISOString().slice(0, 10)
  const startOfWeek = new Date()
  startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay())
  const startOfWeekIso = startOfWeek.toISOString()
  const startOfMonthIso = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString()

  const paidOrders = orders.filter((o) => o.status_pagamento === 'pago')

  const faturamentoTotal = paidOrders.reduce((sum, o) => sum + Number(o.valor_total), 0)
  const faturamentoHoje = paidOrders
    .filter((o) => o.created_at?.slice(0, 10) === today)
    .reduce((sum, o) => sum + Number(o.valor_total), 0)
  const faturamentoSemana = paidOrders
    .filter((o) => o.created_at >= startOfWeekIso)
    .reduce((sum, o) => sum + Number(o.valor_total), 0)
  const faturamentoMes = paidOrders
    .filter((o) => o.created_at >= startOfMonthIso)
    .reduce((sum, o) => sum + Number(o.valor_total), 0)

  const totalTaxas = paidOrders.reduce((sum, o) => sum + Number(o.taxa_lumomarket), 0)
  const totalVendedores = paidOrders.reduce((sum, o) => sum + Number(o.valor_vendedor), 0)

  const pedidosPagos = orders.filter((o) => o.status_pagamento === 'pago').length
  const pedidosPendentes = orders.filter((o) => o.status_pagamento === 'pendente').length
  const pedidosReembolsados = orders.filter((o) => o.status_pagamento === 'reembolsado').length

  // Ranking de vendedores por faturamento (valor_vendedor acumulado)
  const rankingMap = {}
  paidOrders.forEach((o) => {
    rankingMap[o.store_id] = (rankingMap[o.store_id] || 0) + Number(o.valor_vendedor)
  })
  const rankingVendedores = Object.entries(rankingMap)
    .map(([storeId, total]) => ({
      storeId,
      nomeLoja: stores.find((s) => s.id === storeId)?.nome_loja || 'Loja removida',
      total,
    }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 10)

  // Produtos mais vendidos (contagem de pedidos pagos por produto)
  const productSalesMap = {}
  paidOrders.forEach((o) => {
    productSalesMap[o.product_id] = (productSalesMap[o.product_id] || 0) + 1
  })
  const produtosMaisVendidos = Object.entries(productSalesMap)
    .map(([productId, count]) => ({
      productId,
      titulo: products.find((p) => p.id === productId)?.titulo || 'Produto removido',
      vendas: count,
    }))
    .sort((a, b) => b.vendas - a.vendas)
    .slice(0, 10)

  return {
    orders,
    users,
    stores,
    products,
    loading,
    reload: loadAll,
    stats: {
      faturamentoTotal,
      faturamentoHoje,
      faturamentoSemana,
      faturamentoMes,
      totalPedidos: orders.length,
      pedidosPagos,
      pedidosPendentes,
      pedidosReembolsados,
      totalTaxas,
      totalVendedores,
      rankingVendedores,
      produtosMaisVendidos,
    },
  }
}

export async function updateOrderStatus(orderId, payload) {
  const { data, error } = await supabase
    .from('orders')
    .update(payload)
    .eq('id', orderId)
    .select()
    .single()
  return { data, error }
}

export async function updateProductStatus(productId, status) {
  const { data, error } = await supabase
    .from('products')
    .update({ status })
    .eq('id', productId)
    .select()
    .single()
  return { data, error }
}

/**
 * Suspende um anúncio já ativo por violar as regras da plataforma —
 * diferente de "pausado" (decisão do próprio vendedor) ou "rejeitado"
 * (anúncio nunca chegou a ficar ativo). O motivo fica visível para o
 * vendedor no painel de vendas.
 */
export async function suspendProduct(productId, motivo) {
  const { data, error } = await supabase
    .from('products')
    .update({ status: 'suspenso', observacao_admin: motivo })
    .eq('id', productId)
    .select()
    .single()
  return { data, error }
}

/**
 * Reativa um anúncio suspenso, voltando ao ar.
 */
export async function reactivateProduct(productId) {
  const { data, error } = await supabase
    .from('products')
    .update({ status: 'ativo', observacao_admin: null })
    .eq('id', productId)
    .select()
    .single()
  return { data, error }
}
