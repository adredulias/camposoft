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
      <p className="rounded-lg border border-dashed border-stone-300 bg-white p-4 text-stone-500">
        El listado de animales llega en el próximo paso.
      </p>
    </section>
  )
}
