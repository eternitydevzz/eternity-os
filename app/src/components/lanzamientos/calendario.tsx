"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { CalendarDays, Check, ChevronLeft, ChevronRight, CircleDot, Clapperboard, Clock, FileText, Link2, MessageCircle, Plus, Smartphone, StickyNote, Trash2, Upload, UserRound, X, type LucideIcon } from "lucide-react";
import { Modal } from "@/components/modal";
import { toast } from "@/components/toasts";
import { TONOS } from "@/components/ui";
import { Vacio } from "@/components/vacio";
import type { useColeccion } from "@/lib/datos/coleccion";
import { usePerfiles } from "@/lib/datos/perfiles";
import { corto, isoDe, urlValida } from "@/lib/formato";
import { cambiosOrdenDia, ordenDia } from "@/lib/orden";
import { navegador } from "@/lib/supabase/navegador";
import type { CanalPieza, ClavePersona, Elemento, Lanzamiento, MediaPieza, Pieza } from "@/lib/tipos";
import { enRango, type Fase } from "./fases";

// Calendario de piezas de un lanzamiento (maqueta 2045-2047, 2113-2183)
export type Col<T> = ReturnType<typeof useColeccion<T>>;

export const CANALES_L: Record<CanalPieza, { n: string; Ico: LucideIcon; tono: string; punto: string }> = {
  historias: { n: "Historias", Ico: Smartphone, tono: TONOS.oro, punto: "bg-oro" },
  reels: { n: "Reels", Ico: Clapperboard, tono: TONOS.primario, punto: "bg-primario" }, // granate: el morado es de las notas (Cristian, 14 nov)
  whatsapp: { n: "WhatsApp", Ico: MessageCircle, tono: TONOS.ok, punto: "bg-ok" },
  nota: { n: "Nota", Ico: StickyNote, tono: TONOS.morado, punto: "bg-morado" },
};
// Los canales que se publican (las notas no): para el resumen y las pestañas
export const CANALES_PUBLICAR: CanalPieza[] = ["historias", "reels", "whatsapp"];
export const EST_P = { idea: "Idea", preparada: "Preparada", publicada: "Publicada" } as const;
export const ETIQUETA = "mb-1.5 mt-3.5 block text-[12.5px] font-semibold text-texto-2";
export const ERROR = "mt-1.5 text-[12.5px] font-semibold text-mal";
const DIAS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const BT_CAL = "inline-flex min-h-7 items-center gap-[5px] rounded-lg border px-[9px] py-[5px] text-xs font-semibold [&_svg]:h-[13px] [&_svg]:w-[13px]";
const p2 = (n: number) => String(n).padStart(2, "0");
// Por hora; las que no tienen hora, al final
const porHora = (a: Elemento<Pieza>, b: Elemento<Pieza>) => (a.datos.hora || "99").localeCompare(b.datos.hora || "99");
const fallo = (texto = "No se pudo guardar. Revisa la conexión.") => toast(texto, { tipo: "error" });
// Las piezas de un día como se ven: por hora y, si alguien las ordenó arrastrando, por ese orden (Cristian, 29 nov)
const enOrden = (xs: Elemento<Pieza>[]) => ordenDia([...xs].sort(porHora), (z) => z.datos.orden);
// Guarda el orden nuevo de un día (solo las que cambian de sitio). Devuelve los cambios hechos.
async function guardarOrden(col: Col<Pieza>, dia: Elemento<Pieza>[], desde: number, hasta: number) {
  const cambios = cambiosOrdenDia(dia, desde, hasta, (z) => z.datos.orden);
  try { await Promise.all(cambios.map(([z, i]) => col.cambiar(z.id, { orden: i }))); }
  catch { fallo("No se pudo guardar el orden. Revisa la conexión."); }
  return cambios;
}

export type AbrirPieza = (id: string | null, pre?: Partial<Pieza>) => void;

