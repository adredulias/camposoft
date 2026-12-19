import type { Session } from '@supabase/supabase-js'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { supabase } from '../lib/supabase'
import type { Perfil, Rol } from '../lib/tipos'

interface AuthContexto {
  cargando: boolean
  session: Session | null
  perfil: Perfil | null
  rol: Rol | null
  /** true si llegó desde el enlace de "olvidé mi contraseña" y tiene que elegir una nueva. */
  recuperandoClave: boolean
  terminarRecuperacion: () => void
  salir: () => Promise<void>
}

const Contexto = createContext<AuthContexto | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [sesionLista, setSesionLista] = useState(false)
  const [recuperandoClave, setRecuperandoClave] = useState(false)
  const queryClient = useQueryClient()

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setSesionLista(true)
    })
    const { data } = supabase.auth.onAuthStateChange((evento, nueva) => {
      setSession(nueva)
      if (evento === 'PASSWORD_RECOVERY') setRecuperandoClave(true)
      if (evento === 'SIGNED_OUT') queryClient.clear()
    })
    return () => data.subscription.unsubscribe()
  }, [queryClient])

  const userId = session?.user.id
  const perfilQuery = useQuery({
    queryKey: ['perfil', userId],
    enabled: Boolean(userId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('perfil')
        .select('*')
        .eq('user_id', userId!)
        .maybeSingle()
      if (error) throw error
      return data as Perfil | null
    },
  })

  const valor: AuthContexto = {
    cargando: !sesionLista || (Boolean(userId) && perfilQuery.isPending),
    session,
    perfil: perfilQuery.data ?? null,
    rol: perfilQuery.data?.rol ?? null,
    recuperandoClave,
    terminarRecuperacion: () => setRecuperandoClave(false),
    salir: async () => {
      await supabase.auth.signOut()
    },
  }

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>
}

export function useAuth() {
  const ctx = useContext(Contexto)
  if (!ctx) throw new Error('useAuth tiene que usarse dentro de AuthProvider')
  return ctx
}

export function puedeCargar(rol: Rol | null) {
  return rol === 'administrador' || rol === 'carga'
}
