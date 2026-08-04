-- ============================================================
-- VexaGG — Dados de teste (contorna o cadastro/e-mail)
-- Execute no SQL Editor do Supabase para já ter um vendedor,
-- uma loja e um produto publicado, e poder testar perguntas,
-- compra, etc. sem precisar passar pelo cadastro por e-mail.
-- ============================================================

-- ============================================================
-- 1. Cria um usuário de teste direto no auth.users
-- (login: vendedor.teste@vexagg.com / senha: Teste@12345)
-- ============================================================
insert into auth.users (
  instance_id, id, aud, role, email,
  encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at, confirmation_token, recovery_token
)
values (
  '00000000-0000-0000-0000-000000000000',
  gen_random_uuid(),
  'authenticated', 'authenticated',
  'vendedor.teste@vexagg.com',
  crypt('Teste@12345', gen_salt('bf')),
  now(), -- e-mail já confirmado, sem precisar de link
  '{"provider":"email","providers":["email"]}',
  '{"nome":"Vendedor Teste","tipo_conta":"vendedor"}',
  now(), now(), '', ''
);

-- ============================================================
-- 2. Cria a loja vinculada a esse usuário
-- ============================================================
insert into public.stores (user_id, nome_loja, descricao, verificado)
select id, 'Loja Teste VexaGG', 'Loja de testes para validar o site.', true
from auth.users
where email = 'vendedor.teste@vexagg.com';

-- ============================================================
-- 3. Cria um produto de teste, já ativo (visível na Explorar/Home)
-- ============================================================
insert into public.products (
  store_id, titulo, categoria, pais, preco, estoque,
  descricao, entrega_tipo, status
)
select
  s.id,
  'Conta Instagram BR — Teste — 5k seguidores',
  'instagram',
  'Brasil',
  49.90,
  3,
  'Produto criado apenas para teste do site. Conta fictícia, não representa uma oferta real.',
  'manual',
  'ativo'
from public.stores s
join auth.users u on u.id = s.user_id
where u.email = 'vendedor.teste@vexagg.com';

-- ============================================================
-- FIM — depois de rodar, você pode:
-- 1. Entrar no site com vendedor.teste@vexagg.com / Teste@12345
-- 2. Ver o produto na Home / Explorar
-- 3. Ir em /vendedor para ver o painel desse vendedor
-- 4. Criar outra conta (comprador) para testar a pergunta pública
-- ============================================================
