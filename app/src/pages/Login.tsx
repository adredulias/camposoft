import { useState, type FormEvent } from 'react'
import { Navigate, useLocation } from 'react-router'
import { useAuth } from '../auth/AuthProvider'
import { Aviso, Boton, Campo } from '../components/Campo'
import { supabase, supabaseConfigurado } from '../lib/supabase'

function traducirError(mensaje: string) {
  if (/invalid login credentials/i.test(mensaje)) return 'El email o la contraseña no son correctos.'
  if (/email not confirmed/i.test(mensaje)) return 'Todavía no confirmaste tu email. Revisá tu correo.'
  if (/fetch|network/i.test(mensaje)) return 'No hay conexión con el servidor. Revisá la señal e intentá de nuevo.'
  return mensaje
}

export function Login() {
  const { session, cargando } = useAuth()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [clave, setClave] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const [olvide, setOlvide] = useState(false)

  if (!cargando && session) {
    const desde = (location.state as { desde?: string } | null)?.desde ?? '/'
    return <Navigate to={desde} replace />
  }

  async function ingresar(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setEnviando(true)
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: clave })
    setEnviando(false)
    if (error) setError(traducirError(error.message))
  }

  async function recuperar(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setEnviando(true)
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/definir-clave`,
    })
    setEnviando(false)
    if (error) setError(traducirError(error.message))
    else setAviso('Si el email está registrado, te llega un enlace para elegir una contraseña nueva.')
  }

  return (
    <div className="flex min-h-dvh items-center justify-center px-4">
      <form
        onSubmit={olvide ? recuperar : ingresar}
        className="flex w-full max-w-sm flex-col gap-4 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm"
      >
        <div>
          <h1 className="text-2xl font-bold text-lime-900">La Carmelina</h1>
          <p className="text-stone-600">{olvide ? 'Recuperar contraseña' : 'Gestión de ganado'}</p>
        </div>

        {!supabaseConfigurado && (
          <Aviso>Falta configurar la conexión con Supabase (ver app/.env.example).</Aviso>
        )}
        {error && <Aviso>{error}</Aviso>}
        {aviso && <Aviso tipo="ok">{aviso}</Aviso>}

        <Campo
          etiqueta="Email"
          id="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        {!olvide && (
          <Campo
            etiqueta="Contraseña"
            id="clave"
            type="password"
            autoComplete="current-password"
            required
            value={clave}
            onChange={(e) => setClave(e.target.value)}
          />
        )}

        <Boton type="submit" disabled={enviando}>
          {enviando ? 'Enviando…' : olvide ? 'Enviarme el enlace' : 'Ingresar'}
        </Boton>

        <button
          type="button"
          className="text-sm text-lime-800 underline"
          onClick={() => {
            setOlvide(!olvide)
            setError(null)
            setAviso(null)
          }}
        >
          {olvide ? 'Volver a ingresar' : 'Olvidé mi contraseña'}
        </button>
      </form>
    </div>
  )
}
