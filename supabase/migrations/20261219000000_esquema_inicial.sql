-- Esquema inicial del MVP de gestión de ganado.
-- Sigue el "Modelo de datos unificado del ganado (MVP)" y la arquitectura aprobada:
-- tabla central animal (con madre_id y padre_id), registros (movimiento, medicion,
-- animal_cambio), catálogos, perfiles con rol y permisos por Row Level Security.

-- ---------------------------------------------------------------------------
-- Perfiles y roles
-- ---------------------------------------------------------------------------

create table public.perfil (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  nombre     text not null default '',
  email      text,
  -- null = sin rol asignado: el usuario puede entrar pero no ve datos.
  rol        text check (rol in ('administrador', 'carga', 'consulta')),
  creado_en  timestamptz not null default now()
);

comment on table public.perfil is 'Usuario de la app y su rol. Se crea solo al dar de alta un usuario en Supabase Auth.';

-- Rol del usuario actual. security definer para poder leer perfil desde las
-- políticas RLS sin caer en recursión.
create function public.mi_rol()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select rol from public.perfil where user_id = auth.uid();
$$;

create function public.es_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.mi_rol() = 'administrador', false);
$$;

create function public.puede_ver()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.mi_rol() is not null;
$$;

create function public.puede_cargar()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.mi_rol() in ('administrador', 'carga'), false);
$$;

-- Al crear un usuario en Auth (invitación del administrador) se crea su perfil sin rol.
create function public.crear_perfil_de_usuario()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.perfil (user_id, nombre, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'nombre', ''),
    new.email
  );
  return new;
end;
$$;

create trigger al_crear_usuario
  after insert on auth.users
  for each row execute function public.crear_perfil_de_usuario();

-- ---------------------------------------------------------------------------
-- Catálogos
-- ---------------------------------------------------------------------------

create table public.categoria (
  id          smallint generated always as identity primary key,
  descripcion text not null unique,
  sexo        char(1) check (sexo in ('H', 'M'))
);

create table public.subcategoria (
  id          smallint generated always as identity primary key,
  codigo      text not null unique,
  descripcion text not null
);

create table public.raza (
  id          smallint generated always as identity primary key,
  descripcion text not null unique
);

create table public.motivo_movimiento (
  id          smallint generated always as identity primary key,
  descripcion text not null,
  tipo        text not null check (tipo in ('alta', 'baja')),
  unique (descripcion, tipo)
);

create table public.establecimiento (
  id           integer generated always as identity primary key,
  nombre       text not null unique,
  razon_social text,
  cuit         text,
  renspa       text,
  provincia    text,
  localidad    text,
  es_propio    boolean not null default false
);

create table public.titular (
  id     smallint generated always as identity primary key,
  nombre text not null unique,
  cuit   text,
  renspa text
);

-- ---------------------------------------------------------------------------
-- Animal
-- ---------------------------------------------------------------------------

create table public.animal (
  id                   uuid primary key default gen_random_uuid(),
  id_planilla          integer,
  caravana_electronica varchar(15) unique,
  caravana_visual      varchar(30),
  rp                   varchar(20),
  nombre               varchar(60),
  sexo                 char(1) not null check (sexo in ('H', 'M')),
  fecha_nacimiento     date,
  categoria_id         smallint references public.categoria (id),
  subcategoria_id      smallint references public.subcategoria (id),
  raza_id              smallint references public.raza (id),
  color                varchar(40),
  hba                  varchar(20),
  madre_id             uuid references public.animal (id) on delete set null,
  padre_id             uuid references public.animal (id) on delete set null,
  titular_id           smallint references public.titular (id),
  es_externo           boolean not null default false,
  -- activo: en el rodeo. baja: salió (el motivo está en movimiento). externo: solo para el árbol.
  estado               text not null default 'activo' check (estado in ('activo', 'baja', 'externo')),
  notas                text,
  creado_en            timestamptz not null default now(),
  modificado_en        timestamptz not null default now(),
  modificado_por       uuid references public.perfil (user_id) default auth.uid(),
  constraint externo_coherente check (es_externo = (estado = 'externo')),
  -- Los animales del rodeo necesitan categoría; los externos (toros de IA) pueden no tenerla.
  constraint categoria_si_no_externo check (es_externo or categoria_id is not null)
);

create index animal_madre_idx on public.animal (madre_id);
create index animal_padre_idx on public.animal (padre_id);
create index animal_rp_idx on public.animal (rp);
create index animal_estado_idx on public.animal (estado);

comment on column public.animal.id_planilla is 'Correlativo "ID Electrónico" de la planilla Rama, solo para la migración.';
comment on column public.animal.hba is 'Número de registro genealógico (Herd Book), solo PP.';

-- Validaciones de genealogía: madre hembra, padre macho, sin ciclos, madre nacida antes.
create function public.validar_animal()
returns trigger
language plpgsql
as $$
declare
  v_sexo  char(1);
  v_nac   date;
