-- ============================================================
-- VexaGG — Migração: Sistema de avaliações (reviews)
-- Execute no SQL Editor do Supabase (Dashboard > SQL Editor > New query)
-- ============================================================

create table if not exists public.reviews (
  id uuid primary key default uuid_generate_v4(),
  order_id uuid not null references public.orders(id) on delete cascade unique,
  product_id uuid not null references public.products(id) on delete cascade,
  store_id uuid not null references public.stores(id) on delete cascade,
  buyer_id uuid not null references auth.users(id) on delete cascade,
  nota int not null check (nota between 1 and 5),
  comentario text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_reviews_product_id on public.reviews(product_id);
create index if not exists idx_reviews_store_id on public.reviews(store_id);

alter table public.reviews enable row level security;

-- Avaliações são públicas (aparecem na página do produto/loja para qualquer visitante)
drop policy if exists "Qualquer pessoa vê avaliações" on public.reviews;
create policy "Qualquer pessoa vê avaliações"
  on public.reviews for select
  using (true);

-- Só o comprador do pedido pode avaliar, e só depois de pago
-- (status_entrega 'entregue' também é aceito, mas pago já é suficiente
-- já que é o sinal mínimo de uma compra concluída).
drop policy if exists "Comprador avalia o próprio pedido pago" on public.reviews;
create policy "Comprador avalia o próprio pedido pago"
  on public.reviews for insert
  with check (
    buyer_id = auth.uid()
    and exists (
      select 1 from public.orders o
      where o.id = reviews.order_id
      and o.buyer_id = auth.uid()
      and o.status_pagamento = 'pago'
    )
  );

-- ============================================================
-- FIM DA MIGRAÇÃO
-- ============================================================
