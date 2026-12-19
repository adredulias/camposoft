import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router'
import { Aviso } from '../components/Campo'
import { columnasListado, edad, limpiarBusqueda, type AnimalListado, type EstadoAnimal } from '../lib/animales'
import { useCatalogos, type ItemCatalogo } from '../lib/catalogos'
import { supabase } from '../lib/supabase'

const estados: { valor: EstadoAnimal; nombre: string }[] = [
  { valor: 'activo', nombre: 'Activos' },
  { valor: 'baja', nombre: 'Bajas' },
  { valor: 'externo', nombre: 'Externos' },
]

function Filtro({ etiqueta, nombre, opciones, valor, cambiar, todas = 'Todas' }: {
  etiqueta: string
  todas?: string
  nombre: string
  opciones: ItemCatalogo[]
  valor: string
  cambiar: (nombre: string, valor: string) => void
}) {
  return (
    <label className="flex flex-col gap-1 text-sm font-medium text-stone-700">
      {etiqueta}
      <select
        className="rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-base font-normal"
        value={valor}
        onChange={(e) => cambiar(nombre, e.target.value)}
      >
        <option value="">{todas}</option>
        {opciones.map((o) => (
          <option key={o.id} value={o.id}>
            {o.nombre}
          </option>
        ))}
      </select>
    </label>
  )
}

export function Animales() {
  // Los filtros viven en la URL: se pueden compartir y sobreviven al volver atrás.
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const estado = (params.get('estado') ?? 'activo') as EstadoAnimal
  const categoria = params.get('categoria') ?? ''
  const subcategoria = params.get('subcategoria') ?? ''
  const titular = params.get('titular') ?? ''

  const cambiar = (nombre: string, valor: string) => {
    // Se parte de la URL actual y no del render, para no perder cambios hechos muy seguidos.
    const p = new URLSearchParams(window.location.search)
    if (valor) p.set(nombre, valor)
    else p.delete(nombre)
    setParams(p, { replace: true })
  }

  const catalogos = useCatalogos()

  const animales = useQuery({
    queryKey: ['animales', { q, estado, categoria, subcategoria, titular }],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      let consulta = supabase.from('animal').select(columnasListado).eq('estado', estado)
      const texto = limpiarBusqueda(q)
      if (texto) {
        consulta = consulta.or(
          ['rp', 'nombre', 'caravana_electronica', 'caravana_visual'].map((c) => `${c}.ilike.*${texto}*`).join(','),
        )
      }
      if (categoria) consulta = consulta.eq('categoria_id', categoria)
      if (subcategoria) consulta = consulta.eq('subcategoria_id', subcategoria)
      if (titular) consulta = consulta.eq('titular_id', titular)
      const { data, error } = await consulta.order('rp', { nullsFirst: false }).limit(500)
      if (error) throw error
      return data as unknown as AnimalListado[]
    },
  })

  const lista = animales.data ?? []

  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-baseline gap-3">
        <h1 className="text-2xl font-bold">Animales</h1>
        {animales.data && (
          <span className="text-stone-500" aria-live="polite">
            {lista.length} {lista.length === 1 ? 'animal' : 'animales'}
          </span>
        )}
      </div>

      <div className="flex gap-1 rounded-lg bg-stone-200 p-1" role="tablist" aria-label="Estado">
        {estados.map((e) => (
          <button
            key={e.valor}
            role="tab"
            aria-selected={estado === e.valor}
            onClick={() => cambiar('estado', e.valor === 'activo' ? '' : e.valor)}
            className={`flex-1 rounded-md px-3 py-2 text-sm font-medium ${
              estado === e.valor ? 'bg-white shadow-sm' : 'text-stone-600'
            }`}
          >
            {e.nombre}
          </button>
        ))}
      </div>

      <input
        type="search"
        aria-label="Buscar"
        placeholder="Buscar por caravana, RP o nombre"
        className="rounded-lg border border-stone-300 bg-white px-3 py-3 text-base"
        value={q}
        onChange={(e) => cambiar('q', e.target.value)}
      />

      {catalogos.data && (
        <div className="grid grid-cols-3 gap-2">
          <Filtro etiqueta="Categoría" nombre="categoria" opciones={catalogos.data.categorias} valor={categoria} cambiar={cambiar} />
          <Filtro etiqueta="Subcategoría" nombre="subcategoria" opciones={catalogos.data.subcategorias} valor={subcategoria} cambiar={cambiar} />
          <Filtro etiqueta="Titular" nombre="titular" opciones={catalogos.data.titulares} valor={titular} cambiar={cambiar} todas="Todos" />
        </div>
      )}

      {(animales.error || catalogos.error) && (
        <Aviso>No se pudieron leer los animales: {(animales.error ?? catalogos.error)!.message}</Aviso>
      )}
      {animales.isPending && <p className="text-stone-500">Cargando…</p>}
      {animales.data && lista.length === 0 && (
        <p className="rounded-lg border border-dashed border-stone-300 bg-white p-4 text-stone-500">
          No hay animales con estos filtros.
        </p>
      )}

      {lista.length > 0 && (
        <>
          {/* Celular: tarjetas */}
          <ul className="flex flex-col gap-2 md:hidden">
            {lista.map((a) => (
              <li key={a.id} className="rounded-xl border border-stone-200 bg-white p-3">
                <div className="flex items-baseline gap-2">
                  <span className="text-lg font-bold">{a.rp ?? 'Sin RP'}</span>
                  {a.nombre && <span className="text-stone-600">{a.nombre}</span>}
                  <span className="ml-auto text-sm text-stone-500">{a.sexo === 'H' ? 'Hembra' : 'Macho'}</span>
                </div>
                <div className="mt-1 flex flex-wrap gap-x-3 text-sm text-stone-600">
                  <span>{a.categoria?.descripcion ?? '—'}</span>
                  {a.subcategoria && <span>{a.subcategoria.codigo}</span>}
                  <span>{edad(a.fecha_nacimiento)}</span>
                  {a.titular && <span>{a.titular.nombre}</span>}
                  {(a.caravana_visual || a.caravana_electronica) && (
                    <span>Caravana {a.caravana_visual ?? a.caravana_electronica}</span>
                  )}
                </div>
              </li>
            ))}
          </ul>

          {/* Computadora: tabla */}
          <div className="hidden overflow-x-auto rounded-xl border border-stone-200 bg-white md:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-stone-100 text-stone-600">
                <tr>
                  {['RP', 'Nombre', 'Caravana', 'Sexo', 'Categoría', 'Subcat.', 'Raza', 'Edad', 'Titular'].map((t) => (
                    <th key={t} className="px-3 py-2 font-medium">
                      {t}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {lista.map((a) => (
                  <tr key={a.id} className="hover:bg-lime-50">
                    <td className="px-3 py-2 font-semibold">{a.rp ?? '—'}</td>
                    <td className="px-3 py-2">{a.nombre || '—'}</td>
                    <td className="px-3 py-2">{a.caravana_visual ?? a.caravana_electronica ?? '—'}</td>
                    <td className="px-3 py-2">{a.sexo}</td>
                    <td className="px-3 py-2">{a.categoria?.descripcion ?? '—'}</td>
                    <td className="px-3 py-2">{a.subcategoria?.codigo ?? '—'}</td>
                    <td className="px-3 py-2">{a.raza?.descripcion ?? '—'}</td>
                    <td className="px-3 py-2">{edad(a.fecha_nacimiento)}</td>
                    <td className="px-3 py-2">{a.titular?.nombre ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  )
}
