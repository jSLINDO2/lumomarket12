-- ============================================================
-- VexaGG — Migração: Foto de perfil do usuário
-- Execute no SQL Editor do Supabase (Dashboard > SQL Editor > New query)
--
-- profiles ainda não tinha avatar_url (só stores tinha). Ao trocar a
-- foto em Configurações, atualizamos os dois — profile e loja — para
-- manter a mesma imagem em todos os lugares onde o usuário aparece.
-- ============================================================

alter table public.profiles
  add column if not exists avatar_url text;

-- ============================================================
-- FIM DA MIGRAÇÃO
-- ============================================================
