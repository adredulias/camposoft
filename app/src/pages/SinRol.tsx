import { Navigate } from 'react-router'
import { useAuth } from '../auth/AuthProvider'
import { Cargando } from '../components/Cargando'

export function SinRol() {
  const { session, rol, cargando, perfil, salir } = useAuth()
  if (cargando) return <Cargando />
  if (!session) return <Navigate to="/login" replace />
  if (rol) return <Navigate to="/" replace />

  return (
    <div className="flex min-h-dvh items-center justify-center px-4">
      <div className="flex max-w-sm flex-col gap-4 rounded-2xl border border-stone-200 bg-white p-6 text-center shadow-sm">
        <h1 className="text-xl font-bold text-lime-900">Falta tu permiso</h1>
        <p className="text-stone-600">
          Tu usuario ({perfil?.email ?? session.user.email}) existe, pero el administrador todavía no te asignó un rol.
          Avisale para que te habilite.
        </p>
        <button onClick={salir} className="text-lime-800 underline">
          Salir
        </button>
      </div>
    </div>
  )
}
