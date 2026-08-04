-- ============================================================
-- VexaGG — Migração: Suspensão administrativa de anúncios
-- Execute no SQL Editor do Supabase (Dashboard > SQL Editor > New query)
--
-- IMPORTANTE: rode em DUAS ETAPAS SEPARADAS (duas execuções de "Run"),
-- pelo mesmo motivo de outras migrações com enum novo.
-- ============================================================

-- ============================================================
-- ETAPA 1 — rode isto primeiro, sozinho, e clique Run:
-- ============================================================
do $$
begin
  if not exists (
    select 1 from pg_enum
    where enumtypid = 'produto_status'::regtype and enumlabel = 'suspenso'
  ) then
    alter type public.produto_status add value 'suspenso';
  end if;
end $$;

-- ============================================================
-- ETAPA 2 — depois que a Etapa 1 rodar com sucesso, limpe o editor,
-- cole e rode o restante abaixo numa nova execução:
-- ============================================================

-- "observacao_admin" já existe em products (usada para rejeição de
-- anúncio pendente) — vamos reaproveitá-la também para o motivo da
-- suspensão administrativa, sem precisar de coluna nova.

-- ============================================================
-- FIM DA MIGRAÇÃO
-- ============================================================
