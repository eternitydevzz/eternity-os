"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2, TriangleAlert } from "lucide-react";
import { Pila } from "@/components/avatar";
import { Modal } from "@/components/modal";
import { toast } from "@/components/toasts";
import { DEPARTAMENTOS } from "@/lib/constantes";
import { useColeccion } from "@/lib/datos/coleccion";
import { useTareas } from "@/lib/datos/tareas";
import { normalizar } from "@/lib/formato";
import { moverEn } from "@/lib/orden";
import type { Departamento, Subareas as DatosSubareas, Tarea } from "@/lib/tipos";

// Subáreas editables del departamento (maqueta 1787-1823, 1841-1844): elegir, crear, renombrar y borrar.
// Las tareas guardan el nombre de su subárea: al renombrar se cambia también en sus tareas.
const nombreSub = (v: string) => v.replace(/['"<>&\\]/g, "").trim().slice(0, 30);

export const claseSub = (on: boolean) =>
  `flex min-h-8 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] font-semibold transition-all ${on ? "border-borde-fuerte bg-panel-2 text-texto" : "border-transparent text-texto-3 hover:text-texto"}`;
const miniBtn = "grid h-[30px] w-[30px] shrink-0 place-items-center rounded-[9px] text-texto-3 hover:bg-panel-2 hover:text-texto";
const campoSub = "campo !w-[190px] !px-3 !py-[7px] !text-[13px]";

// Nombres de las subáreas del departamento (en el orden guardado)
export function useSubareas(d: Departamento) {
  const col = useColeccion<DatosSubareas>("subareas");
  const fila = col.items.find((x) => x.datos.d === d);
  return { ...col, fila, nombres: fila?.datos.nombres ?? [] };
}

export function Subareas({ d, todas, sub, alElegir }: { d: Departamento; todas: Tarea[]; sub: string; alElegir: (s: string) => void }) {
  const { fila, nombres, cambiar } = useSubareas(d);
  const { cambiarTarea, borrarTarea } = useTareas();
  const [nueva, setNueva] = useState(false);
  const [editando, setEditando] = useState<string | null>(null);
  const [borrando, setBorrando] = useState<string | null>(null);
  const [arrastrada, setArrastrada] = useState<number | null>(null);
  // Ordenar arrastrando: el orden se guarda para los 3 (Cristian, 14 nov)
  const soltar = (hasta: number) => {
    if (arrastrada === null || arrastrada === hasta) return setArrastrada(null);
    const xs = moverEn(nombres, arrastrada, hasta);
    setArrastrada(null);
    guardarNombres(xs).catch(() => toast("No se pudo cambiar el orden.", { tipo: "error" }));
  };

  const guardarNombres = async (xs: string[]) => {
    if (!fila) return toast("No se encuentran las subáreas de este departamento.", { tipo: "error" });
    await cambiar(fila.id, { nombres: xs });
  };

  const crear = async (v: string) => {
    setNueva(false);
    const n = nombreSub(v);
    if (!n) return;
    const ya = nombres.find((x) => normalizar(x) === normalizar(n));
    if (ya) { alElegir(ya); return toast(`La subárea «${ya}» ya existe`); }
    try {
      await guardarNombres([...nombres, n]);
      alElegir(n);
      toast(`Subárea «${n}» creada en ${DEPARTAMENTOS[d].nombre}`, {
        deshacer: () => {
          if (todas.some((t) => t.subarea === n)) return toast("Ya tiene tareas: no se puede deshacer");
          alElegir("todas");
          void guardarNombres(nombres).catch(() => toast("No se pudo deshacer.", { tipo: "error" }));
        },
      });
    } catch { toast("No se pudo crear la subárea.", { tipo: "error" }); }
  };

  const renombrar = async (vieja: string, v: string) => {
    if (editando !== vieja) return;
    setEditando(null);
    const n = nombreSub(v);
    if (!n || n === vieja) return;
    if (nombres.some((x) => x !== vieja && normalizar(x) === normalizar(n))) return toast(`Ya hay una subárea «${n}»`);
    const ids = todas.filter((t) => t.subarea === vieja).map((t) => t.id);
    const pasar = async (a: string, lista: string[]) => {
      await guardarNombres(lista);
      // cada tarea manda solo su subárea: no pisa lo que otro esté cambiando en esa tarea
      await Promise.all(ids.map((id) => cambiarTarea(id, { subarea: a })));
      alElegir(a);
    };
    try {
      await pasar(n, nombres.map((x) => (x === vieja ? n : x)));
      toast(`«${vieja}» ahora se llama «${n}»`, { deshacer: () => void pasar(vieja, nombres).catch(() => toast("No se pudo deshacer.", { tipo: "error" })) });
    } catch { toast("No se pudo cambiar el nombre.", { tipo: "error" }); }
  };

  const pedirBorrar = (s: string) => {
    if (nombres.length === 1) return toast("Tiene que quedar al menos una subárea");
    setBorrando(s);
  };
  const suyas = borrando ? todas.filter((t) => t.subarea === borrando) : [];
  const borrar = async () => {
    const s = borrando!;
    setBorrando(null);
    try {
      await Promise.all(suyas.map((t) => borrarTarea(t.id)));
      await guardarNombres(nombres.filter((x) => x !== s));
      alElegir("todas");
      toast(`Subárea «${s}» borrada${suyas.length ? ` con ${suyas.length} tarea${suyas.length === 1 ? "" : "s"}` : ""}`);
    } catch { toast("No se pudo borrar la subárea.", { tipo: "error" }); }
  };

  return (
    <div className="flex flex-wrap items-center gap-1.5 pt-5">
      <span className="titulo-seccion mr-2.5 !text-[10.5px]">Subáreas</span>
      {["todas", ...nombres].map((s) =>
        editando === s ? (
          <input
            key={s}
            autoFocus
            onFocus={(e) => e.currentTarget.select()}
            className={campoSub}
            maxLength={30}
            defaultValue={s}
            aria-label={`Nombre nuevo de la subárea ${s}`}
            autoComplete="off"
            onKeyDown={(e) => { if (e.key === "Enter") void renombrar(s, e.currentTarget.value); if (e.key === "Escape") void renombrar(s, ""); }}
            onBlur={(e) => void renombrar(s, e.currentTarget.value)}
          />
        ) : (
          <button key={s} className={`${claseSub(sub === s)} ${s !== "todas" ? "cursor-grab" : ""} ${arrastrada !== null && nombres[arrastrada] === s ? "opacity-40" : ""}`} aria-pressed={sub === s} onClick={() => alElegir(s)}
            draggable={s !== "todas"} title={s !== "todas" ? "Arrastra para cambiar el orden" : undefined}
            onDragStart={(e) => { e.dataTransfer.effectAllowed = "move"; setArrastrada(nombres.indexOf(s)); }}
            onDragOver={(e) => { if (arrastrada !== null && s !== "todas") e.preventDefault(); }}
            onDrop={(e) => { e.preventDefault(); soltar(nombres.indexOf(s)); }}
            onDragEnd={() => setArrastrada(null)}>
            {s === "todas" ? "Todas" : s}
            <span className={`text-[11px] ${sub === s ? "text-primario" : "text-texto-3"}`}>{s === "todas" ? todas.length : todas.filter((t) => t.subarea === s).length}</span>
          </button>
        ),
      )}
      {nueva ? (
        <input
          autoFocus
          className={campoSub}
          maxLength={30}
          placeholder="Nombre y Enter"
          aria-label="Nombre de la subárea nueva"
          autoComplete="off"
          onKeyDown={(e) => { if (e.key === "Enter") void crear(e.currentTarget.value); if (e.key === "Escape") void crear(""); }}
          onBlur={(e) => void crear(e.currentTarget.value)}
        />
      ) : (
        <button className={`${claseSub(false)} !border-dashed !border-borde`} onClick={() => setNueva(true)}><Plus className="h-3.5 w-3.5" />Añadir subárea</button>
      )}
      {sub !== "todas" && nombres.includes(sub) && !editando && (
        <span className="ml-auto flex">
          <button className={miniBtn} aria-label={`Cambiar el nombre de la subárea ${sub}`} title={`Cambiar el nombre de «${sub}»`} onClick={() => setEditando(sub)}><Pencil className="h-[15px] w-[15px]" /></button>
          <button className={miniBtn} aria-label={`Borrar la subárea ${sub}`} title={`Borrar «${sub}»`} onClick={() => pedirBorrar(sub)}><Trash2 className="h-[15px] w-[15px]" /></button>
        </span>
      )}
      {borrando && (
        <Modal titulo={`¿Borrar la subárea «${borrando}»?`} onCerrar={() => setBorrando(null)}>
          <div className="flex items-start gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[11px] bg-mal-suave text-mal"><TriangleAlert className="h-4 w-4" /></span>
            <p className="leading-normal">
              {suyas.length ? <>Se borrarán también <b>sus {suyas.length} tarea{suyas.length === 1 ? "" : "s"}</b>:</> : "No tiene tareas dentro, así que no se pierde nada."}
            </p>
          </div>
          {suyas.length > 0 && (
            <div className="mt-2.5 max-h-[220px] overflow-auto rounded-[14px] border border-borde px-3.5 py-1">
              {suyas.map((t) => (
                <div key={t.id} className="flex items-center gap-2 border-b border-borde py-2 text-[13px] last:border-0">
                  <span className="text-texto-3">{t.id}</span><span className="flex-1">{t.titulo}</span><Pila claves={t.responsables} />
                </div>
              ))}
            </div>
          )}
          {suyas.length > 0 && <p className="mt-2.5 text-[13px] text-texto-3">Esto no se puede deshacer.</p>}
          <div className="mt-5 flex justify-end gap-2">
            <button className="btn-secundario" onClick={() => setBorrando(null)}>Cancelar</button>
            <button className="btn-peligro" onClick={() => void borrar()}>
              <Trash2 className="h-4 w-4" />Borrar{suyas.length ? ` subárea y ${suyas.length} tarea${suyas.length === 1 ? "" : "s"}` : ""}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
