create type public.app_role as enum ('admin','user');
create table public.user_roles (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id) on delete cascade not null, role app_role not null, unique(user_id, role));
grant select on public.user_roles to authenticated; grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create or replace function public.has_role(_user_id uuid, _role app_role) returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from public.user_roles where user_id=_user_id and role=_role) $$;
create policy "own roles" on public.user_roles for select to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(),'admin'));
-- first admin claim: only works when no admin exists yet
create or replace function public.claim_first_admin() returns boolean language plpgsql security definer set search_path=public as $$
begin
  if auth.uid() is null then return false; end if;
  if exists(select 1 from public.user_roles where role='admin') then return public.has_role(auth.uid(),'admin'); end if;
  insert into public.user_roles(user_id, role) values (auth.uid(),'admin');
  return true;
end $$;
create or replace function public.admin_exists() returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from public.user_roles where role='admin') $$;
grant execute on function public.claim_first_admin() to authenticated;
grant execute on function public.admin_exists() to anon, authenticated;

create table public.categories (id uuid primary key default gen_random_uuid(), slug text unique not null, name text not null, sort int not null default 0, active boolean not null default true, created_at timestamptz not null default now());
grant select on public.categories to anon, authenticated; grant insert, update, delete on public.categories to authenticated; grant all on public.categories to service_role;
alter table public.categories enable row level security;
create policy "public read categories" on public.categories for select using (true);
create policy "admin write categories" on public.categories for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));

create table public.products (
 id uuid primary key default gen_random_uuid(), sku text unique not null, name text not null, slug text unique not null, description text not null default '',
 category_id uuid references public.categories(id) on delete set null, gender text not null default 'unisex',
 price integer not null default 0, promo_price integer, promo_until timestamptz,
 colors text[] not null default '{}', sizes text[] not null default '{}', stock integer not null default 0, images text[] not null default '{}',
 featured boolean not null default false, is_new boolean not null default false, active boolean not null default true, is_demo boolean not null default false,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now());
grant select on public.products to anon, authenticated; grant insert, update, delete on public.products to authenticated; grant all on public.products to service_role;
alter table public.products enable row level security;
create policy "public read active products" on public.products for select using (active or public.has_role(auth.uid(),'admin'));
create policy "admin write products" on public.products for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));

create table public.shipping_methods (id uuid primary key default gen_random_uuid(), name text not null, price integer, eta text not null default '', regions text not null default '', description text not null default '', active boolean not null default true, sort int not null default 0);
grant select on public.shipping_methods to anon, authenticated; grant insert, update, delete on public.shipping_methods to authenticated; grant all on public.shipping_methods to service_role;
alter table public.shipping_methods enable row level security;
create policy "public read shipping" on public.shipping_methods for select using (active or public.has_role(auth.uid(),'admin'));
create policy "admin write shipping" on public.shipping_methods for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));

create table public.store_settings (id int primary key default 1 check (id=1), whatsapp text not null default '', address text not null default '', hours text not null default '09:00 a 19:00', instagram text not null default 'https://www.instagram.com/fuegourbanopy_oficial/', email text not null default '', pickup_info text not null default '', delivery_info text not null default '', updated_at timestamptz not null default now());
grant select on public.store_settings to anon, authenticated; grant update, insert on public.store_settings to authenticated; grant all on public.store_settings to service_role;
alter table public.store_settings enable row level security;
create policy "public read settings" on public.store_settings for select using (true);
create policy "admin write settings" on public.store_settings for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
insert into public.store_settings(id) values (1);

create table public.coupons (id uuid primary key default gen_random_uuid(), code text unique not null, kind text not null default 'percent', value integer not null, min_subtotal integer not null default 0, valid_until timestamptz, active boolean not null default true, created_at timestamptz not null default now());
grant select, insert, update, delete on public.coupons to authenticated; grant all on public.coupons to service_role;
alter table public.coupons enable row level security;
create policy "admin coupons" on public.coupons for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));

create table public.orders (id uuid primary key default gen_random_uuid(), number serial unique, customer_name text not null, phone text not null, email text, city text not null, address text, notes text, shipping_method text, shipping_cost integer, coupon_code text, subtotal integer not null, discount integer not null default 0, total integer not null, status text not null default 'nuevo', created_at timestamptz not null default now());
grant select, update, delete on public.orders to authenticated; grant all on public.orders to service_role; grant usage on sequence public.orders_number_seq to service_role;
alter table public.orders enable row level security;
create policy "admin orders" on public.orders for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));

create table public.order_items (id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders(id) on delete cascade, product_id uuid, sku text not null, name text not null, color text, size text, qty integer not null, unit_price integer not null);
grant select on public.order_items to authenticated; grant all on public.order_items to service_role;
alter table public.order_items enable row level security;
create policy "admin order items" on public.order_items for select to authenticated using (public.has_role(auth.uid(),'admin'));

create table public.wholesale_leads (id uuid primary key default gen_random_uuid(), name text not null, phone text not null, city text not null, business_type text, products text, quantity text, created_at timestamptz not null default now());
grant insert on public.wholesale_leads to anon, authenticated; grant select, delete on public.wholesale_leads to authenticated; grant all on public.wholesale_leads to service_role;
alter table public.wholesale_leads enable row level security;
create policy "anyone can send lead" on public.wholesale_leads for insert to anon, authenticated with check (length(name) between 1 and 120 and length(phone) between 5 and 40);
create policy "admin read leads" on public.wholesale_leads for select to authenticated using (public.has_role(auth.uid(),'admin'));
create policy "admin delete leads" on public.wholesale_leads for delete to authenticated using (public.has_role(auth.uid(),'admin'));

