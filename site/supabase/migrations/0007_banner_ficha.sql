-- Banner da ficha (foto ou GIF), separado da aparência para não pesar cada salvamento.
alter table personagens add column banner_url text check (banner_url is null or char_length(banner_url) <= 2100000);
