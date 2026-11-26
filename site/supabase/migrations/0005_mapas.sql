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
