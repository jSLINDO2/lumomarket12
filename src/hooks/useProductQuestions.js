import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabaseClient.js'

/**
 * Perguntas públicas de um produto, com nome de quem perguntou,
 * atualizadas em tempo real (nova pergunta ou resposta aparece sem reload).
 */
export function useProductQuestions(productId) {
  const [questions, setQuestions] = useState([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    if (!productId) return
    setLoading(true)
    const { data, error } = await supabase
      .from('product_questions')
      .select('*')
      .eq('product_id', productId)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Erro ao buscar perguntas:', error.message)
      setQuestions([])
      setLoading(false)
      return
    }

    // product_questions.author_id referencia auth.users(id), não
    // profiles diretamente — por isso o PostgREST não consegue inferir
    // o embed automático (profiles:author_id(...)). Além disso, a RLS
    // de "profiles" só permite ver o PRÓPRIO perfil, então usamos a
    // view pública "public_profiles" (só nome + avatar) para buscar
    // o nome de quem perguntou, e juntamos aqui no cliente.
    const authorIds = [...new Set((data || []).map((q) => q.author_id))]
    let profilesById = {}
    if (authorIds.length > 0) {
      const { data: profilesData } = await supabase
        .from('public_profiles')
        .select('user_id, nome, avatar_url')
        .in('user_id', authorIds)
      profilesById = Object.fromEntries((profilesData || []).map((p) => [p.user_id, p]))
    }

    setQuestions((data || []).map((q) => ({
      ...q,
      profiles: { nome: profilesById[q.author_id]?.nome || 'Usuário', avatar_url: profilesById[q.author_id]?.avatar_url },
    })))
    setLoading(false)
  }, [productId])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    if (!productId) return
    const channel = supabase
      .channel(`product-questions-${productId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'product_questions', filter: `product_id=eq.${productId}` },
        () => load()
      )
      .subscribe()

    return () => supabase.removeChannel(channel)
  }, [productId, load])

  return { questions, loading, reload: load }
}

export async function askQuestion({ productId, storeId, authorId, pergunta }) {
  const { data, error } = await supabase
    .from('product_questions')
    .insert({ product_id: productId, store_id: storeId, author_id: authorId, pergunta: pergunta.trim() })
    .select()
    .single()
  return { data, error }
}

export async function answerQuestion(questionId, resposta) {
  const { data, error } = await supabase
    .from('product_questions')
    .update({ resposta: resposta.trim(), respondida_em: new Date().toISOString() })
    .eq('id', questionId)
    .select()
    .single()
  return { data, error }
}

export async function deleteQuestion(questionId) {
  const { error } = await supabase.from('product_questions').delete().eq('id', questionId)
  return { error }
}
