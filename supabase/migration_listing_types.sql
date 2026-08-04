-- ============================================================
-- VexaGG — Migração: Tipo de anúncio + Listagem múltipla (variações)
-- Execute no SQL Editor do Supabase (Dashboard > SQL Editor > New query)
--
-- IMPORTANTE: igual às migrações anteriores que adicionam valor a enum,
-- esta migração tem etapas que precisam rodar em execuções SEPARADAS.
-- ============================================================

-- ============================================================
-- ETAPA 1 — rode isto primeiro, sozinho, e clique Run:
-- ============================================================
do $$
begin
  if not exists (select 1 from pg_type where typname = 'tipo_anuncio') then
    create type public.tipo_anuncio as enum ('conta', 'item');
  end if;
  if not exists (select 1 from pg_type where typname = 'modo_listagem') then
    create type public.modo_listagem as enum ('unica', 'multipla');
  end if;
end $$;

-- ============================================================
-- ETAPA 2 — depois que a Etapa 1 rodar com sucesso, limpe o editor,
-- cole e rode o restante abaixo numa nova execução:
-- ============================================================

-- products: novo tipo de anúncio e modo de listagem.
-- Quando modo_listagem = 'multipla', o preco/estoque do produto pai
-- passam a ser apenas informativos (ex: menor preço entre as variações);
-- o preço/estoque reais ficam em product_variants.
alter table public.products
  add column if not exists tipo_anuncio public.tipo_anuncio not null default 'conta',
  add column if not exists modo_listagem public.modo_listagem not null default 'unica';

-- ------------------------------------------------------------
-- Tabela: product_variants
-- ------------------------------------------------------------
create table if not exists public.product_variants (
  id uuid primary key default uuid_generate_v4(),
  product_id uuid not null references public.products(id) on delete cascade,
  nome text not null,
  preco numeric(10,2) not null check (preco >= 0),
  estoque int not null default 0 check (estoque >= 0),
  entrega_dados text, -- dados de acesso específicos desta variação (entrega automática)
  ordem int not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_product_variants_product_id on public.product_variants(product_id);

alter table public.product_variants enable row level security;

drop policy if exists "Qualquer pessoa vê variações de produtos ativos" on public.product_variants;
create policy "Qualquer pessoa vê variações de produtos ativos"
  on public.product_variants for select
  using (
    exists (
      select 1 from public.products p
      where p.id = product_variants.product_id
      and (p.status = 'ativo' or p.store_id in (select id from public.stores where user_id = auth.uid()) or public.is_admin())
    )
  );

drop policy if exists "Vendedor gerencia variações do próprio produto" on public.product_variants;

drop policy if exists "Vendedor cria variação do próprio produto" on public.product_variants;
create policy "Vendedor cria variação do próprio produto"
  on public.product_variants for insert
  with check (
    exists (
      select 1 from public.products p
      where p.id = product_variants.product_id
      and p.store_id in (select id from public.stores where user_id = auth.uid())
    )
  );

drop policy if exists "Vendedor edita variação do próprio produto" on public.product_variants;
create policy "Vendedor edita variação do próprio produto"
  on public.product_variants for update
  using (
    exists (
      select 1 from public.products p
      where p.id = product_variants.product_id
      and (p.store_id in (select id from public.stores where user_id = auth.uid()) or public.is_admin())
    )
  );

drop policy if exists "Vendedor remove variação do próprio produto" on public.product_variants;
create policy "Vendedor remove variação do próprio produto"
  on public.product_variants for delete
  using (
    exists (
      select 1 from public.products p
      where p.id = product_variants.product_id
      and p.store_id in (select id from public.stores where user_id = auth.uid())
    )
  );

-- ------------------------------------------------------------
-- orders: referência opcional à variação comprada
-- ------------------------------------------------------------
alter table public.orders
  add column if not exists variant_id uuid references public.product_variants(id);

-- ============================================================
-- FIM DA MIGRAÇÃO
-- ============================================================
