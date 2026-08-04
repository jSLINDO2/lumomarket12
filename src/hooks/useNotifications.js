import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabaseClient.js'
import { useApp } from '../context/AppContext.jsx'

/**
 * Notificações do usuário logado, com contagem de não lidas e
 * atualização em tempo real via Supabase Realtime.
 */
export function useNotifications() {
  const { session } = useApp()
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    if (!session?.user) {
      setNotifications([])
      setLoading(false)
      return
    }
    setLoading(true)
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', session.user.id)
      .order('created_at', { ascending: false })
      .limit(30)
    if (error) console.error('Erro ao buscar notificações:', error.message)
    setNotifications(data || [])
    setLoading(false)
  }, [session?.user])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    if (!session?.user) return

    const channelName = `notifications:${session.user.id}:${Math.random().toString(36).slice(2)}`
    const channel = supabase
      .channel(channelName)
      .on('postgres_changes', {
        event: 'INSERT', schema: 'public', table: 'notifications',
        filter: `user_id=eq.${session.user.id}`,
      }, (payload) => {
        setNotifications((prev) => [payload.new, ...prev])
      })
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [session?.user])

  const unreadCount = notifications.filter((n) => !n.lida).length

  async function markAsRead(id) {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, lida: true } : n)))
    await supabase.from('notifications').update({ lida: true }).eq('id', id)
  }

  async function markAllAsRead() {
    const unreadIds = notifications.filter((n) => !n.lida).map((n) => n.id)
    if (unreadIds.length === 0) return
    setNotifications((prev) => prev.map((n) => ({ ...n, lida: true })))
    await supabase.from('notifications').update({ lida: true }).in('id', unreadIds)
  }

  return { notifications, unreadCount, loading, markAsRead, markAllAsRead, reload: load }
}

const TYPE_LABELS = {
  compra: 'Compra',
  venda: 'Venda',
  pergunta: 'Pergunta',
  ticket: 'Suporte',
}

export function notificationTypeLabel(tipo) {
  return TYPE_LABELS[tipo] || 'Aviso'
}

// ============================================================
// TICKETS DE SUPORTE
// ============================================================

export async function createSupportTicket({ userId, categoria, assunto, descricao }) {
  const { data, error } = await supabase
    .from('support_tickets')
    .insert({ user_id: userId, categoria, assunto, descricao })
    .select()
    .single()
  return { data, error }
}

export function useMyTickets() {
  const { session } = useApp()
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    if (!session?.user) {
      setTickets([])
      setLoading(false)
      return
    }
    setLoading(true)
    const { data } = await supabase
      .from('support_tickets')
      .select('*')
      .eq('user_id', session.user.id)
      .order('created_at', { ascending: false })
    setTickets(data || [])
    setLoading(false)
  }, [session?.user])

  useEffect(() => { load() }, [load])

  return { tickets, loading, reload: load }
}

export async function listAllTickets() {
  const { data, error } = await supabase
    .from('support_tickets')
    .select('*')
    .order('created_at', { ascending: false })

  if (error || !data) return { data: [], error }

  // support_tickets.user_id referencia auth.users(id), não profiles
  // diretamente — o PostgREST não infere esse embed automaticamente.
  // Quem chama esta função é sempre admin, então pode ler qualquer
  // profile (RLS já permite via is_admin()).
  const userIds = [...new Set(data.map((t) => t.user_id))]
  let profilesById = {}
  if (userIds.length > 0) {
    const { data: profilesData } = await supabase
      .from('profiles')
      .select('user_id, nome, email')
      .in('user_id', userIds)
    profilesById = Object.fromEntries((profilesData || []).map((p) => [p.user_id, p]))
  }

  const merged = data.map((t) => ({ ...t, profiles: profilesById[t.user_id] || null }))
  return { data: merged, error: null }
}

export async function respondTicket({ ticketId, respostaAdmin, adminId }) {
  const { data, error } = await supabase
    .from('support_tickets')
    .update({ resposta_admin: respostaAdmin, respondido_por: adminId })
    .eq('id', ticketId)
    .select()
    .single()
  return { data, error }
}

export async function closeTicket(ticketId) {
  const { data, error } = await supabase
    .from('support_tickets')
    .update({ status: 'fechado' })
    .eq('id', ticketId)
    .select()
    .single()
  return { data, error }
}
