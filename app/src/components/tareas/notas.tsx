"use client";
// «Lo más importante de hoy» y «Mis notas» (maqueta 1621-1633, 1655-1666). Solo las ve su dueño (`mio: true`).
import { useState } from "react";
import { CheckSquare, Palette, Pin, StickyNote, Trash2 } from "lucide-react";
import { toast } from "@/components/toasts";
import { Vacio } from "@/components/vacio";
import { nuevaTarea } from "@/components/tareas/nueva";
import { useColeccion } from "@/lib/datos/coleccion";
import { isoDe } from "@/lib/formato";
import type { Color, Foco, NotaPersonal } from "@/lib/tipos";

const COLORES_N: Color[] = ["oro", "morado", "ok", "primario", "aviso"];
// No hay token «morado-suave»: el morado usa el fondo granate suave (manual de marca, apartado 7)
const FONDO: Record<Color, string> = {
  oro: "bg-oro-suave", morado: "bg-primario-suave", ok: "bg-ok-suave", primario: "bg-primario-suave", aviso: "bg-aviso-suave", mal: "bg-mal-suave",
};
const claseMini = "grid h-[30px] w-[30px] shrink-0 place-items-center rounded-[9px] text-texto-3 hover:bg-panel-2 hover:text-texto [&>svg]:h-[15px] [&>svg]:w-[15px]";
const fallo = () => toast("No se pudo guardar. Revisa la conexión.", { tipo: "error" });

// Un solo elemento `foco` por persona: se guarda el día y el texto; si es de otro día, sale vacío
export function FocoDia() {
  const { items, cargando, crear, cambiar } = useColeccion<Foco>("foco", { mio: true });
  const hoy = isoDe(new Date());
  const x = items[0];
  const guardado = x?.datos.f === hoy ? x.datos.t : "";
  const [texto, setTexto] = useState<string | null>(null); // null = aún no lo ha tocado: se ve lo guardado
  const guardar = () => {
    const t = (texto ?? guardado).trim();
    if (texto === null || t === guardado) return;
    (x ? cambiar(x.id, { f: hoy, t }) : crear({ f: hoy, t })).catch(fallo);
  };
  return (
    <div className="tarjeta p-4 sm:p-5">
      <label className="titulo-seccion" htmlFor="foco-dia">Lo más importante de hoy</label>
      <input id="foco-dia" autoComplete="off" disabled={cargando} placeholder="Escribe aquí tu prioridad del día…"
        value={texto ?? guardado} onChange={(e) => setTexto(e.target.value)} onBlur={guardar} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
        className="w-full border-0 border-b border-dashed border-borde-fuerte bg-transparent py-1.5 text-[17px] font-semibold tracking-[-0.01em] outline-none focus:border-primario" />
    </div>
  );
}

export function Notas() {
  const { items, crear, cambiar, borrar } = useColeccion<NotaPersonal>("nota_personal", { mio: true });
  const [nueva, setNueva] = useState("");
  // Fijadas arriba; después, la última tocada primero
  const notas = [...items].sort((a, b) => Number(!!b.datos.fija) - Number(!!a.datos.fija) || b.actualizado_en.localeCompare(a.actualizado_en));

  const anadir = () => {
    const t = nueva.trim();
    if (!t) return;
    setNueva("");
    crear({ t, color: COLORES_N[items.length % COLORES_N.length] }).catch(fallo);
  };
  const quitar = (id: string, datos: NotaPersonal) =>
    borrar(id).then(() => toast("Nota quitada", { deshacer: () => void crear(datos).catch(fallo) }), fallo);

  return (
    <div className="tarjeta p-4 sm:p-5">
      <div className="flex items-center gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[11px] bg-oro-suave text-oro"><StickyNote className="h-[18px] w-[18px]" /></span>
        <div><b className="text-[17px]">Mis notas</b><div className="text-[13px] text-texto-3">Solo las ves tú · toca una para editarla</div></div>
      </div>
      <input className="campo mt-3.5" placeholder="Apunta algo y pulsa Enter…" aria-label="Nota nueva" autoComplete="off"
        value={nueva} onChange={(e) => setNueva(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") anadir(); }} />
      {notas.length ? (
        <div className="mt-3 grid grid-cols-1 gap-2.5 min-[821px]:max-[1180px]:grid-cols-2">
          {notas.map((n) => (
            <div key={n.id} className={`group flex min-h-[104px] flex-col gap-1.5 rounded-2xl border border-borde px-3.5 pb-2 pt-3.5 ${FONDO[n.datos.color] ?? FONDO.oro} ${n.datos.fija ? "shadow-[inset_0_0_0_1.5px_var(--oro)]" : ""}`}>
              <div key={n.datos.t} contentEditable suppressContentEditableWarning role="textbox" aria-multiline="true" aria-label="Texto de la nota"
                className="min-h-10 flex-1 whitespace-pre-wrap break-words rounded-md font-medium leading-[1.4] outline-none focus-visible:shadow-[0_0_0_2px_var(--primario)]"
                onBlur={(e) => { const t = e.currentTarget.innerText.trim(); if (t && t !== n.datos.t) cambiar(n.id, { t }).catch(fallo); else e.currentTarget.textContent = n.datos.t; }}>
                {n.datos.t}
              </div>
              <div className="-mx-1.5 flex opacity-0 transition-opacity duration-150 group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100">
                <button type="button" className={`${claseMini} ${n.datos.fija ? "text-oro" : ""}`} aria-pressed={!!n.datos.fija}
                  aria-label={n.datos.fija ? "Soltar" : "Fijar arriba"} title={n.datos.fija ? "Soltar" : "Fijar arriba"}
                  onClick={() => cambiar(n.id, { fija: !n.datos.fija }).catch(fallo)}><Pin /></button>
                <button type="button" className={claseMini} aria-label="Cambiar color" title="Cambiar color"
                  onClick={() => cambiar(n.id, { color: COLORES_N[(COLORES_N.indexOf(n.datos.color) + 1) % COLORES_N.length] }).catch(fallo)}><Palette /></button>
                <button type="button" className={claseMini} aria-label="Convertir en tarea" title="Convertir en tarea"
                  onClick={() => nuevaTarea({ titulo: n.datos.t }, () => void borrar(n.id).catch(fallo))}><CheckSquare /></button>
                <button type="button" className={`${claseMini} ml-auto`} aria-label="Quitar nota" title="Quitar" onClick={() => void quitar(n.id, n.datos)}><Trash2 /></button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <Vacio icono="sticky-note" texto="Aún no tienes notas. Escribe la primera arriba." />
      )}
    </div>
  );
}
