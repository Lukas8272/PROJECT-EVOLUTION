import { NOME_SITE } from "@/lib/config";

/** Logo provisório: um d20 estilizado + nome do site. */
export function IconeMarca({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <circle cx="16" cy="16" r="15" fill="none" stroke="currentColor" strokeOpacity="0.35" />
      <path
        d="M16 4 26.4 10v12L16 28 5.6 22V10Z M16 4 10.5 19h11Z M5.6 10l4.9 9M26.4 10l-4.9 9M10.5 19 16 28l5.5-9M5.6 22l4.9-3M26.4 22l-4.9-3"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Marca({ pequena = false }: { pequena?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 text-destaque-forte">
      <IconeMarca className={pequena ? "h-7 w-7" : "h-9 w-9"} />
      <span
        className={`font-titulo font-semibold tracking-[0.12em] whitespace-nowrap text-texto uppercase ${pequena ? "text-base" : "text-xl"}`}
      >
        {NOME_SITE}
      </span>
    </span>
  );
}
