-- ==========================================================================
-- IMPULSO DEV | VITRINE EDITAVEL MULTI-LOJA (SCHEMA SUPABASE)
-- Executar no SQL Editor de 1 projeto Supabase (varias lojas no mesmo banco)
-- ==========================================================================

create extension if not exists pgcrypto;

-- 1. TABELA DE LOJAS (CADA CLIENTE E UMA LINHA)
create table if not exists public.lojas (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  nome_loja text not null,
  whatsapp text not null,
  selo_topo text not null default '',
  titulo_hero text not null default '',
  subtitulo_hero text not null default '',
  aviso_urgencia text not null default '',
  info_entrega text not null default '',
  info_troca text not null default '',
  ativo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_lojas_slug on public.lojas (slug);

-- 2. TABELA DE VINCULO USUARIO <-> LOJA (QUEM PODE EDITAR QUAL LOJA)
create table if not exists public.usuarios_lojas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  loja_id uuid not null references public.lojas (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, loja_id)
);

create index if not exists idx_usuarios_lojas_user on public.usuarios_lojas (user_id);
create index if not exists idx_usuarios_lojas_loja on public.usuarios_lojas (loja_id);

-- 3. TABELA DE PRODUTOS / SERVICOS (LIGADA A loja_id)
create table if not exists public.produtos (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid not null references public.lojas (id) on delete cascade,
  nome text not null,
  descricao text not null default '',
  categoria text not null default 'geral',
  badge text not null default '',
  preco_antigo numeric(10, 2),
  preco_atual numeric(10, 2) not null check (preco_atual >= 0),
  opcao_rotulo text not null default 'Tamanho',
  opcoes text[] not null default '{}',
  detalhes text not null default '',
  imagem_url text not null default '',
  destaque boolean not null default false,
  ativo boolean not null default true,
  ordem integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_produtos_loja_listagem
  on public.produtos (loja_id, ativo, destaque desc, ordem asc, created_at desc);

create index if not exists idx_produtos_loja_categoria
  on public.produtos (loja_id, categoria);

-- 4. TRIGGER AUTOMATICO DE updated_at
create or replace function public.atualizar_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_lojas_updated_at on public.lojas;
create trigger trg_lojas_updated_at
  before update on public.lojas
  for each row execute function public.atualizar_updated_at();

drop trigger if exists trg_produtos_updated_at on public.produtos;
create trigger trg_produtos_updated_at
  before update on public.produtos
  for each row execute function public.atualizar_updated_at();

-- 5. FUNCAO AUXILIAR DE PERMISSAO MULTI-LOJA
create or replace function public.usuario_tem_acesso_loja(p_loja_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.usuarios_lojas ul
    where ul.user_id = auth.uid()
      and ul.loja_id = p_loja_id
  );
$$;

-- 6. SEGURANCA (ROW LEVEL SECURITY)
alter table public.lojas enable row level security;
alter table public.usuarios_lojas enable row level security;
alter table public.produtos enable row level security;

-- Politicas: lojas
drop policy if exists "Visitante ve lojas ativas" on public.lojas;
create policy "Visitante ve lojas ativas"
  on public.lojas
  for select
  to anon
  using (ativo = true);

drop policy if exists "Admin ve suas lojas" on public.lojas;
create policy "Admin ve suas lojas"
  on public.lojas
  for select
  to authenticated
  using (ativo = true or public.usuario_tem_acesso_loja(id));

drop policy if exists "Admin atualiza sua loja" on public.lojas;
create policy "Admin atualiza sua loja"
  on public.lojas
  for update
  to authenticated
  using (public.usuario_tem_acesso_loja(id))
  with check (public.usuario_tem_acesso_loja(id));

-- Politicas: usuarios_lojas (cada usuario ve apenas os proprios vinculos)
drop policy if exists "Usuario ve proprios vinculos" on public.usuarios_lojas;
create policy "Usuario ve proprios vinculos"
  on public.usuarios_lojas
  for select
  to authenticated
  using (user_id = auth.uid());

-- Politicas: produtos
drop policy if exists "Visitante ve produtos ativos de lojas ativas" on public.produtos;
create policy "Visitante ve produtos ativos de lojas ativas"
  on public.produtos
  for select
  to anon
  using (
    ativo = true
    and exists (
      select 1 from public.lojas l
      where l.id = loja_id and l.ativo = true
    )
  );

drop policy if exists "Admin ve produtos da sua loja" on public.produtos;
create policy "Admin ve produtos da sua loja"
  on public.produtos
  for select
  to authenticated
  using (public.usuario_tem_acesso_loja(loja_id));

drop policy if exists "Admin cadastra produtos na sua loja" on public.produtos;
create policy "Admin cadastra produtos na sua loja"
  on public.produtos
  for insert
  to authenticated
  with check (public.usuario_tem_acesso_loja(loja_id));

drop policy if exists "Admin edita produtos da sua loja" on public.produtos;
create policy "Admin edita produtos da sua loja"
  on public.produtos
  for update
  to authenticated
  using (public.usuario_tem_acesso_loja(loja_id))
  with check (public.usuario_tem_acesso_loja(loja_id));

drop policy if exists "Admin exclui produtos da sua loja" on public.produtos;
create policy "Admin exclui produtos da sua loja"
  on public.produtos
  for delete
  to authenticated
  using (public.usuario_tem_acesso_loja(loja_id));

-- 7. STORAGE PARA IMAGENS (1 BUCKET COMPARTILHADO, PASTA POR loja_id)
-- Exemplo de caminho ao subir foto: "<loja_id>/nome-da-foto.jpg"
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'produtos',
  'produtos',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Leitura publica das fotos de produtos" on storage.objects;
create policy "Leitura publica das fotos de produtos"
  on storage.objects
  for select
  to public
  using (bucket_id = 'produtos');

drop policy if exists "Admin sobe fotos na pasta da sua loja" on storage.objects;
create policy "Admin sobe fotos na pasta da sua loja"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'produtos'
    and exists (
      select 1
      from public.usuarios_lojas ul
      where ul.user_id = auth.uid()
        and (storage.foldername(name))[1] = ul.loja_id::text
    )
  );

