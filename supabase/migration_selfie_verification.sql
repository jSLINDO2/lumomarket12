-- ============================================================
-- VexaGG — Migração: Selfie segurando o documento (verificação)
-- Execute no SQL Editor do Supabase (Dashboard > SQL Editor > New query)
-- ============================================================

alter table public.verificacoes_documento
  add column if not exists selfie_documento_url text;

-- ============================================================
-- FIM DA MIGRAÇÃO
-- ============================================================
