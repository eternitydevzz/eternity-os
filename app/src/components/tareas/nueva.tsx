"use client";
// Nueva tarea (maqueta 1532-1563). También la abren SOPs, dailys, chat y lanzamientos con datos ya puestos (pre).
// El código (M19, V10…) lo pone la base al crear (función crear_tarea), así dos personas a la vez no chocan.
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Calendar, ChevronDown, Plus } from "lucide-react";
import { Modal } from "@/components/modal";
import { toast } from "@/components/toasts";
import { Selector, SelectorFecha } from "@/components/tareas/campos";
import { DEPARTAMENTOS, PRIORIDADES } from "@/lib/constantes";
import { useColeccion } from "@/lib/datos/coleccion";
import { usePerfiles } from "@/lib/datos/perfiles";
import { useTareas } from "@/lib/datos/tareas";
import { corto, isoDe } from "@/lib/formato";
import { navegador } from "@/lib/supabase/navegador";
import type { ClavePersona, Departamento, Subareas, Tarea } from "@/lib/tipos";

type Peticion = { pre: Partial<Tarea>; alCrear?: (t: Tarea) => void };
let poner: ((p: Peticion | null) => void) | null = null;

// alCrear: opcional, para quien tiene que hacer algo cuando la tarea ya existe (p. ej. quitar la nota convertida)
export function nuevaTarea(pre?: Partial<Tarea>, alCrear?: (t: Tarea) => void): void {
  poner?.({ pre: pre ?? {}, alCrear });
}

// Aquí se dibuja la ventana de nueva tarea cuando alguien llama a nuevaTarea (montada una sola vez, en el layout)
export function VentanaNuevaTarea() {
  const [p, setP] = useState<Peticion | null>(null);
  useEffect(() => {
    poner = setP;
    return () => { poner = null; };
  }, []);
  return p ? <Formulario {...p} cerrar={() => setP(null)} /> : null;
}

const claseCampo = "campo flex items-center gap-2 text-left [&>svg]:h-3.5 [&>svg]:w-3.5 [&>svg]:shrink-0 [&>svg]:text-texto-3";

