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
