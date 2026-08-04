-- ============================================================
-- FIX: login via Google (OAuth) não confirmava e-mail nem pegava o nome
-- ============================================================
-- O trigger on_auth_user_created só marcava email_confirmado = true
-- depois, através de um UPDATE separado (handle_email_confirmed) que
-- reage quando auth.users.email_confirmed_at deixa de ser null.
--
-- Login social (Google) já entra com o e-mail confirmado desde a
-- CRIAÇÃO do usuário — não existe esse UPDATE depois — então
-- email_confirmado ficava travado em "false" para sempre, e a pessoa
-- nunca saía da tela "confirme seu e-mail" mesmo já tendo confirmado
-- pelo Google.
--
-- Também: o nome vinha só de raw_user_meta_data->>'nome' (que só
-- existe no cadastro por e-mail/senha). O Google manda full_name/name.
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
    coalesce(
      new.raw_user_meta_data->>'nome',
      new.raw_user_meta_data->>'full_name',
      new.raw_user_meta_data->>'name',
      split_part(new.email, '@', 1)
    ),
    new.email,
    'usuario'::public.tipo_conta,
    new.email_confirmed_at is not null
  );

  insert into public.stores (user_id, nome_loja)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data->>'nome',
      new.raw_user_meta_data->>'full_name',
      new.raw_user_meta_data->>'name',
      split_part(new.email, '@', 1)
    )
  )
  on conflict (user_id) do nothing;

  return new;
end;
$function$;

-- Corrige retroativamente qualquer conta que já tenha ficado travada
-- (e-mail confirmado no auth.users, mas email_confirmado = false no profile)
update public.profiles p
set email_confirmado = true
from auth.users u
where p.user_id = u.id
  and u.email_confirmed_at is not null
  and p.email_confirmado = false;
