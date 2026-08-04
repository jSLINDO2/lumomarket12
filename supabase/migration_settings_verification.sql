-- ============================================================
-- VexaGG — Migração: Configurações de conta + Verificação de documentos
-- Execute no SQL Editor do Supabase (Dashboard > SQL Editor > New query)
-- ============================================================

-- ============================================================
-- 0. FIX: handle_new_user() sem search_path explícito
-- (mesma correção já aplicada manualmente antes; deixamos aqui
-- também para quem recriar o banco do zero a partir do schema.sql)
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
    coalesce((new.raw_user_meta_data->>'tipo_conta')::public.tipo_conta, 'comprador'::public.tipo_conta),
    false
  );
  return new;
end;
$function$;

-- ============================================================
-- 1. profiles: novo campo de telefone (usado na aba "Perfil")
-- ============================================================
alter table public.profiles
  add column if not exists telefone text;

-- ============================================================
-- 2. ENUM de status de verificação
-- ============================================================
do $$
begin
  if not exists (select 1 from pg_type where typname = 'status_verificacao') then
    create type public.status_verificacao as enum ('pendente', 'aprovado', 'rejeitado');
  end if;
end $$;

-- ============================================================
-- 3. Tabela: verificacoes_documento
-- Guarda o pedido de verificação de identidade do usuário.
-- Só pode existir 1 verificação "ativa" por usuário; novas
-- tentativas após rejeição substituem a anterior (upsert por user_id).
-- ============================================================
create table if not exists public.verificacoes_documento (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade unique,
  nome_completo text not null,
  cpf text not null,
  tipo_documento text not null default 'RG',
  documento_url text not null,       -- caminho no storage bucket privado
  endereco text,
  cidade text,
  estado text,
  cep text,
  status public.status_verificacao not null default 'pendente',
  observacao_admin text,             -- motivo de rejeição, visível ao usuário
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_verificacoes_user_id on public.verificacoes_documento(user_id);
create index if not exists idx_verificacoes_status on public.verificacoes_documento(status);

-- Atualiza updated_at automaticamente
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

-- ============================================================
-- 4. RLS — verificacoes_documento
-- ============================================================
alter table public.verificacoes_documento enable row level security;

drop policy if exists "Usuário vê a própria verificação" on public.verificacoes_documento;
create policy "Usuário vê a própria verificação"
  on public.verificacoes_documento for select
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "Usuário envia a própria verificação" on public.verificacoes_documento;
create policy "Usuário envia a própria verificação"
  on public.verificacoes_documento for insert
  with check (user_id = auth.uid());

-- Usuário só pode reenviar (editar) enquanto está pendente ou rejeitado.
-- Depois de aprovado, só admin pode alterar (ex: revogar).
drop policy if exists "Usuário reenvia enquanto não aprovado" on public.verificacoes_documento;
create policy "Usuário reenvia enquanto não aprovado"
  on public.verificacoes_documento for update
  using (
    (user_id = auth.uid() and status in ('pendente', 'rejeitado'))
    or public.is_admin()
  );

-- ============================================================
-- 5. Storage bucket privado para os documentos enviados
-- ============================================================
insert into storage.buckets (id, name, public)
values ('documentos-verificacao', 'documentos-verificacao', false)
on conflict (id) do nothing;

-- Política: usuário só lê/escreve dentro da própria pasta (prefixo = seu user_id)
drop policy if exists "Usuário lê o próprio documento" on storage.objects;
create policy "Usuário lê o próprio documento"
  on storage.objects for select
  using (
    bucket_id = 'documentos-verificacao'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
    )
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
-- FIM DA MIGRAÇÃO
-- ============================================================
