"use client";

import { useState } from "react";
import { BookOpen, Sparkles } from "lucide-react";
import { Skills } from "@/components/sops/skills";
import { Sops } from "@/components/sops/sops";
import { Cabecera } from "@/components/ui";
import { useColeccion } from "@/lib/datos/coleccion";
import type { Sop } from "@/lib/tipos";
import { cuenta } from "@/lib/formato";

// SOPs y procesos (maqueta 2250-2258): pestañas SOPs y Skills de Claude
export default function Pagina() {
  const { items: sops, crear } = useColeccion<Sop>("sop");
  const [pest, setPest] = useState<"sops" | "skills">("sops");
  const pestanas = (
    <div className="inline-flex flex-wrap gap-0.5" role="tablist">
      {([["sops", "SOPs", BookOpen], ["skills", "Skills de Claude", Sparkles]] as const).map(([k, n, I]) => (
        <button
          key={k} role="tab" aria-selected={pest === k} onClick={() => setPest(k)}
          className={`flex min-h-9 items-center gap-1.5 rounded-[10px] px-3.5 py-2 text-[13px] font-semibold ${pest === k ? "bg-primario text-white shadow-[0_4px_14px_rgb(163_33_44/.3)]" : "text-texto-2 hover:bg-panel-2"}`}
        ><I className="h-[15px] w-[15px]" />{n}</button>
      ))}
    </div>
  );
  return (
    <div>
      <Cabecera titulo="SOPs y procesos" subtitulo={`${cuenta(sops.length, "proceso", "procesos")} con Loom, vídeo o Drive`} />
      {pest === "sops" ? <Sops sops={sops} crear={crear} pestanas={pestanas} /> : (
        <>
          <div className="tarjeta mb-5 p-2"><div className="flex flex-wrap items-center gap-2">{pestanas}</div></div>
          <Skills />
        </>
      )}
    </div>
  );
}
