"use server";

import { z } from "zod";
import { exigirUsuario } from "@/lib/auth/dal";
import { banco } from "@/lib/db";

/**
 * Guarda uma rolagem feita na ficha (para o histórico e as estatísticas da conta).
 * O resultado é calculado no navegador; aqui só conferimos se faz sentido.
 * Quando houver o log da campanha, as rolagens da mesa serão sorteadas no servidor.
 */
const esquema = z
  .object({
    rotulo: z.string().trim().min(1).max(80),
    regra: z.enum(["somar", "abaixo"]),
    lados: z.number().int().min(2).max(1000),
    dados: z.array(z.number().int()).min(1).max(10),
    escolhido: z.number().int(),
    total: z.number().finite(),
    faixa: z.string().max(60).nullable(),
    especiais: z.array(z.string().max(80)).max(10),
    sucesso: z.boolean().nullable(),
  })
  .refine((r) => r.dados.every((d) => d >= 1 && d <= r.lados) && r.dados.includes(r.escolhido), "Rolagem inválida.");

export async function registrarRolagem(sistemaId: string | null, dados: unknown): Promise<void> {
  const usuario = await exigirUsuario();
  const r = esquema.parse(dados);
  const db = banco();
  // Só associa a um sistema que existe.
  const sistema = sistemaId ? await db.buscarSistema(z.string().max(60).parse(sistemaId)) : null;
  await db.registrarRolagem({
    ...r,
    usuarioId: usuario.id,
    sistemaId: sistema?.id ?? null,
    campanhaId: null,
    personagemId: null,
  });
}
