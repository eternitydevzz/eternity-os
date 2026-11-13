"use client";

import { useState, type DragEvent } from "react";
import { Folder, FolderPlus, Palette, Pencil, Trash2 } from "lucide-react";
import { toast } from "@/components/toasts";
import { useColeccion } from "@/lib/datos/coleccion";
import type { Carpeta, Color, Departamento, Documento, Elemento } from "@/lib/tipos";
import { cuenta } from "@/lib/formato";

// Carpetas de documentos (un nivel) de cada departamento (maqueta 2350, 2367-2373, 2398-2414)
export const COLORES_C: Color[] = ["primario", "oro", "morado", "ok", "aviso"];
export const FONDO: Record<Color, string> = { primario: "bg-primario", oro: "bg-oro", morado: "bg-morado", ok: "bg-ok", aviso: "bg-aviso", mal: "bg-mal" };
export const TEXTO: Record<Color, string> = { primario: "text-primario", oro: "text-oro", morado: "text-morado", ok: "text-ok", aviso: "text-aviso", mal: "text-mal" };
const miniBtn = "grid h-[30px] w-[30px] shrink-0 place-items-center rounded-[9px] text-texto-3 hover:bg-panel-2 hover:text-texto";

// Lo que se arrastra es un documento: «doc:<id>»
export const leerArrastre = (e: DragEvent) => {
  const v = e.dataTransfer.getData("text/plain");
  return v.startsWith("doc:") ? v.slice(4) : null;
};
export const esDoc = (e: DragEvent) => e.dataTransfer.types.includes("text/plain");

export function useCarpetas(d: Departamento) {
  const col = useColeccion<Carpeta>("carpeta");
  const mias = col.items.filter((c) => c.datos.d === d).sort((a, b) => a.datos.n.localeCompare(b.datos.n, "es"));
  return { ...col, mias };
}

// «Nueva carpeta» está en la barra de arriba y en la rejilla: crea «Carpeta nueva» y la deja para escribir su nombre
export async function nuevaCarpeta(d: Departamento, total: number, crear: (c: Carpeta) => Promise<Elemento<Carpeta>>, alCrear: (id: string) => void) {
  try {
    const c = await crear({ n: "Carpeta nueva", color: COLORES_C[total % COLORES_C.length], d });
    alCrear(c.id);
  } catch { toast("No se pudo crear la carpeta.", { tipo: "error" }); }
}

