"use client";
// Landings (maqueta 2767-2769 y 2817-2828): tarjetas con vista previa, carpetas y la landing en grande con sus variantes.
import { useState } from "react";
import { ExternalLink, Pencil, Plus } from "lucide-react";
import { Modal } from "@/components/modal";
import { CarpetasRecurso, botonMini } from "@/components/recursos/carpetas";
import { FormLanding } from "@/components/recursos/formularios";
import { Cabecera, Insignia, type Tono } from "@/components/ui";
import { useColeccion } from "@/lib/datos/coleccion";
import { urlSegura, cuenta } from "@/lib/formato";
import type { Elemento, Landing } from "@/lib/tipos";

const TONO: Record<string, Tono> = { Lanzamiento: "primario", Ventas: "oro", Marketing: "morado" };
// La maqueta pinta cada landing con su degradado; aquí sale de la etiqueta y con los colores de marca
const DEGRADADO: Record<string, string> = {
  Lanzamiento: "from-eternity to-primario", Ventas: "from-oro to-primario", Marketing: "from-morado to-primario",
};
const direccion = (url: string) => (urlSegura(url) ? url.replace(/^https:\/\/(www\.)?/, "").replace(/\/$/, "") : "Sin enlace");

// Vista previa (maqueta 2768-2769). Sin captura de la web: el nombre, la dirección y el botón sobre el degradado.
function Mini({ l, titulo, grande }: { l: Landing; titulo?: string; grande?: boolean }) {
  return (
    <div className={`relative flex flex-col justify-center overflow-hidden bg-linear-135 text-white ${DEGRADADO[l.tag] ?? "from-aviso to-primario"} ${grande ? "h-[420px] rounded-2xl p-12" : "h-[170px] p-[18px]"}`}>
      <div className="absolute inset-x-0 top-0 flex h-[22px] items-center gap-1 bg-black/25 px-[9px]" aria-hidden="true">
        {[0, 1, 2].map((i) => <i key={i} className="h-1.5 w-1.5 rounded-full bg-white/50" />)}
      </div>
      <div className="absolute -bottom-[30px] -right-[30px] h-[140px] w-[140px] rounded-full bg-white/15" aria-hidden="true" />
      <div className={`max-w-[80%] font-bold leading-[1.15] tracking-[-0.02em] ${grande ? "text-[40px]" : "text-[17px]"}`}>{titulo ?? l.n}</div>
      <div className={`mt-1.5 max-w-[75%] truncate opacity-85 ${grande ? "text-base" : "text-[11px]"}`}>{direccion(l.url)}</div>
      <div className={`mt-3 self-start rounded-lg bg-white font-bold text-primario ${grande ? "px-[22px] py-3 text-sm" : "px-3 py-1.5 text-[10.5px]"}`}>Ver landing</div>
    </div>
  );
}

function LandingGrande({ l, onCerrar }: { l: Landing; onCerrar: () => void }) {
  const [v, setV] = useState(0);
  return (
    <Modal titulo={l.n} onCerrar={onCerrar} ancho="max-w-4xl">
      <div className="-mt-3 font-mono text-xs text-texto-3">{direccion(l.url)}</div>
      <div className="my-4 flex flex-wrap items-center gap-2">
        {l.variantes.length > 0 && (
          <>
            <span className="titulo-seccion">Variantes</span>
            <div className="grupo-pastillas">
              {l.variantes.map((x, j) => (
                <label key={x + j} className="pastilla"><input type="radio" name="variante" checked={j === v} onChange={() => setV(j)} />{x}</label>
              ))}
            </div>
          </>
        )}
        {urlSegura(l.url) ? (
          <a className="btn-primario ml-auto" href={l.url} target="_blank" rel="noopener noreferrer"><ExternalLink className="h-4 w-4" />Abrir landing</a>
        ) : (
          <button className="btn-primario ml-auto" disabled title="Añade el enlace con el lápiz"><ExternalLink className="h-4 w-4" />Abrir landing</button>
        )}
      </div>
      <Mini l={l} grande titulo={l.variantes.length > 1 && v ? `${l.n} · ${l.variantes[v]}` : l.n} />
    </Modal>
  );
}

export function Landings() {
  const col = useColeccion<Landing>("landing");
  const [abierta, setAbierta] = useState<Landing | null>(null);
  const [form, setForm] = useState<Elemento<Landing> | "nueva" | null>(null);
  const xs = [...col.items].sort((a, b) => a.datos.n.localeCompare(b.datos.n, "es"));
  return (
    <>
      <Cabecera titulo="Recursos" subtitulo={`${cuenta(xs.length, "landing", "landings")} · toca una para verla en grande`} />
      <CarpetasRecurso pestana="landings" items={xs} clave={(x) => x.id} nombre="landings" vacio={col.cargando ? "Cargando…" : "Sin datos. Añade la primera landing."}
        acciones={<button className="btn-primario" onClick={() => setForm("nueva")}><Plus className="h-4 w-4" />Añadir landing</button>}
        pintar={(lista, h) => (
          <div className="grid grid-cols-2 gap-2.5 sm:gap-4 min-[1181px]:grid-cols-4">
            {lista.map(({ id, datos: l }) => (
              <div key={id} role="button" tabIndex={0} aria-label={`Ver ${l.n} en grande`} {...h.arrastrable(id, l.n)}
                className="tarjeta cursor-pointer overflow-hidden transition-all duration-200 hover:-translate-y-1"
                onClick={() => setAbierta(l)} onKeyDown={(e) => { if (e.key === "Enter" && e.target === e.currentTarget) setAbierta(l); }}>
                <Mini l={l} />
                <div className="px-4 py-3.5">
                  <div className="flex items-center gap-1.5">
                    <b className="min-w-0 flex-1 truncate">{l.n}</b>
                    <button type="button" className={botonMini} aria-label={`Editar ${l.n}`} title="Editar"
                      onClick={(e) => { e.stopPropagation(); setForm(col.items.find((x) => x.id === id) ?? null); }}><Pencil /></button>
                    {h.mover(id, l.n)}
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <Insignia tono={TONO[l.tag] ?? "aviso"}>{l.tag}</Insignia>
                    {l.variantes.length > 0 && <span className="ml-auto text-xs text-texto-3">{l.variantes.length} variante{l.variantes.length > 1 ? "s" : ""}</span>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )} />
      {abierta && <LandingGrande l={abierta} onCerrar={() => setAbierta(null)} />}
      {form && <FormLanding inicial={form === "nueva" ? undefined : form} col={col} onCerrar={() => setForm(null)} />}
    </>
  );
}
