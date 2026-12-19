import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../auth/AuthProvider'
import { Aviso } from '../components/Campo'
import { supabase } from '../lib/supabase'
import { nombreRol, type Perfil, type Rol } from '../lib/tipos'

const roles: Rol[] = ['administrador', 'carga', 'consulta']

/** Solo administrador: asigna el rol de cada usuario. Los usuarios se crean en Supabase Auth. */
export function Usuarios() {
  const { perfil: yo } = useAuth()
  const queryClient = useQueryClient()

  const usuarios = useQuery({
    queryKey: ['perfiles'],
    queryFn: async () => {
      const { data, error } = await supabase.from('perfil').select('*').order('creado_en')
      if (error) throw error
      return data as Perfil[]
    },
  })

  const cambiarRol = useMutation({
    mutationFn: async ({ user_id, rol }: { user_id: string; rol: Rol | null }) => {
      const { error } = await supabase.from('perfil').update({ rol }).eq('user_id', user_id)
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['perfiles'] }),
  })

  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold">Usuarios</h1>
      <p className="text-sm text-stone-600">
        Para sumar a alguien, crealo en Supabase (Authentication &gt; Users) y después asignale el rol acá.
        Sin rol no ve ningún dato.
      </p>
      {usuarios.error && <Aviso>No se pudo leer la lista: {usuarios.error.message}</Aviso>}
      {cambiarRol.error && <Aviso>No se pudo cambiar el rol: {cambiarRol.error.message}</Aviso>}
      <ul className="divide-y divide-stone-200 rounded-xl border border-stone-200 bg-white">
        {usuarios.data?.map((u) => (
          <li key={u.user_id} className="flex flex-wrap items-center gap-3 px-4 py-3">
            <div className="mr-auto">
              <div className="font-medium">{u.nombre || u.email}</div>
              {u.nombre && <div className="text-sm text-stone-500">{u.email}</div>}
            </div>
            <select
              aria-label={`Rol de ${u.email}`}
              className="rounded-lg border border-stone-300 bg-white px-3 py-2"
              value={u.rol ?? ''}
              // Un administrador no se quita su propio rol, para no quedar sin nadie que administre.
              disabled={u.user_id === yo?.user_id || cambiarRol.isPending}
              onChange={(e) => cambiarRol.mutate({ user_id: u.user_id, rol: (e.target.value || null) as Rol | null })}
            >
              <option value="">Sin rol</option>
              {roles.map((r) => (
                <option key={r} value={r}>
                  {nombreRol[r]}
                </option>
              ))}
            </select>
          </li>
        ))}
      </ul>
    </section>
  )
}
