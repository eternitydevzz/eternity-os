"use client";

import { useState, type DragEvent } from "react";
import { ChevronLeft, ChevronRight, Clock, Plus, SquareCheck, StickyNote, Trash2, type LucideIcon } from "lucide-react";
import { Modal } from "@/components/modal";
import { abrirTarea } from "@/components/tareas/ficha";
import { toast } from "@/components/toasts";
import { TONOS, type Tono } from "@/components/ui";
import { Vacio } from "@/components/vacio";
import { useSubareas } from "@/components/departamento/subareas";
import { DEPARTAMENTOS } from "@/lib/constantes";
import { useColeccion } from "@/lib/datos/coleccion";
import { usePerfiles } from "@/lib/datos/perfiles";
import { useTareas } from "@/lib/datos/tareas";
import { corto, isoDe } from "@/lib/formato";
import { cambiosOrdenDia, ordenDia } from "@/lib/orden";
import { navegador } from "@/lib/supabase/navegador";
import type { ClavePersona, Departamento, Elemento, Evento, Tarea } from "@/lib/tipos";

// Calendario del departamento (maqueta 1671-1780): notas, eventos con hora y tareas con fecha.
// Clic en un día para añadir, arrastrar para cambiar de día. En móvil se ve como agenda (lista por días).
type TipoCal = "nota" | "tarea" | "evento";
const TIPOS_CAL: Record<TipoCal, [string, LucideIcon]> = { nota: ["Nota", StickyNote], tarea: ["Tarea", SquareCheck], evento: ["Evento", Clock] };
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const SEMANA = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const p2 = (n: number) => String(n).padStart(2, "0");
const btCal = (on: boolean) => `inline-flex min-h-7 items-center gap-[5px] rounded-lg border px-[9px] py-[5px] text-xs font-semibold ${on ? "border-primario bg-primario-suave text-primario" : "border-borde text-texto-2"}`;
const claseEv = "mt-1 block w-full truncate rounded-[7px] px-[7px] py-1 text-left text-[11.5px] font-semibold";
const GRANDE = "!whitespace-normal !text-[13px] !px-2.5 !py-2";
const porHora = (a: Elemento<Evento>, b: Elemento<Evento>) => (a.datos.hora ?? "").localeCompare(b.datos.hora ?? "");

// Apunta en la actividad de la tarea (como el tablero)
function registrar(tareaId: string, autor: ClavePersona, texto: string) {
  navegador().from("tarea_actividad").insert({ tarea_id: tareaId, autor, tipo: "registro", texto })
    .then(({ error }) => { if (error) console.error("[calendario] no se pudo apuntar la actividad:", error.message); });
}

