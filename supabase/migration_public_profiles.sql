-- ============================================================
-- VexaGG — Migração: Nome público de perfil (para perguntas, reviews, etc)
-- Execute no SQL Editor do Supabase (Dashboard > SQL Editor > New query)
--
-- Causa do bug: a policy de select em "profiles" só permite ver o
-- PRÓPRIO perfil (user_id = auth.uid()). Isso impede mostrar o nome de
-- quem fez uma pergunta pública, deixou uma avaliação, etc — qualquer
-- lugar que precise exibir "nome de outro usuário" para qualquer
-- visitante. Esta view expõe só o nome (nada sensível: sem e-mail,
-- telefone, CPF) publicamente.
-- ============================================================

create or replace view public.public_profiles as
select user_id, nome, avatar_url
from public.profiles;

grant select on public.public_profiles to anon, authenticated;

-- ============================================================
-- FIM DA MIGRAÇÃO
-- ============================================================
