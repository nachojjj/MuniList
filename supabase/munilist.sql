-- MuniList: tablas propias (prefijo ml_). No toca la tabla "docs" de MuniFlow.
create extension if not exists pg_net;

-- quiénes comparten la despensa
create table public.ml_miembros(user_id uuid primary key references auth.users on delete cascade);
-- lo de cada uno: lista, plantillas y configuración
create table public.ml_docs(user_id uuid not null default auth.uid() references auth.users on delete cascade,
 col text not null, id text not null, data jsonb not null default '{}', v bigint not null default 1, primary key(user_id,col,id));
-- lo compartido
create table public.ml_despensa(id text primary key, n text not null check(length(n) between 1 and 80), c text not null default 'Sin categoría',
 cant int not null default 0 check(cant between 0 and 9999), o bigint not null default 0, ops text[] not null default '{}', v bigint not null default 1);
create table public.ml_despensa_cats(n text primary key check(length(n) between 1 and 40), o bigint not null default 0);
-- avisos al teléfono
create table public.ml_equipos(endpoint text primary key check(endpoint like 'https://%'), user_id uuid not null default auth.uid() references auth.users on delete cascade,
 p256dh text not null, auth text not null, creado timestamptz not null default now());
create index on public.ml_equipos(user_id);
create table public.ml_avisos(id uuid primary key default gen_random_uuid(), para uuid references auth.users on delete cascade, titulo text not null, texto text not null default '',
 marca text not null default 'munilist', creado timestamptz not null default now(), enviado timestamptz, resultado text);
create index on public.ml_avisos(para);
create table public.ml_claves(id int primary key check(id=1), publica text not null, privada jsonb not null);
-- invitación para la segunda cuenta: sirve una vez y vence a los 7 días
create table public.ml_invitaciones(codigo text primary key default upper(substr(replace(gen_random_uuid()::text,'-',''),1,10)),
 de uuid not null default auth.uid() references auth.users on delete cascade, vence timestamptz not null default now()+interval '7 days');
create index on public.ml_invitaciones(de);

