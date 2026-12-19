export type Rol = 'administrador' | 'carga' | 'consulta'

export const nombreRol: Record<Rol, string> = {
  administrador: 'Administrador',
  carga: 'Carga',
  consulta: 'Consulta',
}

export interface Perfil {
  user_id: string
  nombre: string
  email: string | null
  rol: Rol | null
  creado_en: string
}
