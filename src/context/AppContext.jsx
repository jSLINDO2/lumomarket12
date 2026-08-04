import { createContext, useContext, useMemo, useState, useCallback, useEffect } from 'react'
import { supabase } from '../lib/supabaseClient.js'

const AppContext = createContext(null)
const THEME_STORAGE_KEY = 'lumomarket-theme'

export function AppProvider({ children }) {
  // ---- Tema claro/escuro (persistido no navegador do visitante) ----
  const [theme, setTheme] = useState(() => {
    if (typeof window === 'undefined') return 'light'
    return localStorage.getItem(THEME_STORAGE_KEY) || 'light'
  })

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem(THEME_STORAGE_KEY, theme)
  }, [theme])

  const toggleTheme = useCallback(() => {
    setTheme((t) => (t === 'light' ? 'dark' : 'light'))
  }, [])

  // ---- Carrinho (mantido em memória local; não depende de login) ----
  const [cartItems, setCartItems] = useState([])

  // ---- Sessão / autenticação real via Supabase ----
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)

  // Carrega a sessão atual e escuta mudanças (login/logout em outras abas, refresh de token etc.)
  useEffect(() => {
    // Timeout de segurança: se a chamada de rede travar (ex: sem internet),
    // não deixa a tela presa em "Carregando..." para sempre.
    const safetyTimeout = setTimeout(() => setAuthLoading(false), 8000)

    supabase.auth.getSession().then(({ data: { session } }) => {
      clearTimeout(safetyTimeout)
      setSession(session)
      if (session?.user) loadProfile(session.user.id)
      else setAuthLoading(false)
    }).catch(() => {
      clearTimeout(safetyTimeout)
      setAuthLoading(false)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      if (session?.user) {
        loadProfile(session.user.id)
      } else {
        setProfile(null)
        setAuthLoading(false)
      }
    })

    return () => {
      listener.subscription.unsubscribe()
      clearTimeout(safetyTimeout)
    }
  }, [])

  // Atualiza o "último acesso" periodicamente enquanto a pessoa navega
  // logada — não em cada clique, só a cada 60s, para não sobrecarregar
  // o banco com updates excessivos.
  useEffect(() => {
    if (!session?.user) return

    const updateLastSeen = () => {
      supabase.from('profiles').update({ last_seen_at: new Date().toISOString() }).eq('user_id', session.user.id)
    }

    updateLastSeen()
    const interval = setInterval(updateLastSeen, 60000)
    return () => clearInterval(interval)
  }, [session?.user?.id])

  async function loadProfile(userId) {
    setAuthLoading(true)
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', userId)
      .single()

    if (error) {
      console.error('Erro ao carregar perfil:', error.message)
      setProfile(null)
    } else {
      setProfile(data)
    }
    setAuthLoading(false)
  }

  // ---- Cadastro ----
  const signUp = useCallback(async ({ nome, email, password }) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { nome },
        emailRedirectTo: `${window.location.origin}/confirmar-email`,
      },
    })
    return { data, error }
  }, [])

  // ---- Login ----
  const signIn = useCallback(async ({ email, password }) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    return { data, error }
  }, [])

  // ---- Login com Google ----
  const signInWithGoogle = useCallback(async () => {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    })
    return { data, error }
  }, [])

  // ---- Logout ----
  const signOut = useCallback(async () => {
    await supabase.auth.signOut()
    setProfile(null)
  }, [])

  // ---- Recuperação de senha ----
  const resetPassword = useCallback(async (email) => {
    const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/redefinir-senha`,
    })
    return { data, error }
  }, [])

  const updatePassword = useCallback(async (newPassword) => {
    const { data, error } = await supabase.auth.updateUser({ password: newPassword })
    return { data, error }
  }, [])

  const resendConfirmationEmail = useCallback(async (email) => {
    const { data, error } = await supabase.auth.resend({
      type: 'signup',
      email,
      options: { emailRedirectTo: `${window.location.origin}/confirmar-email` },
    })
    return { data, error }
  }, [])

  // ---- Carrinho ----
  const addToCart = useCallback((product) => {
    setCartItems((prev) => {
      const exists = prev.find((item) => item.id === product.id && item.variant_id === product.variant_id)
      if (exists) return prev
      return [...prev, product]
    })
  }, [])

  const removeFromCart = useCallback((productId, variantId = undefined) => {
    setCartItems((prev) => prev.filter((item) =>
      variantId === undefined ? item.id !== productId : !(item.id === productId && item.variant_id === variantId)
    ))
  }, [])

  const clearCart = useCallback(() => setCartItems([]), [])

  const cartTotal = useMemo(
    () => cartItems.reduce((sum, item) => sum + Number(item.preco || 0), 0),
    [cartItems]
  )

  const isLoggedIn = !!session?.user
  const isEmailConfirmed = !!profile?.email_confirmado
  const tipoConta = profile?.tipo_conta || null

  const value = useMemo(
    () => ({
      theme,
      toggleTheme,
      cartItems,
      addToCart,
      removeFromCart,
      clearCart,
      cartTotal,
      session,
      profile,
      authLoading,
      isLoggedIn,
      isEmailConfirmed,
      tipoConta,
      signUp,
      signIn,
      signInWithGoogle,
      signOut,
      resetPassword,
      updatePassword,
      resendConfirmationEmail,
      reloadProfile: () => session?.user && loadProfile(session.user.id),
    }),
    [
      theme, toggleTheme,
      cartItems, addToCart, removeFromCart, clearCart, cartTotal,
      session, profile, authLoading, isLoggedIn, isEmailConfirmed, tipoConta,
      signUp, signIn, signInWithGoogle, signOut, resetPassword, updatePassword, resendConfirmationEmail,
    ]
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp deve ser usado dentro de AppProvider')
  return ctx
}
