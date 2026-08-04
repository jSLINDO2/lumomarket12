-- ============================================================
-- VexaGG — Migração: Planos de visibilidade do anúncio
-- (Prata / Ouro / Diamante, cada um com taxa própria)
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
  if not exists (select 1 from pg_type where typname = 'plano_anuncio') then
    create type public.plano_anuncio as enum ('prata', 'ouro', 'diamante');
  end if;
end $$;

-- ============================================================
-- ETAPA 2 — depois que a Etapa 1 rodar com sucesso, limpe o editor,
-- cole e rode o restante abaixo numa nova execução:
-- ============================================================

-- ------------------------------------------------------------
-- 1. products: plano escolhido pelo vendedor no cadastro
-- ------------------------------------------------------------
alter table public.products
  add column if not exists plano public.plano_anuncio not null default 'prata';

create index if not exists idx_products_plano on public.products(plano);

-- ------------------------------------------------------------
-- 2. Tabela de configuração das taxas por plano — fica editável
--    pelo admin no futuro, sem precisar alterar código.
-- ------------------------------------------------------------
create table if not exists public.plan_config (
  plano public.plano_anuncio primary key,
  taxa_percentual numeric(5,2) not null,
  descricao text
);

insert into public.plan_config (plano, taxa_percentual, descricao) values
  ('prata', 9.99, 'Visibilidade padrão nas categorias'),
  ('ouro', 11.99, 'Destaque na página principal e mais visibilidade'),
  ('diamante', 12.99, 'Destaque na página principal, destaque nas pesquisas e máxima visibilidade')
on conflict (plano) do update set
  taxa_percentual = excluded.taxa_percentual,
  descricao = excluded.descricao;

alter table public.plan_config enable row level security;

drop policy if exists "Qualquer pessoa lê a config de planos" on public.plan_config;
create policy "Qualquer pessoa lê a config de planos"
  on public.plan_config for select
  using (true);

-- ------------------------------------------------------------
-- 3. Atualiza o cálculo de taxa do pedido: agora busca a taxa do
--    PLANO DO PRODUTO comprado, em vez da taxa fixa da plataforma.
--    Produtos sem plano definido (não deveria acontecer, já que tem
--    default 'prata') caem no fallback de platform_config.
-- ------------------------------------------------------------
create or replace function public.calculate_order_split()
returns trigger
language plpgsql
as $$
declare
  taxa numeric(5,2);
  produto_plano public.plano_anuncio;
begin
  select plano into produto_plano from public.products where id = new.product_id;

  if produto_plano is not null then
    select taxa_percentual into taxa from public.plan_config where plano = produto_plano;
  end if;

  if taxa is null then
    select taxa_vexagg into taxa from public.platform_config where id = 1;
  end if;

  new.taxa_vexagg := round(new.valor_total * (taxa / 100), 2);
  new.valor_vendedor := new.valor_total - new.taxa_vexagg;
  return new;
end;
$$;

-- ============================================================
-- FIM DA MIGRAÇÃO
-- ============================================================