begin
  if new.madre_id is not null then
    if new.madre_id = new.id then
      raise exception 'Un animal no puede ser su propia madre';
    end if;
    select sexo, fecha_nacimiento into v_sexo, v_nac from public.animal where id = new.madre_id;
    if v_sexo is distinct from 'H' then
      raise exception 'La madre tiene que ser hembra';
    end if;
    if v_nac is not null and new.fecha_nacimiento is not null and v_nac >= new.fecha_nacimiento then
      raise exception 'La madre tiene que haber nacido antes que la cría';
    end if;
  end if;

  if new.padre_id is not null then
    if new.padre_id = new.id then
      raise exception 'Un animal no puede ser su propio padre';
    end if;
    select sexo into v_sexo from public.animal where id = new.padre_id;
    if v_sexo is distinct from 'M' then
      raise exception 'El padre tiene que ser macho';
    end if;
  end if;

  -- Evita ciclos: ni la madre ni el padre pueden ser descendientes de este animal.
  if tg_op = 'UPDATE' and (new.madre_id is not null or new.padre_id is not null) then
    if exists (
      with recursive descendientes as (
        select id from public.animal where madre_id = new.id or padre_id = new.id
        union
        select a.id from public.animal a
        join descendientes d on a.madre_id = d.id or a.padre_id = d.id
      )
      select 1 from descendientes where id in (new.madre_id, new.padre_id)
    ) then
      raise exception 'La madre o el padre no puede ser un descendiente del animal';
    end if;
  end if;

  new.modificado_en := now();
  if auth.uid() is not null then
    new.modificado_por := auth.uid();
  end if;
  return new;
end;
$$;

create trigger validar_animal
  before insert or update on public.animal
  for each row execute function public.validar_animal();

-- ---------------------------------------------------------------------------
-- Registros: movimientos, mediciones e historial de cambios
-- ---------------------------------------------------------------------------

create table public.movimiento (
  id                 uuid primary key default gen_random_uuid(),
  animal_id          uuid not null references public.animal (id) on delete cascade,
  fecha              date not null,
  motivo_id          smallint not null references public.motivo_movimiento (id),
  establecimiento_id integer references public.establecimiento (id),
  notas              text,
  usuario_id         uuid references public.perfil (user_id) default auth.uid(),
  creado_en          timestamptz not null default now()
);

create index movimiento_animal_idx on public.movimiento (animal_id);

create table public.medicion (
  id         uuid primary key default gen_random_uuid(),
  animal_id  uuid not null references public.animal (id) on delete cascade,
  tipo       text not null check (tipo in (
               'peso_nacimiento', 'peso_destete', 'peso_12m', 'peso_18m',
               'peso_final', 'peso', 'circ_escrotal', 'condicion_corporal')),
  fecha      date not null,
  valor      numeric(7, 2) not null,
  unidad     text not null check (unidad in ('kg', 'cm', 'pts')),
  usuario_id uuid references public.perfil (user_id) default auth.uid(),
  creado_en  timestamptz not null default now()
);

create index medicion_animal_idx on public.medicion (animal_id);

create table public.animal_cambio (
  id             bigint generated always as identity primary key,
  animal_id      uuid not null references public.animal (id) on delete cascade,
  campo          text not null,
  valor_anterior text,
  valor_nuevo    text,
  usuario_id     uuid references public.perfil (user_id),
  fecha          timestamptz not null default now()
);

create index animal_cambio_animal_idx on public.animal_cambio (animal_id, fecha desc);

-- Historial: un registro por campo cambiado. Lo llena la base, no la pantalla.
create function public.registrar_cambios_animal()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_viejo jsonb := to_jsonb(old) - array['modificado_en', 'modificado_por', 'creado_en'];
  v_nuevo jsonb := to_jsonb(new) - array['modificado_en', 'modificado_por', 'creado_en'];
  v_campo text;
begin
  for v_campo in select jsonb_object_keys(v_nuevo) loop
    if v_viejo -> v_campo is distinct from v_nuevo -> v_campo then
      insert into public.animal_cambio (animal_id, campo, valor_anterior, valor_nuevo, usuario_id)
      values (new.id, v_campo, v_viejo ->> v_campo, v_nuevo ->> v_campo, auth.uid());
    end if;
  end loop;
  return new;
end;
$$;

create trigger registrar_cambios_animal
  after update on public.animal
  for each row execute function public.registrar_cambios_animal();

-- Baja en un solo paso: registra el movimiento y pasa el animal a estado baja.
-- security invoker: respeta los permisos RLS de quien la llama.
create function public.registrar_baja(
  p_animal_id          uuid,
  p_fecha              date,
  p_motivo_id          smallint,
  p_establecimiento_id integer default null,
  p_notas              text default null
)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if not exists (
    select 1 from public.motivo_movimiento where id = p_motivo_id and tipo = 'baja'
  ) then
    raise exception 'El motivo no es un motivo de baja';
  end if;

  update public.animal set estado = 'baja'
  where id = p_animal_id and estado = 'activo';
  if not found then
    raise exception 'El animal no existe o no está activo';
  end if;

  insert into public.movimiento (animal_id, fecha, motivo_id, establecimiento_id, notas)
  values (p_animal_id, p_fecha, p_motivo_id, p_establecimiento_id, p_notas)
  returning id into v_id;

  return v_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Árbol genealógico: ancestros hasta N generaciones y crías directas.
