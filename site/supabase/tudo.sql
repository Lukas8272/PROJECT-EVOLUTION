-- Tudo de uma vez (0001 a 0007). Rode UMA vez num projeto Supabase novo: SQL Editor > colar > Run.

-- ===== 0001_inicial.sql =====
-- Esquema inicial do site de RPG.
-- Rodar uma vez no Supabase: painel > SQL Editor > colar e executar.
--
-- Segurança: só o servidor do site acessa o banco, com a chave secreta.
-- RLS fica LIGADO em todas as tabelas e SEM políticas para anon/authenticated,
-- então quem tiver só a chave pública não lê nem grava nada.
-- As permissões (jogador x mestre x dono) são aplicadas no servidor (src/lib/auth/dal.ts).

create extension if not exists pgcrypto;

-- Usuários cadastrados pelo dono. Todos entram com a senha do grupo.
create table usuarios (
  id               uuid primary key default gen_random_uuid(),
  nome             text not null check (char_length(nome) between 2 and 40),
  nome_normalizado text not null unique,
  papel            text not null default 'membro' check (papel in ('dono', 'membro')),
  criado_em        timestamptz not null default now()
);

-- Sistemas montados no construtor. A definição (páginas, blocos, regras, fórmulas) é JSON.
create table sistemas (
  id          uuid primary key default gen_random_uuid(),
  nome        text not null check (char_length(nome) between 1 and 80),
  descricao   text not null default '',
  definicao   jsonb not null default '{}'::jsonb,
  versao      integer not null default 1,
  criado_por  uuid not null references usuarios (id) on delete restrict,
  criado_em   timestamptz not null default now(),
  alterado_em timestamptz not null default now()
);

-- Campanhas: usam um sistema e podem ter uma variante (renomear/esconder/acrescentar campos).
create table campanhas (
  id          uuid primary key default gen_random_uuid(),
  nome        text not null check (char_length(nome) between 1 and 80),
  descricao   text not null default '',
  sistema_id  uuid not null references sistemas (id) on delete restrict,
  variante    jsonb not null default '{}'::jsonb,
  criado_por  uuid not null references usuarios (id) on delete restrict,
  criado_em   timestamptz not null default now()
);

-- Quem participa de cada campanha e com qual papel.
create table participantes (
  campanha_id uuid not null references campanhas (id) on delete cascade,
  usuario_id  uuid not null references usuarios (id) on delete cascade,
  papel       text not null check (papel in ('mestre', 'jogador')),
  primary key (campanha_id, usuario_id)
);

-- Personagens: valores da ficha em JSON, validados pela definição do sistema.
create table personagens (
  id              uuid primary key default gen_random_uuid(),
  dono_id         uuid not null references usuarios (id) on delete cascade,
  sistema_id      uuid not null references sistemas (id) on delete restrict,
  versao_sistema  integer not null default 1,
  campanha_id     uuid references campanhas (id) on delete set null,
  nome            text not null check (char_length(nome) between 1 and 80),
  retrato_url     text,
  valores         jsonb not null default '{}'::jsonb,
  criado_em       timestamptz not null default now(),
  alterado_em     timestamptz not null default now()
);
create index personagens_campanha_idx on personagens (campanha_id);
create index personagens_dono_idx on personagens (dono_id);

-- Log de rolagens da mesa.
create table rolagens (
  id             uuid primary key default gen_random_uuid(),
  campanha_id    uuid not null references campanhas (id) on delete cascade,
  usuario_id     uuid not null references usuarios (id) on delete cascade,
  personagem_id  uuid references personagens (id) on delete set null,
  descricao      text not null default '',
  expressao      text not null,
  detalhes       jsonb not null default '{}'::jsonb,
  total          numeric not null,
  criado_em      timestamptz not null default now()
);
create index rolagens_campanha_idx on rolagens (campanha_id, criado_em desc);

alter table usuarios      enable row level security;
alter table sistemas      enable row level security;
alter table campanhas     enable row level security;
alter table participantes enable row level security;
alter table personagens   enable row level security;
alter table rolagens      enable row level security;

