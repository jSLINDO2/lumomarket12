-- ============================================================
-- VexaGG — AUDITORIA DE SEGURANÇA — BLOCO 3 de 4
-- RPC segura de criação de pedido — preço, vendedor, produto e
-- comissão são SEMPRE buscados no servidor, nunca confiados ao que
-- o navegador envia.
--
-- Execute no SQL Editor do Supabase (Dashboard > SQL Editor > New query)
-- Seguro de rodar mesmo que parte já exista (idempotente).
-- ============================================================

-- ============================================================
-- BUG/RISCO REAL ENCONTRADO: o checkout monta o objeto do pedido no
-- frontend, incluindo "valor_total: item.preco" — esse preço vem do
-- estado do carrinho no navegador, então qualquer pessoa abrindo o
-- DevTools antes de finalizar a compra pode alterar esse valor antes
-- do insert. A policy de INSERT em orders só valida buyer_id, nunca
-- confere se o valor/produto/vendedor realmente combinam entre si.
-- ============================================================

create or replace function public.criar_pedido_seguro(
  p_produto_id uuid,
  p_variant_id uuid default null
)
returns public.orders
language plpgsql
security definer
set search_path = public
as $$
declare
  v_product public.products;
  v_variant public.product_variants;
  v_store public.stores;
  v_valor_total numeric(10,2);
  v_order public.orders;
begin
  if auth.uid() is null then
    raise exception 'É necessário estar autenticado para comprar.';
  end if;

  -- Trava a linha do produto durante a transação, para impedir que
  -- duas compras simultâneas vendam a mesma última unidade.
  select * into v_product from public.products where id = p_produto_id for update;

  if v_product is null then
    raise exception 'Produto não encontrado.';
  end if;

  if v_product.status <> 'ativo' then
    raise exception 'Este produto não está disponível para compra.';
  end if;

  select * into v_store from public.stores where id = v_product.store_id;

  if v_store.user_id = auth.uid() then
    raise exception 'Você não pode comprar o próprio produto.';
  end if;

  if v_product.modo_listagem = 'multipla' then
    if p_variant_id is null then
      raise exception 'Selecione uma variação deste produto.';
    end if;

    select * into v_variant
    from public.product_variants
    where id = p_variant_id and product_id = p_produto_id
    for update;

    if v_variant is null then
      raise exception 'Variação não encontrada para este produto.';
    end if;

    if v_variant.estoque < 1 then
      raise exception 'Esta variação está sem estoque.';
    end if;

    if v_variant.preco <= 0 then
      raise exception 'Preço inválido para esta variação.';
    end if;

    v_valor_total := v_variant.preco;

    update public.product_variants set estoque = estoque - 1 where id = v_variant.id;
  else
    if v_product.estoque < 1 then
      raise exception 'Este produto está sem estoque.';
    end if;

    if v_product.preco <= 0 then
      raise exception 'Preço inválido para este produto.';
    end if;

    v_valor_total := v_product.preco;

    update public.products set estoque = estoque - 1 where id = v_product.id;
  end if;

  -- taxa_vexagg e valor_vendedor continuam calculados pelo trigger
  -- já existente (calculate_order_split, baseado no plano do produto)
  -- no momento do insert abaixo — não precisamos repetir essa lógica
  -- aqui, só garantir que valor_total chega correto e verificado.
  insert into public.orders (
    buyer_id, seller_id, store_id, product_id, variant_id,
    valor_total, status_pagamento, status_entrega
  ) values (
    auth.uid(), v_store.user_id, v_store.id, p_produto_id, p_variant_id,
    v_valor_total, 'pendente', 'aguardando'
  )
  returning * into v_order;

  return v_order;
end;
$$;

grant execute on function public.criar_pedido_seguro(uuid, uuid) to authenticated;

-- A policy de INSERT em orders permanece como rede de segurança, mas
-- o frontend deixa de fazer insert direto — toda criação de pedido
-- passa exclusivamente pela RPC acima.

-- ============================================================
-- FIM DO BLOCO 3 — PARTE 1
-- ============================================================


-- ============================================================
-- PARTE 2 — RPCs de confirmação de entrega
--
-- Hoje não existe nenhum caminho funcional para vendedor ou comprador
-- alterarem status_entrega — esta lacuna é coberta aqui, já que está
-- na mesma área de "restringir alterações em pedidos" do documento.
-- ============================================================

-- Vendedor confirma que entregou manualmente (ex: enviou os dados de
-- acesso pelo chat do pedido). Só funciona se o pedido já está pago.
create or replace function public.vendedor_confirma_entrega(p_pedido_id uuid)
returns public.orders
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders;
begin
  select * into v_order from public.orders where id = p_pedido_id;

  if v_order is null then
    raise exception 'Pedido não encontrado.';
  end if;

  if v_order.seller_id <> auth.uid() and not public.is_admin() then
    raise exception 'Este pedido não pertence a você.';
  end if;

  if v_order.status_pagamento <> 'pago' then
    raise exception 'Só é possível confirmar entrega de um pedido já pago.';
  end if;

  if v_order.status_entrega = 'entregue' then
    raise exception 'Este pedido já foi marcado como entregue.';
  end if;

  update public.orders
  set status_entrega = 'entregue'
  where id = p_pedido_id
  returning * into v_order;

  return v_order;
end;
$$;

grant execute on function public.vendedor_confirma_entrega(uuid) to authenticated;

-- Comprador relata um problema com a entrega (ex: dados não funcionam).
-- Isso não abre mediação automaticamente — só sinaliza o problema;
-- abrir mediação de fato continua sendo uma ação explícita separada.
create or replace function public.comprador_reporta_problema_entrega(p_pedido_id uuid)
returns public.orders
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders;
begin
  select * into v_order from public.orders where id = p_pedido_id;

  if v_order is null then
    raise exception 'Pedido não encontrado.';
  end if;

  if v_order.buyer_id <> auth.uid() then
    raise exception 'Este pedido não pertence a você.';
  end if;

  if v_order.status_pagamento <> 'pago' then
    raise exception 'Este pedido ainda não foi pago.';
  end if;

  update public.orders
  set status_entrega = 'problema'
  where id = p_pedido_id
  returning * into v_order;

  return v_order;
end;
$$;

grant execute on function public.comprador_reporta_problema_entrega(uuid) to authenticated;

-- ============================================================
-- FIM DO BLOCO 3
-- ============================================================
