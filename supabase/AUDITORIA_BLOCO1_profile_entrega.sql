-- ============================================================
-- VexaGG — AUDITORIA DE SEGURANÇA — BLOCO 1 de 4
-- 1. Impede que usuário comum se promova a admin
-- 2. Move dados de entrega (login/senha da conta vendida) para
--    tabela privada, fora do alcance de qualquer query pública
--
-- Execute no SQL Editor do Supabase (Dashboard > SQL Editor > New query)
-- Seguro de rodar mesmo que parte já exista (idempotente).
-- ============================================================


-- ============================================================
-- PARTE 1 — Impedir auto-promoção a admin
--
-- Problema: a policy de UPDATE em profiles só valida a linha
-- EXISTENTE (using), sem validar o que está sendo ESCRITO (with check).
-- Isso significa que uma chamada direta à API do Supabase (fora do
-- frontend, ex: console do navegador ou Postman) poderia alterar
-- tipo_conta para 'admin'. RLS sozinho não compara valor antigo vs
-- novo facilmente — por isso usamos um TRIGGER, que tem acesso a
-- OLD e NEW e pode reverter qualquer tentativa de alteração nesse
-- campo por quem não for admin.
-- ============================================================

create or replace function public.prevent_self_promotion()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Se tipo_conta está sendo alterado e quem está fazendo a alteração
  -- não é admin, força o valor de volta ao que já estava salvo.
  if new.tipo_conta is distinct from old.tipo_conta then
    if not public.is_admin() then
      new.tipo_conta := old.tipo_conta;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists on_profile_update_prevent_promotion on public.profiles;
create trigger on_profile_update_prevent_promotion
  before update on public.profiles
  for each row execute procedure public.prevent_self_promotion();

-- Reforça a policy de update com WITH CHECK explícito (defesa em
-- profundidade — o trigger acima já neutraliza o campo, mas a policy
-- documenta a intenção e funciona como segunda camada).
drop policy if exists "Usuário edita o próprio perfil" on public.profiles;
create policy "Usuário edita o próprio perfil"
  on public.profiles for update
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());


-- ============================================================
-- PARTE 2 — Tabela privada para dados de entrega (login/senha da
-- conta vendida), separada de "products" para nunca ser retornada
-- em nenhuma consulta pública de anúncio.
--
-- products.entrega_dados (coluna antiga) é mantida por compatibilidade
-- mas deixa de ser a fonte de verdade — passamos a usar esta tabela.
-- ============================================================

create table if not exists public.produto_entregas (
  id uuid primary key default uuid_generate_v4(),
  produto_id uuid not null references public.products(id) on delete cascade,
  variant_id uuid references public.product_variants(id) on delete cascade,
  dados_entrega text not null,
  status text not null default 'disponivel' check (status in ('disponivel', 'reservado', 'entregue')),
  pedido_id uuid references public.orders(id),
  comprador_id uuid references auth.users(id),
  entregue_em timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_produto_entregas_produto on public.produto_entregas(produto_id);
create index if not exists idx_produto_entregas_pedido on public.produto_entregas(pedido_id);
create index if not exists idx_produto_entregas_status on public.produto_entregas(status);

-- Uma entrega não pode ser atribuída a dois pedidos diferentes.
create unique index if not exists idx_produto_entregas_pedido_unique
  on public.produto_entregas(pedido_id) where pedido_id is not null;

alter table public.produto_entregas enable row level security;

-- SELECT: somente comprador do pedido relacionado, vendedor do produto,
-- ou admin. NUNCA público, mesmo que o produto seja público.
drop policy if exists "Comprador, vendedor ou admin vê os dados de entrega" on public.produto_entregas;
create policy "Comprador, vendedor ou admin vê os dados de entrega"
  on public.produto_entregas for select
  using (
    comprador_id = auth.uid()
    or produto_id in (
      select p.id from public.products p
      join public.stores s on s.id = p.store_id
      where s.user_id = auth.uid()
    )
    or public.is_admin()
  );

-- INSERT: somente o vendedor dono do produto (para cadastrar estoque
-- de credenciais) ou admin. O sistema (RPC de entrega automática) usa
-- security definer e não passa por RLS.
drop policy if exists "Vendedor gerencia as entregas do próprio produto" on public.produto_entregas;
drop policy if exists "Vendedor insere entrega do próprio produto" on public.produto_entregas;
create policy "Vendedor insere entrega do próprio produto"
  on public.produto_entregas for insert
  with check (
    produto_id in (
      select p.id from public.products p
      join public.stores s on s.id = p.store_id
      where s.user_id = auth.uid()
    )
    or public.is_admin()
  );

drop policy if exists "Vendedor atualiza entrega do próprio produto" on public.produto_entregas;
create policy "Vendedor atualiza entrega do próprio produto"
  on public.produto_entregas for update
  using (
    produto_id in (
      select p.id from public.products p
      join public.stores s on s.id = p.store_id
      where s.user_id = auth.uid()
    )
    or public.is_admin()
  )
  with check (
    produto_id in (
      select p.id from public.products p
      join public.stores s on s.id = p.store_id
      where s.user_id = auth.uid()
    )
    or public.is_admin()
  );

drop policy if exists "Vendedor remove entrega do próprio produto" on public.produto_entregas;
create policy "Vendedor remove entrega do próprio produto"
  on public.produto_entregas for delete
  using (
    (produto_id in (
      select p.id from public.products p
      join public.stores s on s.id = p.store_id
      where s.user_id = auth.uid()
    ) and status = 'disponivel')
    or public.is_admin()
  );

-- ============================================================
-- PARTE 3 — View pública de produtos SEM o campo entrega_dados
--
-- Problema real encontrado: useProducts.js e useProduct() usam
-- "select('*', ...)" na vitrine e na página do produto — isso inclui
-- entrega_dados (login/senha da conta vendida) no JSON retornado para
-- QUALQUER visitante, mesmo sem comprar, visível via DevTools/Network.
--
-- Esta view expõe todas as colunas de products MENOS entrega_dados,
-- e é a fonte que o frontend passa a usar na vitrine/página pública.
-- A coluna entrega_dados continua existindo em products (por
-- compatibilidade, enquanto o wizard/checkout migram para
-- produto_entregas), mas nunca mais deve ser lida em contexto público.
-- ============================================================

create or replace view public.products_public as
select
  id, store_id, titulo, categoria, pais, preco, estoque, descricao,
  imagem_url, entrega_tipo, status, created_at, observacao_admin,
  tipo_anuncio, modo_listagem, tipo_anuncio_raiz, jogo_nome,
  subcategoria, plataforma, tipo_item, procedencia, tem_recuperacao,
  plano
from public.products;

grant select on public.products_public to anon, authenticated;

-- A mesma lacuna existe em product_variants (modo "listagem múltipla"):
-- product_variants.entrega_dados também é exposto via embed
-- "product_variants(*)" na página de produto. Mesma correção.
create or replace view public.product_variants_public as
select id, product_id, nome, preco, estoque, ordem, created_at
from public.product_variants;

grant select on public.product_variants_public to anon, authenticated;

-- ============================================================
-- FIM DO BLOCO 1
-- ============================================================