-- ===== 0002_conta_e_rolagens.sql =====
-- Conta: perfil público, segurança (senha própria, e-mail, 2FA, chaves de acesso)
-- e rolagens fora de campanha (para as estatísticas da conta).
-- Rodar depois da 0001, no SQL Editor do Supabase.

-- Perfil público
alter table usuarios add column descricao  text not null default '' check (char_length(descricao) <= 300);
alter table usuarios add column avatar_url text not null default '' check (char_length(avatar_url) <= 400000);
alter table usuarios add column cor        text not null default 'roxo';
alter table usuarios add column banner     text not null default 'nebulosa';

-- Segurança (só o servidor lê; RLS continua sem políticas públicas)
alter table usuarios add column email        text check (email is null or char_length(email) <= 200);
alter table usuarios add column senha_hash   text;
alter table usuarios add column totp_segredo text;

-- Chaves de acesso (passkeys / WebAuthn), uma linha por aparelho
create table chaves_acesso (
  id            text primary key,              -- ID da credencial (base64url)
  usuario_id    uuid not null references usuarios (id) on delete cascade,
  chave_publica text not null,                 -- base64url
  contador      bigint not null default 0,
  transportes   text[] not null default '{}',
  nome          text not null default 'Aparelho' check (char_length(nome) <= 60),
  criada_em     timestamptz not null default now(),
  usada_em      timestamptz
);
create index chaves_acesso_usuario_idx on chaves_acesso (usuario_id);
alter table chaves_acesso enable row level security;

-- Rolagens podem acontecer fora de campanha (na ficha de um sistema)
alter table rolagens alter column campanha_id drop not null;
alter table rolagens add column sistema_id uuid references sistemas (id) on delete set null;
create index rolagens_usuario_idx on rolagens (usuario_id, criado_em desc);

-- ===== 0003_personagens.sql =====
-- Personagens salvos: aparência da ficha (escolha do jogador) fica separada dos valores.
alter table personagens
  add column aparencia jsonb not null default '{"formato":1,"limpo":false,"ocultos":[]}'::jsonb;

-- Retrato enviado como imagem pequena (data URL WebP), como a foto da conta.
alter table personagens
  add constraint personagens_retrato_tamanho check (retrato_url is null or char_length(retrato_url) <= 400000);

-- Protege o banco de fichas gigantes.
alter table personagens
  add constraint personagens_valores_tamanho check (pg_column_size(valores) <= 262144);

-- ===== 0004_mesas.sql =====
-- Mesas (tabela campanhas): papel "visitante" (só vê nomes, barras e rolagens).
alter table participantes drop constraint if exists participantes_papel_check;
alter table participantes
  add constraint participantes_papel_check check (papel in ('mestre', 'jogador', 'visitante'));

create index if not exists participantes_usuario_idx on participantes (usuario_id);

-- Mesa apagada não apaga quem criou; criador removido do site não trava a remoção.
alter table campanhas alter column descricao set default '';

-- ===== 0005_mapas.sql =====
-- Mapa de cada mesa (fundo, grade, tokens e desenhos) em JSON, validado pelo site.
-- "revisao" permite gravar sem perder mudanças de quem mexeu ao mesmo tempo.
create table mapas (
  mesa_id     uuid primary key references campanhas (id) on delete cascade,
  dados       jsonb not null,
  revisao     integer not null default 1,
  alterado_em timestamptz not null default now(),
  constraint mapas_tamanho check (pg_column_size(dados) <= 4194304)
);

alter table mapas enable row level security;

-- ===== 0006_fichas_organizar.sql =====
-- Organização das fichas pelo dono: arquivar e categoria livre.
alter table personagens add column arquivado boolean not null default false;
alter table personagens add column categoria text not null default '' check (char_length(categoria) <= 40);

-- ===== 0007_banner_ficha.sql =====
-- Banner da ficha (foto ou GIF), separado da aparência para não pesar cada salvamento.
alter table personagens add column banner_url text check (banner_url is null or char_length(banner_url) <= 2100000);
