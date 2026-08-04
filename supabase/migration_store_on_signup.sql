-- ============================================================
-- VexaGG — Migração: Loja criada automaticamente no cadastro
-- Execute no SQL Editor do Supabase (Dashboard > SQL Editor > New query)
--
-- Antes: o usuário só ganhava uma loja quando acessava o painel de
-- vendas pela primeira vez, com nome fixo "Minha loja" (e depois, uma
-- tela de onboarding pedia o nome). Agora: o nome escolhido no cadastro
-- já é usado como nome de perfil E nome da loja, criados juntos no
-- mesmo momento — sem precisar de nenhuma etapa extra depois.
-- ============================================================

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

-- ============================================================
-- FIM DA MIGRAÇÃO
-- ============================================================
