-- Corrige o link da notificação de nova pergunta para apontar
-- direto para a página do produto, não para /vendedor/produtos.
-- Execute no SQL Editor do Supabase.

create or replace function public.handle_new_question_notification()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_seller_id uuid;
begin
  select user_id into v_seller_id from public.stores where id = new.store_id;

  if v_seller_id is not null then
    perform public.create_notification(
      v_seller_id,
      'pergunta',
      'Nova pergunta no seu anúncio',
      new.pergunta,
      '/produto/' || new.product_id  -- vai direto pro anúncio
    );
  end if;

  return new;
end;
$$;
