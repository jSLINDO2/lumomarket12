-- ============================================================
-- VexaGG — Migração: Corrigir lojas duplicadas + prevenir recorrência
-- Execute no SQL Editor do Supabase (Dashboard > SQL Editor > New query)
--
-- Causa do bug: a criação automática de loja (useSellerStore) não tinha
-- proteção contra duas chamadas simultâneas (ex: React Strict Mode
-- disparando o efeito duas vezes), então um usuário podia acabar com
-- mais de uma linha em stores — o que quebra o .maybeSingle() do
-- supabase-js (ele exige 0 ou 1 linha, e dá erro com 2+, travando a tela).
-- ============================================================

-- ------------------------------------------------------------
-- 1. Remove duplicatas, mantendo só a loja mais antiga (created_at) de cada usuário
-- ------------------------------------------------------------
delete from public.stores
where id in (
  select id from (
    select id, row_number() over (partition by user_id order by created_at asc) as rn
    from public.stores
  ) ranked
  where rn > 1
);

-- ------------------------------------------------------------
-- 2. Garante, de uma vez por todas, que cada usuário só pode ter 1 loja
-- ------------------------------------------------------------
alter table public.stores
  add constraint stores_user_id_unique unique (user_id);

-- ============================================================
-- FIM DA MIGRAÇÃO
-- ============================================================