do $$ declare t text; begin
 foreach t in array array['ml_miembros','ml_docs','ml_despensa','ml_despensa_cats','ml_equipos','ml_avisos','ml_claves','ml_invitaciones'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from anon, authenticated',t);
  execute format('grant all on public.%I to service_role',t);
 end loop; end $$;
grant select on public.ml_miembros to authenticated;
grant select,insert,update,delete on public.ml_docs,public.ml_despensa,public.ml_despensa_cats,public.ml_equipos to authenticated;
grant insert(para,titulo,texto) on public.ml_avisos to authenticated;
grant select,delete on public.ml_invitaciones to authenticated;
grant insert(de) on public.ml_invitaciones to authenticated;

create policy "ver si soy miembro" on public.ml_miembros for select to authenticated using((select auth.uid())=user_id);
create policy "solo lo propio" on public.ml_docs for all to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
create policy "despensa compartida" on public.ml_despensa for all to authenticated
 using((select auth.uid()) in(select user_id from public.ml_miembros)) with check((select auth.uid()) in(select user_id from public.ml_miembros));
create policy "categorias compartidas" on public.ml_despensa_cats for all to authenticated
 using((select auth.uid()) in(select user_id from public.ml_miembros)) with check((select auth.uid()) in(select user_id from public.ml_miembros));
create policy "mis equipos" on public.ml_equipos for all to authenticated using((select auth.uid())=user_id)
 with check((select auth.uid())=user_id and (select auth.uid()) in(select user_id from public.ml_miembros));
create policy "aviso de prueba a mi mismo" on public.ml_avisos for insert to authenticated
 with check(para=(select auth.uid()) and (select auth.uid()) in(select user_id from public.ml_miembros));
create policy "mis invitaciones" on public.ml_invitaciones for all to authenticated using((select auth.uid())=de)
 with check((select auth.uid())=de and (select auth.uid()) in(select user_id from public.ml_miembros));

-- número de versión: evita que un aviso viejo pise un cambio nuevo en pantalla
create function private.ml_version() returns trigger language plpgsql set search_path='' as $$ begin new.v:=old.v+1; return new; end $$;
create trigger ml_version before update on public.ml_docs for each row execute function private.ml_version();
create trigger ml_version before update on public.ml_despensa for each row execute function private.ml_version();

create function public.ml_merge(p_col text,p_id text,p_patch jsonb) returns setof public.ml_docs language sql set search_path='' as $$
 update public.ml_docs set data=data||p_patch where user_id=(select auth.uid()) and col=p_col and id=p_id returning * $$;
-- suma o resta sin pisar el cambio de la otra persona; p_op evita contar dos veces un reintento
create function public.ml_sumar(p_id text,p_d int,p_op text) returns setof public.ml_despensa language sql set search_path='' as $$
 update public.ml_despensa set cant=case when p_op=any(ops) then cant else least(9999,greatest(0,cant+p_d)) end,
  ops=case when p_op=any(ops) then ops else (array_append(ops,p_op))[greatest(1,cardinality(ops)-28):] end
 where id=p_id returning * $$;
-- p_b vacío = eliminar la categoría
create function public.ml_cambiar_categoria(p_a text,p_b text) returns void language sql set search_path='' as $$
 insert into public.ml_despensa_cats(n,o) select p_b,c.o from public.ml_despensa_cats c where c.n=p_a and coalesce(p_b,'')<>'' on conflict do nothing;
 update public.ml_despensa set c=coalesce(nullif(p_b,''),'Sin categoría') where c=p_a;
 delete from public.ml_despensa_cats where n=p_a and p_a is distinct from p_b $$;
revoke all on function public.ml_merge(text,text,jsonb),public.ml_sumar(text,int,text),public.ml_cambiar_categoria(text,text) from public,anon;
grant execute on function public.ml_merge(text,text,jsonb),public.ml_sumar(text,int,text),public.ml_cambiar_categoria(text,text) to authenticated;

-- avisos: "queda 1" y "se acabó", a los dos
create function private.ml_aviso_stock() returns trigger language plpgsql security definer set search_path='' as $$ begin
 if new.cant=0 and old.cant>0 then insert into public.ml_avisos(titulo,texto,marca) values('Se acabó: '||new.n,'Quedó en 0 en la despensa.','stock-'||new.id);
 elsif new.cant=1 and old.cant>1 then insert into public.ml_avisos(titulo,texto,marca) values('Queda 1: '||new.n,'Es lo último que hay en la despensa.','stock-'||new.id);
 end if; return null; end $$;
create trigger ml_aviso_stock after update of cant on public.ml_despensa for each row execute function private.ml_aviso_stock();
create function private.ml_enviar_aviso() returns trigger language plpgsql security definer set search_path='' as $$ begin
 delete from public.ml_avisos where creado<now()-interval '7 days';
 perform net.http_post(url:='https://sfqotbipgljuohloamtz.supabase.co/functions/v1/munilist-avisos',body:=jsonb_build_object('id',new.id),headers:='{"Content-Type":"application/json"}'::jsonb);
 return null;
exception when others then raise warning 'aviso no enviado: %',sqlerrm; return null; end $$;
create trigger ml_enviar_aviso after insert on public.ml_avisos for each row execute function private.ml_enviar_aviso();

-- alta de un miembro: categorías, lugares y plantilla de prueba (productos y precios inventados)
create function private.ml_alta(p uuid) returns void language plpgsql security definer set search_path='' as $$ begin
 insert into public.ml_miembros values(p) on conflict do nothing;
 insert into public.ml_docs(user_id,col,id,data) values
 (p,'config','main','{"cats":["Comida","Limpieza"],"lugares":["Carrefour","Pigmento","Pimpollo","Carnicería","Fiambrería"]}'),
 (p,'config','memo','{}'),
 (p,'plantilla','compra-mensual','{"n":"Compra mensual","items":[{"n":"Leche","p":1850,"c":"Comida","l":"Carrefour"},{"n":"Fideos","p":1400,"c":"Comida","l":"Carrefour"},{"n":"Queso","p":4900,"c":"Comida","l":"Fiambrería"},{"n":"Lavandina","p":1950,"c":"Limpieza","l":"Pigmento"},{"n":"Detergente","p":2700,"c":"Limpieza","l":"Pimpollo"}]}')
 on conflict do nothing; end $$;
create function private.ml_cuenta_nueva() returns trigger language plpgsql security definer set search_path='' as $$ begin perform private.ml_alta(new.id); return null; end $$;
create trigger ml_cuenta_nueva after insert on auth.users for each row execute function private.ml_cuenta_nueva();
-- dos cuentas como máximo, y la segunda solo con invitación (antes: una sola)
create or replace function private.una_sola_cuenta() returns trigger language plpgsql security definer set search_path='' as $$
declare total int; cod text:=upper(trim(coalesce(new.raw_user_meta_data->>'invitacion',''))); begin
 select count(*) into total from auth.users;
 if total=0 then return new; end if;
 if total>=2 then raise exception 'Esta app ya tiene su cuenta'; end if;
 delete from public.ml_invitaciones where codigo=cod and vence>now();
 if not found then raise exception 'Esta app ya tiene su cuenta'; end if;
 new.email_confirmed_at:=now(); -- la invitación reemplaza al correo de confirmación
 new.raw_user_meta_data:=new.raw_user_meta_data-'invitacion';
 return new;
end $$;
revoke all on all functions in schema private from public,anon,authenticated;

insert into public.ml_despensa_cats values('Comida',1),('Limpieza',2);
select private.ml_alta(id) from auth.users;
alter publication supabase_realtime add table public.ml_docs,public.ml_despensa,public.ml_despensa_cats;
