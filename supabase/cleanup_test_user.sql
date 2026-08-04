-- ============================================================
-- VexaGG — Limpeza do usuário de teste malformado
-- Execute ANTES de tentar o cadastro normal pelo site.
-- Remove o usuário, loja e produto criados via SQL direto,
-- que ficaram incompatíveis com o login do Supabase Auth.
-- ============================================================

-- Remove o produto de teste (a loja e o usuário são removidos em cascata,
-- mas fazemos explícito por clareza e segurança)
delete from public.products
where store_id in (
  select s.id from public.stores s
  join auth.users u on u.id = s.user_id
  where u.email = 'vendedor.teste@vexagg.com'
);

delete from public.stores
where user_id in (
  select id from auth.users where email = 'vendedor.teste@vexagg.com'
);

delete from auth.users
where email = 'vendedor.teste@vexagg.com';

-- ============================================================
-- FIM DA LIMPEZA
-- Depois de rodar isto, cadastre-se normalmente pelo site em
-- /cadastro com um e-mail real seu.
-- ============================================================
