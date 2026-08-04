-- ============================================================
-- VexaGG — Migração: Corrigir bloqueio de RLS no trigger de pagamento
-- Execute no SQL Editor do Supabase (Dashboard > SQL Editor > New query)
--
-- Causa do bug: handle_order_paid() faz insert em seller_balance_movements,
-- mas essa tabela tem RLS habilitada e só existe policy de SELECT — não
-- existe policy de INSERT. Como a função não tinha "security definer",
-- ela rodava com os privilégios do usuário que disparou o update (admin
-- ou vendedor), e esse insert era bloqueado por RLS, fazendo a transação
-- inteira falhar (e o Supabase reportava isso como 403 no update original
-- da tabela orders).
--
-- Correção: recriar a função com "security definer set search_path = public",
-- igual já fazemos em handle_new_user(), para que o insert do sistema
-- rode com privilégio elevado, contornando RLS para essa operação interna.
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

-- ============================================================
-- FIM DA MIGRAÇÃO
-- ============================================================
