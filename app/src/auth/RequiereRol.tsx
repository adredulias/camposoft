import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { Cargando } from '../components/Cargando'
import type { Rol } from '../lib/tipos'
import { useAuth } from './AuthProvider'

/**
 * Protege una ruta. Sin sesión manda al login; sin rol muestra el aviso de espera;
 * con un rol que no está en `roles` vuelve al inicio.
 * Es solo comodidad de pantalla: los permisos reales los aplica la base (RLS).
 */
export function RequiereRol({ roles, children }: { roles?: Rol[]; children: ReactNode }) {
  const { cargando, session, rol, recuperandoClave } = useAuth()
  const location = useLocation()

  if (cargando) return <Cargando />
  if (!session) return <Navigate to="/login" replace state={{ desde: location.pathname }} />
  if (recuperandoClave) return <Navigate to="/definir-clave" replace />
  if (!rol) return <Navigate to="/sin-rol" replace />
  if (roles && !roles.includes(rol)) return <Navigate to="/" replace />
  return children
}
