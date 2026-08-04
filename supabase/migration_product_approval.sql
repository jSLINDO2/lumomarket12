-- ============================================================
-- VexaGG — Migração: Fluxo real de aprovação de anúncios
-- Execute no SQL Editor do Supabase (Dashboard > SQL Editor > New query)
--
-- IMPORTANTE: o Postgres não permite usar um valor de enum recém-criado
-- na mesma transação em que ele foi adicionado. Por isso esta migração
-- deve ser executada em DUAS ETAPAS SEPARADAS (duas execuções de "Run"),
-- exatamente como já fizemos antes para o tipo_conta.
-- ============================================================

-- ============================================================
-- ETAPA 1 — rode isto primeiro, sozinho, e clique Run:
-- ============================================================
alter type public.produto_status add value if not exists 'pendente';
alter type public.produto_status add value if not exists 'rejeitado';

-- ============================================================
-- ETAPA 2 — depois que a Etapa 1 rodar com sucesso, limpe o editor,
-- cole e rode o restante abaixo numa nova execução:
-- ============================================================

-- Coluna para o admin explicar o motivo de uma rejeição (visível ao vendedor)
alter table public.products
  add column if not exists observacao_admin text;

-- ============================================================
-- FIM DA MIGRAÇÃO
-- ============================================================
