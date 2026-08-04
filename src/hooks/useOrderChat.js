import { useState, useEffect, useCallback, useRef } from 'react'
import { supabase } from '../lib/supabaseClient.js'

/**
 * Busca e mantém em tempo real as mensagens de um pedido, junto com
 * o estado da mediação (se houver).
 */
export function useOrderChat(orderId) {
  const [messages, setMessages] = useState([])
  const [mediation, setMediation] = useState(null)
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  const channelRef = useRef(null)

  const load = useCallback(async () => {
    if (!orderId) return
    setLoading(true)

    const [orderRes, messagesRes, mediationRes] = await Promise.all([
      supabase.from('orders').select('*, products(titulo)').eq('id', orderId).maybeSingle(),
      supabase.from('order_messages').select('*').eq('order_id', orderId).order('created_at', { ascending: true }),
      supabase.from('mediations').select('*').eq('order_id', orderId).maybeSingle(),
    ])

    let orderData = orderRes.data || null

    // Nome e foto do comprador e vendedor: buscados via view pública
    // (public_profiles), já que orders.buyer_id/seller_id referenciam
    // auth.users diretamente — o PostgREST não infere esse embed
    // automaticamente, e profiles tem RLS que só libera o próprio
    // perfil de cada um.
    if (orderData) {
      const { data: profilesData } = await supabase
        .from('public_profiles')
        .select('user_id, nome, avatar_url')
        .in('user_id', [orderData.buyer_id, orderData.seller_id])

      const profilesById = Object.fromEntries((profilesData || []).map((p) => [p.user_id, p]))
      orderData = {
        ...orderData,
        buyer: profilesById[orderData.buyer_id] || null,
        seller: profilesById[orderData.seller_id] || null,
      }
    }

    setOrder(orderData)
    setMessages(messagesRes.data || [])
    setMediation(mediationRes.data || null)
    setLoading(false)
  }, [orderId])

  useEffect(() => { load() }, [load])

  // Realtime: novas mensagens aparecem sem precisar recarregar a página
  useEffect(() => {
    if (!orderId) return

    const channel = supabase
      .channel(`order_messages:${orderId}`)
      .on('postgres_changes', {
        event: 'INSERT', schema: 'public', table: 'order_messages',
        filter: `order_id=eq.${orderId}`,
      }, (payload) => {
        setMessages((prev) => [...prev, payload.new])
      })
      .subscribe()

    channelRef.current = channel
    return () => { supabase.removeChannel(channel) }
  }, [orderId])

  return { order, messages, mediation, loading, reload: load }
}

export async function sendOrderMessage({ orderId, senderId, conteudo }) {
  const { data, error } = await supabase
    .from('order_messages')
    .insert({ order_id: orderId, sender_id: senderId, conteudo })
    .select()
    .single()
  return { data, error }
}

export async function openMediation({ orderId, userId, motivo }) {
  const { data, error } = await supabase
    .from('mediations')
    .insert({ order_id: orderId, aberto_por: userId, motivo })
    .select()
    .single()
  return { data, error }
}

/**
 * Cancela uma mediação aberta — usado quando comprador e vendedor
 * resolvem o problema entre eles pelo próprio chat, sem precisar da
 * decisão do admin. Só quem abriu a mediação pode cancelá-la (a
 * policy de RLS já garante isso).
 */
export async function cancelMediation(mediationId) {
  const { data, error } = await supabase
    .from('mediations')
    .update({ status: 'cancelada' })
    .eq('id', mediationId)
    .select()
    .single()
  return { data, error }
}

/**
 * Lista todas as mediações abertas (para a tela de admin).
 */
export async function listOpenMediations() {
  const { data, error } = await supabase
    .from('mediations')
    .select('*, orders(id, valor_total, buyer_id, seller_id, products(titulo))')
    .eq('status', 'aberta')
    .order('created_at', { ascending: true })
  return { data: data || [], error }
}

export async function resolveMediation({ mediationId, veredito }) {
  const { data, error } = await supabase
    .from('mediations')
    .update({ status: 'resolvida', veredito })
    .eq('id', mediationId)
    .select()
    .single()
  return { data, error }
}