function Formulario({ pre, alCrear, cerrar }: Peticion & { cerrar: () => void }) {
  const ruta = usePathname();
  const { perfiles, yo } = usePerfiles();
  const { crearTarea, borrarTarea } = useTareas();
  const { items: subareas } = useColeccion<Subareas>("subareas");
  const d0 = pre.departamento ?? (/^\/departamento\/(mk|ve|de|fu)/.exec(ruta)?.[1] as Departamento | undefined) ?? "mk";
  const [titulo, setTitulo] = useState(pre.titulo ?? "");
  const [error, setError] = useState(false);
  const [d, setD] = useState<Departamento>(d0);
  const [sub, setSub] = useState(pre.subarea ?? "");
  const [quien, setQuien] = useState<ClavePersona[]>(pre.responsables ?? [yo.clave]);
  const [prio, setPrio] = useState<1 | 2 | 3>(pre.prioridad ?? 2);
  const [fecha, setFecha] = useState(() => { const f = new Date(); f.setDate(f.getDate() + 2); return pre.fecha ?? isoDe(f); });
  const [creando, setCreando] = useState(false);

  const nombres = subareas.find((s) => s.datos.d === d)?.datos.nombres ?? [];
  const subarea = nombres.includes(sub) ? sub : (nombres[0] ?? "");

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") cerrar(); };
    document.addEventListener("keydown", tecla);
    return () => document.removeEventListener("keydown", tecla);
  }, [cerrar]);

  const crear = async (e: React.FormEvent) => {
    e.preventDefault();
    const t = titulo.trim();
    if (!t) { setError(true); document.getElementById("n-t")?.focus(); return; }
    setCreando(true);
    try {
      const nueva = await crearTarea({
        titulo: t, departamento: d, subarea, responsables: quien.length ? quien : [yo.clave], prioridad: prio, fecha: fecha || null,
        estado: "pendiente", descripcion: pre.descripcion ?? "", bloqueo: "", repeticion: pre.repeticion ?? "",
        lanzamiento_id: pre.lanzamiento_id ?? null, subtareas: pre.subtareas ?? [], adjuntos: pre.adjuntos ?? [],
      });
      navegador().from("tarea_actividad").insert({ tarea_id: nueva.id, autor: yo.clave, tipo: "registro", texto: "creó la tarea" })
        .then(({ error: e2 }) => { if (e2) console.error("[nueva tarea] no se pudo apuntar la actividad:", e2.message); });
      cerrar();
      alCrear?.(nueva);
      toast(`${nueva.id} creada en ${DEPARTAMENTOS[d].nombre}`, {
        deshacer: () => void borrarTarea(nueva.id).catch(() => toast("No se pudo deshacer.", { tipo: "error" })),
      });
    } catch {
      setCreando(false);
      toast("No se pudo crear la tarea. Inténtalo de nuevo.", { tipo: "error" });
    }
  };

  return (
    <Modal titulo="Nueva tarea" onCerrar={cerrar}>
      <form onSubmit={crear} noValidate>
        <label className="etiqueta-campo" htmlFor="n-t">Título *</label>
        <input className="campo" id="n-t" autoFocus value={titulo} aria-describedby="n-err" aria-invalid={error}
          onChange={(e) => { setTitulo(e.target.value); setError(false); }} />
        {error && <div className="mt-1.5 text-[12.5px] font-semibold text-mal" id="n-err" role="alert">Escribe un título para la tarea.</div>}

        <div className="mt-3.5 grid grid-cols-2 gap-3">
          <div>
            <span className="etiqueta-campo">Departamento</span>
            <Selector etiqueta="Departamento" valor={d} className={claseCampo} alElegir={(v) => setD(v as Departamento)}
              opciones={(Object.keys(DEPARTAMENTOS) as Departamento[]).map((k) => ({ v: k, n: DEPARTAMENTOS[k].nombre }))}>
              <span className="flex-1 truncate">{DEPARTAMENTOS[d].nombre}</span><ChevronDown />
            </Selector>
          </div>
          <div>
            <span className="etiqueta-campo">Subárea</span>
            <Selector etiqueta="Subárea" valor={subarea} className={claseCampo} alElegir={setSub} opciones={nombres.map((n) => ({ v: n, n }))}>
              <span className="flex-1 truncate">{subarea || "Sin subáreas"}</span><ChevronDown />
            </Selector>
          </div>
        </div>

        <fieldset className="mt-3.5">
          <legend className="etiqueta-campo">Responsables</legend>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(perfiles) as ClavePersona[]).map((k) => (
              <label key={k} className="pastilla flex items-center gap-2">
                <input type="checkbox" checked={quien.includes(k)}
                  onChange={(e) => setQuien((q) => (e.target.checked ? [...q, k] : q.filter((x) => x !== k)))} />
                {perfiles[k].nombre}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="mt-3.5 grid grid-cols-2 gap-3">
          <div>
            <span className="etiqueta-campo">Prioridad</span>
            <Selector etiqueta="Prioridad" valor={String(prio)} className={claseCampo} alElegir={(v) => setPrio(Number(v) as 1 | 2 | 3)}
              opciones={([1, 2, 3] as const).map((k) => ({ v: String(k), n: PRIORIDADES[k][0] }))}>
              <span className="flex-1">{PRIORIDADES[prio][0]}</span><ChevronDown />
            </Selector>
          </div>
          <div>
            <span className="etiqueta-campo">Fecha límite</span>
            <SelectorFecha etiqueta="Fecha límite" valor={fecha} className={claseCampo} alElegir={setFecha}>
              <Calendar /><span className={fecha ? "" : "text-texto-3"}>{fecha ? `${corto(fecha)} ${fecha.slice(0, 4)}` : "Elegir fecha"}</span>
            </SelectorFecha>
          </div>
        </div>

        {!!pre.subtareas?.length && <p className="mt-3 text-[12.5px] text-texto-3">Se añadirán {pre.subtareas.length} subtareas (los pasos del SOP).</p>}

        <div className="mt-[22px] flex justify-end gap-2">
          <button type="button" className="btn-secundario" onClick={cerrar}>Cancelar</button>
          <button type="submit" className="btn-primario" disabled={creando}><Plus className="h-4 w-4" />Crear tarea</button>
        </div>
      </form>
    </Modal>
  );
}
