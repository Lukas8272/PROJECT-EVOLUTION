-- Mesas (tabela campanhas): papel "visitante" (só vê nomes, barras e rolagens).
alter table participantes drop constraint if exists participantes_papel_check;
alter table participantes
  add constraint participantes_papel_check check (papel in ('mestre', 'jogador', 'visitante'));

create index if not exists participantes_usuario_idx on participantes (usuario_id);

-- Mesa apagada não apaga quem criou; criador removido do site não trava a remoção.
alter table campanhas alter column descricao set default '';
