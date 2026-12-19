-- Listas iniciales, tomadas del modelo de datos unificado y de la planilla Rama.

insert into public.categoria (descripcion, sexo) values
  ('Ternero', 'M'), ('Ternera', 'H'), ('Vaquillona', 'H'),
  ('Vaca', 'H'), ('Novillo', 'M'), ('Toro', 'M');

insert into public.subcategoria (codigo, descripcion) values
  ('PP', 'Puro Pedigree'), ('PC', 'Puro Controlado'),
  ('Base', 'Base'), ('General', 'General');

insert into public.raza (descripcion) values
  ('Angus Negra'), ('Angus Colorada'), ('Angus MAS'),
  ('Hereford'), ('Careta'), ('Holando'), ('Otra');

insert into public.motivo_movimiento (descripcion, tipo) values
  ('Nacimiento', 'alta'), ('Compra', 'alta'), ('Ingreso desde otro campo', 'alta'),
  ('Venta', 'baja'), ('Muerte', 'baja'), ('Faena para consumo', 'baja'),
  ('Robo o pérdida', 'baja'), ('Traslado a otro campo', 'baja');

insert into public.titular (nombre) values ('Mariela'), ('Miguel');

insert into public.establecimiento (nombre, es_propio) values ('La Carmelina', true);
