"use client";

import { useState } from "react";
import { CalendarDays, Plus, Upload, Video } from "lucide-react";
import { CalendarioDailys, useConfigDailys, VentanaExtra } from "@/components/dailys/calendario";
import { Grabaciones, SubirDaily } from "@/components/dailys/grabaciones";
import { Cabecera } from "@/components/ui";
import { useColeccion } from "@/lib/datos/coleccion";
import type { Daily } from "@/lib/tipos";
import { cuenta } from "@/lib/formato";

// Dailys del equipo (maqueta 2564-2581): pestañas Calendario y Grabaciones
export default function Pagina() {
  const { items: dailys, crear, cambiar } = useColeccion<Daily>("daily");
  const { cfg, guardar } = useConfigDailys();
  const [pest, setPest] = useState<"cal" | "grab">("cal");
  const [ver, setVer] = useState<string | null>(null);
  const [subir, setSubir] = useState<{ f?: string } | null>(null);
  const [extra, setExtra] = useState<{ id?: string; f?: string } | null>(null);
  const cal = pest === "cal";
  const pestanas: ["cal" | "grab", string, typeof Video][] = [["cal", "Calendario", CalendarDays], ["grab", "Grabaciones", Video]];

  return (
    <div>
      <Cabecera titulo="Dailys del equipo" subtitulo={`${cuenta(dailys.length, "grabación", "grabaciones")} · los acuerdos se pasan a tareas con un clic`} />
      <div className="mb-[30px] mt-7 flex flex-wrap items-end gap-2 border-b border-borde">
        <div className="inline-flex flex-wrap gap-2.5" role="tablist">
          {pestanas.map(([k, n, I]) => (
            <button
              key={k} role="tab" aria-selected={pest === k}
              className={`-mb-px flex min-h-9 items-center gap-2 border-b-2 px-1.5 pb-3.5 pt-2.5 text-[15px] font-semibold ${pest === k ? "border-primario text-texto" : "border-transparent text-texto-3 hover:text-texto"}`}
              onClick={() => { setPest(k); setVer(null); }}
            >
              <I className={`h-[17px] w-[17px] ${pest === k ? "text-primario" : ""}`} />{n}
              {k === "grab" && <span className="font-medium text-texto-3">{dailys.length}</span>}
            </button>
          ))}
        </div>
        <span className="ml-auto pb-2.5">
          {cal
            ? <button className="btn-primario !px-3 !py-1.5 !text-[13px]" onClick={() => setExtra({})}><Plus className="h-4 w-4" />Nueva llamada</button>
            : <button className="btn-primario !px-3 !py-1.5 !text-[13px]" onClick={() => setSubir({})}><Upload className="h-4 w-4" />Subir daily</button>}
        </span>
      </div>
      {cal
        ? <CalendarioDailys cfg={cfg} guardar={guardar} dailys={dailys} alSubir={(f) => setSubir({ f })} alVer={(id) => { setPest("grab"); setVer(id); }} alExtra={setExtra} />
        : <Grabaciones dailys={dailys} cambiar={cambiar} ver={ver} alSubir={() => setSubir({})} />}
      {subir && <SubirDaily fecha={subir.f} crear={crear} cerrar={() => setSubir(null)} alGuardar={() => setPest("grab")} />}
      {extra && <VentanaExtra id={extra.id} f={extra.f} cfg={cfg} guardar={guardar} cerrar={() => setExtra(null)} />}
    </div>
  );
}
