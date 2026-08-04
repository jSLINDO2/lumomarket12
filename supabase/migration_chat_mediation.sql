-- ============================================================
-- VexaGG — Migração: Chat por pedido + Sistema de mediação
-- Execute no SQL Editor do Supabase (Dashboard > SQL Editor > New query)
--
-- Pré-requisito: rode antes migration_settings_verification.sql,
-- migration_unify_account_type.sql, migration_withdrawals.sql e
-- migration_fix_duplicate_stores.sql.
-- ============================================================

-- ============================================================
-- 1. orders: flag de mediação em andamento
-- ============================================================
alter table public.orders
  add column if not exists em_mediacao boolean not null default false;

-- ============================================================
-- 2. Tabela: order_messages (chat do pedido)
-- ============================================================
create table if not exists public.order_messages (
  id uuid primary key default uuid_generate_v4(),
  order_id uuid not null references public.orders(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  conteudo text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_order_messages_order_id on public.order_messages(order_id);

-- Habilita realtime (necessário para o chat atualizar em tempo real
-- via supabase.channel().on('postgres_changes', ...) no frontend)
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'order_messages'
  ) then
    alter publication supabase_realtime add table public.order_messages;
  end if;
end $$;

alter table public.order_messages enable row level security;

-- Vê as mensagens: comprador, vendedor do pedido, ou admin
drop policy if exists "Participantes veem as mensagens do pedido" on public.order_messages;
create policy "Participantes veem as mensagens do pedido"
  on public.order_messages for select
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_messages.order_id
      and (o.buyer_id = auth.uid() or o.seller_id = auth.uid())
    )
    or public.is_admin()
  );

-- Envia mensagem: comprador, vendedor do pedido, ou admin (só quando em mediação)
drop policy if exists "Participantes enviam mensagem no pedido" on public.order_messages;
create policy "Participantes enviam mensagem no pedido"
  on public.order_messages for insert
  with check (
    sender_id = auth.uid()
    and (
      exists (
        select 1 from public.orders o
        where o.id = order_messages.order_id
        and (o.buyer_id = auth.uid() or o.seller_id = auth.uid())
      )
      or (
        public.is_admin()
        and exists (select 1 from public.orders o where o.id = order_messages.order_id and o.em_mediacao = true)
      )
    )
  );

-- ============================================================
-- 3. ENUM de veredito da mediação
-- ============================================================
do $$
begin
  if not exists (select 1 from pg_type where typname = 'veredito_mediacao') then
    create type public.veredito_mediacao as enum ('reembolso_comprador', 'liberacao_vendedor');
  end if;
end $$;

-- ============================================================
-- 4. Tabela: mediations
-- ============================================================
create table if not exists public.mediations (
  id uuid primary key default uuid_generate_v4(),
  order_id uuid not null references public.orders(id) on delete cascade unique,
  aberto_por uuid not null references auth.users(id),
  motivo text not null,
  status text not null default 'aberta' check (status in ('aberta', 'resolvida')),
  veredito public.veredito_mediacao,
  resolvido_por uuid references auth.users(id),
  resolvido_em timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_mediations_status on public.mediations(status);

alter table public.mediations enable row level security;

drop policy if exists "Participantes veem a mediação do pedido" on public.mediations;
create policy "Participantes veem a mediação do pedido"
  on public.mediations for select
  using (
    exists (
      select 1 from public.orders o
      where o.id = mediations.order_id
      and (o.buyer_id = auth.uid() or o.seller_id = auth.uid())
    )
    or public.is_admin()
  );

-- Só o comprador do pedido pode abrir mediação
drop policy if exists "Comprador abre mediação" on public.mediations;
create policy "Comprador abre mediação"
  on public.mediations for insert
  with check (
    aberto_por = auth.uid()
    and exists (
      select 1 from public.orders o
      where o.id = mediations.order_id
      and o.buyer_id = auth.uid()
      and o.status_pagamento = 'pago'
    )
  );

-- Só admin resolve (update de status/veredito)
drop policy if exists "Admin resolve mediação" on public.mediations;
create policy "Admin resolve mediação"
  on public.mediations for update
  using (public.is_admin());

-- ============================================================
-- 5. Trigger: ao abrir mediação, marca orders.em_mediacao = true
-- ============================================================
create or replace function public.handle_mediation_opened()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.orders set em_mediacao = true where id = new.order_id;
  return new;
end;
$$;

drop trigger if exists on_mediation_opened on public.mediations;
create trigger on_mediation_opened
  after insert on public.mediations
  for each row execute procedure public.handle_mediation_opened();

-- ============================================================
-- 6. Trigger: ao resolver mediação, aplica o veredito
--    - reembolso_comprador: status_pagamento = 'reembolsado'
--      (o trigger já existente handle_order_paid cuida do movimento
--       de saldo negativo automaticamente)
--    - liberacao_vendedor: marca o credito_bloqueado daquele pedido
--      para liberar imediatamente (liberar_em = now())
--    Em ambos os casos, desmarca em_mediacao.
-- ============================================================
create or replace function public.handle_mediation_resolved()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'resolvida' and (old.status is distinct from 'resolvida') then
    new.resolvido_em := now();

    if new.veredito = 'reembolso_comprador' then
      update public.orders set status_pagamento = 'reembolsado' where id = new.order_id;

    elsif new.veredito = 'liberacao_vendedor' then
      update public.seller_balance_movements
      set liberar_em = now()
      where order_id = new.order_id and tipo = 'credito_bloqueado';
    end if;

    update public.orders set em_mediacao = false where id = new.order_id;
  end if;

  return new;
end;
$$;

drop trigger if exists on_mediation_resolved on public.mediations;
create trigger on_mediation_resolved
  before update on public.mediations
  for each row execute procedure public.handle_mediation_resolved();

-- ============================================================
-- 7. Atualiza store_balances: saldo "bloqueado por mediação" passa a
--    ser contado separadamente do "a liberar" (garantia normal).
--    saldo_disponivel  -> já liberado, pode sacar
--    saldo_a_liberar   -> pago, dentro do prazo de garantia, pedido SEM mediação
--    saldo_bloqueado   -> pedido com mediação aberta (independente do prazo)
-- ============================================================
create or replace view public.store_balances as
select
  s.id as store_id,
  s.user_id,
  coalesce(sum(case
    when m.tipo = 'credito_bloqueado' and m.liberar_em <= now() and o.em_mediacao = false then m.valor
    when m.tipo = 'reembolso' then m.valor
    else 0
  end), 0)
    - coalesce((
        select sum(w.valor) from public.withdrawal_requests w
        where w.store_id = s.id and w.status in ('pendente', 'processado')
      ), 0) as saldo_disponivel,
  coalesce(sum(case
    when m.tipo = 'credito_bloqueado' and m.liberar_em > now() and o.em_mediacao = false then m.valor
    else 0
  end), 0) as saldo_a_liberar,
  coalesce(sum(case
    when m.tipo = 'credito_bloqueado' and o.em_mediacao = true then m.valor
    else 0
  end), 0) as saldo_bloqueado
from public.stores s
left join public.seller_balance_movements m on m.store_id = s.id
left join public.orders o on o.id = m.order_id
group by s.id, s.user_id;

-- ============================================================
-- FIM DA MIGRAÇÃO
-- ============================================================
