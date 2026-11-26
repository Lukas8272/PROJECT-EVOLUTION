// Leva os dados do banco local (site/.dados-dev/banco.json) para o Supabase.
// Uso (dentro de site/):  node scripts/exportar-dados.mjs
// Gera site/.dados-dev/importar-supabase.sql — cole no SQL Editor do Supabase DEPOIS do tudo.sql.
// O arquivo gerado tem dados de conta (hash de senha, 2FA): fica fora do git e não deve ser compartilhado.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const pasta = path.join(process.cwd(), ".dados-dev");
const banco = JSON.parse(readFileSync(path.join(pasta, "banco.json"), "utf8"));

/** Texto SQL com aspas escapadas; null vira NULL. */
const t = (v) => (v === null || v === undefined ? "NULL" : `'${String(v).replace(/'/g, "''")}'`);
const j = (v) => `${t(JSON.stringify(v ?? {}))}::jsonb`;
const n = (v) => (typeof v === "number" && Number.isFinite(v) ? String(v) : "0");
const b = (v) => (v ? "true" : "false");
const normalizar = (nome) => nome.trim().replace(/\s+/g, " ").toLocaleLowerCase("pt-BR");

const linhas = ["-- Gerado por scripts/exportar-dados.mjs. Rode depois do tudo.sql.", "begin;"];

for (const u of banco.usuarios ?? []) {
  const p = u.perfil ?? {};
  const s = u.seguranca ?? {};
  linhas.push(
    `insert into usuarios (id, nome, nome_normalizado, papel, criado_em, descricao, avatar_url, cor, banner, email, senha_hash, totp_segredo) values (${t(u.id)}, ${t(u.nome)}, ${t(normalizar(u.nome))}, ${t(u.papel)}, ${t(u.criadoEm)}, ${t(p.descricao ?? "")}, ${t(p.avatarUrl ?? "")}, ${t(p.cor ?? "roxo")}, ${t(p.banner ?? "nebulosa")}, ${t(s.email ?? null)}, ${t(s.senhaHash ?? null)}, ${t(s.totpSegredo ?? null)});`,
  );
  for (const c of s.chaves ?? []) {
    const transportes = `array[${(c.transportes ?? []).map(t).join(", ")}]::text[]`;
    linhas.push(
      `insert into chaves_acesso (id, usuario_id, chave_publica, contador, transportes, nome, criada_em, usada_em) values (${t(c.id)}, ${t(u.id)}, ${t(c.chavePublica)}, ${n(c.contador)}, ${transportes}, ${t(c.nome)}, ${t(c.criadaEm)}, ${t(c.usadaEm ?? null)});`,
    );
  }
}

for (const s of banco.sistemas ?? []) {
  linhas.push(
    `insert into sistemas (id, nome, descricao, definicao, versao, criado_por, criado_em, alterado_em) values (${t(s.id)}, ${t(s.nome)}, ${t(s.descricao ?? "")}, ${j(s.definicao)}, ${n(s.versao)}, ${t(s.criadoPor)}, ${t(s.criadoEm)}, ${t(s.alteradoEm)});`,
  );
}

for (const m of banco.mesas ?? []) {
  linhas.push(
    `insert into campanhas (id, nome, descricao, sistema_id, criado_por, criado_em) values (${t(m.id)}, ${t(m.nome)}, ${t(m.descricao ?? "")}, ${t(m.sistemaId)}, ${t(m.criadoPor)}, ${t(m.criadoEm)});`,
  );
}
for (const p of banco.participantes ?? []) {
  linhas.push(`insert into participantes (campanha_id, usuario_id, papel) values (${t(p.mesaId)}, ${t(p.usuarioId)}, ${t(p.papel)});`);
}

for (const p of banco.personagens ?? []) {
  linhas.push(
    `insert into personagens (id, dono_id, sistema_id, versao_sistema, campanha_id, nome, retrato_url, banner_url, valores, aparencia, arquivado, categoria, criado_em, alterado_em) values (${t(p.id)}, ${t(p.donoId)}, ${t(p.sistemaId)}, ${n(p.versaoSistema)}, ${t(p.campanhaId ?? null)}, ${t(p.nome)}, ${t(p.retratoUrl ?? "")}, ${t(p.bannerUrl ?? "")}, ${j(p.valores)}, ${j(p.aparencia ?? { formato: 1, limpo: false, ocultos: [] })}, ${b(p.arquivado)}, ${t(p.categoria ?? "")}, ${t(p.criadoEm)}, ${t(p.alteradoEm)});`,
  );
}

for (const [mesaId, dados] of Object.entries(banco.mapas ?? {})) {
  linhas.push(`insert into mapas (mesa_id, dados, revisao) values (${t(mesaId)}, ${j(dados)}, 1);`);
}

linhas.push("commit;");
const saida = path.join(pasta, "importar-supabase.sql");
writeFileSync(saida, linhas.join("\n") + "\n", "utf8");
console.log(
  `Pronto: ${saida}\n` +
    `${banco.usuarios?.length ?? 0} usuários, ${banco.sistemas?.length ?? 0} sistemas, ${banco.mesas?.length ?? 0} mesas, ` +
    `${banco.personagens?.length ?? 0} personagens, ${Object.keys(banco.mapas ?? {}).length} mapas. (O histórico de rolagens não vai.)`,
);
