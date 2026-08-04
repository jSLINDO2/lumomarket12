-- ============================================================
-- VexaGG — Migração: Confirmação manual de pagamento Pix
-- Execute no SQL Editor do Supabase (Dashboard > SQL Editor > New query)
--
-- Contexto: enquanto o recebimento de Pix é manual (chave pixgg@vexagg.com.br
-- numa conta pessoa física, sem API bancária automática), o comprador clica
-- em "já paguei" mas o pedido só vira "pago" de fato depois que um admin
-- confere o extrato e confirma manualmente no painel.
-- ============================================================

alter table public.orders
  add column if not exists aguardando_confirmacao_manual boolean not null default false;

create index if not exists idx_orders_aguardando_confirmacao
  on public.orders(aguardando_confirmacao_manual)
  where aguardando_confirmacao_manual = true;

-- ============================================================
-- FIM DA MIGRAÇÃO
-- ============================================================
