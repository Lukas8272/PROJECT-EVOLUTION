-- Personagens salvos: aparência da ficha (escolha do jogador) fica separada dos valores.
alter table personagens
  add column aparencia jsonb not null default '{"formato":1,"limpo":false,"ocultos":[]}'::jsonb;

-- Retrato enviado como imagem pequena (data URL WebP), como a foto da conta.
alter table personagens
  add constraint personagens_retrato_tamanho check (retrato_url is null or char_length(retrato_url) <= 400000);

-- Protege o banco de fichas gigantes.
alter table personagens
  add constraint personagens_valores_tamanho check (pg_column_size(valores) <= 262144);
