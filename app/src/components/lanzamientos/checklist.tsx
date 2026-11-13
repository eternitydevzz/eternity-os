"use client";

import type { FormEvent } from "react";
import { Plus } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { toast } from "@/components/toasts";
import { Vacio } from "@/components/vacio";
import { usePerfiles } from "@/lib/datos/perfiles";
import { corto } from "@/lib/formato";
import type { CheckLanzamiento, Elemento, Lanzamiento } from "@/lib/tipos";
import type { Col } from "./calendario";
import { enRango, type Fase } from "./fases";

// Pestaña Checklist: puntos agrupados por día (maqueta 2212-2214)
export function Checklist({ L, checks, fase, col }: { L: Elemento<Lanzamiento>; checks: Elemento<CheckLanzamiento>[]; fase: Fase | null; col: Col<CheckLanzamiento> }) {
  const { yo } = usePerfiles();
  const visibles = fase ? checks.filter((c) => enRango(fase, c.datos.f)) : checks;
  const dias = [...new Set(visibles.map((c) => c.datos.f))].sort();

  async function anadir(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget, datos = new FormData(form), n = String(datos.get("n")).trim();
    if (!n) return (form.elements.namedItem("n") as HTMLInputElement).focus();
    form.reset();
    try {
      await col.crear({ l: L.id, f: String(datos.get("f")) || L.datos.ini, n, q: yo.clave, hecha: false });
    } catch { toast("No se pudo guardar. Revisa la conexión.", { tipo: "error" }); }
  }

  const marcar = (c: Elemento<CheckLanzamiento>, hecha: boolean) =>
    void col.cambiar(c.id, { hecha }).catch(() => toast("No se pudo guardar. Revisa la conexión.", { tipo: "error" }));

  return (
    <>
      <form className="mb-4 flex flex-wrap gap-2" onSubmit={anadir}>
        <input className="campo min-w-[200px] flex-1" name="n" placeholder="Añadir un punto al checklist…" aria-label="Punto nuevo" />
        <input type="date" className="campo w-auto" name="f" defaultValue={L.datos.ini} aria-label="Día" />
        <button className="btn-secundario"><Plus className="h-4 w-4" />Añadir</button>
      </form>
      {dias.length ? (
        <div className="grid grid-cols-4 gap-4 max-[1180px]:grid-cols-2 max-[820px]:gap-2.5">
          {dias.map((f) => {
            const xs = visibles.filter((c) => c.datos.f === f);
            return (
              <div key={f} className="tarjeta p-4 sm:p-5">
                <div className="flex items-center">
                  <b>{corto(f)}</b>
                  <span className="ml-auto text-[12.5px] text-texto-3">{xs.filter((x) => x.datos.hecha).length}/{xs.length}</span>
                </div>
                {xs.map((x) => (
                  <label key={x.id} className="flex cursor-pointer items-center gap-2.5 border-b border-borde py-[9px]">
                    <input type="checkbox" className="h-[18px] w-[18px] shrink-0 accent-ok" checked={x.datos.hecha} onChange={(e) => marcar(x, e.target.checked)} />
                    <span className={`flex-1 ${x.datos.hecha ? "text-texto-3 line-through" : ""}`}>{x.datos.n}</span>
                    <Avatar clave={x.datos.q} tamano={22} />
                  </label>
                ))}
              </div>
            );
          })}
        </div>
      ) : <Vacio icono="list-checks" texto={fase ? "Esta fase no tiene puntos de checklist." : "Este lanzamiento aún no tiene checklist. Añade el primer punto arriba."} />}
    </>
  );
}
