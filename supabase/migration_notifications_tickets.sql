-- ============================================================
-- VexaGG — Migração: Notificações + Tickets de Suporte
-- Execute no SQL Editor do Supabase (Dashboard > SQL Editor > New query)
--
-- IMPORTANTE: por causa do novo enum, esta migração precisa rodar em
-- DUAS ETAPAS SEPARADAS (duas execuções de "Run"), igual outras
-- migrações anteriores que criam enum novo.
-- ============================================================

-- ============================================================
-- ETAPA 1 — rode isto primeiro, sozinho, e clique Run:
-- ============================================================
do $$
begin
  if not exists (select 1 from pg_type where typname = 'categoria_ticket') then
    create type public.categoria_ticket as enum ('pagamento', 'conta', 'produto', 'outro');
  end if;
  if not exists (select 1 from pg_type where typname = 'status_ticket') then
    create type public.status_ticket as enum ('aberto', 'respondido', 'fechado');
  end if;
end $$;

-- ============================================================
-- ETAPA 2 — depois que a Etapa 1 rodar com sucesso, limpe o editor,
-- cole e rode o restante abaixo numa nova execução:
-- ============================================================

-- ------------------------------------------------------------
-- 1. Tabela: notifications
-- ------------------------------------------------------------
create table if not exists public.notifications (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  tipo text not null check (tipo in ('compra', 'venda', 'pergunta', 'ticket')),
  titulo text not null,
  mensagem text,
  link text,
  lida boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user_id on public.notifications(user_id, created_at desc);
create index if not exists idx_notifications_unread on public.notifications(user_id) where lida = false;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'notifications'
  ) then
    alter publication supabase_realtime add table public.notifications;
  end if;
end $$;

alter table public.notifications enable row level security;

drop policy if exists "Usuário vê as próprias notificações" on public.notifications;
create policy "Usuário vê as próprias notificações"
  on public.notifications for select
  using (user_id = auth.uid());

drop policy if exists "Usuário marca a própria notificação como lida" on public.notifications;
create policy "Usuário marca a própria notificação como lida"
  on public.notifications for update
  using (user_id = auth.uid());

-- Notificações são criadas só pelo sistema (triggers com security definer)
-- ou pelo admin ao responder ticket — não há policy de insert para
-- usuários comuns inserirem notificação para si mesmos ou outros.
drop policy if exists "Sistema insere notificações" on public.notifications;
create policy "Sistema insere notificações"
  on public.notifications for insert
  with check (public.is_admin());

create or replace function public.create_notification(
  p_user_id uuid, p_tipo text, p_titulo text, p_mensagem text, p_link text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.notifications (user_id, tipo, titulo, mensagem, link)
  values (p_user_id, p_tipo, p_titulo, p_mensagem, p_link);
end;
$$;


-- ------------------------------------------------------------
-- 2. Tabela: support_tickets
-- ------------------------------------------------------------
create table if not exists public.support_tickets (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  categoria public.categoria_ticket not null,
  assunto text not null,
  descricao text not null,
  status public.status_ticket not null default 'aberto',
  resposta_admin text,
  respondido_por uuid references auth.users(id),
  respondido_em timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_support_tickets_user_id on public.support_tickets(user_id, created_at desc);
create index if not exists idx_support_tickets_status on public.support_tickets(status);

alter table public.support_tickets enable row level security;

drop policy if exists "Usuário vê os próprios tickets" on public.support_tickets;
create policy "Usuário vê os próprios tickets"
  on public.support_tickets for select
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "Usuário abre ticket" on public.support_tickets;
create policy "Usuário abre ticket"
  on public.support_tickets for insert
  with check (user_id = auth.uid());

drop policy if exists "Admin responde ticket" on public.support_tickets;
create policy "Admin responde ticket"
  on public.support_tickets for update
  using (public.is_admin() or user_id = auth.uid());

-- Ao admin responder (preencher resposta_admin), marca como respondido
-- e notifica o usuário automaticamente.
create or replace function public.handle_ticket_responded()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.resposta_admin is not null and (old.resposta_admin is distinct from new.resposta_admin) then
    new.status := 'respondido';
    new.respondido_em := now();

    perform public.create_notification(
      new.user_id,
      'ticket',
      'Seu ticket de suporte foi respondido',
      new.assunto,
      '/conta/suporte'
    );
  end if;
  return new;
end;
$$;

drop trigger if exists on_ticket_responded on public.support_tickets;
create trigger on_ticket_responded
  before update on public.support_tickets
  for each row execute procedure public.handle_ticket_responded();


-- ------------------------------------------------------------
-- 3. Triggers que geram notificações automáticas nos eventos
--    já existentes do sistema (compra, venda, pergunta).
-- ------------------------------------------------------------

-- 3.1 — Pedido pago: notifica o COMPRADOR (confirmação de compra) e o
--   VENDEDOR (nova venda). Reaproveita o momento em que
--   handle_order_paid() já dispara (status_pagamento muda para 'pago').
create or replace function public.handle_order_paid_notifications()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status_pagamento = 'pago' and (old.status_pagamento is distinct from 'pago') then
    perform public.create_notification(
      new.buyer_id, 'compra', 'Pagamento confirmado',
      'Seu pedido foi confirmado e está sendo processado.', '/conta/pedidos'
    );
    perform public.create_notification(
      new.seller_id, 'venda', 'Você fez uma nova venda!',
      'Um pedido foi pago. Acesse o painel para ver os detalhes.', '/vendedor/vendas'
    );
  end if;
  return new;
end;
$$;

drop trigger if exists on_order_paid_notifications on public.orders;
create trigger on_order_paid_notifications
  after update on public.orders
  for each row execute procedure public.handle_order_paid_notifications();

-- 3.2 — Nova pergunta pública: notifica o VENDEDOR (dono da loja)
create or replace function public.handle_new_question_notification()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_seller_id uuid;
begin
  select user_id into v_seller_id from public.stores where id = new.store_id;
  if v_seller_id is not null then
    perform public.create_notification(
      v_seller_id, 'pergunta', 'Nova pergunta no seu produto',
      new.pergunta, '/vendedor/produtos'
    );
  end if;
  return new;
end;
$$;

drop trigger if exists on_new_question_notification on public.product_questions;
create trigger on_new_question_notification
  after insert on public.product_questions
  for each row execute procedure public.handle_new_question_notification();

-- 3.3 — Pergunta respondida: notifica quem perguntou
create or replace function public.handle_question_answered_notification()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.resposta is not null and (old.resposta is distinct from new.resposta) then
    perform public.create_notification(
      new.author_id, 'pergunta', 'Sua pergunta foi respondida',
      new.resposta, '/produto/' || new.product_id
    );
  end if;
  return new;
end;
$$;

drop trigger if exists on_question_answered_notification on public.product_questions;
create trigger on_question_answered_notification
  after update on public.product_questions
  for each row execute procedure public.handle_question_answered_notification();

-- ============================================================
-- FIM DA MIGRAÇÃO
-- ============================================================
