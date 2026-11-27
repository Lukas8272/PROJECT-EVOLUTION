import { lerBarra } from "@/lib/sistemas/barras";
import type { Personagem } from "@/lib/db/tipos";
import { valoresSeguros } from "@/lib/personagens/validacao";
import { calcularFicha } from "@/lib/sistemas/calculos";
import type { CorBarra, Definicao } from "@/lib/sistemas/definicao";

/**
 * O que os outros da mesa veem de um personagem: barras e indicadores de recurso.
 * Nada além disso sai do servidor para quem não pode abrir a ficha.
 */
export interface BarraPublica {
  chave: string;
  rotulo: string;
  atual: number;
  maximo: number;
  cor: CorBarra;
  porcentagem: boolean;
  /** Abaixo do limite de alerta definido no construtor. */
  emAlerta: boolean;
}

export interface ResumoPersonagem {
  id: string;
  nome: string;
  retratoUrl: string;
  donoId: string;
  barras: BarraPublica[];
}

export function barrasPublicas(def: Definicao | null, valores: Record<string, unknown>): BarraPublica[] {
  if (!def) return [];
  // Máximos por fórmula (ex.: vida = 10 + vigor × 2) valem aqui também.
  const { maximos } = calcularFicha(def, valoresSeguros(valores));
  const saida: BarraPublica[] = [];
  for (const pagina of def.paginas) {
    for (const bloco of pagina.blocos) {
      const v = valores[bloco.chave];
      if (bloco.tipo === "barra") {
        const { atual, maximo, porcento } = lerBarra(bloco, v, maximos[bloco.chave]);
        saida.push({
          chave: bloco.chave,
          rotulo: bloco.rotulo,
          atual,
          maximo,
          cor: bloco.cor,
          porcentagem: bloco.porcentagem,
          emAlerta: atual < 0 || (bloco.alerta > 0 && porcento < bloco.alerta),
        });
      } else if (bloco.tipo === "recurso") {
        const atual = Math.min(bloco.maximo, Math.max(0, typeof v === "number" ? v : bloco.maximo));
        saida.push({ chave: bloco.chave, rotulo: bloco.rotulo, atual, maximo: bloco.maximo, cor: bloco.cor, porcentagem: false, emAlerta: false });
      }
    }
  }
  return saida;
}

export function resumirPersonagem(p: Personagem, def: Definicao | null): ResumoPersonagem {
  return { id: p.id, nome: p.nome, retratoUrl: p.retratoUrl, donoId: p.donoId, barras: barrasPublicas(def, p.valores) };
}
