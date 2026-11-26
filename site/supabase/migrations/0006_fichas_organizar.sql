-- Organização das fichas pelo dono: arquivar e categoria livre.
alter table personagens add column arquivado boolean not null default false;
alter table personagens add column categoria text not null default '' check (char_length(categoria) <= 40);
