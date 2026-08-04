-- ============================================================
-- VexaGG — MIGRAÇÃO CONSOLIDADA — PARTE 1 de 2
-- Execute esta parte primeiro, sozinha, no SQL Editor do Supabase.
-- Depois que ela rodar com sucesso, execute a PARTE 2 numa nova query.
--
-- POR QUE EM DUAS PARTES: o Postgres não permite usar um valor de enum
-- recém-criado (ex: "alter type ... add value") na mesma transação em
-- que ele é referenciado depois. Por isso os enums precisam ser
-- resolvidos numa execução isolada antes do resto da migração.
--
-- SEGURANÇA: todo este arquivo é seguro de rodar em um banco que já
-- tenha parte ou toda a estrutura criada anteriormente. Nenhum dado
-- existente é apagado; "create table/column if not exists" e
-- "create or replace function/view" são idempotentes.
-- ============================================================

-- ------------------------------------------------------------
-- 1.1 — tipo_conta: garante que existe, com 'usuario' e 'admin'.
--   Se o seu banco ainda tiver o enum antigo ('comprador','vendedor',
--   'admin'), isto adiciona 'usuario' a ele. A migração de dados e a
--   limpeza dos valores antigos ficam na PARTE 2 (não dá pra fazer
--   tudo na mesma transação).
-- ------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_type where typname = 'tipo_conta') then
    create type public.tipo_conta as enum ('usuario', 'admin');
  end if;
end $$;

do $$
begin
  if exists (select 1 from pg_type where typname = 'tipo_conta') then
    begin
      alter type public.tipo_conta add value if not exists 'usuario';
    exception when others then null; -- já existe ou não se aplica, segue o jogo
    end;
  end if;
end $$;

-- ------------------------------------------------------------
-- 1.2 — produto_status: garante 'pendente' e 'rejeitado' além dos
--   valores originais ('ativo','pausado','rascunho').
-- ------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_type where typname = 'produto_status') then
    create type public.produto_status as enum ('ativo', 'pausado', 'rascunho', 'pendente', 'rejeitado');
  else
    begin
      alter type public.produto_status add value if not exists 'pendente';
    exception when others then null;
    end;
    begin
      alter type public.produto_status add value if not exists 'rejeitado';
    exception when others then null;
    end;
  end if;
end $$;

-- ------------------------------------------------------------
-- 1.3 — Demais enums novos (sem conflito com versões antigas)
-- ------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_type where typname = 'status_verificacao') then
    create type public.status_verificacao as enum ('pendente', 'aprovado', 'rejeitado');
  end if;
  if not exists (select 1 from pg_type where typname = 'status_saque') then
    create type public.status_saque as enum ('pendente', 'processado', 'rejeitado');
  end if;
  if not exists (select 1 from pg_type where typname = 'veredito_mediacao') then
    create type public.veredito_mediacao as enum ('reembolso_comprador', 'liberacao_vendedor');
  end if;
  if not exists (select 1 from pg_type where typname = 'tipo_anuncio') then
    create type public.tipo_anuncio as enum ('conta', 'item');
  end if;
  if not exists (select 1 from pg_type where typname = 'modo_listagem') then
    create type public.modo_listagem as enum ('unica', 'multipla');
  end if;
end $$;

-- ============================================================
-- FIM DA PARTE 1 — agora execute a PARTE 2 em uma NOVA query.
-- ============================================================
