-- ============================================================
-- VexaGG — Migração: Árvore de categorização (Jogos / Outros)
-- Execute no SQL Editor do Supabase (Dashboard > SQL Editor > New query)
--
-- Estrutura da árvore de cadastro de anúncio:
--
-- tipo_anuncio_raiz: 'jogos' | 'outros'
--   se 'jogos'   -> jogo_nome (Fortnite/Minecraft/Roblox/GTA 5)
--   se 'outros'  -> subcategoria (Assinaturas, Discord, Redes Sociais, ...)
--                     se subcategoria = 'redes_sociais' -> plataforma (Instagram, TikTok, ...)
--
-- Daí em diante, AMBOS os caminhos convergem nas mesmas perguntas finais:
--   tipo_item       -> conta | gold | item | outros | servicos
--   procedencia     -> revenda | criador
--   tem_recuperacao -> true | false
--
-- A coluna "categoria" (texto livre) que já existia é mantida como está,
-- sem migração de dados — produtos antigos continuam funcionando, só
-- não terão os novos campos preenchidos (ficam null, tratados como
-- "não informado" no frontend).
-- ============================================================

-- ============================================================
-- ETAPA 1 — rode isto primeiro, sozinho, e clique Run:
-- ============================================================
do $$
begin
  if not exists (select 1 from pg_type where typname = 'tipo_anuncio_raiz') then
    create type public.tipo_anuncio_raiz as enum ('jogos', 'outros');
  end if;
  if not exists (select 1 from pg_type where typname = 'tipo_item_produto') then
    create type public.tipo_item_produto as enum ('conta', 'gold', 'item', 'outros', 'servicos');
  end if;
  if not exists (select 1 from pg_type where typname = 'procedencia_conta') then
    create type public.procedencia_conta as enum ('revenda', 'criador');
  end if;
end $$;

-- ============================================================
-- ETAPA 2 — depois que a Etapa 1 rodar com sucesso, limpe o editor,
-- cole e rode o restante abaixo numa nova execução:
-- ============================================================

alter table public.products
  add column if not exists tipo_anuncio_raiz public.tipo_anuncio_raiz,
  add column if not exists jogo_nome text,
  add column if not exists subcategoria text,
  add column if not exists plataforma text,
  add column if not exists tipo_item public.tipo_item_produto,
  add column if not exists procedencia public.procedencia_conta,
  add column if not exists tem_recuperacao boolean;

create index if not exists idx_products_tipo_anuncio_raiz on public.products(tipo_anuncio_raiz);
create index if not exists idx_products_subcategoria on public.products(subcategoria);
create index if not exists idx_products_plataforma on public.products(plataforma);

-- ============================================================
-- FIM DA MIGRAÇÃO
-- ============================================================
