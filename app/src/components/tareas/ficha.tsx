"use client";
// Ficha de una tarea (maqueta 1434-1530). Montada una sola vez en (panel)/layout.tsx; cualquiera la abre con abrirTarea(id).
// Cada cambio guarda solo ese campo (cambiarTarea) y lo apunta en la actividad (registrar).
import { useCallback, useEffect, useRef, useState } from "react";
import { Calendar, Check, FileText, GripVertical, Layers, Link2, Lock, LockOpen, Paperclip, Plus, Rocket, Repeat, Send, Upload, X } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { Icono } from "@/components/icono";
import { Portal } from "@/components/portal";
import { toast } from "@/components/toasts";
import { useMover } from "@/components/tablero";
import { Pop, Selector, SelectorFecha, claseOpcion } from "@/components/tareas/campos";
import { mencionados } from "@/components/tareas/menciones";
import { DEPARTAMENTOS, ESTADOS, PRIORIDADES } from "@/lib/constantes";
import { useActividad } from "@/lib/datos/actividad";
import { useColeccion } from "@/lib/datos/coleccion";
import { usePerfiles } from "@/lib/datos/perfiles";
import { useTareas } from "@/lib/datos/tareas";
import { corto, urlSegura } from "@/lib/formato";
import { moverEn } from "@/lib/orden";
import { apuntar } from "@/lib/deshacer";
import { notificar } from "@/lib/notificar";
import { navegador } from "@/lib/supabase/navegador";
import type { Actividad, Adjunto, ClavePersona, Estado, Lanzamiento, Perfil, Subareas, Tarea } from "@/lib/tipos";

let poner: ((id: string | null) => void) | null = null;

export function abrirTarea(id: string): void {
  poner?.(id);
}

// Aquí se dibuja la ficha cuando alguien llama a abrirTarea (está montada una sola vez, en el layout)
export function FichaTarea() {
  const [id, setId] = useState<string | null>(null);
  useEffect(() => {
    poner = setId;
    return () => { poner = null; };
  }, []);
  return id ? <Ficha key={id} id={id} cerrar={() => setId(null)} /> : null;
}

const ICO_E: Record<Estado, [string, string]> = { pendiente: ["circle-dashed", "texto-3"], curso: ["loader", "morado"], hecho: ["circle-check", "ok"] };
const COL_P = { 1: "mal", 2: "aviso", 3: "texto-3" } as const;
const CLAVES: ClavePersona[] = ["C", "J", "T"];
const ADJ_MAX = 10 * 1024 * 1024; // tope del cajón `archivos`
const claseVal = "inline-flex min-h-[30px] w-fit max-w-full -ml-2 items-center gap-[7px] overflow-hidden text-ellipsis whitespace-nowrap rounded-[9px] px-2 py-[5px] text-left text-[13px] font-semibold hover:bg-panel-2 aria-expanded:bg-panel-2 [&>svg]:h-3.5 [&>svg]:w-3.5 [&>svg]:shrink-0";
const claseMini = "grid h-[26px] w-[26px] shrink-0 place-items-center rounded-[9px] text-texto-3 opacity-45 hover:bg-panel-2 hover:text-mal focus-visible:opacity-100 group-hover:opacity-100";

