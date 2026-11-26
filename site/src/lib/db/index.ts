import "server-only";
import { bancoLocal } from "./local";
import { bancoSupabase } from "./supabase";
import type { Banco } from "./tipos";

/**
 * Com SUPABASE_URL configurada usa o Supabase; sem ela, o arquivo local (site/.dados-dev/).
 * Em produção o arquivo local só vale com BANCO_LOCAL=1 (site hospedado no próprio PC).
 */
export function banco(): Banco {
  if (process.env.SUPABASE_URL) return bancoSupabase;
  if (process.env.NODE_ENV === "production" && process.env.BANCO_LOCAL !== "1") {
    throw new Error("Em produção é obrigatório configurar SUPABASE_URL e SUPABASE_SECRET_KEY.");
  }
  return bancoLocal;
}

export const usandoBancoLocal = () => !process.env.SUPABASE_URL;

export * from "./tipos";
