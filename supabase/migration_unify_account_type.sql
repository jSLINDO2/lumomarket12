-- ============================================================
-- VexaGG — Migração: Unificar comprador/vendedor em conta única
-- Execute no SQL Editor do Supabase (Dashboard > SQL Editor > New query)
--
-- A partir desta migração, não existe mais distinção entre "comprador"
-- e "vendedor": toda conta é do tipo "usuario" e pode comprar e vender
-- livremente. A loja continua sendo criada automaticamente no primeiro
-- acesso ao painel (useSellerStore), sem precisar de papel especial.
-- O tipo "admin" continua existindo normalmente.
-- ============================================================

-- ------------------------------------------------------------
-- 1. Adiciona o novo valor 'usuario' ao enum existente
--    (Postgres não permite remover valores de enum diretamente,
--    então o caminho seguro é: adicionar o novo valor, migrar os
--    dados, e só então recriar o enum sem os valores antigos.)
-- ------------------------------------------------------------
alter type public.tipo_conta add value if not exists 'usuario';

-- ------------------------------------------------------------
-- 2. Migra os dados existentes: comprador/vendedor -> usuario
-- ------------------------------------------------------------
update public.profiles
set tipo_conta = 'usuario'
where tipo_conta in ('comprador', 'vendedor');

-- ------------------------------------------------------------
-- 3. Recria o enum só com ('usuario', 'admin'), removendo os
--    valores antigos. Precisa recriar a coluna e a função que
--    depende do tipo.
-- ------------------------------------------------------------
alter table public.profiles
  alter column tipo_conta drop default;

create type public.tipo_conta_new as enum ('usuario', 'admin');

alter table public.profiles
  alter column tipo_conta type public.tipo_conta_new
  using (tipo_conta::text::public.tipo_conta_new);

alter table public.profiles
  alter column tipo_conta set default 'usuario';

drop type public.tipo_conta;
alter type public.tipo_conta_new rename to tipo_conta;

-- ------------------------------------------------------------
-- 4. Recria handle_new_user() para usar 'usuario' como default
--    e manter o fix de search_path já aplicado anteriormente.
-- ------------------------------------------------------------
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
  return new;
end;
$function$;

-- ============================================================
-- FIM DA MIGRAÇÃO
-- ============================================================
