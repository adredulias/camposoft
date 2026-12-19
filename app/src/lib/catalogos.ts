import { useQuery } from '@tanstack/react-query'
import { supabase } from './supabase'

export interface ItemCatalogo {
  id: number
  nombre: string
}

/** Catálogos chicos que casi no cambian: se leen una vez por sesión. */
export function useCatalogos() {
  return useQuery({
    queryKey: ['catalogos'],
    staleTime: Infinity,
    queryFn: async () => {
      const [categorias, subcategorias, razas, titulares] = await Promise.all([
        supabase.from('categoria').select('id, descripcion, sexo').order('id'),
        supabase.from('subcategoria').select('id, codigo').order('id'),
        supabase.from('raza').select('id, descripcion').order('descripcion'),
        supabase.from('titular').select('id, nombre').order('nombre'),
      ])
      for (const r of [categorias, subcategorias, razas, titulares]) if (r.error) throw r.error
      return {
        categorias: categorias.data!.map((c) => ({ id: c.id, nombre: c.descripcion, sexo: c.sexo as 'H' | 'M' | null })),
        subcategorias: subcategorias.data!.map((s) => ({ id: s.id, nombre: s.codigo })),
        razas: razas.data!.map((r) => ({ id: r.id, nombre: r.descripcion })),
        titulares: titulares.data!.map((t) => ({ id: t.id, nombre: t.nombre })),
      }
    },
  })
}
