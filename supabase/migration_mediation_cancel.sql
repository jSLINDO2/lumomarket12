-- ============================================================
-- VexaGG — Migração: Vendedor também pode abrir mediação + cancelar
-- Execute no SQL Editor do Supabase (Dashboard > SQL Editor > New query)
--
-- Mudanças:
-- 1. Vendedor também pode abrir mediação (antes só o comprador podia)
-- 2. Quem abriu a mediação pode CANCELÁ-LA (ex: resolveram no chat),
--    sem aplicar nenhum veredito financeiro — diferente de "resolvida",
--    que é decisão do admin com reembolso/liberação.
-- ============================================================

-- Permite status 'cancelada' além de 'aberta'/'resolvida'. O nome da
-- constraint de check pode variar (gerado automaticamente pelo
-- Postgres), então buscamos e removemos pelo nome real antes de
-- recriar com o valor novo incluído.
do $$
declare
  v_constraint_name text;
begin
  select conname into v_constraint_name
  from pg_constraint
  where conrelid = 'public.mediations'::regclass
  and contype = 'c'
  and pg_get_constraintdef(oid) like '%status%';

  if v_constraint_name is not null then
    execute format('alter table public.mediations drop constraint %I', v_constraint_name);
  end if;
end $$;

alter table public.mediations add constraint mediations_status_check
  check (status in ('aberta', 'resolvida', 'cancelada'));

-- Vendedor OU comprador pode abrir mediação do próprio pedido pago.
drop policy if exists "Comprador abre mediação" on public.mediations;
drop policy if exists "Comprador ou vendedor abre mediação" on public.mediations;
create policy "Comprador ou vendedor abre mediação"
  on public.mediations for insert
  with check (
    aberto_por = auth.uid()
    and exists (
      select 1 from public.orders o
      where o.id = mediations.order_id
      and (o.buyer_id = auth.uid() or o.seller_id = auth.uid())
      and o.status_pagamento = 'pago'
    )
  );

-- Quem abriu a mediação pode cancelá-la (resolveram entre eles no
-- chat, sem precisar de decisão do admin). O admin continua podendo
-- atualizar livremente (resolver com veredito).
drop policy if exists "Admin resolve mediação" on public.mediations;
drop policy if exists "Admin resolve ou quem abriu cancela mediação" on public.mediations;
create policy "Admin resolve ou quem abriu cancela mediação"
  on public.mediations for update
  using (public.is_admin() or aberto_por = auth.uid())
  with check (
    public.is_admin()
    or (aberto_por = auth.uid() and status = 'aberta')
  );

-- Cancelar uma mediação libera o pedido normalmente (em_mediacao =
-- false), sem aplicar reembolso nem liberação antecipada de saldo —
-- o pedido segue seu fluxo normal de pagamento/entrega como se a
-- mediação nunca tivesse sido aberta.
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

  if new.status = 'cancelada' and (old.status is distinct from 'cancelada') then
    new.resolvido_em := now();
    update public.orders set em_mediacao = false where id = new.order_id;
  end if;

  return new;
end;
$$;

-- ============================================================
-- FIM DA MIGRAÇÃO
-- ============================================================