insert into public.categories(slug,name,sort) values
('camisetas','Remeras',1),('pantalones','Pantalones y jeans',2),('bermudas','Bermudas y shorts',3),('conjuntos','Conjuntos',4),('calzados','Calzados',5),('accesorios','Gorras y accesorios',6);

insert into public.shipping_methods(name,eta,regions,description,sort) values
('Delivery propio','A confirmar','Asunción y alrededores','Costo y plazo a confirmar por WhatsApp',1),
('Envío al interior','A confirmar','Interior del Paraguay','Costo y plazo a confirmar por WhatsApp',2),
('Retiro en tienda','','Local Fuego Urbano','Retirá tu pedido en nuestro local',3);
update public.shipping_methods set price=0 where name='Retiro en tienda';

insert into public.products(sku,name,slug,description,category_id,gender,price,promo_price,colors,sizes,stock,images,featured,is_new,is_demo) values
('DEMO-001','Remera Oversized Dimont','remera-oversized-dimont','Producto demostrativo. Remera oversized con estampa frontal.',(select id from categories where slug='camisetas'),'hombre',150000,null,'{Verde militar}','{S,M,L,XL}',10,'{/__l5e/assets-v1/008499f3-6624-43f2-a425-5adec5212023/remera-dimont.jpg}',true,true,true),
('DEMO-002','Remera Better Days','remera-better-days','Producto demostrativo. Remera blanca con estampa en la espalda.',(select id from categories where slug='camisetas'),'unisex',140000,120000,'{Blanco}','{S,M,L,XL}',10,'{/__l5e/assets-v1/df507932-5257-4777-aa8f-69f12d5bc7ea/remera-better-days.jpg}',true,false,true),
('DEMO-003','Remera Good Things','remera-good-things','Producto demostrativo. Remera negra con estampa graffiti.',(select id from categories where slug='camisetas'),'hombre',150000,null,'{Negro}','{M,L,XL,XXL}',10,'{/__l5e/assets-v1/bf59e56a-cb54-451f-bb36-95d3700a5c73/outfit-good-things.jpg}',true,true,true),
('DEMO-004','Pantalón Carpenter Arena','pantalon-carpenter-arena','Producto demostrativo. Pantalón carpenter de corte amplio.',(select id from categories where slug='pantalones'),'hombre',220000,null,'{Arena}','{38,40,42,44}',8,'{/__l5e/assets-v1/1a44b60a-62db-49b1-862e-fcf8c0ed1a87/pantalon-cargo.jpg}',true,true,true),
('DEMO-005','Zapatillas Plataforma Rojas','zapatillas-plataforma-rojas','Producto demostrativo. Zapatillas urbanas con suela plataforma.',(select id from categories where slug='calzados'),'mujer',280000,250000,'{Rojo}','{36,37,38,39,40}',6,'{/__l5e/assets-v1/04857514-de7f-4cce-b6e9-320745406e19/zapatillas-rojas.jpg}',true,false,true),
('DEMO-006','Bermuda Jean Baggy','bermuda-jean-baggy','Producto demostrativo. Bermuda de jean celeste corte baggy.',(select id from categories where slug='bermudas'),'hombre',170000,null,'{Celeste}','{38,40,42,44}',10,'{/__l5e/assets-v1/be2d85f7-f116-444e-8c79-c9fe4131ba6e/bermuda-jean.jpg}',false,true,true),
('DEMO-007','Gorra Snapback Black','gorra-snapback-black','Producto demostrativo. Gorra snapback negra.',(select id from categories where slug='accesorios'),'unisex',90000,null,'{Negro}','{Único}',15,'{/__l5e/assets-v1/7cd7b9ed-3c42-4fb6-b96f-7c766e9596de/demo-gorra.jpg}',false,false,true),
('DEMO-008','Conjunto Crop + Cargo','conjunto-crop-cargo','Producto demostrativo. Conjunto femenino buzo crop y pantalón cargo.',(select id from categories where slug='conjuntos'),'mujer',320000,280000,'{Negro/Gris}','{S,M,L}',5,'{/__l5e/assets-v1/1dd6003c-abbc-4008-bdc8-c92a2bcaab7e/demo-mujer-conjunto.jpg}',true,true,true),
('DEMO-009','Buzo Oversized Gris','buzo-oversized-gris','Producto demostrativo. Buzo con capucha oversized.',(select id from categories where slug='conjuntos'),'unisex',250000,null,'{Gris}','{S,M,L,XL}',0,'{/__l5e/assets-v1/c83b32dc-51d9-4393-94af-9d2598b959fb/demo-buzo.jpg}',false,false,true),
('DEMO-010','Bolso + Cadena','bolso-cadena','Producto demostrativo. Bolso cruzado y cadena de acero.',(select id from categories where slug='accesorios'),'unisex',130000,null,'{Negro}','{}',12,'{/__l5e/assets-v1/20f7e5dd-bc9f-40f9-ac19-7740637d66f8/demo-accesorios.jpg}',false,true,true);
