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
