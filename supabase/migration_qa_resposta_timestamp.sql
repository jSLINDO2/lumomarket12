-- Adiciona timestamp de quando a resposta foi dada
-- para mostrar "após X horas" nas perguntas do produto.
-- Execute no SQL Editor do Supabase.

alter table public.product_questions
  add column if not exists resposta_created_at timestamptz;

-- Trigger: quando o vendedor responde, seta resposta_created_at automaticamente
create or replace function public.set_resposta_timestamp()
returns trigger
language plpgsql
as $$
begin
  if new.resposta is not null and (old.resposta is null or old.resposta is distinct from new.resposta) then
    new.resposta_created_at := now();
  end if;
  return new;
end;
$$;

drop trigger if exists on_resposta_set_timestamp on public.product_questions;
create trigger on_resposta_set_timestamp
  before update on public.product_questions
  for each row execute procedure public.set_resposta_timestamp();