export function RejillaCarpetas({ d, docs, alAbrir, alSoltar, renombrando, setRenombrando }: {
  d: Departamento;
  docs: Elemento<Documento>[];
  alAbrir: (id: string) => void;
  alSoltar: (docId: string, carpeta: string) => void;
  renombrando: string | null;
  setRenombrando: (id: string | null) => void;
}) {
  const { mias, items, crear, cambiar, borrar } = useCarpetas(d);
  const docsCol = useColeccion<Documento>("documento");
  const [sobre, setSobre] = useState<string | null>(null);
  const nueva = () => nuevaCarpeta(d, items.length, crear, setRenombrando);

  const renombrar = (id: string, v: string) => {
    if (renombrando !== id) return;
    setRenombrando(null);
    if (v.trim()) void cambiar(id, { n: v.trim() }).catch(() => toast("No se pudo cambiar el nombre.", { tipo: "error" }));
  };
  const color = (c: Elemento<Carpeta>) =>
    void cambiar(c.id, { color: COLORES_C[(COLORES_C.indexOf(c.datos.color) + 1) % COLORES_C.length] }).catch(() => toast("No se pudo cambiar el color.", { tipo: "error" }));
  const quitar = async (c: Elemento<Carpeta>) => {
    const dentro = docs.filter((x) => x.datos.c === c.id);
    try {
      await Promise.all(dentro.map((x) => docsCol.cambiar(x.id, { c: "" })));
      await borrar(c.id);
      toast(`Carpeta «${c.datos.n}» borrada · sus ${dentro.length} documentos quedan sueltos`, {
        deshacer: () => void crear(c.datos)
          .then((otra) => Promise.all(dentro.map((x) => docsCol.cambiar(x.id, { c: otra.id }))))
          .catch(() => toast("No se pudo deshacer.", { tipo: "error" })),
      });
    } catch { toast("No se pudo borrar la carpeta.", { tipo: "error" }); }
  };

  return (
    <>
      <div className="titulo-seccion mb-3 mt-1">Carpetas</div>
      <div className="mb-[22px] grid grid-cols-4 gap-4 max-[1180px]:grid-cols-2 max-[820px]:gap-2.5">
        {mias.map((c) => {
          const n = docs.filter((x) => x.datos.c === c.id).length;
          return (
            <div
              key={c.id}
              role="button"
              tabIndex={0}
              onClick={() => alAbrir(c.id)}
              onKeyDown={(e) => { if (e.key === "Enter" && e.target === e.currentTarget) alAbrir(c.id); }}
              onDragOver={(e) => { if (!esDoc(e)) return; e.preventDefault(); setSobre(c.id); }}
              onDragLeave={() => setSobre((s) => (s === c.id ? null : s))}
              onDrop={(e) => { e.preventDefault(); setSobre(null); const id = leerArrastre(e); if (id) alSoltar(id, c.id); }}
              aria-label={`Abrir la carpeta ${c.datos.n}, ${cuenta(n, "documento", "documentos")}`}
              className={`tarjeta group relative flex min-w-0 cursor-pointer flex-col gap-2.5 p-4 text-left transition-all duration-200 hover:-translate-y-[3px] ${sobre === c.id ? "!border-primario shadow-[inset_0_0_0_2px_var(--primario)]" : ""}`}
            >
              <span className={`grid h-11 w-11 place-items-center rounded-[13px] text-white ${FONDO[c.datos.color] ?? FONDO.primario}`}><Folder className="h-5 w-5" /></span>
              {renombrando === c.id ? (
                <input
                  autoFocus
                  onFocus={(e) => e.currentTarget.select()}
                  className="campo !px-2.5 !py-[7px]"
                  defaultValue={c.datos.n}
                  aria-label="Nombre de la carpeta"
                  onClick={(e) => e.stopPropagation()}
                  onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Enter") renombrar(c.id, e.currentTarget.value); if (e.key === "Escape") renombrar(c.id, ""); }}
                  onBlur={(e) => renombrar(c.id, e.currentTarget.value)}
                />
              ) : (
                <div><b>{c.datos.n}</b><div className="text-[13px] text-texto-3">{n} documento{n === 1 ? "" : "s"}</div></div>
              )}
              <div className="absolute right-2.5 top-2.5 flex gap-0.5 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100">
                <button className={miniBtn} aria-label={`Cambiar el color de ${c.datos.n}`} title="Cambiar color" onClick={(e) => { e.stopPropagation(); color(c); }}><Palette className="h-[15px] w-[15px]" /></button>
                <button className={miniBtn} aria-label={`Cambiar el nombre de ${c.datos.n}`} title="Cambiar nombre" onClick={(e) => { e.stopPropagation(); setRenombrando(c.id); }}><Pencil className="h-[15px] w-[15px]" /></button>
                <button className={miniBtn} aria-label={`Borrar la carpeta ${c.datos.n}`} title="Borrar carpeta" onClick={(e) => { e.stopPropagation(); void quitar(c); }}><Trash2 className="h-[15px] w-[15px]" /></button>
              </div>
            </div>
          );
        })}
        <button
          className="flex min-h-[122px] flex-col items-center justify-center gap-2.5 rounded-[22px] border border-dashed border-borde p-4 font-semibold text-texto-3 transition-all hover:border-primario hover:text-primario"
          onClick={() => void nueva()}
        >
          <FolderPlus className="h-5 w-5" />Nueva carpeta
        </button>
      </div>
      <div className="titulo-seccion mb-3">Sin carpeta</div>
    </>
  );
}