drop policy if exists "Admin atualiza fotos da sua loja" on storage.objects;
create policy "Admin atualiza fotos da sua loja"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'produtos'
    and exists (
      select 1
      from public.usuarios_lojas ul
      where ul.user_id = auth.uid()
        and (storage.foldername(name))[1] = ul.loja_id::text
    )
  );

drop policy if exists "Admin remove fotos da sua loja" on storage.objects;
create policy "Admin remove fotos da sua loja"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'produtos'
    and exists (
      select 1
      from public.usuarios_lojas ul
      where ul.user_id = auth.uid()
        and (storage.foldername(name))[1] = ul.loja_id::text
    )
  );

-- 8. DADOS INICIAIS DE TESTE: VIBE URBANA MODA
insert into public.lojas (
  slug, nome_loja, whatsapp, selo_topo, titulo_hero,
  subtitulo_hero, aviso_urgencia, info_entrega, info_troca
)
values (
  'vibe-urbana',
  'Vibe Urbana Moda',
  '5531997125387',
  'Natal Premiado | Até 40% OFF',
  'Presentes e looks de Natal com entrega rápida no seu bairro',
  'Escolha seu presente direto na nossa vitrine promocional, confira os tamanhos disponíveis e finalize seu pedido em 1 clique no WhatsApp.',
  'Ofertas válidas até 24/12 ou enquanto durarem os estoques',
  'Pedidos confirmados até as 16h chegam no mesmo dia via motoboy ou podem ser retirados na loja.',
  'Troca facilitada até 10/01/2027 sem burocracia.'
)
on conflict (slug) do nothing;

do $$
declare
  v_loja_id uuid;
begin
  select id into v_loja_id from public.lojas where slug = 'vibe-urbana';

  if v_loja_id is not null and not exists (
    select 1 from public.produtos where loja_id = v_loja_id
  ) then
    insert into public.produtos (
      loja_id, nome, descricao, categoria, badge, preco_antigo, preco_atual,
      opcao_rotulo, opcoes, detalhes, imagem_url, destaque, ativo, ordem
    ) values
    (
      v_loja_id,
      'Camiseta Oversized Algodão 30.1',
      'Cores: Preta, Off-White e Vinho Natalino. Caimento moderno e confortável.',
      'roupas',
      '-37% OFF',
      129.90,
      79.90,
      'Tamanho',
      array['P', 'M', 'G', 'GG'],
      'Malha 100% algodão penteado 30.1, gola reforçada e embalagem de presente grátis.',
      'img/camisa-oversized.jpg',
      false,
      true,
      1
    ),
    (
      v_loja_id,
      'Tênis Casual Urbano Confort',
      'Solado leve e acabamento premium. Um dos presentes mais pedidos do Natal.',
      'calcados',
      '-33% OFF',
      269.90,
      179.90,
      'Numeração',
      array['36', '38', '40', '41', '42', '43'],
      'Palmilha anatômica macia e solado antiderrapante leve. Forma padrão.',
      'img/tenis-casual.jpg',
      true,
      true,
      2
    ),
    (
      v_loja_id,
      'Vestido Midi Noite de Natal',
      'Tecido fluido com elastano, disponível em vermelho cereja, preto e dourado.',
      'roupas',
      '-35% OFF',
      199.90,
      129.90,
      'Tamanho',
      array['P', 'M', 'G'],
      'Forro interno macio e modelagem confortável para ceia e festas de fim de ano.',
      'img/vestido-midi.jpg',
      false,
      true,
      3
    );
  end if;
end $$;