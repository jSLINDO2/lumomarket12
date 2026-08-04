-- ============================================================
-- VexaGG — Migração: Notificação de venda com detalhes do pedido
-- Execute no SQL Editor do Supabase (Dashboard > SQL Editor > New query)
--
-- Antes: notificação genérica "Você fez uma nova venda!" sem nenhum
-- detalhe, apontando para a lista geral de vendas.
-- Agora: título inclui o nº curto do pedido, a mensagem mostra o
-- status de entrega e o título do produto, e o link leva direto para
-- o chat daquele pedido específico.
-- ============================================================

create or replace function public.handle_order_paid_notifications()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_produto_titulo text;
  v_pedido_curto text;
begin
  if new.status_pagamento = 'pago' and (old.status_pagamento is distinct from 'pago') then
    select titulo into v_produto_titulo from public.products where id = new.product_id;
    v_pedido_curto := upper(substring(new.id::text, 1, 7));

    perform public.create_notification(
      new.buyer_id, 'compra', 'Pagamento confirmado',
      'Seu pedido #' || v_pedido_curto || ' (' || coalesce(v_produto_titulo, 'produto') || ') foi confirmado.',
      '/pedido/' || new.id || '/chat'
    );

    perform public.create_notification(
      new.seller_id, 'venda', 'Você vendeu! Pedido: #' || v_pedido_curto,
      'Aguardando entrega — Pedido 1x ' || coalesce(v_produto_titulo, 'produto'),
      '/pedido/' || new.id || '/chat'
    );
  end if;
  return new;
end;
$$;

-- ============================================================
-- FIM DA MIGRAÇÃO
-- ============================================================