const cuando = (iso: string) => {
  const d = new Date(iso);
  return `${corto(d)} · ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

function Ficha({ id, cerrar }: { id: string; cerrar: () => void }) {
  const { tareas, cargando, cambiarTarea } = useTareas();
  const t = tareas.find((x) => x.id === id);

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") cerrar(); };
    document.addEventListener("keydown", tecla);
    return () => document.removeEventListener("keydown", tecla);
  }, [cerrar]);

  useEffect(() => {
    if (!cargando && !t) { toast(`La tarea ${id} ya no existe`, { tipo: "error" }); cerrar(); }
  }, [cargando, t, id, cerrar]);

  if (!t) return null;
  return (
    <Portal>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-md" onClick={cerrar}>
        <div
          role="dialog" aria-modal="true" aria-label={`${t.id}: ${t.titulo}`} onClick={(e) => e.stopPropagation()}
          className="tarjeta ventana flex max-h-[calc(100dvh-32px)] w-[min(780px,100%)] flex-col overflow-hidden p-0"
        >
          <Contenido t={t} cambiarTarea={cambiarTarea} cerrar={cerrar} />
        </div>
      </div>
    </Portal>
  );
}

function Contenido({ t, cambiarTarea, cerrar }: { t: Tarea; cambiarTarea: (id: string, c: Partial<Tarea>) => Promise<void>; cerrar: () => void }) {
  const { perfiles, yo } = usePerfiles();
  const { actividad, comentar, registrar } = useActividad(t.id);
  const { items: subareas } = useColeccion<Subareas>("subareas");
  const { items: lanzamientos } = useColeccion<Lanzamiento>("lanzamiento");
  const mover = useMover();
  const dep = DEPARTAMENTOS[t.departamento];
  const [abrirBloq, setAbrirBloq] = useState(false);

  // Guarda solo ese campo y lo apunta en la actividad. Además lo apunta en la pila de Ctrl+Z / ⌘Z
  // (sin aviso); `deshacible = false` en lo que ya trae su propio «Deshacer» o es un deshacer.
  const guardar = useCallback(async (cambios: Partial<Tarea>, txt: string, deshacible = true) => {
    const antes = Object.fromEntries(Object.keys(cambios).map((k) => [k, t[k as keyof Tarea]])) as Partial<Tarea>;
    try {
      await cambiarTarea(t.id, cambios);
    } catch {
      toast("No se pudo guardar. Revisa la conexión.", { tipo: "error" });
      return false;
    }
    registrar(txt).catch(() => {});
    if (deshacible) apuntar(`${t.id}: ${txt}`, () => {
      cambiarTarea(t.id, antes).then(() => registrar(`deshizo: ${txt}`).catch(() => {}))
        .catch(() => toast("No se pudo deshacer.", { tipo: "error" }));
    });
    return true;
  }, [cambiarTarea, registrar, t]);

  const avisar = (para: ClavePersona[], icono: string, tono: string, titulo: string) =>
    notificar(para, { icono, tono, titulo, detalle: `${t.id} · ${dep.nombre}`, enlace: `/departamento/${t.departamento}` }).catch(() => {});

  const quien = (k: ClavePersona) => {
    const esta = t.responsables.includes(k);
    if (esta && t.responsables.length === 1) return toast("Tiene que quedar al menos una persona");
    const nuevos = esta ? t.responsables.filter((x) => x !== k) : [...t.responsables, k];
    void guardar({ responsables: nuevos }, `${esta ? "quitó a" : "añadió a"} ${perfiles[k]?.nombre ?? k}`).then((ok) => {
      if (ok && !esta) void avisar([k], "user-check", "primario", `${yo.nombre} te ha asignado «${t.titulo}»`);
    });
  };

  const bloquear = (motivo: string) => {
    const txt = motivo.trim();
    if (!txt) return toast("Escribe qué la frena para poder bloquearla");
    setAbrirBloq(false);
    void guardar({ bloqueo: txt }, "la marcó como bloqueada").then((ok) => {
      if (ok) void avisar(t.responsables, "lock", "mal", `${yo.nombre} ha bloqueado «${t.titulo}»: ${txt}`);
    });
  };

  const subs = subareas.find((s) => s.datos.d === t.departamento)?.datos.nombres ?? [];
  const lanz = t.lanzamiento_id ? lanzamientos.find((l) => l.id === t.lanzamiento_id) : null;

  return (
    <>
      <div className="flex flex-wrap items-center gap-2 pl-[26px] pr-3.5 pt-3.5 max-[820px]:pl-4 max-[820px]:pr-2 max-[820px]:pt-2.5">
        <span className="flex items-center gap-1.5 text-[13px] text-texto-3">
          <Icono nombre={dep.icono} className="h-3.5 w-3.5" style={{ color: dep.color }} />{dep.nombre}<span>/</span>{t.subarea || "Sin subárea"}<span>·</span>{t.id}
        </span>
        {t.lanzamiento_id && <span className="chip bg-oro-suave text-oro"><Rocket className="h-[13px] w-[13px]" />{lanz?.datos.n ?? "Lanzamiento"}</span>}
        {t.repeticion && <span className="chip bg-panel-2 text-texto-2 ring-1 ring-borde"><Repeat className="h-[13px] w-[13px]" />Se repite {t.repeticion}</span>}
        <button onClick={cerrar} className="ml-auto rounded-md p-1 text-texto-3 hover:bg-panel-2" aria-label="Cerrar"><X className="h-5 w-5" /></button>
      </div>

      <div className="px-[26px] pt-0.5 max-[820px]:px-4">
        <TextoEditable key={"t" + t.titulo} valor={t.titulo} unaLinea etiqueta="Título de la tarea (se puede editar)"
          className="-mx-2 mb-3 cursor-text rounded-lg px-2 py-[3px] text-[21px] font-semibold leading-[1.3] tracking-[-0.015em] outline-none hover:bg-panel-2 focus:bg-panel-2 focus:shadow-[0_0_0_2px_var(--primario)]"
          alGuardar={(n) => { if (n) void guardar({ titulo: n }, "cambió el título"); }} />
        <TextoEditable key={"d" + t.descripcion} valor={t.descripcion} etiqueta="Descripción de la tarea (se puede editar)" vacio="Añade una descripción corta…"
          className="-m-2 mb-3 min-h-[30px] cursor-text whitespace-pre-wrap break-words rounded-lg px-2 py-[5px] leading-normal text-texto-2 outline-none empty:before:text-texto-3 empty:before:content-[attr(data-vacio)] hover:bg-panel-2 focus:bg-panel-2 focus:text-texto focus:shadow-[0_0_0_2px_var(--primario)]"
          alGuardar={(n) => void guardar({ descripcion: n }, n ? "cambió la descripción" : "quitó la descripción")} />
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_280px] overflow-hidden border-t border-borde max-[820px]:grid-cols-1 max-[820px]:overflow-auto">
        <div className="flex min-w-0 flex-col overflow-auto pb-5 pl-[26px] pr-[22px] pt-3.5 max-[820px]:overflow-visible max-[820px]:px-4 max-[820px]:pb-4 max-[820px]:pt-3">
          {t.bloqueo && (
            <div className="mb-3.5 flex items-center gap-2.5 rounded-[14px] bg-mal-suave px-3.5 py-2.5 text-mal">
              <Lock className="h-4 w-4 shrink-0" /><span className="flex-1"><b>Bloqueada:</b> {t.bloqueo}</span>
            </div>
          )}
          <Subtareas t={t} guardar={guardar} />
          <Adjuntos t={t} guardar={guardar} />
          <div className="mt-auto pt-1.5">
            <Comentarios t={t} actividad={actividad} comentar={comentar} perfiles={perfiles} yo={yo} avisar={avisar} />
            <details className="mt-3.5">
              <summary className="titulo-seccion cursor-pointer text-[10.5px]">Actividad · {actividad.filter((a) => a.tipo === "registro").length}</summary>
              {actividad.filter((a) => a.tipo === "registro").reverse().slice(0, 12).map((a) => (
                <div key={a.id} className="flex items-center gap-2 py-[5px] text-[13px]">
                  <Avatar clave={a.autor} tamano={20} />
                  <span><b>{perfiles[a.autor]?.nombre}</b> {a.texto}</span>
                  <span className="ml-auto whitespace-nowrap text-texto-3">{cuando(a.creado_en)}</span>
                </div>
              ))}
              {!actividad.some((a) => a.tipo === "registro") && <p className="mt-1.5 text-[13px] text-texto-3">Sin cambios todavía.</p>}
            </details>
          </div>
        </div>

        <aside aria-label="Datos de la tarea" className="min-w-0 overflow-auto border-l border-borde px-4 pb-3 pt-2.5 max-[820px]:-order-1 max-[820px]:overflow-visible max-[820px]:border-b max-[820px]:border-l-0 max-[820px]:pb-2.5 max-[820px]:pt-2">
          <Prop nombre="Estado">
            <Selector etiqueta="Estado" valor={t.estado} className={claseVal}
              opciones={(Object.keys(ESTADOS) as Estado[]).map((k) => ({ v: k, n: ESTADOS[k], icono: ICO_E[k][0], color: ICO_E[k][1] }))}
              alElegir={(v) => void mover(t, v as Estado)}>
              <Icono nombre={ICO_E[t.estado][0]} style={{ color: `var(--${ICO_E[t.estado][1]})` }} />{ESTADOS[t.estado]}
            </Selector>
          </Prop>
          <Prop nombre="Prioridad">
            <Selector etiqueta="Prioridad" valor={String(t.prioridad)} className={claseVal}
              opciones={([1, 2, 3] as const).map((k) => ({ v: String(k), n: PRIORIDADES[k][0], icono: PRIORIDADES[k][2], color: COL_P[k] }))}
              alElegir={(v) => { const p = Number(v) as 1 | 2 | 3; if (p !== t.prioridad) void guardar({ prioridad: p }, `cambió la prioridad a ${PRIORIDADES[p][0].toLowerCase()}`); }}>
              <Icono nombre={PRIORIDADES[t.prioridad][2]} style={{ color: `var(--${COL_P[t.prioridad]})` }} />{PRIORIDADES[t.prioridad][0]}
            </Selector>
          </Prop>
          <Prop nombre="Responsables">
            <div className="-ml-1 flex gap-[3px]">
              {CLAVES.filter((k) => perfiles[k]).map((k) => {
                const on = t.responsables.includes(k);
                return (
                  <button key={k} type="button" onClick={() => quien(k)} aria-pressed={on} aria-label={`${perfiles[k].nombre}${on ? ", asignado" : ""}`}
                    title={`${perfiles[k].nombre}${on ? " · asignado" : ""}`}
                    className={`rounded-full border-2 p-0.5 ${on ? "border-ok" : "border-transparent opacity-30 hover:opacity-80"}`}>
                    <Avatar clave={k} tamano={26} />
                  </button>
                );
              })}
            </div>
          </Prop>
          <Prop nombre="Fecha">
            <SelectorFecha etiqueta="Fecha" valor={t.fecha ?? ""} className={claseVal}
              alElegir={(v) => { if (v !== t.fecha) void guardar({ fecha: v }, `cambió la fecha a ${corto(v)}`); }}>
              <Calendar />{t.fecha ? corto(t.fecha) : "sin fecha"}
            </SelectorFecha>
          </Prop>
          <Prop nombre="Subárea">
            <Selector etiqueta="Subárea" valor={t.subarea} className={claseVal} opciones={subs.map((s) => ({ v: s, n: s }))}
              alElegir={(v) => { if (v !== t.subarea) void guardar({ subarea: v }, `la pasó a ${v}`); }}>
              <Layers />{t.subarea || "Sin subárea"}
            </Selector>
          </Prop>
          <Prop nombre="Bloqueo">
            {t.bloqueo
              ? <button type="button" className={`${claseVal} text-mal [&>svg]:text-mal`} onClick={() => void guardar({ bloqueo: "" }, "la desbloqueó")}><LockOpen />Desbloquear</button>
              : <button type="button" className={`${claseVal} [&>svg]:text-texto-3`} aria-expanded={abrirBloq} title="Marcar como bloqueada y decir qué la frena" onClick={() => setAbrirBloq((a) => !a)}>
                  <Lock />{abrirBloq ? "¿Qué la frena?" : "Sin bloqueo"}
                </button>}
          </Prop>
          {!t.bloqueo && abrirBloq && <MotivoBloqueo alBloquear={bloquear} />}
        </aside>
      </div>
    </>
  );
}

function Prop({ nombre, children }: { nombre: string; children: React.ReactNode }) {
  return (
    <div className="grid min-h-[33px] grid-cols-[96px_minmax(0,1fr)] items-center gap-1">
      <span className="text-[12.5px] text-texto-3">{nombre}</span>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

function MotivoBloqueo({ alBloquear }: { alBloquear: (m: string) => void }) {
  const [m, setM] = useState("");
  return (
    <div className="mt-1 flex items-center gap-1.5">
      <input className="campo px-2.5 py-[7px] text-[13px]" placeholder="Esperando a…" aria-label="Motivo del bloqueo" autoComplete="off" autoFocus
        value={m} onChange={(e) => setM(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") alBloquear(m); }} />
      <button type="button" className="grid h-[30px] w-[30px] shrink-0 place-items-center rounded-[9px] border border-borde text-texto-3 hover:bg-panel-2 hover:text-texto"
        aria-label="Marcar como bloqueada" title="Marcar como bloqueada" onClick={() => alBloquear(m)}><Check className="h-[15px] w-[15px]" /></button>
    </div>
  );
}

// Título y descripción: se editan en el sitio y se guardan al salir. Enter (en el título) guarda; Esc deshace.
function TextoEditable({ valor, alGuardar, etiqueta, className, unaLinea, vacio }: {
  valor: string; alGuardar: (n: string) => void; etiqueta: string; className: string; unaLinea?: boolean; vacio?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={ref} contentEditable suppressContentEditableWarning role="textbox" aria-label={etiqueta} aria-multiline={!unaLinea}
      spellCheck={false} data-vacio={vacio} className={className}
      onKeyDown={(e) => {
        if (unaLinea && e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); }
        if (e.key === "Escape") { e.stopPropagation(); e.currentTarget.textContent = valor; e.currentTarget.blur(); }
      }}
      onBlur={(e) => {
        const n = unaLinea ? (e.currentTarget.textContent ?? "").trim().replace(/\s+/g, " ") : e.currentTarget.innerText.trim();
        if (!n) e.currentTarget.textContent = unaLinea ? valor : "";
        if (n === valor || (unaLinea && !n)) return;
        alGuardar(n);
      }}
    >
      {valor}
    </div>
  );
}

type Guardar = (c: Partial<Tarea>, txt: string, deshacible?: boolean) => Promise<boolean>;

function Subtareas({ t, guardar }: { t: Tarea; guardar: Guardar }) {
  const [nueva, setNueva] = useState("");
  const [arrastrada, setArrastrada] = useState<number | null>(null);
  const [editando, setEditando] = useState<number | null>(null);
  const campo = useRef<HTMLInputElement>(null);
  // Cambiar el nombre: Enter o salir del campo guarda; Esc deja el de antes
  const renombrar = (j: number, v: string) => {
    setEditando(null);
    const n = v.trim();
    const antes = t.subtareas[j]?.n;
    if (!n || n === antes) return;
    void guardar({ subtareas: t.subtareas.map((x, i) => (i === j ? { ...x, n } : x)) }, `cambió la subtarea «${antes}» por «${n}»`);
  };
  const soltar = (hasta: number) => {
    if (arrastrada === null || arrastrada === hasta) return setArrastrada(null);
    const xs = moverEn(t.subtareas, arrastrada, hasta);
    setArrastrada(null);
    void guardar({ subtareas: xs }, "cambió el orden de las subtareas");
  };
  const hechas = t.subtareas.filter((s) => s.hecha).length;
  const pct = t.subtareas.length ? Math.round((hechas / t.subtareas.length) * 100) : 0;
  const anadir = () => {
    const n = nueva.trim();
    if (!n) return campo.current?.focus();
    setNueva("");
    void guardar({ subtareas: [...t.subtareas, { n, hecha: false }] }, `añadió la subtarea «${n}»`);
  };
  const quitar = (j: number) => {
    const x = t.subtareas[j];
    void guardar({ subtareas: t.subtareas.filter((_, i) => i !== j) }, `borró la subtarea «${x.n}»`, false).then((ok) => {
      if (ok) toast(`Subtarea «${x.n}» borrada`, { deshacer: () => void guardar({ subtareas: t.subtareas }, `recuperó la subtarea «${x.n}»`, false) });
    });
  };
  return (
    <>
      {t.subtareas.length > 0 && (
        <>
          <div className="mt-1 flex items-center">
            <span className="titulo-seccion">Subtareas</span>
            <span className="ml-auto text-[13px] text-texto-3">{hechas} de {t.subtareas.length}</span>
          </div>
          <div role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Subtareas hechas" className="mb-1 mt-2 h-1 overflow-hidden rounded-[9px] bg-panel-2">
            <i className="block h-full rounded-[9px] bg-ok" style={{ width: `${pct}%` }} />
          </div>
        </>
      )}
      {t.subtareas.map((s, j) => (
        <div key={j} className={`group flex items-center gap-2 border-b border-borde py-[5px] ${arrastrada === j ? "opacity-40" : ""}`}
          onDragOver={(e) => { if (arrastrada !== null) e.preventDefault(); }}
          onDrop={(e) => { e.preventDefault(); soltar(j); }}>
          {/* Asa para ordenar arrastrando */}
          <span draggable title="Arrastra para cambiar el orden" aria-hidden="true"
            onDragStart={(e) => { e.dataTransfer.effectAllowed = "move"; setArrastrada(j); }}
            onDragEnd={() => setArrastrada(null)}
            className="-ml-1 cursor-grab text-texto-3 opacity-40 hover:opacity-100 group-hover:opacity-70">
            <GripVertical className="h-4 w-4" />
          </span>
          <input type="checkbox" checked={s.hecha} aria-label={`Hecha: ${s.n}`}
            onChange={(e) => void guardar({ subtareas: t.subtareas.map((x, i) => (i === j ? { ...x, hecha: e.target.checked } : x)) }, `${e.target.checked ? "completó" : "reabrió"} «${s.n}»`)} />
          {editando === j ? (
            <input autoFocus className="min-w-0 flex-1 rounded-md border border-primario bg-transparent px-1.5 py-0.5 text-texto outline-none" defaultValue={s.n}
              aria-label={`Nombre nuevo de la subtarea ${s.n}`} maxLength={200} autoComplete="off"
              onKeyDown={(e) => { if (e.key === "Enter") renombrar(j, e.currentTarget.value); if (e.key === "Escape") { e.stopPropagation(); setEditando(null); } }}
              onBlur={(e) => renombrar(j, e.currentTarget.value)} />
          ) : (
            <button type="button" onClick={() => setEditando(j)} title="Pulsa para cambiar el nombre"
              className={`min-w-0 flex-1 cursor-text text-left ${s.hecha ? "text-texto-3 line-through" : ""}`}>{s.n}</button>
          )}
          <button type="button" className={claseMini} aria-label={`Borrar la subtarea ${s.n}`} title="Borrar subtarea"
            onClick={() => quitar(j)}><X className="h-[15px] w-[15px]" /></button>
        </div>
      ))}
      <div className="flex items-center gap-2 py-[9px] text-texto-3">
        <button type="button" onClick={anadir} aria-label="Añadir la subtarea" title="Añadir subtarea"><Plus className="h-4 w-4" /></button>
        <input ref={campo} className="min-w-0 flex-1 border-0 bg-transparent text-texto outline-none" placeholder="Añadir subtarea…" aria-label="Nueva subtarea"
          autoComplete="off" value={nueva} onChange={(e) => setNueva(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") anadir(); }} />
        <BotonAdjunto t={t} guardar={guardar} />
      </div>
    </>
  );
}

// Adjuntos: un enlace https o un archivo subido al cajón `archivos` (se guarda su ruta, `adjuntos/<tarea>/<nombre>`)
function BotonAdjunto({ t, guardar }: { t: Tarea; guardar: Guardar }) {
  const [abierto, setAbierto] = useState(false);
  const [nombre, setNombre] = useState("");
  const [url, setUrl] = useState("");
  const [subiendo, setSubiendo] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);
  const archivo = useRef<HTMLInputElement>(null);
  const cerrar = useCallback(() => setAbierto(false), []);

  const anadir = (a: Adjunto) => {
    setAbierto(false); setNombre(""); setUrl("");
    void guardar({ adjuntos: [...t.adjuntos, a] }, `enlazó el archivo «${a.nombre}»`);
  };
  const enlazar = () => {
    const u = url.trim();
    if (!urlSegura(u)) return toast("El enlace tiene que empezar por https://", { tipo: "error" });
    anadir({ nombre: nombre.trim() || new URL(u).hostname, url: u });
  };
  const subir = async (f: File) => {
    if (f.size > ADJ_MAX) return toast("El archivo pasa de 10 MB", { tipo: "error" });
    setSubiendo(true);
    const ruta = `adjuntos/${t.id}/${Date.now()}-${f.name.replace(/[^\w.\-]+/g, "_")}`;
    const { error } = await navegador().storage.from("archivos").upload(ruta, f);
    setSubiendo(false);
    if (error) return toast("No se pudo subir el archivo. Inténtalo de nuevo.", { tipo: "error" });
    anadir({ nombre: f.name, url: ruta });
  };

  return (
    <>
      <button ref={ref} type="button" aria-haspopup="dialog" aria-expanded={abierto} onClick={() => setAbierto((a) => !a)}
        className="flex h-[30px] items-center gap-1.5 whitespace-nowrap rounded-[9px] border border-borde px-2.5 text-[13px] font-medium hover:bg-panel-2">
        <Paperclip className="h-3.5 w-3.5" />Añadir archivo
      </button>
      {abierto && (
        <Pop ancla={ref} cerrar={cerrar} rol="dialog" etiqueta="Añadir archivo a la tarea" ancho={280}>
          <div className="space-y-2 p-1.5">
            <input className="campo" placeholder="https://…" aria-label="Enlace" autoComplete="off" value={url}
              onChange={(e) => setUrl(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") enlazar(); }} />
            <input className="campo" placeholder="Nombre (opcional)" aria-label="Nombre del enlace" autoComplete="off" value={nombre}
              onChange={(e) => setNombre(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") enlazar(); }} />
            <button type="button" className="btn-primario w-full px-3 py-[7px] text-[13px]" onClick={enlazar}><Link2 className="h-4 w-4" />Enlazar</button>
          </div>
          <button type="button" className={claseOpcion} disabled={subiendo} onClick={() => archivo.current?.click()}>
            <Upload className="h-3.5 w-3.5 text-texto-3" />{subiendo ? "Subiendo…" : "Subir un archivo (hasta 10 MB)"}
          </button>
          <input ref={archivo} type="file" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void subir(f); }} />
        </Pop>
      )}
    </>
  );
}

function Adjuntos({ t, guardar }: { t: Tarea; guardar: Guardar }) {
  const abrirArchivo = async (ruta: string) => {
    const w = window.open("", "_blank"); // se abre ya, antes de esperar: si no, el navegador lo bloquea
    const { data, error } = await navegador().storage.from("archivos").createSignedUrl(ruta, 60);
    if (error || !data) { w?.close(); return toast("No se pudo abrir el archivo.", { tipo: "error" }); }
    if (w) { w.opener = null; w.location.href = data.signedUrl; }
  };
  const quitar = (j: number) => {
    const x = t.adjuntos[j];
    void guardar({ adjuntos: t.adjuntos.filter((_, i) => i !== j) }, `quitó el archivo «${x.nombre}»`, false).then((ok) => {
      if (ok) toast(`Archivo «${x.nombre}» quitado de la tarea`, { deshacer: () => void guardar({ adjuntos: t.adjuntos }, `volvió a enlazar «${x.nombre}»`, false) });
    });
  };
  if (!t.adjuntos.length) return null;
  const fila = "flex min-w-0 flex-1 items-center gap-2.5 py-2 text-left hover:[&_.adj-n]:text-primario";
  return (
    <>
      <span className="titulo-seccion mb-0.5 mt-3.5 block">Archivos · {t.adjuntos.length}</span>
      {t.adjuntos.map((a, j) => {
        const esArchivo = a.url.startsWith("adjuntos/");
        const contenido = (
          <>
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-[7px] bg-primario text-white">
              {esArchivo ? <FileText className="h-[13px] w-[13px]" /> : <Link2 className="h-[13px] w-[13px]" />}
            </span>
            <span className="adj-n min-w-0 flex-1 truncate font-medium">{a.nombre}</span>
            <span className="text-[13px] text-texto-3">{esArchivo ? "Archivo" : "Enlace"}</span>
          </>
        );
        return (
          <div key={j} className="group flex items-center gap-1.5 border-b border-borde">
            {esArchivo
              ? <button type="button" className={fila} title={`Abrir ${a.nombre}`} onClick={() => void abrirArchivo(a.url)}>{contenido}</button>
              : urlSegura(a.url)
                ? <a href={a.url} target="_blank" rel="noopener noreferrer" className={fila} title={`Abrir ${a.nombre}`}>{contenido}</a>
                : <span className={fila}>{contenido}</span>}
            <button type="button" className={claseMini} aria-label={`Quitar el archivo ${a.nombre}`} title="Quitar de la tarea" onClick={() => quitar(j)}>
              <X className="h-[15px] w-[15px]" />
            </button>
          </div>
        );
      })}
    </>
  );
}

// Texto de un comentario con las menciones resaltadas. Siempre como texto de React.
function ConMenciones({ texto, perfiles }: { texto: string; perfiles: Record<ClavePersona, Perfil> }) {
  return (
    <>
      {texto.split(/(@\S+)/).map((parte, i) =>
        parte.startsWith("@") && mencionados(parte, perfiles).length
          ? <b key={i} className="text-primario">{parte}</b>
          : parte,
      )}
    </>
  );
}

function Comentarios({ t, actividad, comentar, perfiles, yo, avisar }: {
  t: Tarea; actividad: Actividad[];
  comentar: (txt: string) => Promise<void>; perfiles: Record<ClavePersona, Perfil>; yo: Perfil;
  avisar: (para: ClavePersona[], icono: string, tono: string, titulo: string) => Promise<void>;
}) {
  const [txt, setTxt] = useState("");
  const comentarios = actividad.filter((a) => a.tipo === "comentario");
  const enviar = async () => {
    const texto = txt.trim();
    if (!texto) return;
    try {
      await comentar(texto);
    } catch {
      return toast("No se pudo enviar el comentario. Revisa la conexión.", { tipo: "error" });
    }
    setTxt("");
    for (const k of mencionados(texto, perfiles).filter((k) => k !== yo.clave)) {
      void avisar([k], "at-sign", "morado", `${yo.nombre} te ha mencionado en «${t.titulo}»`);
      toast(`Aviso enviado a ${perfiles[k].nombre}`);
    }
  };
  return (
    <>
      {comentarios.length > 0 && <span className="titulo-seccion mb-0.5 mt-3.5 block">Comentarios · {comentarios.length}</span>}
      {comentarios.map((c) => (
        <div key={c.id} className="flex gap-2.5 py-2">
          <Avatar clave={c.autor} tamano={30} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2"><b>{perfiles[c.autor]?.nombre}</b><span className="text-[13px] text-texto-3">{cuando(c.creado_en)}</span></div>
            <div className="mt-[3px] whitespace-pre-wrap break-words"><ConMenciones texto={c.texto} perfiles={perfiles} /></div>
          </div>
        </div>
      ))}
      <div className="mt-2.5 flex items-center gap-2.5">
        <Avatar clave={yo.clave} tamano={30} />
        <input className="campo px-3 py-[9px]" placeholder="Escribe un comentario… usa @José para avisar" aria-label="Nuevo comentario" autoComplete="off"
          value={txt} onChange={(e) => setTxt(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") void enviar(); }} />
        <button type="button" className="btn-primario px-3 py-2" aria-label="Enviar comentario" onClick={() => void enviar()}><Send className="h-4 w-4" /></button>
      </div>
    </>
  );
}
