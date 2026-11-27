"use client";

import { Crown, Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Avatar } from "@/components/Avatar";
import type { PerfilUsuario } from "@/lib/db/tipos";

interface Jogador {
  id: string;
  nome: string;
  dono: boolean;
  eu: boolean;
  perfil: PerfilUsuario;
}

/** Ignora maiúsculas e acentos: "joao" encontra "João". */
const normalizar = (t: string) => t.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase("pt-BR").trim();

export function ListaJogadores({ jogadores }: { jogadores: Jogador[] }) {
  const [busca, setBusca] = useState("");
  const termo = normalizar(busca);
  const visiveis = termo ? jogadores.filter((j) => normalizar(j.nome).includes(termo) || normalizar(j.perfil.descricao).includes(termo)) : jogadores;

  return (
    <section className="space-y-4">
      <label className="relative block">
        <Search className="pointer-events-none absolute top-1/2 left-3 h-5 w-5 -translate-y-1/2 text-texto-apagado" aria-hidden />
        <input
          type="search"
          className="campo py-3 pl-11 text-base"
          placeholder="Pesquisar jogador pelo nome…"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          aria-label="Pesquisar jogador"
          autoComplete="off"
        />
      </label>

      {visiveis.length === 0 ? (
        <p className="painel text-center text-sm text-texto-suave">Ninguém com “{busca}”.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {visiveis.map((j) => (
            <li key={j.id}>
              <Link
                href={j.eu ? "/conta" : `/jogadores/${j.id}`}
                className="painel flex items-center gap-3 p-4 transition hover:border-destaque/60"
              >
                <Avatar nome={j.nome} perfil={j.perfil} tamanho={52} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <strong className="truncate font-titulo text-lg">{j.nome}</strong>
                    {j.dono && <Crown className="h-4 w-4 shrink-0 text-aviso" aria-label="dono do site" />}
                    {j.eu && <span className="shrink-0 rounded-full border border-destaque/50 px-2 text-[11px] text-destaque-forte">você</span>}
                  </span>
                  <span className="line-clamp-2 text-sm text-texto-suave">{j.perfil.descricao || "Sem descrição."}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
