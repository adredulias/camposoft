import { Link } from 'react-router'
import { puedeCargar, useAuth } from '../auth/AuthProvider'
import { nombreRol } from '../lib/tipos'

export function Inicio() {
  const { perfil, rol } = useAuth()
  return (
    <section className="flex flex-col gap-3">
      <h1 className="text-2xl font-bold">Hola{perfil?.nombre ? `, ${perfil.nombre}` : ''}</h1>
      <p className="text-stone-600">
        Entraste con el rol <strong>{rol && nombreRol[rol]}</strong>.{' '}
        {puedeCargar(rol)
          ? 'Podés ver, cargar, editar y dar de baja animales.'
          : 'Podés consultar los animales, sin cambiarlos.'}
      </p>
      <Link to="/animales" className="self-start rounded-lg bg-lime-800 px-4 py-3 font-semibold text-white hover:bg-lime-900">
        Ver animales
      </Link>
    </section>
  )
}
