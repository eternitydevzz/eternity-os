"use client";
// Recursos (maqueta 1167 y 2815-2816): cuatro pestañas con la barra subrayada (.v2 .barra-pest).
import { useState } from "react";
import { FileText, KeyRound, LayoutGrid, LayoutTemplate, type LucideIcon } from "lucide-react";
import { Documentos } from "@/components/documentos/documentos";
import { Claves } from "@/components/recursos/claves";
import { Landings } from "@/components/recursos/landings";
import { Sistemas } from "@/components/recursos/sistemas";
import { Cabecera } from "@/components/ui";
import { useColeccion } from "@/lib/datos/coleccion";
import type { Documento } from "@/lib/tipos";

type Pest = "landings" | "sistemas" | "claves" | "documentos";
const REC: [Pest, string, LucideIcon][] = [
  ["landings", "Landings", LayoutTemplate], ["sistemas", "Sistemas y accesos", LayoutGrid],
  ["claves", "Contraseñas", KeyRound], ["documentos", "Documentos", FileText],
];

function DocumentosRecursos() {
  const { items } = useColeccion<Documento>("documento");
  return (
    <>
      <Cabecera titulo="Recursos" subtitulo={`${items.length} links de los 4 departamentos · son las mismas carpetas que ves dentro de cada departamento`} />
      <Documentos d={null} />
    </>
  );
}

export default function Pagina() {
  const [pest, setPest] = useState<Pest>("landings");
  return (
    <div>
      <div className="mb-[30px] mt-2 flex items-end border-b border-borde">
        <div className="flex flex-wrap gap-2.5" role="tablist">
          {REC.map(([k, n, I]) => (
            <button key={k} role="tab" aria-selected={pest === k} onClick={() => setPest(k)}
              className={`-mb-px flex min-h-9 items-center gap-2 border-b-2 px-1.5 pb-3.5 pt-2.5 text-[15px] font-semibold ${pest === k ? "border-primario text-texto" : "border-transparent text-texto-3 hover:text-texto"}`}>
              <I className={`h-[17px] w-[17px] ${pest === k ? "text-primario" : ""}`} />{n}
            </button>
          ))}
        </div>
      </div>
      {pest === "landings" && <Landings />}
      {pest === "sistemas" && <Sistemas />}
      {pest === "claves" && <Claves />}
      {pest === "documentos" && <DocumentosRecursos />}
    </div>
  );
}
