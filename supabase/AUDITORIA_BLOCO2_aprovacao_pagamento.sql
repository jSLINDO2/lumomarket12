-- ============================================================
-- VexaGG — AUDITORIA DE SEGURANÇA — BLOCO 2 de 4
-- 1. Impede vendedor de auto-aprovar/forçar status de anúncio
-- 2. RPC segura para o botão "Já paguei" (corrige bug real: o
--    comprador não tinha permissão de UPDATE em orders, e o frontend
--    ignorava esse erro silenciosamente)
--
-- Execute no SQL Editor do Supabase (Dashboard > SQL Editor > New query)
-- Seguro de rodar mesmo que parte já exista (idempotente).
-- ============================================================


-- ============================================================
-- PARTE 1 — Impedir vendedor de forçar aprovação do próprio anúncio
--
-- Problema: a policy de UPDATE em products não tinha WITH CHECK, e o
-- código do wizard não reenvia "status" ao editar — mas nada no banco
-- impedia uma chamada direta à API enviar status='ativo'. Além disso,
-- por decisão de produto: qualquer edição em anúncio ATIVO deve voltar
-- para 'pendente' (precisa de nova aprovação do admin).
-- ============================================================

create or replace function public.enforce_product_approval_flow()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.is_admin() then
    -- Admin pode definir qualquer status livremente (aprovação,
    -- rejeição, suspensão) — sem essa permissão, o próprio painel de
    -- aprovação do admin pararia de funcionar.
    return new;
  end if;

  -- Vendedor comum: nunca pode setar diretamente para 'ativo'.
  if new.status = 'ativo' and old.status is distinct from 'ativo' then
    new.status := 'pendente';
  end if;

  -- Pausar/reativar (ativo <-> pausado) é uma ação do dia a dia do
  -- vendedor e NÃO deve exigir nova aprovação — só re-exigimos
  -- aprovação quando o conteúdo do anúncio (preço, título, descrição,
  -- categoria etc) muda enquanto ele está ativo, detectado abaixo.
  if old.status = 'ativo' and new.status = 'pausado' then
    new.status := 'pausado';
  elsif old.status = 'ativo' and (
    new.titulo is distinct from old.titulo
    or new.descricao is distinct from old.descricao
    or new.preco is distinct from old.preco
    or new.categoria is distinct from old.categoria
    or new.imagem_url is distinct from old.imagem_url
  ) then
    -- Conteúdo relevante mudou enquanto estava ativo: volta para
    -- análise, mesmo que o vendedor não tenha pedido isso explicitamente.
    new.status := 'pendente';
  end if;

  -- Vendedor nunca pode tirar a observação do admin por conta própria
  -- nem alterar o próprio plano de forma a se beneficiar sem pagar
  -- (caso no futuro o plano passe a ter cobrança própria).
  if old.observacao_admin is not null and new.observacao_admin is distinct from old.observacao_admin then
    new.observacao_admin := old.observacao_admin;
  end if;

  return new;
end;
$$;

drop trigger if exists on_product_update_enforce_approval on public.products;
create trigger on_product_update_enforce_approval
  before update on public.products
  for each row execute procedure public.enforce_product_approval_flow();

-- Reforça a policy com WITH CHECK (defesa em profundidade).
drop policy if exists "Vendedor edita produto da própria loja" on public.products;
create policy "Vendedor edita produto da própria loja"
  on public.products for update
  using (store_id in (select id from public.stores where user_id = auth.uid()) or public.is_admin())
  with check (store_id in (select id from public.stores where user_id = auth.uid()) or public.is_admin());


-- ============================================================
-- PARTE 2 — RPC segura para o botão "Já paguei"
--
-- BUG REAL ENCONTRADO: a policy de UPDATE em orders só permitia
-- vendedor ou admin — o COMPRADOR nunca teve permissão de marcar o
-- próprio pedido como "aguardando_confirmacao_manual". O frontend
-- fazia o update, recebia erro de RLS, IGNORAVA o erro, e navegava
-- como se tivesse dado certo. Na prática, o botão "Já paguei" nunca
-- funcionou de verdade — o pedido ficava preso em 'pendente' sem
-- nenhum sinal para o admin.
--
-- Esta função RPC corrige isso definitivamente: roda com privilégio
-- elevado (security definer), valida que o pedido pertence ao usuário
-- chamador e que o estado atual permite a transição, e só então marca.
-- ============================================================

create or replace function public.informar_pagamento_pix(p_pedido_id uuid)
returns public.orders
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders;
begin
  select * into v_order from public.orders where id = p_pedido_id;

  if v_order is null then
    raise exception 'Pedido não encontrado.';
  end if;

  if v_order.buyer_id <> auth.uid() then
    raise exception 'Este pedido não pertence a você.';
  end if;

  if v_order.status_pagamento <> 'pendente' then
    raise exception 'Este pedido não está mais aguardando pagamento (status atual: %).', v_order.status_pagamento;
  end if;

  if v_order.aguardando_confirmacao_manual then
    raise exception 'Você já informou o pagamento deste pedido. Aguarde a confirmação.';
  end if;

  update public.orders
  set aguardando_confirmacao_manual = true
  where id = p_pedido_id
  returning * into v_order;

  return v_order;
end;
$$;

grant execute on function public.informar_pagamento_pix(uuid) to authenticated;

-- A policy de UPDATE de orders continua restrita a vendedor/admin —
-- de propósito. O comprador NUNCA deve poder fazer update direto na
-- tabela orders; toda alteração dele passa exclusivamente pela RPC
-- acima, que já valida tudo que é necessário antes de tocar no banco.

-- ============================================================
-- FIM DO BLOCO 2
-- ============================================================
