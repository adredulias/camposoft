# Gestión de ganado · La Carmelina

PWA en React conectada a Supabase y publicada en Vercel, sin servidor propio.
El nombre del producto todavía no está definido.

```
app/                 PWA (React 19 + Vite + TypeScript + Tailwind)
  src/auth/          sesión, perfil y protección de rutas por rol
  src/pages/         login, definir contraseña, sin rol, inicio, usuarios
supabase/
  migrations/        tablas, permisos (RLS), triggers de validación e historial, árbol
  seed.sql           listas iniciales (categorías, subcategorías, razas, motivos, titulares)
  tests/             pruebas del esquema sobre un Postgres local
docs/                decisiones de implementación
```

## Roles

| Rol           | Ver | Alta y edición | Bajas | Usuarios y listas |
|---------------|-----|----------------|-------|-------------------|
| administrador | Sí  | Sí             | Sí    | Sí                |
| carga         | Sí  | Sí             | Sí    | No                |
| consulta      | Sí  | No             | No    | No                |

Un usuario sin rol puede entrar pero no ve datos. Los permisos los aplica la base
(Row Level Security); la app solo esconde lo que no corresponde.

## Puesta en marcha

1. **Supabase**: crear un proyecto. En *SQL Editor*, correr
   `supabase/migrations/20261219000000_esquema_inicial.sql` y después `supabase/seed.sql`
   (o `supabase db push` con la CLI).
2. **Cerrar el registro abierto**: *Authentication > Sign In / Providers > Email*,
   desactivar *Allow new users to sign up*.
3. **Primer administrador**: en *Authentication > Users > Add user*, crear el usuario con
   email y contraseña (marcar *Auto Confirm User*). Después, en *SQL Editor*:
   ```sql
   update public.perfil set rol = 'administrador', nombre = 'Adrian'
   where email = 'tu-email@ejemplo.com';
   ```
   El resto de los usuarios se crea igual y el rol se asigna desde la pantalla *Usuarios*.
4. **URL del sitio**: en *Authentication > URL Configuration*, poner la dirección de Vercel
   como *Site URL* y agregar `https://<tu-sitio>/definir-clave` en *Redirect URLs*
   (lo usa "Olvidé mi contraseña").
5. **App local**:
   ```bash
   cd app
   cp .env.example .env.local   # completar URL y clave publicable
   npm install
   npm run dev
   ```
6. **Vercel**: importar el repositorio con *Root Directory* `app`, y cargar
   `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` en *Environment Variables*.

## Pruebas del esquema

Con un Postgres local (no hace falta Supabase):

```bash
supabase/tests/correr.sh
```
