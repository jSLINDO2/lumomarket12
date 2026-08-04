-- ============================================================
-- VexaGG — Migração: Último acesso + status de verificação público
-- Execute no SQL Editor do Supabase (Dashboard > SQL Editor > New query)
-- ============================================================

-- ------------------------------------------------------------
-- 1. profiles: timestamp do último acesso, atualizado periodicamente
--    pelo próprio app enquanto o usuário navega (não em cada clique,
--    para não gerar updates excessivos).
-- ------------------------------------------------------------
alter table public.profiles
  add column if not exists last_seen_at timestamptz;

-- ------------------------------------------------------------
-- 2. View pública e segura para o card "Vendedor" no checkout/produto:
--    expõe se o e-mail está confirmado, se o documento foi aprovado, e
--    quando foi visto por último — SEM expor dados sensíveis (CPF,
--    documento, etc). Como a view é criada pelo "postgres" (dono),
--    ela ignora a RLS restritiva de profiles/verificacoes_documento
--    por padrão (comportamento de security_invoker = false).
-- ------------------------------------------------------------
create or replace view public.seller_trust_info as
select
  p.user_id,
  p.email_confirmado,
  p.last_seen_at,
  exists (
    select 1 from public.verificacoes_documento v
    where v.user_id = p.user_id and v.status = 'aprovado'
  ) as documento_verificado
from public.profiles p;

grant select on public.seller_trust_info to anon, authenticated;

-- ============================================================
-- FIM DA MIGRAÇÃO
-- ============================================================
