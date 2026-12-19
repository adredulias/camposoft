import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { useAuth } from '../auth/AuthProvider'
import { Aviso, Boton, Campo } from '../components/Campo'
import { Cargando } from '../components/Cargando'
import { supabase } from '../lib/supabase'

/** Pantalla a la que llega el enlace de "olvidé mi contraseña" (o de invitación). */
export function DefinirClave() {
  const { session, cargando, terminarRecuperacion } = useAuth()
  const navigate = useNavigate()
  const [clave, setClave] = useState('')
  const [repetida, setRepetida] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  if (cargando) return <Cargando />
  if (!session) return <Navigate to="/login" replace />

  async function guardar(e: FormEvent) {
    e.preventDefault()
    if (clave.length < 8) return setError('La contraseña tiene que tener al menos 8 caracteres.')
    if (clave !== repetida) return setError('Las dos contraseñas no coinciden.')
    setError(null)
    setEnviando(true)
    const { error } = await supabase.auth.updateUser({ password: clave })
    setEnviando(false)
    if (error) return setError(error.message)
    terminarRecuperacion()
    navigate('/', { replace: true })
  }

  return (
    <div className="flex min-h-dvh items-center justify-center px-4">
      <form onSubmit={guardar} className="flex w-full max-w-sm flex-col gap-4 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <h1 className="text-xl font-bold text-lime-900">Elegí tu contraseña</h1>
        {error && <Aviso>{error}</Aviso>}
        <Campo etiqueta="Contraseña nueva" id="clave" type="password" autoComplete="new-password" required value={clave} onChange={(e) => setClave(e.target.value)} />
        <Campo etiqueta="Repetila" id="repetida" type="password" autoComplete="new-password" required value={repetida} onChange={(e) => setRepetida(e.target.value)} />
        <Boton type="submit" disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar'}</Boton>
      </form>
    </div>
  )
}
