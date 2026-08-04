-- Corrige RLS de withdrawal_requests e adiciona valor mínimo de R$ 2,00
-- Execute no SQL Editor do Supabase antes de testar saques.

-- Remove a policy antiga de INSERT que pode estar bloqueando
drop policy if exists "Usuário solicita saque com verificação aprovada" on public.withdrawal_requests;
drop policy if exists "Usuário insere saque" on public.withdrawal_requests;

-- Cria RPC segura para solicitar saque (bypassa RLS via security definer)
create or replace function public.solicitar_saque(
  p_store_id uuid,
  p_valor numeric,
  p_chave_pix text
)
returns public.withdrawal_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  v_store public.stores;
  v_saldo numeric(10,2);
  v_ja_solicitado numeric(10,2);
  v_request public.withdrawal_requests;
begin
  if auth.uid() is null then
    raise exception 'É necessário estar autenticado.';
  end if;

  if p_valor is null or p_valor < 2 then
    raise exception 'O valor mínimo de saque é R$ 2,00.';
  end if;

  if p_chave_pix is null or trim(p_chave_pix) = '' then
    raise exception 'Informe uma chave Pix válida.';
  end if;

  select * into v_store from public.stores where id = p_store_id;

  if v_store is null or v_store.user_id <> auth.uid() then
    raise exception 'Esta loja não pertence a você.';
  end if;

  -- Calcula saldo disponível
  select coalesce(sum(
    case
      when m.tipo = 'credito_bloqueado' and m.liberar_em <= now() and o.em_mediacao = false then m.valor
      when m.tipo = 'reembolso' then m.valor
      else 0
    end
  ), 0)
  into v_saldo
  from public.seller_balance_movements m
  join public.orders o on o.id = m.order_id
  where m.store_id = p_store_id;

  -- Soma saques já pendentes/processados
  select coalesce(sum(valor), 0) into v_ja_solicitado
  from public.withdrawal_requests
  where store_id = p_store_id and status in ('pendente', 'processado');

  if p_valor > (v_saldo - v_ja_solicitado) then
    raise exception 'Valor solicitado excede o saldo disponível (R$ %).', (v_saldo - v_ja_solicitado);
  end if;

  insert into public.withdrawal_requests (store_id, user_id, valor, chave_pix, status)
  values (p_store_id, auth.uid(), p_valor, trim(p_chave_pix), 'pendente')
  returning * into v_request;

  return v_request;
end;
$$;

grant execute on function public.solicitar_saque(uuid, numeric, text) to authenticated;

-- Policy de leitura para o próprio usuário
drop policy if exists "Usuário vê os próprios saques" on public.withdrawal_requests;
create policy "Usuário vê os próprios saques"
  on public.withdrawal_requests for select
  using (user_id = auth.uid() or public.is_admin());
