-- ============================================================
-- VexaGG — MIGRAÇÃO CONSOLIDADA — PARTE 2 de 2
-- Execute somente depois que a PARTE 1 já rodou com sucesso.
--
-- SEGURANÇA: nenhum dado existente é apagado. Toda criação de tabela,
-- coluna, policy, bucket e trigger é condicional (if not exists / drop
-- policy if exists antes de recriar) ou create-or-replace (para
-- funções e views, que são sempre seguros de redefinir). A única
-- exceção é uma limpeza pontual de linhas duplicadas em "stores"
-- (item 7), que remove apenas duplicatas reais — se não houver
-- nenhuma, nada é apagado.
-- ============================================================


-- ============================================================
-- 1. PROFILES — colunas adicionais
-- ============================================================
alter table public.profiles
  add column if not exists telefone text,
  add column if not exists avatar_url text,
  add column if not exists last_seen_at timestamptz;


-- ============================================================
-- 2. PRODUCTS — colunas adicionais
-- ============================================================
alter table public.products
  add column if not exists observacao_admin text,
  add column if not exists tipo_anuncio public.tipo_anuncio not null default 'conta',
  add column if not exists modo_listagem public.modo_listagem not null default 'unica';


-- ============================================================
-- 3. ORDERS — colunas adicionais
-- ============================================================
alter table public.orders
  add column if not exists em_mediacao boolean not null default false,
  add column if not exists aguardando_confirmacao_manual boolean not null default false,
  add column if not exists variant_id uuid;


-- ============================================================
-- 4. FUNÇÕES DO SISTEMA (cadastro, pagamento) — versões finais
-- ============================================================

-- 4.1 — cadastro: cria profile + loja juntos, nome escolhido no cadastro
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
begin
  insert into public.profiles (user_id, nome, email, tipo_conta, email_confirmado)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'nome', split_part(new.email, '@', 1)),
    new.email,
    'usuario'::public.tipo_conta,
    false
  );

  insert into public.stores (user_id, nome_loja)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'nome', split_part(new.email, '@', 1))
  )
  on conflict (user_id) do nothing;

  return new;
end;
$function$;

-- 4.2 — pagamento confirmado: cria o movimento de saldo do vendedor.
--   CORRIGIDO com "security definer": sem isso, o insert em
--   seller_balance_movements é bloqueado pela RLS (só existe policy de
--   select), o que travava todo update de orders com erro 403.
create or replace function public.handle_order_paid()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  dias_liberacao int;
begin
  if new.status_pagamento = 'pago' and (old.status_pagamento is distinct from 'pago') then
    select dias_liberacao_saldo into dias_liberacao from public.platform_config where id = 1;

    insert into public.seller_balance_movements (store_id, order_id, valor, tipo, liberar_em)
    values (
      new.store_id,
      new.id,
      new.valor_vendedor,
      'credito_bloqueado',
      now() + (coalesce(dias_liberacao, 7) || ' days')::interval
    );

    if new.paid_at is null then
      new.paid_at := now();
    end if;
  end if;

  if new.status_pagamento = 'reembolsado' and (old.status_pagamento is distinct from 'reembolsado') then
    insert into public.seller_balance_movements (store_id, order_id, valor, tipo, liberar_em)
    values (new.store_id, new.id, -new.valor_vendedor, 'reembolso', now());
  end if;

  return new;
end;
$$;