-- ---------------------------------------------------------------------------

create function public.arbol_genealogico(p_animal_id uuid, p_generaciones int default 3)
returns table (
  id        uuid,
  hijo_id   uuid,   -- de quién es madre o padre (null para el animal consultado y sus crías)
  relacion  text,   -- 'animal', 'madre', 'padre' o 'cria'
  nivel     int,    -- 0 = animal, 1 = padres, 2 = abuelos, -1 = crías
  rp        varchar,
  nombre    varchar,
  sexo      char,
  fecha_nacimiento date,
  hba       varchar,
  es_externo boolean,
  estado    text
)
language sql
stable
set search_path = ''
as $$
  with recursive ancestros as (
    select a.id, null::uuid as hijo_id, 'animal'::text as relacion, 0 as nivel
    from public.animal a where a.id = p_animal_id
    union all
    select p.id, anc.id, case when p.id = h.madre_id then 'madre' else 'padre' end, anc.nivel + 1
    from ancestros anc
    join public.animal h on h.id = anc.id
    join public.animal p on p.id in (h.madre_id, h.padre_id)
    where anc.nivel < p_generaciones
  ),
  nodos as (
    select * from ancestros
    union all
    select c.id, p_animal_id, 'cria', -1
    from public.animal c
    where c.madre_id = p_animal_id or c.padre_id = p_animal_id
  )
  select n.id, n.hijo_id, n.relacion, n.nivel,
         a.rp, a.nombre, a.sexo, a.fecha_nacimiento, a.hba, a.es_externo, a.estado
  from nodos n join public.animal a on a.id = n.id
  order by n.nivel desc, n.relacion;
$$;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.perfil            enable row level security;
alter table public.categoria         enable row level security;
alter table public.subcategoria      enable row level security;
alter table public.raza              enable row level security;
alter table public.motivo_movimiento enable row level security;
alter table public.establecimiento   enable row level security;
alter table public.titular           enable row level security;
alter table public.animal            enable row level security;
alter table public.movimiento        enable row level security;
alter table public.medicion          enable row level security;
alter table public.animal_cambio     enable row level security;

-- Perfil: cada uno ve el suyo; el administrador ve y cambia todos.
create policy perfil_ver on public.perfil
  for select to authenticated
  using (user_id = auth.uid() or public.es_admin());

create policy perfil_admin_actualiza on public.perfil
  for update to authenticated
  using (public.es_admin())
  with check (public.es_admin());

-- Catálogos: los ve cualquier usuario con rol; los cambia el administrador.
do $$
declare
  t text;
begin
  foreach t in array array['categoria', 'subcategoria', 'raza', 'motivo_movimiento', 'establecimiento', 'titular'] loop
    execute format('create policy %1$s_ver on public.%1$I for select to authenticated using (public.puede_ver())', t);
    execute format('create policy %1$s_admin on public.%1$I for all to authenticated using (public.es_admin()) with check (public.es_admin())', t);
  end loop;
end;
$$;

-- Animales y registros: los cargan los roles administrador y carga; borra solo el administrador.
-- Quien carga también puede agregar un establecimiento nuevo (comprador o destino de una baja).
create policy establecimiento_carga on public.establecimiento
  for insert to authenticated with check (public.puede_cargar());

create policy animal_ver on public.animal
  for select to authenticated using (public.puede_ver());
create policy animal_alta on public.animal
  for insert to authenticated with check (public.puede_cargar());
create policy animal_editar on public.animal
  for update to authenticated using (public.puede_cargar()) with check (public.puede_cargar());
create policy animal_borrar on public.animal
  for delete to authenticated using (public.es_admin());

create policy movimiento_ver on public.movimiento
  for select to authenticated using (public.puede_ver());
create policy movimiento_alta on public.movimiento
  for insert to authenticated with check (public.puede_cargar());
create policy movimiento_borrar on public.movimiento
  for delete to authenticated using (public.es_admin());

create policy medicion_ver on public.medicion
  for select to authenticated using (public.puede_ver());
create policy medicion_alta on public.medicion
  for insert to authenticated with check (public.puede_cargar());
create policy medicion_editar on public.medicion
  for update to authenticated using (public.puede_cargar()) with check (public.puede_cargar());
create policy medicion_borrar on public.medicion
  for delete to authenticated using (public.es_admin());

-- El historial solo se lee; lo escribe el trigger.
create policy animal_cambio_ver on public.animal_cambio
  for select to authenticated using (public.puede_ver());

-- Nadie sin login toca nada.
revoke all on all tables in schema public from anon;
revoke execute on all functions in schema public from anon, public;
grant execute on function public.mi_rol(), public.es_admin(), public.puede_ver(), public.puede_cargar(),
  public.registrar_baja(uuid, date, smallint, integer, text), public.arbol_genealogico(uuid, int)
  to authenticated;
