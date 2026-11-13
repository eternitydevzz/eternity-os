"use client";
// Sistemas y accesos (maqueta 2829-2834): tarjeta con logo, quién tiene acceso y «Abrir».
import { useState } from "react";
import { ArrowUpRight, Pencil, Plus } from "lucide-react";
import { Pila } from "@/components/avatar";
import { CarpetasRecurso, FONDO_COLOR, botonMini } from "@/components/recursos/carpetas";
import { FormSistema } from "@/components/recursos/formularios";
import { Cabecera } from "@/components/ui";
import { useColeccion } from "@/lib/datos/coleccion";
import { cuenta, urlSegura } from "@/lib/formato";
import type { Color, Elemento, Sistema } from "@/lib/tipos";

export function Sistemas() {
  const col = useColeccion<Sistema>("sistema");
  const [form, setForm] = useState<Elemento<Sistema> | "nuevo" | null>(null);
  const xs = [...col.items].sort((a, b) => a.datos.n.localeCompare(b.datos.n, "es"));
  return (
    <>
      <Cabecera titulo="Sistemas" subtitulo={`${cuenta(xs.length, "herramienta", "herramientas")} que usamos`} />
      <CarpetasRecurso pestana="sistemas" items={xs} clave={(x) => x.id} nombre="sistemas" vacio={col.cargando ? "Cargando…" : "Sin datos. Añade el primer sistema."}
        acciones={<button className="btn-primario" onClick={() => setForm("nuevo")}><Plus className="h-4 w-4" />Añadir sistema</button>}
        pintar={(lista, h) => (
          <div className="grid grid-cols-2 gap-2.5 sm:gap-4 min-[1181px]:grid-cols-4">
            {lista.map((x) => {
              const s = x.datos;
              return (
                <div key={x.id} className="tarjeta flex min-w-0 flex-col gap-3 p-[18px]" {...h.arrastrable(x.id, s.n)}>
                  <div className="flex items-center gap-3">
                    <span className={`grid h-[46px] w-[46px] shrink-0 place-items-center rounded-[14px] text-[17px] font-extrabold text-white ${FONDO_COLOR[s.c as Color] ?? FONDO_COLOR.primario}`}>{s.n[0]}</span>
                    <div className="min-w-0 flex-1"><b className="block truncate">{s.n}</b><div className="text-xs text-texto-3">{s.d}</div></div>
                    <button type="button" className={botonMini} aria-label={`Editar ${s.n}`} title="Editar" onClick={() => setForm(x)}><Pencil /></button>
                    {h.mover(x.id, s.n)}
                  </div>
                  <div className="flex items-center"><span className="text-xs text-texto-3">Acceso</span>
                    <span className="ml-auto">{s.q.length ? <Pila claves={s.q} /> : <span className="text-xs text-texto-3">Nadie</span>}</span>
                  </div>
                  {urlSegura(s.url) ? (
                    <a className="btn-secundario" href={s.url} target="_blank" rel="noopener noreferrer"><ArrowUpRight className="h-4 w-4" />Abrir {s.n}</a>
                  ) : (
                    <button className="btn-secundario" disabled title="Añade el enlace con el lápiz"><ArrowUpRight className="h-4 w-4" />Abrir {s.n}</button>
                  )}
                </div>
              );
            })}
          </div>
        )} />
      {form && <FormSistema inicial={form === "nuevo" ? undefined : form} col={col} onCerrar={() => setForm(null)} />}
    </>
  );
}