-- ============================================================
-- 5. TABELA: verificacoes_documento (+ storage privado)
-- ============================================================
create table if not exists public.verificacoes_documento (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade unique,
  nome_completo text not null,
  cpf text not null,
  tipo_documento text not null default 'RG',
  documento_url text not null,
  endereco text,
  cidade text,
  estado text,
  cep text,
  status public.status_verificacao not null default 'pendente',
  observacao_admin text,
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_verificacoes_user_id on public.verificacoes_documento(user_id);
create index if not exists idx_verificacoes_status on public.verificacoes_documento(status);

create or replace function public.handle_verificacao_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists on_verificacao_update on public.verificacoes_documento;
create trigger on_verificacao_update
  before update on public.verificacoes_documento
  for each row execute procedure public.handle_verificacao_updated_at();

alter table public.verificacoes_documento enable row level security;

drop policy if exists "Usuário vê a própria verificação" on public.verificacoes_documento;
create policy "Usuário vê a própria verificação"
  on public.verificacoes_documento for select
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "Usuário envia a própria verificação" on public.verificacoes_documento;
create policy "Usuário envia a própria verificação"
  on public.verificacoes_documento for insert
  with check (user_id = auth.uid());

drop policy if exists "Usuário reenvia enquanto não aprovado" on public.verificacoes_documento;
create policy "Usuário reenvia enquanto não aprovado"
  on public.verificacoes_documento for update
  using (
    (user_id = auth.uid() and status in ('pendente', 'rejeitado'))
    or public.is_admin()
  );

insert into storage.buckets (id, name, public)
values ('documentos-verificacao', 'documentos-verificacao', false)
on conflict (id) do nothing;

drop policy if exists "Usuário lê o próprio documento" on storage.objects;
create policy "Usuário lê o próprio documento"
  on storage.objects for select
  using (
    bucket_id = 'documentos-verificacao'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );

drop policy if exists "Usuário envia o próprio documento" on storage.objects;
create policy "Usuário envia o próprio documento"
  on storage.objects for insert
  with check (
    bucket_id = 'documentos-verificacao'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Usuário substitui o próprio documento" on storage.objects;
create policy "Usuário substitui o próprio documento"
  on storage.objects for update
  using (
    bucket_id = 'documentos-verificacao'
    and (storage.foldername(name))[1] = auth.uid()::text
  );


-- ============================================================
-- 6. TABELA: withdrawal_requests (saques)
-- ============================================================
create table if not exists public.withdrawal_requests (
  id uuid primary key default uuid_generate_v4(),
  store_id uuid not null references public.stores(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  valor numeric(10,2) not null check (valor > 0),
  status public.status_saque not null default 'pendente',
  chave_pix text not null,
  observacao_admin text,
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_withdrawals_store_id on public.withdrawal_requests(store_id);
create index if not exists idx_withdrawals_status on public.withdrawal_requests(status);

alter table public.withdrawal_requests enable row level security;

drop policy if exists "Usuário vê os próprios saques" on public.withdrawal_requests;
create policy "Usuário vê os próprios saques"
  on public.withdrawal_requests for select
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "Usuário solicita saque com verificação aprovada" on public.withdrawal_requests;
create policy "Usuário solicita saque com verificação aprovada"
  on public.withdrawal_requests for insert
  with check (
    user_id = auth.uid()
    and store_id in (select id from public.stores where user_id = auth.uid())
    and exists (
      select 1 from public.verificacoes_documento
      where user_id = auth.uid() and status = 'aprovado'
    )
    and valor <= coalesce((
      select saldo_disponivel from public.store_balances where store_id = withdrawal_requests.store_id
    ), 0)
  );

drop policy if exists "Admin processa saques" on public.withdrawal_requests;
create policy "Admin processa saques"
  on public.withdrawal_requests for update
  using (public.is_admin());


-- ============================================================
-- 7. STORES — corrige duplicatas antigas (se houver) e garante
--    1 loja por usuário daqui para frente.
-- ============================================================
delete from public.stores
where id in (
  select id from (
    select id, row_number() over (partition by user_id order by created_at asc) as rn
    from public.stores
  ) ranked
  where rn > 1
);

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'stores_user_id_unique'
  ) then
    alter table public.stores add constraint stores_user_id_unique unique (user_id);
  end if;
end $$;


-- ============================================================
-- 8. VIEW: store_balances — versão final (3 colunas: disponível,
--    a liberar, bloqueado por mediação)
--    OBS: usamos DROP CASCADE + CREATE (em vez de só CREATE OR REPLACE)
--    porque versões antigas desta view tinham colunas com nomes
--    diferentes na mesma posição (ex: "saldo_bloqueado" no lugar onde
--    agora é "saldo_a_liberar") — o Postgres não permite REPLACE
--    renomear coluna existente. O CASCADE remove também a policy de
--    withdrawal_requests que depende desta view; ela é recriada
--    logo abaixo, na mesma forma de antes.
-- ============================================================
drop view if exists public.store_balances cascade;

create view public.store_balances as
select
  s.id as store_id,
  s.user_id,
  coalesce(sum(case
    when m.tipo = 'credito_bloqueado' and m.liberar_em <= now() and o.em_mediacao = false then m.valor
    when m.tipo = 'reembolso' then m.valor
    else 0
  end), 0)
    - coalesce((
        select sum(w.valor) from public.withdrawal_requests w
        where w.store_id = s.id and w.status in ('pendente', 'processado')
      ), 0) as saldo_disponivel,
  coalesce(sum(case
    when m.tipo = 'credito_bloqueado' and m.liberar_em > now() and o.em_mediacao = false then m.valor
    else 0
  end), 0) as saldo_a_liberar,
  coalesce(sum(case
    when m.tipo = 'credito_bloqueado' and o.em_mediacao = true then m.valor
    else 0
  end), 0) as saldo_bloqueado
from public.stores s
left join public.seller_balance_movements m on m.store_id = s.id
left join public.orders o on o.id = m.order_id
group by s.id, s.user_id;

-- A policy abaixo depende da view recém-recriada; o CASCADE do DROP
-- pode tê-la removido (se já existia), então recriamos aqui também,
-- além da criação original na seção 6 — drop/create aqui garante que
-- ela exista e esteja correta independente da ordem de execução.
drop policy if exists "Usuário solicita saque com verificação aprovada" on public.withdrawal_requests;
create policy "Usuário solicita saque com verificação aprovada"
  on public.withdrawal_requests for insert
  with check (
    user_id = auth.uid()
    and store_id in (select id from public.stores where user_id = auth.uid())
    and exists (
      select 1 from public.verificacoes_documento
      where user_id = auth.uid() and status = 'aprovado'
    )
    and valor <= coalesce((
      select saldo_disponivel from public.store_balances where store_id = withdrawal_requests.store_id
    ), 0)
  );


-- ============================================================
-- 9. CHAT (order_messages) + MEDIAÇÃO (mediations)
-- ============================================================
create table if not exists public.order_messages (
  id uuid primary key default uuid_generate_v4(),
  order_id uuid not null references public.orders(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  conteudo text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_order_messages_order_id on public.order_messages(order_id);

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'order_messages'
  ) then
    alter publication supabase_realtime add table public.order_messages;
  end if;
end $$;

alter table public.order_messages enable row level security;

drop policy if exists "Participantes veem as mensagens do pedido" on public.order_messages;
create policy "Participantes veem as mensagens do pedido"
  on public.order_messages for select
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_messages.order_id
      and (o.buyer_id = auth.uid() or o.seller_id = auth.uid())
    )
    or public.is_admin()
  );

drop policy if exists "Participantes enviam mensagem no pedido" on public.order_messages;
create policy "Participantes enviam mensagem no pedido"
  on public.order_messages for insert
  with check (
    sender_id = auth.uid()
    and (
      exists (
        select 1 from public.orders o
        where o.id = order_messages.order_id
        and (o.buyer_id = auth.uid() or o.seller_id = auth.uid())
      )
      or (
        public.is_admin()
        and exists (select 1 from public.orders o where o.id = order_messages.order_id and o.em_mediacao = true)
      )
    )
  );

create table if not exists public.mediations (
  id uuid primary key default uuid_generate_v4(),
  order_id uuid not null references public.orders(id) on delete cascade unique,
  aberto_por uuid not null references auth.users(id),
  motivo text not null,
  status text not null default 'aberta' check (status in ('aberta', 'resolvida')),
  veredito public.veredito_mediacao,
  resolvido_por uuid references auth.users(id),
  resolvido_em timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_mediations_status on public.mediations(status);

alter table public.mediations enable row level security;

drop policy if exists "Participantes veem a mediação do pedido" on public.mediations;
create policy "Participantes veem a mediação do pedido"
  on public.mediations for select
  using (
    exists (
      select 1 from public.orders o
      where o.id = mediations.order_id
      and (o.buyer_id = auth.uid() or o.seller_id = auth.uid())
    )
    or public.is_admin()
  );

drop policy if exists "Comprador abre mediação" on public.mediations;
create policy "Comprador abre mediação"
  on public.mediations for insert
  with check (
    aberto_por = auth.uid()
    and exists (
      select 1 from public.orders o
      where o.id = mediations.order_id
      and o.buyer_id = auth.uid()
      and o.status_pagamento = 'pago'
    )
  );

drop policy if exists "Admin resolve mediação" on public.mediations;
create policy "Admin resolve mediação"
  on public.mediations for update
  using (public.is_admin());

create or replace function public.handle_mediation_opened()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.orders set em_mediacao = true where id = new.order_id;
  return new;
end;
$$;

drop trigger if exists on_mediation_opened on public.mediations;
create trigger on_mediation_opened
  after insert on public.mediations
  for each row execute procedure public.handle_mediation_opened();

create or replace function public.handle_mediation_resolved()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'resolvida' and (old.status is distinct from 'resolvida') then
    new.resolvido_em := now();

    if new.veredito = 'reembolso_comprador' then
      update public.orders set status_pagamento = 'reembolsado' where id = new.order_id;
    elsif new.veredito = 'liberacao_vendedor' then
      update public.seller_balance_movements
      set liberar_em = now()
      where order_id = new.order_id and tipo = 'credito_bloqueado';
    end if;

    update public.orders set em_mediacao = false where id = new.order_id;
  end if;

  return new;
end;
$$;

drop trigger if exists on_mediation_resolved on public.mediations;
create trigger on_mediation_resolved
  before update on public.mediations
  for each row execute procedure public.handle_mediation_resolved();


-- ============================================================
-- 10. TABELA: product_variants (listagem múltipla) + referência em orders
-- ============================================================
create table if not exists public.product_variants (
  id uuid primary key default uuid_generate_v4(),
  product_id uuid not null references public.products(id) on delete cascade,
  nome text not null,
  preco numeric(10,2) not null check (preco >= 0),
  estoque int not null default 0 check (estoque >= 0),
  entrega_dados text,
  ordem int not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_product_variants_product_id on public.product_variants(product_id);

alter table public.product_variants enable row level security;

drop policy if exists "Qualquer pessoa vê variações de produtos ativos" on public.product_variants;
create policy "Qualquer pessoa vê variações de produtos ativos"
  on public.product_variants for select
  using (
    exists (
      select 1 from public.products p
      where p.id = product_variants.product_id
      and (p.status = 'ativo' or p.store_id in (select id from public.stores where user_id = auth.uid()) or public.is_admin())
    )
  );

drop policy if exists "Vendedor cria variação do próprio produto" on public.product_variants;
create policy "Vendedor cria variação do próprio produto"
  on public.product_variants for insert
  with check (
    exists (
      select 1 from public.products p
      where p.id = product_variants.product_id
      and p.store_id in (select id from public.stores where user_id = auth.uid())
    )
  );

drop policy if exists "Vendedor edita variação do próprio produto" on public.product_variants;
create policy "Vendedor edita variação do próprio produto"
  on public.product_variants for update
  using (
    exists (
      select 1 from public.products p
      where p.id = product_variants.product_id
      and (p.store_id in (select id from public.stores where user_id = auth.uid()) or public.is_admin())
    )
  );

drop policy if exists "Vendedor remove variação do próprio produto" on public.product_variants;
create policy "Vendedor remove variação do próprio produto"
  on public.product_variants for delete
  using (
    exists (
      select 1 from public.products p
      where p.id = product_variants.product_id
      and p.store_id in (select id from public.stores where user_id = auth.uid())
    )
  );

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'orders_variant_id_fkey'
  ) then
    alter table public.orders
      add constraint orders_variant_id_fkey foreign key (variant_id) references public.product_variants(id);
  end if;
end $$;


-- ============================================================
-- 11. STORAGE: bucket público de imagens de produto (e avatares)
-- ============================================================
insert into storage.buckets (id, name, public)
values ('imagens-produtos', 'imagens-produtos', true)
on conflict (id) do nothing;

drop policy if exists "Qualquer pessoa vê imagens de produtos" on storage.objects;
create policy "Qualquer pessoa vê imagens de produtos"
  on storage.objects for select
  using (bucket_id = 'imagens-produtos');

drop policy if exists "Vendedor envia imagem na própria pasta" on storage.objects;
create policy "Vendedor envia imagem na própria pasta"
  on storage.objects for insert
  with check (
    bucket_id = 'imagens-produtos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Vendedor substitui imagem na própria pasta" on storage.objects;
create policy "Vendedor substitui imagem na própria pasta"
  on storage.objects for update
  using (
    bucket_id = 'imagens-produtos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Vendedor remove imagem na própria pasta" on storage.objects;
create policy "Vendedor remove imagem na própria pasta"
  on storage.objects for delete
  using (
    bucket_id = 'imagens-produtos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );


-- ============================================================
-- 12. TABELA: reviews (avaliações)
-- ============================================================
create table if not exists public.reviews (
  id uuid primary key default uuid_generate_v4(),
  order_id uuid not null references public.orders(id) on delete cascade unique,
  product_id uuid not null references public.products(id) on delete cascade,
  store_id uuid not null references public.stores(id) on delete cascade,
  buyer_id uuid not null references auth.users(id) on delete cascade,
  nota int not null check (nota between 1 and 5),
  comentario text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_reviews_product_id on public.reviews(product_id);
create index if not exists idx_reviews_store_id on public.reviews(store_id);

alter table public.reviews enable row level security;

drop policy if exists "Qualquer pessoa vê avaliações" on public.reviews;
create policy "Qualquer pessoa vê avaliações"
  on public.reviews for select
  using (true);

drop policy if exists "Comprador avalia o próprio pedido pago" on public.reviews;
create policy "Comprador avalia o próprio pedido pago"
  on public.reviews for insert
  with check (
    buyer_id = auth.uid()
    and exists (
      select 1 from public.orders o
      where o.id = reviews.order_id
      and o.buyer_id = auth.uid()
      and o.status_pagamento = 'pago'
    )
  );


-- ============================================================
-- 13. VIEW: seller_trust_info — status público de confiança do vendedor
-- ============================================================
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
-- FIM DA MIGRAÇÃO CONSOLIDADA
-- ============================================================
