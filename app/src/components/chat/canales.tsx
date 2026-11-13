"use client";

import { Hash } from "lucide-react";
import type { ReactNode } from "react";
import { Avatar } from "@/components/avatar";
import { PERSONAS } from "@/components/chat/chat";
import { CANALES } from "@/lib/constantes";
import { usePerfiles } from "@/lib/datos/perfiles";
import { useSinLeer } from "@/lib/datos/sin-leer";
import { dmId } from "@/lib/formato";

// Lista de canales y mensajes directos, con su contador de sin leer (maqueta 2457-2463)
export function Canales({ actual, alElegir }: { actual: string; alElegir: (canal: string) => void }) {
  const { yo, perfiles } = usePerfiles();
  const sinLeer = useSinLeer();
  const boton = (c: string, dentro: ReactNode) => {
    const on = c === actual;
    const n = on ? 0 : sinLeer[c] ?? 0;
    return (
      <button
        key={c}
        type="button"
        aria-current={on ? "true" : undefined}
        onClick={() => alElegir(c)}
        className={`flex min-h-[38px] w-full items-center gap-2 whitespace-nowrap rounded-[10px] px-2.5 py-2 text-left max-[820px]:w-auto [&>svg]:h-[15px] [&>svg]:w-[15px] [&>svg]:opacity-70 ${
          on ? "bg-primario-suave font-semibold text-primario" : `hover:bg-panel-2 hover:text-texto ${n ? "font-bold text-texto" : "font-medium text-texto-2"}`
        }`}
      >
        {dentro}
        {n > 0 && <span className="ml-auto rounded-full bg-primario px-[7px] py-px text-[11px] font-bold text-white max-[820px]:ml-1" aria-label={`${n} sin leer`}>{n}</span>}
      </button>
    );
  };
  return (
    <nav aria-label="Conversaciones" className="overflow-auto border-r border-borde px-2 py-3 max-[820px]:flex max-[820px]:gap-1 max-[820px]:overflow-x-auto max-[820px]:border-b max-[820px]:border-r-0 max-[820px]:p-2">
      <span className="titulo-seccion block px-2.5 pb-1.5 pt-2.5 text-[10.5px] max-[820px]:hidden">Canales</span>
      {CANALES.map(([c, n]) => boton(c, <><Hash aria-hidden="true" />{n}</>))}
      <span className="titulo-seccion mt-2 block px-2.5 pb-1.5 pt-2.5 text-[10.5px] max-[820px]:hidden">Mensajes directos</span>
      {PERSONAS.filter((k) => k !== yo.clave).map((k) => boton(dmId(yo.clave, k), <><Avatar clave={k} tamano={22} />{perfiles[k]?.nombre ?? k}</>))}
    </nav>
  );
}
