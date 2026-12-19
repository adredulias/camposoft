-- Prueba de permisos por rol, validaciones de genealogía, historial, baja y árbol.
-- Ver supabase/tests/correr.sh. Las líneas "esperado error" deben fallar.
\set ON_ERROR_STOP 0
insert into auth.users(id,email) values
 ('00000000-0000-0000-0000-00000000000a','admin@x'),('00000000-0000-0000-0000-00000000000c','carga@x'),('00000000-0000-0000-0000-00000000000e','cons@x'),('00000000-0000-0000-0000-00000000000f','nada@x');
update perfil set rol='administrador' where email='admin@x';
update perfil set rol='carga' where email='carga@x';
update perfil set rol='consulta' where email='cons@x';
set role authenticated;
-- carga user
set request.jwt.claim.sub='00000000-0000-0000-0000-00000000000c';
insert into animal(id,rp,sexo,categoria_id,fecha_nacimiento) values ('10000000-0000-0000-0000-000000000001','A1','H',4,'2018-01-01');
insert into animal(id,rp,sexo,es_externo,estado) values ('10000000-0000-0000-0000-000000000002','Heredero','M',true,'externo');
insert into animal(id,rp,sexo,categoria_id,fecha_nacimiento,madre_id,padre_id) values ('10000000-0000-0000-0000-000000000003','A1','H',2,'2024-05-01','10000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000002');
\echo 'esperado error: padre hembra'
insert into animal(rp,sexo,categoria_id,padre_id) values ('X','M',1,'10000000-0000-0000-0000-000000000001');
\echo 'esperado error: madre nacida despues'
insert into animal(rp,sexo,categoria_id,fecha_nacimiento,madre_id) values ('X','M',1,'2010-01-01','10000000-0000-0000-0000-000000000001');
\echo 'esperado error: ciclo'
update animal set madre_id='10000000-0000-0000-0000-000000000003', fecha_nacimiento=null where id='10000000-0000-0000-0000-000000000001';
update animal set nombre='Manchada', color='negra' where id='10000000-0000-0000-0000-000000000003';
select campo, valor_anterior, valor_nuevo, usuario_id is not null as con_usuario from animal_cambio;
select registrar_baja('10000000-0000-0000-0000-000000000003','2026-12-01',(select id from motivo_movimiento where descripcion='Venta'),null,'Remate');
select estado from animal where id='10000000-0000-0000-0000-000000000003';
\echo 'esperado error: carga no borra'
delete from animal where id='10000000-0000-0000-0000-000000000003';
select count(*) as sigue from animal where id='10000000-0000-0000-0000-000000000003';
\echo 'esperado error: carga no cambia roles (0 filas)'
update perfil set rol='administrador' where email='carga@x';
select relacion, nivel, rp from arbol_genealogico('10000000-0000-0000-0000-000000000003');
select relacion, nivel, rp from arbol_genealogico('10000000-0000-0000-0000-000000000001');
-- consulta
set request.jwt.claim.sub='00000000-0000-0000-0000-00000000000e';
select count(*) as consulta_ve from animal;
\echo 'esperado error: consulta no carga'
insert into animal(rp,sexo,categoria_id) values ('Z','M',1);
-- sin rol
set request.jwt.claim.sub='00000000-0000-0000-0000-00000000000f';
select count(*) as sin_rol_ve from animal;
select count(*) as sin_rol_ve_perfil from perfil;
select mi_rol();
-- anon
reset role; set role anon;
select count(*) from animal;
