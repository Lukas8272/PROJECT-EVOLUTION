import type { BlocoDe, Definicao, ItemCartao, ValorCampo, ValoresFicha } from "./definicao";

/** Lê os cartões guardados num bloco, ignorando lixo. */
export function lerCartoes(valor: ValorCampo | undefined): ItemCartao[] {
  if (!Array.isArray(valor)) return [];
  return valor.filter(
    (v): v is ItemCartao => typeof v === "object" && v !== null && "valores" in v && typeof (v as ItemCartao).valores === "object",
  );
}

/** Título do cartão: o primeiro campo de texto curto preenchido. */
export function tituloDoCartao(bloco: BlocoDe<"cartoes">, c: ItemCartao): string {
  const campo = bloco.campos.find((x) => x.tipo === "texto");
  const v = campo ? c.valores[campo.chave] : undefined;
  return typeof v === "string" && v.trim() ? v.trim() : "Sem nome";
}

/** Primeira fórmula de dados preenchida no cartão (o que ele rola). */
export function formulaDoCartao(bloco: BlocoDe<"cartoes">, c: ItemCartao): string | null {
  for (const campo of bloco.campos) {
    if (campo.tipo !== "formula") continue;
    const v = c.valores[campo.chave];
    if (typeof v === "string" && v.trim()) return v.trim();
  }
  return null;
}

export interface AcaoDeCartao {
  blocoId: string;
  cartaoId: string;
  rotulo: string;
  formula: string;
  /** Nome do bloco (ex.: Habilidades, Armas), para agrupar no combate. */
  grupo: string;
  detalhe: string;
}

/** Cartões com fórmula dos blocos marcados "no combate": viram ações do personagem no mapa. */
export function acoesDosCartoes(def: Definicao, valores: ValoresFicha): AcaoDeCartao[] {
  const acoes: AcaoDeCartao[] = [];
  for (const p of def.paginas) {
    for (const b of p.blocos) {
      if (b.tipo !== "cartoes" || !b.noCombate) continue;
      const descricao = b.campos.find((c) => c.tipo === "texto_longo");
      for (const c of lerCartoes(valores[b.chave])) {
        const formula = formulaDoCartao(b, c);
        if (!formula) continue;
        const d = descricao ? c.valores[descricao.chave] : "";
        acoes.push({
          blocoId: b.id,
          cartaoId: c.id,
          rotulo: tituloDoCartao(b, c),
          formula,
          grupo: b.rotulo,
          detalhe: typeof d === "string" ? d.slice(0, 160) : "",
        });
      }
    }
  }
  return acoes;
}
