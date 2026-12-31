-- Segunda versión: sin dinero, "Inventario" en vez de "Despensa" y plantillas del inventario (compartidas).
create table public.ml_inv_plantillas(id text primary key, n text not null check(length(n) between 1 and 40), o bigint not null default 0, items jsonb not null default '[]', v bigint not null default 1);
alter table public.ml_inv_plantillas enable row level security;
revoke all on public.ml_inv_plantillas from anon, authenticated;
grant all on public.ml_inv_plantillas to service_role;
grant select,insert,update,delete on public.ml_inv_plantillas to authenticated;
create policy "plantillas compartidas" on public.ml_inv_plantillas for all to authenticated
 using((select auth.uid()) in(select user_id from public.ml_miembros)) with check((select auth.uid()) in(select user_id from public.ml_miembros));
create trigger ml_version before update on public.ml_inv_plantillas for each row execute function private.ml_version();
alter publication supabase_realtime add table public.ml_inv_plantillas;

create or replace function private.ml_aviso_stock() returns trigger language plpgsql security definer set search_path='' as $$ begin
 if new.cant=0 and old.cant>0 then insert into public.ml_avisos(titulo,texto,marca) values('Se acabó: '||new.n,'Quedó en 0 en el inventario.','stock-'||new.id);
 elsif new.cant=1 and old.cant>1 then insert into public.ml_avisos(titulo,texto,marca) values('Queda 1: '||new.n,'Es lo último que hay en el inventario.','stock-'||new.id);
 end if; return null; end $$;
create or replace function private.ml_alta(p uuid) returns void language plpgsql security definer set search_path='' as $$ begin
 insert into public.ml_miembros values(p) on conflict do nothing;
 insert into public.ml_docs(user_id,col,id,data) values
 (p,'config','main','{"cats":["Comida","Limpieza"],"lugares":["Carrefour","Pigmento","Pimpollo","Carnicería","Fiambrería"]}'),
 (p,'config','memo','{}'),
 (p,'plantilla','compra-mensual','{"n":"Compra mensual","items":[{"n":"Leche","c":"Comida","l":"Carrefour"},{"n":"Fideos","c":"Comida","l":"Carrefour"},{"n":"Queso","c":"Comida","l":"Fiambrería"},{"n":"Lavandina","c":"Limpieza","l":"Pigmento"},{"n":"Detergente","c":"Limpieza","l":"Pimpollo"}]}')
 on conflict do nothing; end $$;

-- quita los precios ya guardados
update public.ml_docs set data=data-'p' where col='item' and data?'p';
update public.ml_docs set data=jsonb_set(data,'{items}',(select coalesce(jsonb_agg(i-'p' order by n),'[]') from jsonb_array_elements(data->'items') with ordinality t(i,n))) where col='plantilla';
update public.ml_docs set data=(select coalesce(jsonb_object_agg(k,x-'p'),'{}') from jsonb_each(data) e(k,x)) where col='config' and id='memo';
