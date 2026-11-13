"use client";

import Image from "next/image";
import { Download, FileText } from "lucide-react";
import { toast } from "@/components/toasts";

// Marca (maqueta 2754-2764), solo en Marketing. Los colores son el contenido de la pantalla (se copian), no estilos sueltos.
// Solo lo real: el logo que hay en public/marca y el manual de marca; las plantillas de ejemplo de la maqueta no se cargan.
const COLORES: [string, string][] = [
  ["Granate Eternity", "#a3212c"], ["Granate (oscuro)", "#d24a56"], ["Granate del logo", "#7b1a22"], ["Oro", "#c98a12"],
  ["Frambuesa (peligro)", "#c2185b"], ["Verde (hecho)", "#15924a"], ["Fondo oscuro", "#0f0709"], ["Fondo claro", "#f7eff0"],
];

function copiar(txt: string) {
  navigator.clipboard.writeText(txt).then(() => toast(`${txt} copiado`), () => toast(`Cópialo a mano: ${txt}`, { tipo: "error" }));
}

export function Marca() {
  return (
    <div>
      <div className="titulo-seccion mb-3">Logos</div>
      <div className="grid grid-cols-4 gap-4 max-[1180px]:grid-cols-2 max-[820px]:gap-2.5">
        <div className="tarjeta p-5">
          <div className="grid h-[120px] place-items-center rounded-[14px] bg-eternity">
            <Image src="/marca/eternity.png" alt="Logo de Eternity" width={90} height={90} className="max-h-[90px] w-auto rounded-xl" />
          </div>
          <div className="mt-3 flex items-center gap-3">
            <b>Eternity</b>
            <a className="btn-secundario ml-auto !px-3 !py-1.5 text-[12.5px]" href="/marca/eternity.png" download><Download className="h-4 w-4" />PNG</a>
          </div>
        </div>
      </div>
      <div className="titulo-seccion mb-3 mt-6">Colores · toca para copiar</div>
      <div className="grid grid-cols-4 gap-4 max-[1180px]:grid-cols-2 max-[820px]:gap-2.5">
        {COLORES.map(([n, hex]) => (
          <button key={hex} className="tarjeta p-5 text-left" onClick={() => copiar(hex)} aria-label={`Copiar ${n} ${hex}`}>
            <div className="h-[72px] rounded-[14px] border border-borde" style={{ background: hex }} />
            <b className="mt-2.5 block">{n}</b>
            <span className="font-mono text-[12.5px] text-texto-3">{hex}</span>
          </button>
        ))}
      </div>
      <div className="mt-6 grid grid-cols-[1.4fr_1fr] gap-4 max-[1180px]:grid-cols-1">
        <div className="tarjeta p-5">
          <span className="titulo-seccion">Letra</span>
          <div className="mt-2.5 text-[34px] font-semibold tracking-[-0.02em]">SF Pro · Geist</div>
          <p className="mt-1.5 text-texto-3">En Apple, la del sistema (SF Pro). Fuera de Apple, Geist. Fuente: manual de marca rojo.</p>
        </div>
        <div className="tarjeta p-5">
          <span className="titulo-seccion">Plantillas y documentos</span>
          <div className="flex items-center gap-3 px-1 py-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[11px] bg-primario-suave text-primario"><FileText className="h-4 w-4" /></span>
            <div className="min-w-0 flex-1"><b>Manual de marca rojo</b><div className="break-all font-mono text-[12.5px] text-texto-3">VENTAS/app/docs/manual-branding-rojo.md</div></div>
            <span className="chip bg-ok-suave text-ok">Real</span>
          </div>
        </div>
      </div>
    </div>
  );
}
