import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

export const supabaseConfigurado = Boolean(url && key)

// Si faltan las variables se crea un cliente apuntando a una URL inválida; la
// pantalla de login avisa que falta la configuración.
export const supabase = createClient(url ?? 'http://localhost', key ?? 'sin-clave')