function BotonPieza({ z, grande, alAbrir, alArrastrar, soltar }: {
  z: Elemento<Pieza>; grande?: boolean; alAbrir: AbrirPieza; alArrastrar: (id: string | null) => void;
  soltar?: { encima: boolean; sobre: () => boolean; fuera: () => void; alSoltar: () => void }; // soltar otra pieza encima = ponerla en su sitio
}) {
  const { perfiles } = usePerfiles();
  const { canal, t, est, q, hora } = z.datos;
  const c = CANALES_L[canal];
  const I = est === "publicada" ? Check : c.Ico;
  return (
    <button
      type="button"
      draggable
      onDragStart={(e) => { e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", z.id); alArrastrar(z.id); e.currentTarget.classList.add("opacity-40"); }}
      onDragEnd={(e) => { alArrastrar(null); e.currentTarget.classList.remove("opacity-40"); }}
      onDragOver={(e) => { if (!soltar?.sobre()) return; e.preventDefault(); e.stopPropagation(); }}
      onDragLeave={() => soltar?.fuera()}
      onDrop={(e) => { if (!soltar) return; e.preventDefault(); e.stopPropagation(); soltar.alSoltar(); }}
      onClick={(e) => { e.stopPropagation(); alAbrir(z.id); }}
      title={`${c.n}: ${t}${est ? " · " + EST_P[est] : ""}${q ? " · " + (perfiles[q]?.nombre ?? "") : ""}`}
      className={`mt-1 block w-full rounded-[7px] text-left font-semibold ${c.tono} ${soltar?.encima ? "ring-2 ring-primario" : ""} ${grande ? "whitespace-normal px-2.5 py-2 text-[13px]" : "truncate px-[7px] py-1 text-[11.5px]"}`}
    >
      <I className="mr-[3px] inline h-[11px] w-[11px] align-[-1.5px]" aria-hidden="true" />{hora ? `${hora} · ` : ""}{t}
    </button>
  );
}

type Nueva = { f: string; canal: CanalPieza; txt: string; hora: string };

// fijo = un solo canal (pestañas Historias, Reels, WhatsApp); sin fijo = los tres con filtro. Son los mismos datos
export function CalendarioLanz({ L, piezas, col, fijo, fase, alAbrir }: {
  L: Elemento<Lanzamiento>; piezas: Elemento<Pieza>[]; col: Col<Pieza>; fijo?: CanalPieza; fase: Fase | null; alAbrir: AbrirPieza;
}) {
  const base = fase ? (fase[1] ?? fase[2]) : L.datos.ini;
  const [mes, setMes] = useState({ y: +base.slice(0, 4), m: +base.slice(5, 7) - 1 });
  const [filtro, setFiltro] = useState<Record<CanalPieza, boolean>>({ historias: true, reels: true, whatsapp: true, nota: true });
  const [nueva, setNueva] = useState<Nueva | null>(null);
  const [arrastrada, setArrastrada] = useState<string | null>(null);
  const [sobre, setSobre] = useState<string | null>(null);
  const [sobrePieza, setSobrePieza] = useState<string | null>(null);

  const { y, m } = mes;
  const hueco = (new Date(y, m, 1).getDay() + 6) % 7, diasMes = new Date(y, m + 1, 0).getDate(), hoy = isoDe(new Date());
  const nombreMes = new Date(y, m, 1).toLocaleDateString("es-ES", { month: "long" });
  const seVe = (z: Elemento<Pieza>) => (fijo ? z.datos.canal === fijo : filtro[z.datos.canal]) && (!fase || enRango(fase, z.datos.f));
  const visibles = piezas.filter(seVe).sort(porHora);
  // El orden se calcula con todas las piezas del día (también las de otros canales), para que filtrar no lo descoloque
  const delDia = (iso: string) => enOrden(piezas.filter((z) => z.datos.f === iso)).filter(seVe);
  const enLanz = (iso: string) => (fase ? enRango(fase, iso) : iso >= L.datos.ini && iso <= L.datos.fin);

  const abrirRapida = (iso: string, canal?: CanalPieza) => setNueva((v) => {
    const mismo = v?.f === iso;
    return { f: iso, canal: fijo ?? canal ?? (mismo ? v.canal : "historias"), txt: mismo ? v.txt : "", hora: mismo ? v.hora : "" };
  });

  async function crearRapida() {
    const t = nueva?.txt.trim();
    if (!nueva || !t) return document.getElementById("pz-in")?.focus();
    const datos: Pieza = { l: L.id, canal: fijo ?? nueva.canal, f: nueva.f, hora: nueva.hora, t, q: "", est: "", copy: "" };
    setNueva(null);
    try {
      const z = await col.crear(datos);
      toast(`${CANALES_L[datos.canal].n}: «${t}» · ${corto(datos.f)}`, { deshacer: () => void col.borrar(z.id).catch(() => fallo("No se pudo deshacer.")) });
    } catch { fallo(); }
  }

  async function mover(id: string, f: string) {
    const z = piezas.find((x) => x.id === id);
    if (!z || z.datos.f === f) return;
    const antes = z.datos.f;
    try {
      await col.cambiar(id, { f });
      toast(`«${z.datos.t}» pasa al ${corto(f)}`, { deshacer: () => void col.cambiar(id, { f: antes }).catch(() => fallo("No se pudo deshacer.")) });
    } catch { fallo("No se pudo mover la pieza. Revisa la conexión."); }
  }

  // Soltar una pieza encima de otra: en el mismo día se pone en su sitio; en otro día, pasa a ese día
  async function reordenar(id: string, destino: Elemento<Pieza>) {
    const z = piezas.find((x) => x.id === id);
    if (!z || z.id === destino.id) return;
    if (z.datos.f !== destino.datos.f) return mover(id, destino.datos.f);
    const dia = enOrden(piezas.filter((x) => x.datos.f === z.datos.f));
    const antes = dia.map((x) => [x.id, x.datos.orden ?? null] as const);
    const hechos = await guardarOrden(col, dia, dia.indexOf(z), dia.indexOf(destino));
    if (hechos.length) toast(`«${z.datos.t}» cambia de sitio`, { deshacer: () => void Promise.all(antes.map(([i, o]) => col.cambiar(i, { orden: o }))).catch(() => fallo("No se pudo deshacer.")) });
  }
  const soltarEn = (z: Elemento<Pieza>) => ({
    encima: sobrePieza === z.id,
    sobre: () => { if (!arrastrada || arrastrada === z.id) return false; setSobrePieza(z.id); setSobre(null); return true; },
    fuera: () => setSobrePieza((s) => (s === z.id ? null : s)),
    alSoltar: () => { if (arrastrada) void reordenar(arrastrada, z); setArrastrada(null); setSobrePieza(null); },
  });

  const teclas = (e: React.KeyboardEvent) => {
    e.stopPropagation();
    if (e.key === "Enter") void crearRapida();
    if (e.key === "Escape") setNueva(null);
  };

  const creador = (i: number) => nueva && (
    <div
      onClick={(e) => e.stopPropagation()}
      className={`ventana absolute z-[6] w-[252px] cursor-default rounded-[14px] border border-borde-fuerte bg-panel p-2.5 shadow-[var(--sombra)] backdrop-blur-[20px] ${i % 7 >= 5 ? "right-1" : "left-1"} ${i >= 28 ? "bottom-1" : "top-8"}`}
    >
      <input id="pz-in" className="campo px-2.5 py-2 text-[13px]" autoFocus autoComplete="off" placeholder="Escribe y pulsa Enter" aria-label="Título de la pieza"
        value={nueva.txt} onChange={(e) => setNueva({ ...nueva, txt: e.target.value })} onKeyDown={teclas} />
      {!fijo && (
        <div className="mt-2 flex flex-wrap gap-[5px]" role="group" aria-label="Canal">
          {(Object.keys(CANALES_L) as CanalPieza[]).map((k) => {
            const { n, Ico } = CANALES_L[k];
            const on = nueva.canal === k;
            return <button key={k} type="button" aria-pressed={on} onClick={() => setNueva({ ...nueva, canal: k })}
              className={`${BT_CAL} ${on ? "border-primario bg-primario-suave text-primario" : "border-borde text-texto-2"}`}><Ico />{n}</button>;
          })}
        </div>
      )}
      <div className="mt-2 flex items-center gap-2">
        <label className="text-[12.5px] text-texto-3" htmlFor="pz-hora">Hora</label>
        <input type="time" id="pz-hora" className="campo w-auto px-2.5 py-2 text-[13px]" value={nueva.hora} onChange={(e) => setNueva({ ...nueva, hora: e.target.value })} onKeyDown={teclas} />
      </div>
      <div className="mt-2 flex items-center gap-1.5">
        <span className="text-[11.5px] text-texto-3">Enter guarda · Esc cierra</span>
        <button type="button" className={`${BT_CAL} ml-auto border-borde text-texto-2`} onClick={() => setNueva(null)}>Cerrar</button>
        <button type="button" className={`${BT_CAL} border-primario bg-primario-suave text-primario`} onClick={() => void crearRapida()}>Guardar</button>
      </div>
    </div>
  );

  const celdas = [];
  for (let i = 0; i < 42; i++) {
    const n = i - hueco + 1, dentro = n >= 1 && n <= diasMes, iso = `${y}-${p2(m + 1)}-${p2(n)}`;
    if (!dentro && i >= 35) break;
    if (!dentro) { celdas.push(<div key={i} className="min-h-[108px] rounded-[14px] border border-borde bg-panel-2 p-2 opacity-35" />); continue; }
    const esHoy = iso === hoy, encima = sobre === iso;
    celdas.push(
      <div
        key={i}
        data-fecha={iso}
        onClick={() => abrirRapida(iso)}
        onDragOver={(e) => { if (!arrastrada) return; e.preventDefault(); setSobre(iso); }}
        onDragLeave={() => setSobre((s) => (s === iso ? null : s))}
        onDrop={(e) => { if (!arrastrada) return; e.preventDefault(); setSobre(null); void mover(arrastrada, iso); setArrastrada(null); }}
        className={`group relative min-h-[108px] cursor-pointer rounded-[14px] border p-2 hover:border-borde-fuerte ${encima || esHoy ? "border-primario" : "border-borde"} ${encima ? "bg-primario-suave" : enLanz(iso) ? "bg-oro-suave" : "bg-panel-2"} ${esHoy ? "shadow-[inset_0_0_0_1px_var(--primario)]" : ""}`}
      >
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-bold text-texto-2">{n}</span>
          {esHoy && <span className={`chip ${TONOS.primario}`}>Hoy</span>}
          <button type="button" aria-label={`Añadir una pieza el ${n} de ${nombreMes}`} onClick={(e) => { e.stopPropagation(); abrirRapida(iso); }}
            className="ml-auto grid h-[22px] w-[22px] place-items-center rounded-[7px] text-texto-2 opacity-0 transition-opacity hover:bg-panel hover:text-primario focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100">
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
        {delDia(iso).map((z) => <BotonPieza key={z.id} z={z} alAbrir={alAbrir} alArrastrar={setArrastrada} soltar={soltarEn(z)} />)}
        {nueva?.f === iso && creador(i)}
      </div>,
    );
  }

  const mesIso = `${y}-${p2(m + 1)}`;
  const delMes = visibles.filter((z) => z.datos.f.startsWith(mesIso));
  const dias = [...new Set(delMes.map((z) => z.datos.f))].sort();
  const irMes = (k: number) => { const d = new Date(y, m + k, 1); setNueva(null); setMes({ y: d.getFullYear(), m: d.getMonth() }); };
  const anadir = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    alAbrir(null, { t: String(f.get("t")).trim(), f: String(f.get("f")) || L.datos.ini, canal: fijo ?? "historias" });
  };

  return (
    <>
      {!fijo && (
        <div className="mb-3.5 flex flex-wrap gap-2" role="group" aria-label="Qué canales se ven">
          {(Object.keys(CANALES_L) as CanalPieza[]).map((k) => {
            const { n, Ico, punto } = CANALES_L[k];
            const on = filtro[k];
            return (
              <button key={k} type="button" aria-pressed={on} onClick={() => setFiltro({ ...filtro, [k]: !on })}
                className={`inline-flex min-h-8 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] font-semibold ${on ? "border-borde-fuerte bg-panel-2 text-texto" : "border-borde text-texto-3"}`}>
                <i className={`block h-[9px] w-[9px] shrink-0 rounded-full ${punto} ${on ? "" : "opacity-35"}`} />
                <Ico className="h-3.5 w-3.5" aria-hidden="true" />{n}
                <span className="text-texto-3">{piezas.filter((z) => z.datos.canal === k).length}</span>
              </button>
            );
          })}
        </div>
      )}
      <div className="tarjeta p-4 sm:p-5">
        <div className="mb-3.5 flex flex-wrap items-center">
          <button type="button" className="grid h-9 w-9 place-items-center rounded-xl text-texto-2 hover:bg-panel-2" aria-label="Mes anterior" onClick={() => irMes(-1)}><ChevronLeft className="h-[18px] w-[18px]" /></button>
          <b className="min-w-40 text-center text-[17px]">{nombreMes[0].toUpperCase() + nombreMes.slice(1)} {y}</b>
          <button type="button" className="grid h-9 w-9 place-items-center rounded-xl text-texto-2 hover:bg-panel-2" aria-label="Mes siguiente" onClick={() => irMes(1)}><ChevronRight className="h-[18px] w-[18px]" /></button>
          <span className="ml-auto text-[12.5px] text-texto-3">
            Clic en un día para añadir · arrastra para cambiar de día o de orden · {fase ? `resaltada la fase «${fase[0]}»` : "los días del lanzamiento van resaltados"}
          </span>
        </div>
        <div className="overflow-x-auto max-[820px]:hidden">
          <div className="grid min-w-[720px] grid-cols-[repeat(7,minmax(100px,1fr))] gap-1.5">
            {DIAS.map((d) => <div key={d} className="px-2 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-texto-3">{d}</div>)}
            {celdas}
          </div>
        </div>
        <div className="hidden max-[820px]:block">
          <form className="mb-2 flex flex-wrap gap-2" onSubmit={anadir}>
            <input className="campo basis-full" name="t" placeholder="Añadir pieza…" aria-label="Título" />
            <input type="date" className="campo min-w-0 flex-1" name="f" defaultValue={L.datos.ini} aria-label="Día" />
            <button className="btn-primario px-3 py-1.5 text-[12.5px]"><Plus className="h-4 w-4" />Añadir</button>
          </form>
          {dias.length ? dias.map((f) => (
            <div key={f} className="border-b border-borde py-3">
              <b>{corto(f)}</b>
              {delDia(f).map((z) => <BotonPieza key={z.id} z={z} grande alAbrir={alAbrir} alArrastrar={() => {}} />)}
            </div>
          )) : <Vacio icono="calendar" texto="No hay piezas en este mes" />}
        </div>
      </div>
    </>
  );
}

// Ventana de una pieza (boceto aprobado por Cristian, 14 nov): a la izquierda el mensaje que se edita
// (título, datos en una fila, copy y flyer); a la derecha todos los mensajes de ese día, para pasar de uno a otro o añadir más.
const piezaNueva = (L: Elemento<Lanzamiento>, f: string, canal: CanalPieza, pre?: Partial<Pieza>): Pieza =>
  ({ l: L.id, canal, f, hora: "", t: "", q: "", est: "", copy: "", ...pre });
const CHIP_BASE = "inline-flex min-h-9 items-center gap-1.5 rounded-xl border px-3 text-[13.5px] font-semibold focus-within:border-primario";
const CHIP = `${CHIP_BASE} border-borde bg-panel text-texto-2 hover:border-borde-fuerte hover:text-texto`;
const CONTROL_CHIP = "cursor-pointer appearance-none bg-transparent font-semibold outline-none";

export function VentanaPieza({ L, col, id, pre, onCerrar }: { L: Elemento<Lanzamiento>; col: Col<Pieza>; id: string | null; pre?: Partial<Pieza>; onCerrar: () => void }) {
  const { perfiles } = usePerfiles();
  const [idAct, setIdAct] = useState<string | null>(id);
  const actual = idAct ? col.items.find((x) => x.id === idAct) : undefined;
  const [z, setZ] = useState<Pieza>(() => col.items.find((x) => x.id === id)?.datos ?? piezaNueva(L, isoDe(new Date()), "historias", pre));
  const [error, setError] = useState(false);
  const cambia = (c: Partial<Pieza>) => setZ((v) => ({ ...v, ...c }));
  const vacia = !idAct && !z.t.trim() && !z.copy.trim() && !z.media?.length;

  // Guarda el mensaje que se está editando (solo lo que cambia). false si falta el título o falla.
  async function persistir(): Promise<boolean> {
    if (vacia) return true;
    const t = z.t.trim();
    if (!t) { setError(true); document.getElementById("z-t")?.focus(); return false; }
    const datos: Pieza = { ...z, t, copy: z.copy.trim() };
    try {
      if (actual) {
        // Solo lo que cambia: si otro toca otro campo a la vez, no se pisa
        const cambios = Object.fromEntries(Object.entries(datos).filter(([k, v]) => actual.datos[k as keyof Pieza] !== v)) as Partial<Pieza>;
        if (Object.keys(cambios).length) await col.cambiar(actual.id, cambios);
        // Los archivos que se quitaron de la pieza ya guardada se borran del almacén (Cristian, 14 nov)
        if (cambios.media) borrarDelAlmacen(rutasDeArchivos(actual.datos.media).filter((x) => !rutasDeArchivos(datos.media).includes(x)));
      } else {
        const hecha = await col.crear(datos);
        setIdAct(hecha.id);
        toast(`${CANALES_L[datos.canal].n}: «${t}» añadida`, { deshacer: () => void col.borrar(hecha.id).catch(() => fallo("No se pudo deshacer.")) });
      }
      setError(false);
      return true;
    } catch { fallo(); return false; }
  }

  async function guardar(e: FormEvent) {
    e.preventDefault();
    if (await persistir()) onCerrar();
  }

  // Pasar a otro mensaje del día (o a uno nuevo): antes se guarda el que está abierto
  async function ir(destino: Elemento<Pieza> | null) {
    if (!(await persistir())) return;
    setIdAct(destino?.id ?? null);
    setZ(destino ? destino.datos : piezaNueva(L, z.f, z.canal === "nota" ? "whatsapp" : z.canal));
    setError(false);
    if (!destino) setTimeout(() => document.getElementById("z-t")?.focus(), 30);
  }

  async function quitar() {
    if (!actual) return;
    onCerrar();
    try {
      await col.borrar(actual.id);
      toast(`«${actual.datos.t}» quitada del calendario`, { deshacer: () => void col.crear(actual.datos).catch(() => fallo("No se pudo deshacer.")) });
    } catch { fallo("No se pudo quitar. Revisa la conexión."); }
  }

  const delDia = enOrden(col.items.filter((x) => x.datos.l === L.id && x.datos.f === z.f));
  const [arrastrado, setArrastrado] = useState<string | null>(null);
  const [encima, setEncima] = useState<string | null>(null);
  // Arrastrar un mensaje de la lista para cambiarlo de sitio (el mismo orden que el calendario)
  async function soltarMensaje(destino: string) {
    const desde = delDia.findIndex((x) => x.id === arrastrado), hasta = delDia.findIndex((x) => x.id === destino);
    setArrastrado(null); setEncima(null);
    if (desde < 0 || hasta < 0 || desde === hasta) return;
    const hechos = await guardarOrden(col, delDia, desde, hasta);
    // El que está abierto lleva su copia de los datos: se le pone el orden nuevo para que «Guardar» no lo pise
    const abierto = hechos.find(([x]) => x.id === idAct);
    if (abierto) cambia({ orden: abierto[1] });
  }

  // × de la lista: borra al instante (con «Deshacer»). Si es el que se edita, se abre otro del día o uno nuevo.
  async function borrarMensaje(el: Elemento<Pieza> | null) {
    const abrirOtro = (sin: string | null) => {
      const otro = delDia.find((x) => x.id !== sin);
      setIdAct(otro?.id ?? null);
      setZ(otro ? otro.datos : piezaNueva(L, z.f, z.canal === "nota" ? "whatsapp" : z.canal));
      setError(false);
    };
    if (!el) { if (delDia.length) abrirOtro(null); else onCerrar(); return; } // el nuevo sin guardar: se descarta
    if (el.id === idAct) abrirOtro(el.id);
    try {
      await col.borrar(el.id);
      toast(`«${el.datos.t}» borrado`, { deshacer: () => void col.crear(el.datos).catch(() => fallo("No se pudo deshacer.")) });
    } catch { fallo("No se pudo borrar. Revisa la conexión."); }
  }
  const canal = CANALES_L[z.canal];

  return (
    <Modal titulo={idAct ? "Pieza del calendario" : "Nueva pieza"} onCerrar={onCerrar} ancho="max-w-5xl">
      <form noValidate onSubmit={guardar} className="grid grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)] gap-x-6 max-[820px]:grid-cols-1">
        <div className="max-[820px]:order-2">
          <label className={ETIQUETA} htmlFor="z-t">Título *</label>
          <input className="campo !text-[17px] !font-semibold" id="z-t" autoFocus value={z.t} onChange={(e) => cambia({ t: e.target.value })} placeholder="Por ejemplo: Recordatorio de la clase" />
          {error && <div className={ERROR} role="alert">Escribe un título.</div>}

          {/* Los datos del mensaje en una fila de botones pequeños */}
          <div className="mb-1 mt-3 flex flex-wrap gap-2">
            <label className={`${CHIP_BASE} ${canal.tono} border-transparent`}>
              <canal.Ico className="h-[15px] w-[15px]" aria-hidden="true" />
              <select className={CONTROL_CHIP} aria-label="Canal" value={z.canal} onChange={(e) => cambia({ canal: e.target.value as CanalPieza })}>
                {(Object.keys(CANALES_L) as CanalPieza[]).map((k) => <option key={k} value={k}>{CANALES_L[k].n}</option>)}
              </select>
            </label>
            <label className={CHIP}>
              <CalendarDays className="h-[15px] w-[15px]" aria-hidden="true" />
              <input type="date" className={CONTROL_CHIP} aria-label="Día" value={z.f} onChange={(e) => e.target.value && cambia({ f: e.target.value })} />
            </label>
            <label className={CHIP}>
              <Clock className="h-[15px] w-[15px]" aria-hidden="true" />
              <input type="time" className={CONTROL_CHIP} aria-label="Hora (opcional)" value={z.hora} onChange={(e) => cambia({ hora: e.target.value })} />
            </label>
            <label className={CHIP}>
              <UserRound className="h-[15px] w-[15px]" aria-hidden="true" />
              <select className={CONTROL_CHIP} aria-label="Responsable (opcional)" value={z.q} onChange={(e) => cambia({ q: e.target.value as ClavePersona | "" })}>
                <option value="">Sin asignar</option>
                {(Object.keys(perfiles) as ClavePersona[]).map((k) => <option key={k} value={k}>{perfiles[k].nombre}</option>)}
              </select>
            </label>
            <label className={CHIP}>
              <CircleDot className="h-[15px] w-[15px]" aria-hidden="true" />
              <select className={CONTROL_CHIP} aria-label="Estado (opcional)" value={z.est} onChange={(e) => cambia({ est: e.target.value as Pieza["est"] })}>
                <option value="">Sin estado</option>
                {(Object.keys(EST_P) as (keyof typeof EST_P)[]).map((k) => <option key={k} value={k}>{EST_P[k]}</option>)}
              </select>
            </label>
          </div>

          <label className={ETIQUETA} htmlFor="z-copy">Texto o copy</label>
          <textarea className="campo min-h-[270px] text-[15px] leading-relaxed" id="z-copy" rows={12} value={z.copy} onChange={(e) => cambia({ copy: e.target.value })} placeholder="El mensaje, el guion o la idea" />
          <MediaDePieza media={z.media ?? []} guardadas={rutasDeArchivos(actual?.datos.media)} alCambiar={(media) => cambia({ media })} />
        </div>

        {/* Todos los mensajes de ese día, de cualquier canal */}
        <aside className="self-start rounded-[20px] border border-borde bg-panel p-4 max-[820px]:order-1 max-[820px]:mb-2" aria-label={`Mensajes del ${corto(z.f)}`}>
          <div className="mb-3 flex items-baseline">
            <span className="titulo-seccion">Mensajes del {corto(z.f)}</span>
            <span className="ml-auto text-xs text-texto-3">{delDia.length + (idAct ? 0 : 1)}</span>
          </div>
          {[...delDia.map((x) => ({ id: x.id as string | null, d: x.id === idAct ? z : x.datos, el: x })), ...(idAct ? [] : [{ id: null, d: z, el: null }])].map((m, i) => {
            const on = m.id === idAct;
            const C = CANALES_L[m.d.canal];
            return (
              <div key={m.id ?? "nuevo"}
                draggable={!!m.id} title={m.id ? "Arrastra para cambiar el orden" : undefined}
                onDragStart={(e) => { e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", m.id ?? ""); setArrastrado(m.id); }}
                onDragEnd={() => { setArrastrado(null); setEncima(null); }}
                onDragOver={(e) => { if (!arrastrado || !m.id || arrastrado === m.id) return; e.preventDefault(); setEncima(m.id); }}
                onDragLeave={() => setEncima((s) => (s === m.id ? null : s))}
                onDrop={(e) => { if (!m.id) return; e.preventDefault(); void soltarMensaje(m.id); }}
                className={`mb-2 overflow-hidden rounded-[14px] border ${on ? "border-primario bg-primario-suave" : "border-borde"} ${encima === m.id ? "ring-2 ring-primario" : ""} ${arrastrado === m.id ? "opacity-40" : ""}`}>
                <div className="flex items-center pr-1.5">
                  <button type="button" onClick={() => { if (!on) void ir(m.el); }} aria-expanded={on}
                    className="flex min-w-0 flex-1 items-center gap-2 py-2.5 pl-3 pr-1 text-left text-sm font-semibold">
                    <ChevronRight className={`h-4 w-4 shrink-0 transition-transform ${on ? "rotate-90 text-primario" : "text-texto-3"}`} aria-hidden="true" />
                    <span className={`grid h-[22px] w-[22px] shrink-0 place-items-center rounded-md text-[11px] ${C.tono}`}>{i + 1}</span>
                    <span className="min-w-0 flex-1 truncate">{m.d.t || "Mensaje nuevo"}</span>
                    <span className="text-xs font-medium text-texto-3">{m.d.hora || "—"}</span>
                  </button>
                  <button type="button" onClick={() => void borrarMensaje(m.el)} aria-label={`Borrar «${m.d.t || "mensaje nuevo"}»`} title="Borrar mensaje"
                    className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-texto-3 hover:bg-mal-suave hover:text-mal">
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                {on && (
                  <div className="px-3 pb-3 pl-[42px] text-[13px] leading-normal text-texto-2">
                    {m.d.copy ? (m.d.copy.length > 90 ? m.d.copy.slice(0, 90) + "…" : m.d.copy) : <span className="text-texto-3">Sin copy todavía</span>}
                    {!!m.d.media?.length && <div className="mt-1.5 text-xs text-oro">{m.d.media.map((x) => x.nombre).join(" · ")}</div>}
                  </div>
                )}
              </div>
            );
          })}
          <button type="button" onClick={() => void ir(null)}
            className="mt-1 w-full rounded-[14px] border border-dashed border-primario/50 px-3 py-3 text-sm font-bold text-primario hover:bg-primario-suave">
            <Plus className="mr-1 inline h-4 w-4" aria-hidden="true" />Añadir mensaje
          </button>
        </aside>

        <div className="col-span-full mt-5 flex flex-wrap gap-2 max-[820px]:order-3">
          {actual && <button type="button" className="btn-secundario" onClick={() => void quitar()}><Trash2 className="h-4 w-4" />Quitar</button>}
          <button type="button" className="btn-secundario ml-auto" onClick={onCerrar}>Cancelar</button>
          <button className="btn-primario" type="submit">Guardar</button>
        </div>
      </form>
    </Modal>
  );
}

const MEDIA_MAX = 10 * 1024 * 1024; // tope del cajón `archivos`
const rutasDeArchivos = (m?: MediaPieza[]) => (m ?? []).filter((x) => x.tipo !== "link").map((x) => x.ruta);
// shortcut: si el borrado del almacén falla, el archivo se queda (no molesta); solo se avisa en la consola
const borrarDelAlmacen = (rutas: string[]) => {
  if (rutas.length) void navegador().storage.from("archivos").remove(rutas).then(({ error }) => { if (error) console.error("[piezas] no se pudo borrar del almacén:", error.message); });
};
const tipoDeArchivo = (f: File): MediaPieza["tipo"] =>
  f.type.startsWith("image/") ? "imagen" : f.type.startsWith("audio/") ? "audio" : f.type.startsWith("video/") ? "video" : "archivo";

// Archivos y links de la pieza: los archivos se suben al cajón privado y se ve con enlaces firmados de 1 hora.
// Al quitar: si el archivo aún no estaba guardado en la pieza, se borra del almacén al momento; si ya estaba, al guardar.
// shortcut: lo que se sube y luego se cancela la ventana sin guardar se queda en el almacén.
export function MediaDePieza({ media, guardadas, alCambiar }: { media: MediaPieza[]; guardadas: string[]; alCambiar: (m: MediaPieza[]) => void }) {
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [subiendo, setSubiendo] = useState(false);
  const [link, setLink] = useState<{ url: string; nombre: string } | null>(null);
  const archivo = useRef<HTMLInputElement>(null);
  const rutas = media.filter((m) => m.tipo !== "link").map((m) => m.ruta).join("|");

  useEffect(() => {
    const faltan = rutas ? rutas.split("|") : [];
    if (!faltan.length) return;
    let vivo = true;
    void navegador().storage.from("archivos").createSignedUrls(faltan, 3600).then(({ data }) => {
      if (vivo && data) setUrls(Object.fromEntries(data.filter((x) => x.signedUrl && x.path).map((x) => [x.path as string, x.signedUrl as string])));
    });
    return () => { vivo = false; };
  }, [rutas]);

  const subir = async (f: File) => {
    if (f.size > MEDIA_MAX) return toast("El archivo pasa de 10 MB", { tipo: "error" });
    setSubiendo(true);
    const ruta = `adjuntos/piezas/${Date.now()}-${f.name.replace(/[^\w.\-]+/g, "_")}`;
    const { error } = await navegador().storage.from("archivos").upload(ruta, f);
    setSubiendo(false);
    if (error) return toast("No se pudo subir el archivo. Inténtalo de nuevo.", { tipo: "error" });
    alCambiar([...media, { nombre: f.name, ruta, tipo: tipoDeArchivo(f) }]);
  };

  const anadirLink = () => {
    const url = urlValida(link?.url ?? "");
    if (!url) return toast("Ese link no vale: tiene que ser https://…", { tipo: "error" });
    alCambiar([...media, { nombre: link?.nombre.trim() || url.replace(/^https:\/\//, ""), ruta: url, tipo: "link" }]);
    setLink(null);
  };

  return (
    <div>
      <div className={ETIQUETA}>Archivos y links</div>
      <div className="space-y-2.5">
        {media.map((m, i) => (
          <div key={m.ruta} className="relative overflow-hidden rounded-[14px] border border-borde bg-panel-2">
            {/* eslint-disable-next-line @next/next/no-img-element -- enlace firmado y temporal del cajón privado: next/image no aplica */}
            {m.tipo === "imagen" && urls[m.ruta] && <img src={urls[m.ruta]} alt={m.nombre} className="max-h-[320px] w-full object-contain" />}
            {m.tipo === "video" && urls[m.ruta] && <video src={urls[m.ruta]} controls className="max-h-[320px] w-full" />}
            {m.tipo === "audio" && urls[m.ruta] && <audio src={urls[m.ruta]} controls className="w-full p-2" />}
            <div className="flex items-center gap-2 px-3 py-2 text-[13px] text-texto-2">
              {m.tipo === "link" ? <Link2 className="h-3.5 w-3.5 shrink-0 text-texto-3" /> : <FileText className="h-3.5 w-3.5 shrink-0 text-texto-3" />}
              {m.tipo === "link" ? <a href={m.ruta} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1 truncate hover:underline">{m.nombre}</a>
                : urls[m.ruta] ? <a href={urls[m.ruta]} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1 truncate hover:underline">{m.nombre}</a> : <span className="min-w-0 flex-1 truncate">{m.nombre}</span>}
              <button type="button" onClick={() => { alCambiar(media.filter((_, j) => j !== i)); if (m.tipo !== "link" && !guardadas.includes(m.ruta)) borrarDelAlmacen([m.ruta]); }} aria-label={`Quitar ${m.nombre}`} title="Quitar"
                className="grid h-6 w-6 place-items-center rounded-full text-texto-3 hover:bg-mal-suave hover:text-mal"><X className="h-3.5 w-3.5" /></button>
            </div>
          </div>
        ))}
        {link && (
          <div className="flex flex-wrap gap-2 rounded-[14px] border border-borde bg-panel-2 p-2.5">
            <input className="campo min-w-0 flex-[2_1_200px]" autoFocus type="url" placeholder="https://…" aria-label="Link" value={link.url}
              onChange={(e) => setLink({ ...link, url: e.target.value })} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); anadirLink(); } }} />
            <input className="campo min-w-0 flex-[1_1_140px]" placeholder="Nombre (opcional)" aria-label="Nombre del link" maxLength={80} value={link.nombre}
              onChange={(e) => setLink({ ...link, nombre: e.target.value })} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); anadirLink(); } }} />
            <button type="button" className="btn-primario px-3 py-2 text-[13px]" onClick={anadirLink}>Añadir</button>
            <button type="button" className="btn-secundario px-3 py-2 text-[13px]" onClick={() => setLink(null)}>Cancelar</button>
          </div>
        )}
        <div className="flex gap-2.5 max-[520px]:flex-col">
          <button type="button" disabled={subiendo} onClick={() => archivo.current?.click()}
            className="flex flex-1 items-center justify-center gap-2 rounded-[14px] border border-dashed border-borde-fuerte px-3 py-4 text-[13.5px] font-semibold text-texto-2 hover:bg-panel-2 hover:text-texto disabled:opacity-60">
            <Upload className="h-4 w-4" />{subiendo ? "Subiendo…" : "Subir archivo (hasta 10 MB)"}
          </button>
          {!link && (
            <button type="button" onClick={() => setLink({ url: "", nombre: "" })}
              className="flex flex-1 items-center justify-center gap-2 rounded-[14px] border border-dashed border-borde-fuerte px-3 py-4 text-[13.5px] font-semibold text-texto-2 hover:bg-panel-2 hover:text-texto">
              <Link2 className="h-4 w-4" />Añadir link
            </button>
          )}
        </div>
        <input ref={archivo} type="file" hidden
          onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void subir(f); }} />
      </div>
    </div>
  );
}
