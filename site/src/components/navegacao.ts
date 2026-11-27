import { BookOpen, CircleUserRound, Contact, Dices, Shield, Swords, Users, type LucideIcon } from "lucide-react";

export interface ItemNavegacao {
  href: string;
  rotulo: string;
  /** Rótulo curto para a barra inferior do celular. */
  curto: string;
  icone: LucideIcon;
  emBreve?: boolean;
  soDono?: boolean;
  /** No celular a conta fica na foto do topo, para não lotar a barra de baixo. */
  soComputador?: boolean;
}

export const ITENS_NAVEGACAO: ItemNavegacao[] = [
  { href: "/", rotulo: "Jogar", curto: "Jogar", icone: Dices },
  { href: "/personagens", rotulo: "Fichas", curto: "Fichas", icone: BookOpen },
  { href: "/mesas", rotulo: "Mesas", curto: "Mesas", icone: Swords },
  { href: "/escudo", rotulo: "Escudo do Mestre", curto: "Escudo", icone: Shield },
  { href: "/jogadores", rotulo: "Jogadores", curto: "Perfis", icone: Contact },
  { href: "/usuarios", rotulo: "Usuários", curto: "Amigos", icone: Users, soDono: true },
  { href: "/conta", rotulo: "Minha conta", curto: "Conta", icone: CircleUserRound, soComputador: true },
];

export function itemAtivo(href: string, caminho: string) {
  return href === "/" ? caminho === "/" : caminho.startsWith(href);
}
