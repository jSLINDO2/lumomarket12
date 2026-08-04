-- ============================================================
-- VexaGG — Migração: Solicitação de saque + bloqueio por verificação
-- Execute no SQL Editor do Supabase (Dashboard > SQL Editor > New query)
--
-- Pré-requisito: rode antes migration_settings_verification.sql
-- (cria a tabela verificacoes_documento usada aqui).
-- ============================================================

-- ============================================================
-- 1. ENUM de status do saque
-- ============================================================
do $$
begin
  if not exists (select 1 from pg_type where typname = 'status_saque') then
    create type public.status_saque as enum ('pendente', 'processado', 'rejeitado');
  end if;
end $$;

-- ============================================================
-- 2. Tabela: withdrawal_requests
-- ============================================================
create table if not exists public.withdrawal_requests (
  id uuid primary key default uuid_generate_v4(),
  store_id uuid not null references public.stores(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  valor numeric(10,2) not null check (valor > 0),
  status public.status_saque not null default 'pendente',
  chave_pix text not null,
  observacao_admin text,
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_withdrawals_store_id on public.withdrawal_requests(store_id);
create index if not exists idx_withdrawals_status on public.withdrawal_requests(status);

-- ============================================================
-- 3. Atualiza a view store_balances para descontar saques já
--    solicitados (pendentes ou processados) do saldo disponível.
--    Saques rejeitados não descontam (o valor volta a ficar livre).
-- ============================================================
create or replace view public.store_balances as
select
  s.id as store_id,
  s.user_id,
  coalesce(sum(case when m.tipo = 'credito_bloqueado' and m.liberar_em <= now() then m.valor
                     when m.tipo = 'reembolso' then m.valor
                     else 0 end), 0)
    - coalesce((
        select sum(w.valor) from public.withdrawal_requests w
        where w.store_id = s.id and w.status in ('pendente', 'processado')
      ), 0) as saldo_disponivel,
  coalesce(sum(case when m.tipo = 'credito_bloqueado' and m.liberar_em > now() then m.valor else 0 end), 0)
    as saldo_bloqueado
from public.stores s
left join public.seller_balance_movements m on m.store_id = s.id
group by s.id, s.user_id;

-- ============================================================
-- 4. RLS — withdrawal_requests
-- ============================================================
alter table public.withdrawal_requests enable row level security;

drop policy if exists "Usuário vê os próprios saques" on public.withdrawal_requests;
create policy "Usuário vê os próprios saques"
  on public.withdrawal_requests for select
  using (user_id = auth.uid() or public.is_admin());

-- Só permite SOLICITAR saque se existir verificação aprovada para o usuário,
-- e se o valor pedido não exceder o saldo disponível na view store_balances.
drop policy if exists "Usuário solicita saque com verificação aprovada" on public.withdrawal_requests;
create policy "Usuário solicita saque com verificação aprovada"
  on public.withdrawal_requests for insert
  with check (
    user_id = auth.uid()
    and store_id in (select id from public.stores where user_id = auth.uid())
    and exists (
      select 1 from public.verificacoes_documento
      where user_id = auth.uid() and status = 'aprovado'
    )
    and valor <= coalesce((
      select saldo_disponivel from public.store_balances where store_id = withdrawal_requests.store_id
    ), 0)
  );

-- Apenas admin atualiza status do saque (processar/rejeitar)
drop policy if exists "Admin processa saques" on public.withdrawal_requests;
create policy "Admin processa saques"
  on public.withdrawal_requests for update
  using (public.is_admin());

-- ============================================================
-- FIM DA MIGRAÇÃO
-- ============================================================
