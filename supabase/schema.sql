-- ============================================================
-- VexaGG — Schema completo do banco de dados
-- Execute este arquivo no SQL Editor do Supabase (Dashboard > SQL Editor > New query)
-- ============================================================

-- ============================================================
-- EXTENSÕES
-- ============================================================
create extension if not exists "uuid-ossp";

-- ============================================================
-- ENUMS
-- ============================================================
create type tipo_conta as enum ('usuario', 'admin');
create type entrega_tipo as enum ('manual', 'automatica');
create type produto_status as enum ('ativo', 'pausado', 'rascunho');
create type status_pagamento as enum ('pendente', 'pago', 'cancelado', 'reembolsado');
create type status_entrega as enum ('aguardando', 'entregue', 'problema');

-- ============================================================
-- CONFIGURAÇÃO GLOBAL DA PLATAFORMA
-- (taxa configurável sem precisar alterar código)
-- ============================================================
create table public.platform_config (
  id int primary key default 1,
  taxa_vexagg numeric(5,2) not null default 9.00, -- em %
  dias_liberacao_saldo int not null default 7,     -- dias após entrega até saldo ficar disponível
  constraint single_row check (id = 1)
);
insert into public.platform_config (id, taxa_vexagg, dias_liberacao_saldo) values (1, 9.00, 7);

-- ============================================================
-- TABELA: profiles
-- ============================================================
create table public.profiles (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade unique,
  nome text not null,
  email text not null,
  tipo_conta tipo_conta not null default 'usuario',
  email_confirmado boolean not null default false,
  created_at timestamptz not null default now()
);

create index idx_profiles_user_id on public.profiles(user_id);

-- ============================================================
-- TABELA: stores (loja do vendedor)
-- ============================================================
create table public.stores (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  nome_loja text not null,
  avatar_url text,
  banner_url text,
  descricao text,
  verificado boolean not null default false,
  created_at timestamptz not null default now()
);

create index idx_stores_user_id on public.stores(user_id);

-- ============================================================
-- TABELA: products
-- ============================================================
create table public.products (
  id uuid primary key default uuid_generate_v4(),
  store_id uuid not null references public.stores(id) on delete cascade,
  titulo text not null,
  categoria text not null,
  pais text not null,
  preco numeric(10,2) not null check (preco >= 0),
  estoque int not null default 0 check (estoque >= 0),
  descricao text,
  imagem_url text,
  entrega_tipo entrega_tipo not null default 'manual',
  entrega_dados text, -- dados de acesso (login/senha) para entrega automática, lidos só pelo comprador após pagar
  status produto_status not null default 'rascunho',
  created_at timestamptz not null default now()
);

create index idx_products_store_id on public.products(store_id);
create index idx_products_status on public.products(status);
create index idx_products_categoria on public.products(categoria);

-- ============================================================
-- TABELA: orders
-- ============================================================
create table public.orders (
  id uuid primary key default uuid_generate_v4(),
  buyer_id uuid not null references auth.users(id),
  seller_id uuid not null references auth.users(id),
  store_id uuid not null references public.stores(id),
  product_id uuid not null references public.products(id),
  valor_total numeric(10,2) not null check (valor_total >= 0),
  taxa_vexagg numeric(10,2) not null default 0,
  valor_vendedor numeric(10,2) not null default 0,
  status_pagamento status_pagamento not null default 'pendente',
  status_entrega status_entrega not null default 'aguardando',
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

create index idx_orders_buyer_id on public.orders(buyer_id);
create index idx_orders_seller_id on public.orders(seller_id);
create index idx_orders_store_id on public.orders(store_id);
create index idx_orders_status_pagamento on public.orders(status_pagamento);

-- ============================================================
-- TABELA: seller_balances (saldo do vendedor — derivado de orders,
-- mas mantido como tabela para consulta rápida no dashboard)
-- ============================================================
create table public.seller_balance_movements (
  id uuid primary key default uuid_generate_v4(),
  store_id uuid not null references public.stores(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete cascade,
  valor numeric(10,2) not null,
  tipo text not null check (tipo in ('credito_bloqueado', 'liberacao', 'reembolso')),
  liberar_em timestamptz, -- data em que o valor passa de bloqueado para disponível
  created_at timestamptz not null default now()
);

create index idx_balance_movements_store_id on public.seller_balance_movements(store_id);

-- ============================================================
-- FUNÇÃO + TRIGGER: criar profile automaticamente ao cadastrar
-- ============================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
begin
  insert into public.profiles (user_id, nome, email, tipo_conta, email_confirmado)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'nome', split_part(new.email, '@', 1)),
    new.email,
    'usuario'::public.tipo_conta,
    false
  );

  insert into public.stores (user_id, nome_loja)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'nome', split_part(new.email, '@', 1))
  )
  on conflict (user_id) do nothing;

  return new;
end;
$function$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ============================================================
-- FUNÇÃO + TRIGGER: sincronizar email_confirmado quando o usuário
-- confirma o e-mail (auth.users.email_confirmed_at deixa de ser null)
-- ============================================================
create or replace function public.handle_email_confirmed()
returns trigger as $$
begin
  if new.email_confirmed_at is not null and old.email_confirmed_at is null then
    update public.profiles
    set email_confirmado = true
    where user_id = new.id;
  end if;
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_email_confirmed
  after update on auth.users
  for each row execute procedure public.handle_email_confirmed();

