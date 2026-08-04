-- Adiciona coluna status_entrega na tabela notifications
-- para exibir badge "Pedido entregue" / "Aguardando entrega" nas notificações de venda.

alter table public.notifications
  add column if not exists status_entrega text;

-- Atualiza o trigger de notificação de venda para salvar o status_entrega
create or replace function public.handle_order_status_notification()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Notificação quando entrega é confirmada
  if new.status_entrega = 'entregue' and (old.status_entrega is distinct from 'entregue') then
    -- Notifica o vendedor
    insert into public.notifications (user_id, tipo, titulo, mensagem, link, status_entrega)
    values (
      new.seller_id,
      'venda',
      'Pedido entregue: #' || upper(substring(new.id::text, 1, 7)),
      'O pedido foi marcado como entregue.',
      '/pedido/' || new.id || '/chat',
      'entregue'
    );

    -- Notifica o comprador
    insert into public.notifications (user_id, tipo, titulo, mensagem, link, status_entrega)
    values (
      new.buyer_id,
      'compra',
      'Sua compra foi entregue!',
      'O vendedor confirmou a entrega do seu pedido.',
      '/pedido/' || new.id || '/chat',
      'entregue'
    );
  end if;

  return new;
end;
$$;

drop trigger if exists on_order_status_notification on public.orders;
create trigger on_order_status_notification
  after update on public.orders
  for each row execute procedure public.handle_order_status_notification();
