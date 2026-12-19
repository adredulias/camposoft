export type EstadoAnimal = 'activo' | 'baja' | 'externo'

export interface AnimalListado {
  id: string
  caravana_electronica: string | null
  caravana_visual: string | null
  rp: string | null
  nombre: string | null
  sexo: 'H' | 'M'
  fecha_nacimiento: string | null
  estado: EstadoAnimal
  categoria: { descripcion: string } | null
  subcategoria: { codigo: string } | null
  raza: { descripcion: string } | null
  titular: { nombre: string } | null
}

export const columnasListado =
  'id, caravana_electronica, caravana_visual, rp, nombre, sexo, fecha_nacimiento, estado, ' +
  'categoria(descripcion), subcategoria(codigo), raza(descripcion), titular(nombre)'

/** Edad legible a partir de la fecha de nacimiento (no se guarda en la base). */
export function edad(fechaNacimiento: string | null, hoy = new Date()): string {
  if (!fechaNacimiento) return '—'
  const nac = new Date(fechaNacimiento + 'T00:00:00')
  let meses = (hoy.getFullYear() - nac.getFullYear()) * 12 + (hoy.getMonth() - nac.getMonth())
  if (hoy.getDate() < nac.getDate()) meses--
  if (meses < 0) return '—'
  if (meses < 24) return `${meses} ${meses === 1 ? 'mes' : 'meses'}`
  const anios = Math.floor(meses / 12)
  return `${anios} años`
}

/** Quita caracteres que rompen el filtro "or" de PostgREST. */
export function limpiarBusqueda(texto: string) {
  return texto.trim().replace(/[,()*%\\]/g, ' ').replace(/\s+/g, ' ')
}
