"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Icono } from "@/components/icono";
import { TarjetaTarea } from "@/components/tarjeta-tarea";
import { toast } from "@/components/toasts";
import { Vacio } from "@/components/vacio";
import { nuevaTarea } from "@/components/tareas/nueva";
import { DEPARTAMENTOS, ESTADOS } from "@/lib/constantes";
import { usePerfiles } from "@/lib/datos/perfiles";
import { useTareas } from "@/lib/datos/tareas";
import { notificar } from "@/lib/notificar";
import { ponerEnPantalla, quitarDePantalla } from "@/lib/datos/almacen";
import { navegador } from "@/lib/supabase/navegador";
import type { Estado, Tarea } from "@/lib/tipos";

const COLUMNAS: [Estado, string][] = [["pendiente", "circle-dashed"], ["curso", "loader"], ["hecho", "circle-check"]];

// Orden dentro de una columna: primero el orden a mano (Cristian, 14 nov); las que no lo tienen van al final,
// como en la maqueta (1356): sin bloqueo antes, prioridad alta antes, fecha más cercana antes;
// a igualdad, por código (M2 antes que M10) para que no baile al cambiar una tarea
const porOrden = (a: Tarea, b: Tarea) => (a.orden ?? Number.MAX_VALUE) - (b.orden ?? Number.MAX_VALUE);
const ordenColumna = (a: Tarea, b: Tarea) =>
  porOrden(a, b) || Number(!!a.bloqueo) - Number(!!b.bloqueo) || a.prioridad - b.prioridad || (a.fecha ?? "9999").localeCompare(b.fecha ?? "9999")
  || a.id.localeCompare(b.id, "es", { numeric: true });

// Orden de «Mi día»: sin bloqueo antes, en curso antes, prioridad alta antes
export const ordenFoco = (a: Tarea, b: Tarea) =>
  Number(!!a.bloqueo) - Number(!!b.bloqueo) || Number(a.estado !== "curso") - Number(b.estado !== "curso") || a.prioridad - b.prioridad;

export function columnas(tareas: Tarea[]): Record<Estado, Tarea[]> {
  const c: Record<Estado, Tarea[]> = { pendiente: [], curso: [], hecho: [] };
  for (const t of tareas) c[t.estado]?.push(t);
  for (const e of Object.keys(c) as Estado[]) c[e].sort(ordenColumna);
  return c;
}

// Pone la tarjeta `t` en la posición `hasta` de la columna y numera toda la columna 1..n
export function colocar(columna: Tarea[], t: Tarea, hasta: number): { id: string; orden: number }[] {
  const resto = columna.filter((x) => x.id !== t.id);
  resto.splice(Math.max(0, Math.min(hasta, resto.length)), 0, t);
  return resto.map((x, i) => ({ id: x.id, orden: i + 1 }));
}

// Mover una tarea de columna (maqueta 1333-1346): guarda solo el estado, lo apunta en la actividad,
// avisa a los responsables y deja deshacer
export function useMover() {
  const { cambiarTarea } = useTareas();
  const { yo } = usePerfiles();
  return async (t: Tarea, estado: Estado) => {
    const antes = t.estado;
    if (antes === estado) return;
    try {
      await cambiarTarea(t.id, { estado });
    } catch {
      toast("No se pudo mover la tarea. Revisa la conexión.", { tipo: "error" });
      return;
    }
    // Ojo: una consulta de Supabase no sale hasta que se espera (then/await); con «void» a secas no se ejecuta
    navegador().from("tarea_actividad").insert({ tarea_id: t.id, autor: yo.clave, tipo: "registro", texto: `movió a «${ESTADOS[estado]}»` })
      .then(({ error }) => { if (error) console.error("[tablero] no se pudo apuntar la actividad:", error.message); });
    void notificar(t.responsables, {
      icono: "user-check", tono: "ok",
      titulo: `${yo.nombre} ha movido «${t.titulo}» a ${ESTADOS[estado]}`,
      detalle: `${t.id} · ${DEPARTAMENTOS[t.departamento].nombre}`,
      enlace: `/departamento/${t.departamento}`,
    }).catch(() => {});
    toast(`${t.id} movida a «${ESTADOS[estado]}»`, {
      deshacer: () => void cambiarTarea(t.id, { estado: antes }).catch(() => toast("No se pudo deshacer.", { tipo: "error" })),
    });
  };
}