-- ============================================================
-- FUNÇÃO + TRIGGER: calcular taxa_vexagg e valor_vendedor
-- automaticamente ao criar um pedido
-- ============================================================
create or replace function public.calculate_order_split()
returns trigger as $$
declare
  taxa numeric(5,2);
begin
  select taxa_vexagg into taxa from public.platform_config where id = 1;
  new.taxa_vexagg := round(new.valor_total * (taxa / 100), 2);
  new.valor_vendedor := new.valor_total - new.taxa_vexagg;
  return new;
end;
$$ language plpgsql;

create trigger on_order_insert_calculate_split
  before insert on public.orders
  for each row execute procedure public.calculate_order_split();

-- ============================================================
-- FUNÇÃO + TRIGGER: criar movimento de saldo bloqueado quando
-- pedido é marcado como pago, e agendar liberação
-- ============================================================
create or replace function public.handle_order_paid()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  dias_liberacao int;
begin
  if new.status_pagamento = 'pago' and (old.status_pagamento is distinct from 'pago') then
    select dias_liberacao_saldo into dias_liberacao from public.platform_config where id = 1;

    insert into public.seller_balance_movements (store_id, order_id, valor, tipo, liberar_em)
    values (
      new.store_id,
      new.id,
      new.valor_vendedor,
      'credito_bloqueado',
      now() + (coalesce(dias_liberacao, 7) || ' days')::interval
    );

    if new.paid_at is null then
      new.paid_at := now();
    end if;
  end if;

  if new.status_pagamento = 'reembolsado' and (old.status_pagamento is distinct from 'reembolsado') then
    insert into public.seller_balance_movements (store_id, order_id, valor, tipo, liberar_em)
    values (new.store_id, new.id, -new.valor_vendedor, 'reembolso', now());
  end if;

  return new;
end;
$$;

create trigger on_order_status_change
  before update on public.orders
  for each row execute procedure public.handle_order_paid();

-- ============================================================
-- VIEW: saldo consolidado por loja (disponível, bloqueado, a liberar)
-- ============================================================
create view public.store_balances as
select
  s.id as store_id,
  s.user_id,
  coalesce(sum(case when m.tipo = 'credito_bloqueado' and m.liberar_em <= now() then m.valor
                     when m.tipo = 'reembolso' then m.valor
                     else 0 end), 0) as saldo_disponivel,
  coalesce(sum(case when m.tipo = 'credito_bloqueado' and m.liberar_em > now() then m.valor else 0 end), 0) as saldo_bloqueado
from public.stores s
left join public.seller_balance_movements m on m.store_id = s.id
group by s.id, s.user_id;

-- ============================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================
alter table public.profiles enable row level security;
alter table public.stores enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.seller_balance_movements enable row level security;
alter table public.platform_config enable row level security;

-- Helper: verifica se o usuário logado é admin
create or replace function public.is_admin()
returns boolean as $$
  select exists (
    select 1 from public.profiles
    where user_id = auth.uid() and tipo_conta = 'admin'
  );
$$ language sql security definer stable;

-- ---- profiles ----
create policy "Usuário vê o próprio perfil"
  on public.profiles for select
  using (user_id = auth.uid() or public.is_admin());

create policy "Usuário edita o próprio perfil"
  on public.profiles for update
  using (user_id = auth.uid());

create policy "Sistema insere perfil no cadastro"
  on public.profiles for insert
  with check (true);

-- ---- stores ----
create policy "Qualquer pessoa vê lojas"
  on public.stores for select
  using (true);

create policy "Vendedor cria a própria loja"
  on public.stores for insert
  with check (user_id = auth.uid());

create policy "Vendedor edita a própria loja"
  on public.stores for update
  using (user_id = auth.uid() or public.is_admin());

-- ---- products ----
create policy "Qualquer pessoa vê produtos ativos"
  on public.products for select
  using (
    status = 'ativo'
    or store_id in (select id from public.stores where user_id = auth.uid())
    or public.is_admin()
  );

create policy "Vendedor cria produto na própria loja"
  on public.products for insert
  with check (store_id in (select id from public.stores where user_id = auth.uid()));

create policy "Vendedor edita produto da própria loja"
  on public.products for update
  using (store_id in (select id from public.stores where user_id = auth.uid()) or public.is_admin());

create policy "Vendedor remove produto da própria loja"
  on public.products for delete
  using (store_id in (select id from public.stores where user_id = auth.uid()) or public.is_admin());

-- ---- orders ----
create policy "Comprador vê os próprios pedidos"
  on public.orders for select
  using (buyer_id = auth.uid() or seller_id = auth.uid() or public.is_admin());

create policy "Comprador cria pedido"
  on public.orders for insert
  with check (buyer_id = auth.uid());

create policy "Vendedor ou admin atualiza status do pedido"
  on public.orders for update
  using (seller_id = auth.uid() or public.is_admin());

-- ---- seller_balance_movements ----
create policy "Vendedor vê os próprios movimentos de saldo"
  on public.seller_balance_movements for select
  using (
    store_id in (select id from public.stores where user_id = auth.uid())
    or public.is_admin()
  );

-- ---- platform_config ----
create policy "Qualquer pessoa lê a config (taxa é pública)"
  on public.platform_config for select
  using (true);

create policy "Apenas admin edita config"
  on public.platform_config for update
  using (public.is_admin());

-- ============================================================
-- FIM DO SCHEMA
-- ============================================================
