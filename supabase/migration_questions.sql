-- ============================================================
-- VexaGG — Migração: Perguntas e respostas públicas no produto
-- Execute este arquivo no SQL Editor do Supabase, DEPOIS do
-- schema.sql (e pode ser antes ou depois do migration_chat.sql,
-- são independentes).
-- ============================================================

-- ============================================================
-- TABELA: product_questions
-- Pergunta pública de um visitante sobre um produto. A resposta
-- do vendedor fica na mesma linha (1 pergunta = 1 resposta, igual
-- ao padrão OLX/Mercado Livre).
-- ============================================================
create table public.product_questions (
  id uuid primary key default uuid_generate_v4(),
  product_id uuid not null references public.products(id) on delete cascade,
  store_id uuid not null references public.stores(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  pergunta text not null check (char_length(trim(pergunta)) > 0),
  resposta text,
  respondida_em timestamptz,
  created_at timestamptz not null default now()
);

create index idx_product_questions_product on public.product_questions(product_id, created_at desc);
create index idx_product_questions_store on public.product_questions(store_id);

-- ============================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================
alter table public.product_questions enable row level security;

-- Qualquer pessoa (logada ou não) pode ler as perguntas — são públicas
create policy "Qualquer pessoa vê as perguntas"
  on public.product_questions for select
  using (true);

-- Qualquer usuário logado pode perguntar
create policy "Usuário logado faz pergunta"
  on public.product_questions for insert
  with check (author_id = auth.uid());

-- Só o vendedor da loja (ou admin) pode responder/editar a pergunta
create policy "Vendedor responde a pergunta do próprio produto"
  on public.product_questions for update
  using (
    store_id in (select id from public.stores where user_id = auth.uid())
    or public.is_admin()
  );

-- Autor da pergunta ou o vendedor podem excluir (ex: pergunta duplicada/indevida)
create policy "Autor ou vendedor remove a pergunta"
  on public.product_questions for delete
  using (
    author_id = auth.uid()
    or store_id in (select id from public.stores where user_id = auth.uid())
    or public.is_admin()
  );

-- ============================================================
-- REALTIME (opcional): novas perguntas/respostas aparecem na hora
-- para quem estiver com a página do produto aberta
-- ============================================================
alter publication supabase_realtime add table public.product_questions;

-- ============================================================
-- FIM DA MIGRAÇÃO DE PERGUNTAS E RESPOSTAS
-- ============================================================