// Borrado rápido (×): desaparece al momento y se borra de verdad a los 5 s si no se pulsa «Deshacer»
function useBorrarRapido() {
  const { borrarTarea } = useTareas();
  return (t: Tarea) => {
    quitarDePantalla("tareas", t.id);
    let borrada = false;
    const temporizador = setTimeout(() => {
      borrada = true;
      borrarTarea(t.id).catch(() => { borrada = false; ponerEnPantalla("tareas", t); toast("No se pudo borrar la tarea.", { tipo: "error" }); });
    }, 5500);
    toast(`${t.id} borrada`, {
      deshacer: () => {
        clearTimeout(temporizador);
        ponerEnPantalla("tareas", t);
        // Con Ctrl+Z más tarde, la tarea ya se borró de la base: se vuelve a crear con los mismos datos (los comentarios no vuelven)
        if (borrada) void navegador().from("tareas").insert(t).then(({ error }) => { if (error) toast("No se pudo recuperar la tarea.", { tipo: "error" }); });
      },
    });
  };
}

export function Tablero({ tareas, alAbrir }: { tareas: Tarea[]; alAbrir?: (id: string) => void }) {
  const mover = useMover();
  const borrar = useBorrarRapido();
  const { cambiarTarea } = useTareas();
  // Soltar sobre una tarjeta: la arrastrada queda en ese sitio (y cambia de estado si viene de otra columna)
  const soltarEn = (ev: React.DragEvent, e: Estado, hasta: number) => {
    ev.preventDefault();
    ev.stopPropagation();
    setSobre(null);
    const t = tareas.find((x) => x.id === ev.dataTransfer.getData("text/plain"));
    if (!t) return;
    if (t.estado !== e) void mover(t, e);
    const cambios = colocar(cols[e], t, hasta).filter((p) => tareas.find((x) => x.id === p.id)?.orden !== p.orden);
    Promise.all(cambios.map((p) => cambiarTarea(p.id, { orden: p.orden })))
      .catch(() => toast("No se pudo guardar el orden. Revisa la conexión.", { tipo: "error" }));
  };
  const [sobre, setSobre] = useState<Estado | null>(null);
  const cols = columnas(tareas);
  return (
    <div className="grid grid-cols-1 items-start gap-4 min-[821px]:grid-cols-3">
      {COLUMNAS.map(([e, icono]) => (
        <div
          key={e}
          aria-label={ESTADOS[e]}
          onDragOver={(ev) => { ev.preventDefault(); setSobre(e); }}
          onDragLeave={() => setSobre((s) => (s === e ? null : s))}
          onDrop={(ev) => {
            ev.preventDefault();
            setSobre(null);
            const t = tareas.find((x) => x.id === ev.dataTransfer.getData("text/plain"));
            if (t) void mover(t, e);
          }}
          className={`tarjeta min-h-[300px] p-3.5 ${sobre === e ? "outline-2 -outline-offset-[6px] outline-dashed outline-primario" : ""}`}
        >
          <h3 className="mx-1 mb-3.5 mt-0.5 flex items-center gap-2 text-[13px] font-semibold">
            <Icono nombre={icono} />{ESTADOS[e]}
            <span className="chip ml-auto bg-panel-2 text-texto-2 ring-1 ring-borde">{cols[e].length}</span>
          </h3>
          {cols[e].map((t, i) => (
            <div key={t.id} onDragOver={(ev) => { ev.preventDefault(); setSobre(e); }} onDrop={(ev) => soltarEn(ev, e, i)}>
              <TarjetaTarea tarea={t} alAbrir={alAbrir}
                alHecha={() => void mover(t, t.estado === "hecho" ? "pendiente" : "hecho")} alBorrar={() => borrar(t)} />
            </div>
          ))}
          {cols[e].length === 0 && (e === "pendiente"
            ? <Vacio icono="inbox" texto="No hay nada por hacer aquí" boton={<button className="btn-secundario px-3 py-[7px] text-[12.5px]" onClick={() => nuevaTarea()}><Plus className="h-4 w-4" />Nueva tarea</button>} />
            : <Vacio icono={e === "curso" ? "hand" : "party-popper"} texto={e === "curso" ? "Arrastra aquí lo que empieces" : "Arrastra aquí lo que termines"} />)}
        </div>
      ))}
    </div>
  );
}
