-- ============================================================
-- VexaGG — Migração: Storage bucket para imagens de produto
-- Execute no SQL Editor do Supabase (Dashboard > SQL Editor > New query)
-- ============================================================

-- Bucket PÚBLICO (diferente do de documentos de verificação): a imagem
-- do produto precisa ser visível para qualquer visitante do site, já
-- que aparece na vitrine/página do produto sem precisar estar logado.
insert into storage.buckets (id, name, public)
values ('imagens-produtos', 'imagens-produtos', true)
on conflict (id) do nothing;

-- Qualquer pessoa pode VER as imagens (bucket público, mas RLS do
-- storage ainda exige uma policy explícita de select).
drop policy if exists "Qualquer pessoa vê imagens de produtos" on storage.objects;
create policy "Qualquer pessoa vê imagens de produtos"
  on storage.objects for select
  using (bucket_id = 'imagens-produtos');

-- Só o vendedor dono da loja pode enviar/substituir imagem, dentro de
-- uma pasta nomeada com o seu próprio user_id (evita um vendedor
-- conseguir sobrescrever a imagem de outro).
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
-- FIM DA MIGRAÇÃO
-- ============================================================