export function Calendario({ d, tareas, sub }: { d: Departamento; tareas: Tarea[]; sub: string }) {
  const { yo } = usePerfiles();
  const { crearTarea, cambiarTarea, borrarTarea } = useTareas();
  const { nombres } = useSubareas(d);
  const eventos = useColeccion<Evento>("evento");
  const hoy = new Date();
  const hoyIso = isoDe(hoy);
  const [mes, setMes] = useState(() => new Date(hoy.getFullYear(), hoy.getMonth(), 1));
  const [nuevo, setNuevo] = useState<{ n: number; tipo: TipoCal; txt: string; hora: string } | null>(null);
  const [arrastrado, setArrastrado] = useState<string | null>(null); // "e:<id>" (nota o evento) o "t:<id>" (tarea)
  const [sobre, setSobre] = useState<string | null>(null);
  const [abierta, setAbierta] = useState<string | null>(null);

  const ano = mes.getFullYear(), m = mes.getMonth();
  const isoDia = (n: number) => `${ano}-${p2(m + 1)}-${p2(n)}`;
  const notas = eventos.items.filter((x) => x.datos.d === d);
  const notasDe = (f: string) => notas.filter((x) => x.datos.f === f).sort(porHora);
  const delDia = (f: string) => tareas.filter((t) => t.fecha === f);
  // Todo lo de un día en una sola lista: notas y eventos por hora, luego tareas; si alguien lo ordenó arrastrando,
  // por ese orden (Cristian, 29 nov). shortcut: con una subárea filtrada solo se reordenan las tareas que se ven.
  type Cosa = { ref: string; nota?: Elemento<Evento>; tarea?: Tarea; orden?: number | null };
  const cosasDe = (f: string): Cosa[] => ordenDia<Cosa>([
    ...notasDe(f).map((x) => ({ ref: "e:" + x.id, nota: x, orden: x.datos.orden })),
    ...delDia(f).map((t) => ({ ref: "t:" + t.id, tarea: t, orden: t.orden_dia })),
  ], (c) => c.orden);
  const [encima, setEncima] = useState<string | null>(null);

  // Soltar encima de otra cosa del mismo día: se pone en su sitio. En otro día: pasa a ese día.
  async function reordenar(ref: string, destino: string, f: string) {
    const dia = cosasDe(f), desde = dia.findIndex((c) => c.ref === ref), hasta = dia.findIndex((c) => c.ref === destino);
    if (hasta < 0 || ref === destino) return;
    if (desde < 0) return moverDia(ref, f);
    const guardar = (c: Cosa, o: number | null) => (c.nota ? eventos.cambiar(c.nota.id, { orden: o }) : cambiarTarea(c.tarea!.id, { orden_dia: o }));
    const cambios = cambiosOrdenDia(dia, desde, hasta, (c) => c.orden);
    try {
      await Promise.all(cambios.map(([c, i]) => guardar(c, i)));
      const quien = dia[desde];
      toast(`«${quien.nota?.datos.t ?? quien.tarea!.titulo}» cambia de sitio`, {
        deshacer: () => void Promise.all(cambios.map(([c]) => guardar(c, c.orden ?? null))).catch(() => toast("No se pudo deshacer.", { tipo: "error" })),
      });
    } catch { toast("No se pudo guardar el orden. Revisa la conexión.", { tipo: "error" }); }
  }

  async function crearEnDia(tipo: TipoCal, t: string, f: string, hora?: string, alDeshacer?: () => void) {
    setNuevo(null);
    try {
      let quitar: () => Promise<void>;
      if (tipo === "tarea") {
        const x = await crearTarea({
          titulo: t, departamento: d, subarea: sub !== "todas" && nombres.includes(sub) ? sub : nombres[0] ?? "", responsables: [yo.clave],
          prioridad: 2, fecha: f, estado: "pendiente", descripcion: "", bloqueo: "", repeticion: "", lanzamiento_id: null, subtareas: [], adjuntos: [],
        });
        registrar(x.id, yo.clave, "creó la tarea desde el calendario");
        quitar = () => borrarTarea(x.id);
      } else {
        const x = await eventos.crear({ tipo, t, f, d, q: tipo === "evento" ? [yo.clave] : [], ...(tipo === "evento" ? { hora: hora || "19:00" } : {}) });
        quitar = () => eventos.borrar(x.id);
      }
      toast(`${TIPOS_CAL[tipo][0]} «${t}» · ${corto(f)}`, { deshacer: () => void quitar().then(() => alDeshacer?.()).catch(() => toast("No se pudo deshacer.", { tipo: "error" })) });
    } catch { toast("No se pudo guardar. Inténtalo de nuevo.", { tipo: "error" }); }
  }

  async function moverDia(ref: string, f: string) {
    const [tipo, id] = [ref.slice(0, 1), ref.slice(2)];
    try {
      if (tipo === "e") {
        const x = notas.find((z) => z.id === id);
        if (!x || x.datos.f === f) return;
        const antes = x.datos.f;
        await eventos.cambiar(id, { f });
        toast(`«${x.datos.t}» pasa al ${corto(f)}`, { deshacer: () => void eventos.cambiar(id, { f: antes }).catch(() => toast("No se pudo deshacer.", { tipo: "error" })) });
      } else {
        const t = tareas.find((z) => z.id === id);
        if (!t || t.fecha === f) return;
        const antes = t.fecha;
        await cambiarTarea(id, { fecha: f });
        registrar(id, yo.clave, `cambió la fecha a ${corto(f)}`);
        toast(`«${t.titulo}» pasa al ${corto(f)}`, { deshacer: () => void cambiarTarea(id, { fecha: antes }).catch(() => toast("No se pudo deshacer.", { tipo: "error" })) });
      }
    } catch { toast("No se pudo cambiar de día.", { tipo: "error" }); }
  }

  const arrastrable = (ref: string) => ({
    draggable: true,
    onDragStart: (e: DragEvent) => { setArrastrado(ref); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", ref); },
    onDragEnd: () => { setArrastrado(null); setSobre(null); setEncima(null); },
    // Soltar otra cosa encima de esta
    onDragOver: (e: DragEvent) => { if (!arrastrado || arrastrado === ref) return; e.preventDefault(); e.stopPropagation(); setEncima(ref); setSobre(null); },
    onDragLeave: () => setEncima((s) => (s === ref ? null : s)),
    onDrop: (e: DragEvent) => {
      e.preventDefault(); e.stopPropagation();
      const f = ref.startsWith("e:") ? notas.find((x) => "e:" + x.id === ref)?.datos.f : tareas.find((t) => "t:" + t.id === ref)?.fecha;
      if (arrastrado && f) void reordenar(arrastrado, ref, f);
      setArrastrado(null); setEncima(null);
    },
  });
  const zona = (f: string) => ({
    onDragOver: (e: DragEvent) => { if (!arrastrado) return; e.preventDefault(); setSobre(f); },
    onDrop: (e: DragEvent) => { e.preventDefault(); if (arrastrado) void moverDia(arrastrado, f); setArrastrado(null); setSobre(null); },
  });

  const botonNota = (x: Elemento<Evento>, grande = false) => {
    const I = TIPOS_CAL[x.datos.tipo][1];
    return (
      <button key={x.id} {...arrastrable("e:" + x.id)} className={`${claseEv} ${x.datos.tipo === "evento" ? TONOS.morado : TONOS.oro} ${grande ? GRANDE : ""} ${arrastrado === "e:" + x.id ? "opacity-40" : ""} ${encima === "e:" + x.id ? "ring-2 ring-primario" : ""}`}
        onClick={(e) => { e.stopPropagation(); setAbierta(x.id); }} title={x.datos.t}>
        <I className="mr-[3px] inline h-[11px] w-[11px] align-[-1.5px]" />{x.datos.tipo === "evento" ? `${x.datos.hora} · ` : ""}{x.datos.t}
      </button>
    );
  };
  const botonTarea = (t: Tarea, grande = false) => (
    <button key={t.id} {...arrastrable("t:" + t.id)} className={`${claseEv} ${t.estado === "hecho" ? TONOS.ok : t.prioridad === 1 ? TONOS.mal : TONOS[DEPARTAMENTOS[d].tono as Tono]} ${grande ? GRANDE : ""} ${arrastrado === "t:" + t.id ? "opacity-40" : ""} ${encima === "t:" + t.id ? "ring-2 ring-primario" : ""}`}
      onClick={(e) => { e.stopPropagation(); abrirTarea(t.id); }} title={t.titulo}>
      {t.estado === "hecho" ? "✓ " : t.prioridad === 1 ? "! " : ""}{t.id} · {t.titulo}
    </button>
  );

  const abrir = (n: number, tipo?: TipoCal) =>
    setNuevo((a) => ({ n, tipo: tipo ?? (a?.n === n ? a.tipo : "nota"), txt: a?.n === n ? a.txt : "", hora: a?.n === n ? a.hora : "" }));
  const guardarNuevo = () => {
    if (!nuevo) return;
    const t = nuevo.txt.trim();
    if (!t) return (document.getElementById("cal-in") as HTMLInputElement | null)?.focus();
    void crearEnDia(nuevo.tipo, t, isoDia(nuevo.n), nuevo.hora);
  };

  const hueco = (mes.getDay() + 6) % 7, diasMes = new Date(ano, m + 1, 0).getDate();
  const celdas = [];
  for (let i = 0; i < 42; i++) {
    const n = i - hueco + 1, dentro = n >= 1 && n <= diasMes;
    if (!dentro && i >= 35) break;
    const f = dentro ? isoDia(n) : "";
    const esHoy = f === hoyIso;
    celdas.push(
      <div key={i} {...(dentro ? zona(f) : {})}
        onClick={dentro ? (e) => { if (!(e.target as HTMLElement).closest("button,[data-crear]")) abrir(n); } : undefined}
        className={`group min-h-[108px] rounded-[14px] border bg-panel-2 p-2 ${dentro ? "relative cursor-pointer hover:border-borde-fuerte" : "opacity-35"} ${sobre === f && f ? "!border-primario !bg-primario-suave" : esHoy ? "border-primario shadow-[inset_0_0_0_1px_var(--primario)]" : "border-borde"}`}>
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-bold text-texto-2">{dentro ? n : ""}</span>
          {esHoy && <span className={`chip ${TONOS.primario}`}>Hoy</span>}
          {dentro && (
            <button className="ml-auto grid h-[22px] w-[22px] place-items-center rounded-[7px] text-texto-2 opacity-0 transition-opacity hover:bg-panel hover:text-primario focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100"
              aria-label={`Añadir una nota, tarea o evento el ${n} de ${MESES[m]}`} onClick={(e) => { e.stopPropagation(); abrir(n); }}>
              <Plus className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        {dentro && cosasDe(f).map((c) => (c.nota ? botonNota(c.nota) : botonTarea(c.tarea!)))}
        {dentro && nuevo?.n === n && (
          <div data-crear onClick={(e) => e.stopPropagation()}
            className={`ventana absolute z-[6] w-[252px] cursor-default rounded-[14px] border border-borde-fuerte bg-panel p-2.5 shadow-panel backdrop-blur-[20px] ${i % 7 >= 5 ? "right-1" : "left-1"} ${i >= 28 ? "bottom-1" : "top-8"}`}>
            <input id="cal-in" autoFocus className="campo !px-2.5 !py-2 !text-[13px]" value={nuevo.txt} placeholder="Escribe y pulsa Enter" aria-label="Título" autoComplete="off"
              onChange={(e) => setNuevo({ ...nuevo, txt: e.target.value })}
              onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Enter") guardarNuevo(); if (e.key === "Escape") setNuevo(null); }} />
            <div className="mt-2 flex flex-wrap gap-[5px]" role="group" aria-label="Qué crear">
              {(Object.entries(TIPOS_CAL) as [TipoCal, [string, LucideIcon]][]).map(([k, [nn, I]]) => (
                <button key={k} className={btCal(nuevo.tipo === k)} aria-pressed={nuevo.tipo === k} onClick={() => abrir(n, k)}><I className="h-[13px] w-[13px]" />{nn}</button>
              ))}
            </div>
            {nuevo.tipo === "evento" && (
              <div className="mt-2 flex items-center gap-2">
                <label className="text-[13px] text-texto-3" htmlFor="cal-hora">Hora</label>
                <input type="time" className="campo !w-auto !px-2.5 !py-2 !text-[13px]" id="cal-hora" value={nuevo.hora || "19:00"}
                  onChange={(e) => setNuevo({ ...nuevo, hora: e.target.value })} onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Enter") guardarNuevo(); }} />
              </div>
            )}
            <div className="mt-2 flex items-center gap-1.5">
              <span className="text-[11.5px] text-texto-3">Enter guarda · Esc cierra</span>
              <button className={`${btCal(false)} ml-auto`} onClick={() => setNuevo(null)}>Cerrar</button>
              <button className={btCal(true)} onClick={guardarNuevo}>Guardar</button>
            </div>
          </div>
        )}
      </div>,
    );
  }

  const prefijo = `${ano}-${p2(m + 1)}-`;
  const conDia = tareas.filter((t) => t.fecha?.startsWith(prefijo));
  const notasMes = notas.filter((x) => x.datos.f.startsWith(prefijo));
  const porDia = [...new Set([...conDia.map((t) => t.fecha!), ...notasMes.map((x) => x.datos.f)])].sort();
  const sinDia = tareas.filter((t) => !t.fecha);
  const cambiarMes = (paso: number) => { setNuevo(null); setMes(new Date(ano, m + paso, 1)); };
  const nota = notas.find((x) => x.id === abierta);

  return (
    <>
      <div className="tarjeta p-5">
        <div className="mb-3.5 flex flex-wrap items-center gap-3">
          <button className="grid h-9 w-9 place-items-center rounded-[14px] hover:bg-panel-2" aria-label="Mes anterior" onClick={() => cambiarMes(-1)}><ChevronLeft className="h-5 w-5" /></button>
          <b className="min-w-[150px] text-center text-[17px]">{MESES[m][0].toUpperCase() + MESES[m].slice(1)} {ano}</b>
          <button className="grid h-9 w-9 place-items-center rounded-[14px] hover:bg-panel-2" aria-label="Mes siguiente" onClick={() => cambiarMes(1)}><ChevronRight className="h-5 w-5" /></button>
          <span className="ml-auto text-[13px] text-texto-3">Clic en un día para añadir · arrastra para cambiar de día o de orden · ! = urgente · ✓ = hecha</span>
        </div>
        <div className="overflow-x-auto max-[820px]:hidden">
          <div className="grid min-w-[720px] grid-cols-[repeat(7,minmax(100px,1fr))] gap-1.5">
            {SEMANA.map((x) => <div key={x} className="px-2 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-texto-3">{x}</div>)}
            {celdas}
          </div>
        </div>
        <div className="hidden max-[820px]:block">
          <form className="mb-2 flex flex-wrap gap-2" onSubmit={(e) => {
            e.preventDefault();
            const fm = e.currentTarget, t = (fm.elements.namedItem("t") as HTMLInputElement).value.trim();
            if (!t) return (fm.elements.namedItem("t") as HTMLInputElement).focus();
            const g = (k: string) => (fm.elements.namedItem(k) as HTMLInputElement).value;
            void crearEnDia(g("tipo") as TipoCal, t, g("f") || hoyIso, g("h"));
            fm.reset();
          }}>
            <input className="campo basis-full" name="t" placeholder="Añadir nota, tarea o evento…" aria-label="Título" />
            <input type="date" className="campo min-w-0 flex-1" name="f" defaultValue={hoyIso} aria-label="Día" />
            <select className="campo min-w-0 flex-1" name="tipo" aria-label="Qué crear"
              onChange={(e) => { (e.currentTarget.form!.elements.namedItem("h") as HTMLInputElement).hidden = e.currentTarget.value !== "evento"; }}>
              {(Object.entries(TIPOS_CAL) as [TipoCal, [string, LucideIcon]][]).map(([k, [nn]]) => <option key={k} value={k}>{nn}</option>)}
            </select>
            <input type="time" className="campo min-w-0 flex-1" name="h" defaultValue="19:00" aria-label="Hora" hidden />
            <button className="btn-primario !px-3 !py-[7px] text-[12.5px]"><Plus className="h-4 w-4" />Añadir</button>
          </form>
          {porDia.map((f) => (
            <div key={f} className="border-b border-borde py-3">
              <b>{corto(f)}</b>
              {cosasDe(f).map((c) => (c.nota ? botonNota(c.nota, true) : botonTarea(c.tarea!, true)))}
            </div>
          ))}
          {!porDia.length && <Vacio icono="calendar" texto="No hay nada con día en este mes" />}
        </div>
      </div>
      {sinDia.length > 0 && (
        <div className="tarjeta mt-4 p-5">
          <span className="titulo-seccion">Sin día exacto</span>
          <div className="mt-3 flex flex-wrap gap-2">
            {sinDia.map((t) => (
              <button key={t.id} className={`chip ${TONOS.neutro} !px-3 !py-[7px] text-left !whitespace-normal`} onClick={() => abrirTarea(t.id)}>{t.id} · {t.titulo}</button>
            ))}
          </div>
        </div>
      )}
      {nota && <NotaCalendario x={nota} alCerrar={() => setAbierta(null)} alConvertir={(volver) => void crearEnDia("tarea", nota.datos.t, nota.datos.f, "", volver)} />}
    </>
  );
}

// Ventana de una nota o evento del calendario (maqueta 1747-1770)
function NotaCalendario({ x, alCerrar, alConvertir }: { x: Elemento<Evento>; alCerrar: () => void; alConvertir: (volver: () => void) => void }) {
  const { perfiles } = usePerfiles();
  const { cambiar, borrar, crear } = useColeccion<Evento>("evento");
  const [t, setT] = useState(x.datos.t);
  const [tipo, setTipo] = useState(x.datos.tipo);
  const [f, setF] = useState(x.datos.f);
  const [hora, setHora] = useState(x.datos.hora || "19:00");
  const [q, setQ] = useState<ClavePersona[]>(x.datos.q);
  const [error, setError] = useState(false);

  // Quita la nota y devuelve cómo volver a ponerla (con otro id)
  const fuera = async () => { await borrar(x.id); alCerrar(); return () => void crear(x.datos).catch(() => toast("No se pudo deshacer.", { tipo: "error" })); };

  return (
    <Modal titulo={`${x.datos.tipo === "evento" ? "Evento" : "Nota"} del calendario`} onCerrar={alCerrar}>
      <form noValidate onSubmit={(e) => {
        e.preventDefault();
        if (!t.trim()) return setError(true);
        cambiar(x.id, { t: t.trim(), tipo, f: f || x.datos.f, q, ...(tipo === "evento" ? { hora: hora || "19:00" } : {}) })
          .then(() => { alCerrar(); toast("Guardado"); }, () => toast("No se pudo guardar.", { tipo: "error" }));
      }}>
        <label className="etiqueta-campo" htmlFor="no-t">Título *</label>
        <input className="campo" id="no-t" value={t} onChange={(e) => { setT(e.target.value); setError(false); }} />
        {error && <div className="mt-1.5 text-[12.5px] font-semibold text-mal" role="alert">Escribe un título.</div>}
        <div className="mt-3.5 grid grid-cols-2 gap-3 max-[820px]:grid-cols-1">
          <div><label className="etiqueta-campo" htmlFor="no-tipo">Tipo</label>
            <select className="campo" id="no-tipo" value={tipo} onChange={(e) => setTipo(e.target.value as Evento["tipo"])}><option value="nota">Nota</option><option value="evento">Evento con hora</option></select></div>
          <div><label className="etiqueta-campo" htmlFor="no-f">Día</label><input type="date" className="campo" id="no-f" value={f} onChange={(e) => setF(e.target.value)} /></div>
        </div>
        {tipo === "evento" && <div className="mt-3.5"><label className="etiqueta-campo" htmlFor="no-h">Hora</label><input type="time" className="campo" id="no-h" value={hora} onChange={(e) => setHora(e.target.value)} /></div>}
        <fieldset className="mt-3.5">
          <legend className="etiqueta-campo">Quién participa</legend>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(perfiles) as ClavePersona[]).map((k) => (
              <label key={k} className="pastilla gap-2">
                <input type="checkbox" checked={q.includes(k)} onChange={(e) => setQ(e.target.checked ? [...q, k] : q.filter((z) => z !== k))} />{perfiles[k].nombre}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="mt-[22px] flex flex-wrap gap-2">
          <button type="button" className="btn-peligro" onClick={() => void fuera().then((volver) => toast(`«${x.datos.t}» quitada del calendario`, { deshacer: volver }), () => toast("No se pudo quitar.", { tipo: "error" }))}>
            <Trash2 className="h-4 w-4" />Quitar
          </button>
          <button type="button" className="btn-secundario" onClick={() => void fuera().then(alConvertir, () => toast("No se pudo convertir.", { tipo: "error" }))}>
            <SquareCheck className="h-4 w-4" />Convertir en tarea
          </button>
          <button className="btn-primario ml-auto" type="submit">Guardar</button>
        </div>
      </form>
    </Modal>
  );
}
