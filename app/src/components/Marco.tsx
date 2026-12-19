import { NavLink, Outlet } from 'react-router'
import { useAuth } from '../auth/AuthProvider'
import { nombreRol } from '../lib/tipos'

/** Encabezado y navegación común a las pantallas con sesión. */
export function Marco() {
  const { perfil, rol, salir } = useAuth()
  const enlace = ({ isActive }: { isActive: boolean }) =>
    `rounded-md px-3 py-2 ${isActive ? 'bg-lime-900 text-white' : 'text-lime-50 hover:bg-lime-700'}`

  return (
    <div className="min-h-dvh">
      <header className="bg-lime-800 text-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-2 px-4 py-3">
          <span className="mr-auto text-lg font-bold">La Carmelina</span>
          <nav className="flex gap-1 text-sm font-medium">
            <NavLink to="/" end className={enlace}>
              Inicio
            </NavLink>
            <NavLink to="/animales" className={enlace}>
              Animales
            </NavLink>
            {rol === 'administrador' && (
              <NavLink to="/usuarios" className={enlace}>
                Usuarios
              </NavLink>
            )}
          </nav>
          <div className="flex items-center gap-2 text-sm">
            <span className="hidden sm:inline">
              {perfil?.nombre || perfil?.email} · {rol && nombreRol[rol]}
            </span>
            <button onClick={salir} className="rounded-md border border-lime-600 px-3 py-2 hover:bg-lime-700">
              Salir
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  )
}
