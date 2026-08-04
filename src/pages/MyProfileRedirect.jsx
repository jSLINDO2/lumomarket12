import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useApp } from '../context/AppContext.jsx'
import { supabase } from '../lib/supabaseClient.js'

/**
 * Atalho para "/loja/:storeId" do próprio usuário logado — usado pelo
 * link "Meu Perfil" no menu da conta, que não precisa saber o storeId
 * de antemão.
 */
export default function MyProfileRedirect() {
  const { session } = useApp()
  const [storeId, setStoreId] = useState(undefined)

  useEffect(() => {
    async function load() {
      if (!session?.user) {
        setStoreId(null)
        return
      }
      const { data } = await supabase
        .from('stores')
        .select('id')
        .eq('user_id', session.user.id)
        .maybeSingle()
      setStoreId(data?.id || null)
    }
    load()
  }, [session?.user])

  if (storeId === undefined) {
    return <div className="container page-section"><p className="text-secondary">Carregando...</p></div>
  }

  if (!storeId) {
    return <Navigate to="/conta/configuracoes" replace />
  }

  return <Navigate to={`/loja/${storeId}`} replace />
}
