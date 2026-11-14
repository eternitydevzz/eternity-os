"use client";

import { useState } from "react";
import {
  CalendarDays, Check, Circle, CircleDot, Clapperboard, FolderOpen, Columns3, Layers, LayoutDashboard, ListChecks, MessageCircle, Pencil, Plus, Smartphone, type LucideIcon,
} from "lucide-react";
import { CalendarioLanz, VentanaPieza } from "@/components/lanzamientos/calendario";
import { Checklist } from "@/components/lanzamientos/checklist";
import { DocumentosLanz } from "@/components/lanzamientos/documentos";
import { EditarFases } from "@/components/lanzamientos/editar-fases";
import { enRango, fasesDeLanz } from "@/components/lanzamientos/fases";
import { toast } from "@/components/toasts";
import { moverEn } from "@/lib/orden";
import { Resumen } from "@/components/lanzamientos/resumen";
import { Selector } from "@/components/lanzamientos/selector";
import { Tablero } from "@/components/tablero";
import { nuevaTarea } from "@/components/tareas/nueva";
import { Cabecera } from "@/components/ui";
import { Vacio } from "@/components/vacio";
import { useColeccion } from "@/lib/datos/coleccion";
import { useTareas } from "@/lib/datos/tareas";
import { corto, isoDe } from "@/lib/formato";
import type { CanalPieza, CheckLanzamiento, Lanzamiento, Pieza } from "@/lib/tipos";

// Lanzamientos (maqueta 2045-2229): selector, 7 pestañas y filtro por fase
const PEST_L: [string, string, LucideIcon][] = [
  ["resumen", "Resumen", LayoutDashboard], ["calendario", "Calendario", CalendarDays], ["historias", "Historias", Smartphone],
  ["reels", "Reels", Clapperboard], ["whatsapp", "WhatsApp", MessageCircle], ["checklist", "Checklist", ListChecks], ["documentos", "Documentos", FolderOpen], ["tareas", "Tareas", Columns3],
];
const CANALES = ["historias", "reels", "whatsapp"];

export default function Pagina() {
  const colL = useColeccion<Lanzamiento>("lanzamiento");
  const colP = useColeccion<Pieza>("pieza");
  const colC = useColeccion<CheckLanzamiento>("check_lanzamiento");
  const { tareas } = useTareas();
  const [sel, setSel] = useState<string | null>(null);
  const [pest, setPest] = useState("resumen");
  const [iFase, setIFase] = useState<number | null>(null);
  const [pieza, setPieza] = useState<{ id: string | null; pre?: Partial<Pieza> } | null>(null);
  const [editandoFases, setEditandoFases] = useState(false);
  const [arrastrada, setArrastrada] = useState<number | null>(null);

  const hoy = isoDe(new Date());
  const lanzs = [...colL.items].sort((a, b) => a.datos.ini.localeCompare(b.datos.ini));
  // Sin elegir: el primero que no ha terminado (o el último)
  const L = lanzs.find((l) => l.id === sel) ?? lanzs.find((l) => l.datos.fin >= hoy) ?? lanzs.at(-1);
  const elegir = (id: string) => { setSel(id); setIFase(null); };
  const alPestana = (p: string) => setPest(p);
  const abrirPieza = (id: string | null, pre?: Partial<Pieza>) => setPieza({ id, pre });
  const titulo = <Cabecera titulo="Lanzamientos" subtitulo={`${lanzs.length} lanzamiento${lanzs.length === 1 ? "" : "s"}`} />;
  const selector = <Selector lanzs={lanzs} L={L} alElegir={elegir} alCrear={(id) => { elegir(id); setPest("resumen"); }} colL={colL} colP={colP} colC={colC} />;

  if (!L) return <div className="space-y-5">{titulo}{selector}{!colL.cargando && <Vacio icono="rocket" texto="Sin datos" />}</div>;

  const fases = fasesDeLanz(L.datos), fase = iFase == null ? null : fases[iFase];
  const pz = colP.items.filter((z) => z.datos.l === L.id), checks = colC.items.filter((c) => c.datos.l === L.id);
  const ts = tareas.filter((t) => t.lanzamiento_id === L.id);
  const pzF = fase ? pz.filter((z) => enRango(fase, z.datos.f)) : pz, tsF = fase ? ts.filter((t) => enRango(fase, t.fecha)) : ts;
  const sinDia = fase ? ts.filter((t) => !t.fecha).length : 0;
  const hechos = ts.filter((t) => t.estado === "hecho").length + checks.filter((c) => c.datos.hecha).length + pz.filter((z) => z.datos.est === "publicada").length;
  const total = ts.length + checks.length + pz.length;
  const esCal = pest === "calendario" || CANALES.includes(pest);
  const elegirFase = (i: number | null) => setIFase(i);
  // Pestañas en el orden guardado en el lanzamiento (para los 3); las que falten, al final
  const guardadas = L.datos.pestanas ?? [];
  const pestanas = [...PEST_L].sort((a, b) => {
    const ia = guardadas.indexOf(a[0]), ib = guardadas.indexOf(b[0]);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });
  const soltarPestana = (hasta: number) => {
    if (arrastrada === null || arrastrada === hasta) return setArrastrada(null);
    const orden = moverEn(pestanas.map(([k]) => k), arrastrada, hasta);
    setArrastrada(null);
    colL.cambiar(L.id, { pestanas: orden }).catch(() => toast("No se pudo cambiar el orden.", { tipo: "error" }));
  };
  const guardarFases = (nuevas: Lanzamiento["fases"]) => {
    const antes = L.datos.fases ?? null;
    setEditandoFases(false);
    setIFase(null);
    colL.cambiar(L.id, { fases: nuevas }).then(
      () => toast(nuevas ? "Fases guardadas" : "Fases automáticas", { deshacer: () => void colL.cambiar(L.id, { fases: antes }) }),
      () => toast("No se pudieron guardar las fases.", { tipo: "error" }),
    );
  };
  // Si una pieza se crea o se mueve a un día fuera de la fase elegida, se quita el filtro para que se vea
  // (antes se guardaba y se quedaba oculta: parecía que no se había creado; Cristian, 14 nov)
  const verSiFuera = (dia?: string) => { if (fase && dia && !enRango(fase, dia)) setIFase(null); };
  const colPVista: typeof colP = {
    ...colP,
    crear: async (d) => { const r = await colP.crear(d); verSiFuera(d.f); return r; },
    cambiar: async (id, c) => { await colP.cambiar(id, c); verSiFuera(c.f); },
  };

  return (
    <div>
      {titulo}
      {selector}
      <div className="mb-[30px] mt-7 flex flex-wrap items-end gap-2 border-b border-borde">
        <div className="inline-flex flex-wrap gap-2.5" role="tablist">
          {pestanas.map(([k, n, I], i) => {
            const on = pest === k;
            return (
              <button key={k} type="button" role="tab" aria-selected={on} onClick={() => setPest(k)}
                draggable title="Arrastra para cambiar el orden"
                onDragStart={(e) => { e.dataTransfer.effectAllowed = "move"; setArrastrada(i); }}
                onDragOver={(e) => { if (arrastrada !== null) e.preventDefault(); }}
                onDrop={(e) => { e.preventDefault(); soltarPestana(i); }}
                onDragEnd={() => setArrastrada(null)}
                className={`${arrastrada === i ? "opacity-40" : ""} cursor-grab -mb-px flex min-h-9 items-center gap-2 border-b-2 px-1.5 pb-3.5 pt-2.5 text-[15px] font-semibold ${on ? "border-primario text-texto" : "border-transparent text-texto-3 hover:text-texto"}`}>
                <I className={`h-[17px] w-[17px] ${on ? "text-primario" : ""}`} aria-hidden="true" />{n}
              </button>
            );
          })}
        </div>
        <span className="ml-auto pb-2.5">
          {esCal && (
            <button type="button" className="btn-primario px-3 py-1.5 text-[12.5px]" onClick={() => abrirPieza(null, { canal: (pest === "calendario" ? "historias" : pest) as CanalPieza, f: L.datos.ini })}>
              <Plus className="h-4 w-4" />Nueva pieza
            </button>
          )}
          {pest === "tareas" && (
            <button type="button" className="btn-primario px-3 py-1.5 text-[12.5px]" onClick={() => nuevaTarea({ lanzamiento_id: L.id })}><Plus className="h-4 w-4" />Nueva tarea</button>
          )}
        </span>
      </div>

      <div className="-mt-2 mb-6 grid grid-cols-[auto_repeat(4,minmax(0,1fr))_auto] gap-2.5 max-[820px]:grid-cols-2 max-[820px]:gap-1.5" role="group" aria-label="Ver una fase del lanzamiento">
        <BotonFase sel={iFase == null} onClick={() => elegirFase(null)} Ico={Layers} n="Todo" />
        {fases.map((f, i) => {
          const activa = enRango(f, hoy), pasada = hoy > f[2];
          const cuenta = pz.filter((z) => enRango(f, z.datos.f)).length + ts.filter((t) => enRango(f, t.fecha)).length;
          return (
            <BotonFase key={i} sel={iFase === i} activa={activa} pasada={pasada} Ico={pasada ? Check : activa ? CircleDot : Circle} n={f[0]}
              rango={f[1] ? `${corto(f[1])} – ${corto(f[2])}` : `hasta el ${corto(f[2])}`} cuenta={cuenta}
              title={`Ver solo lo de «${f[0]}»: ${cuenta} entre piezas y tareas`} onClick={() => elegirFase(iFase === i ? null : i)} />
          );
        })}
        <button type="button" className="btn-secundario self-center px-2.5 py-2 max-[820px]:col-span-2" title="Cambiar nombre y fechas de las fases"
          aria-label="Editar fases" onClick={() => setEditandoFases(true)}>
          <Pencil className="h-4 w-4" aria-hidden="true" /><span className="min-[821px]:sr-only">Editar fases</span>
        </button>
      </div>
      {editandoFases && (
        <EditarFases fases={fases} alGuardar={guardarFases} alAutomaticas={() => guardarFases(null)} onCerrar={() => setEditandoFases(false)} />
      )}

      {fase && pest !== "tareas" && (
        <div className="-mt-2 mb-5 flex flex-wrap items-center gap-2 rounded-[14px] border border-oro/40 bg-oro-suave px-3.5 py-2.5 text-[13.5px] font-semibold text-oro" role="status">
          Solo ves la fase «{fase[0]}» ({fase[1] ? `${corto(fase[1])} – ${corto(fase[2])}` : `hasta el ${corto(fase[2])}`}). Lo de otros días está oculto, no borrado.
          <button type="button" className="btn-secundario ml-auto px-3 py-1 text-[12.5px]" onClick={() => elegirFase(null)}>Ver todo</button>
        </div>
      )}
      {pest === "resumen" && (
        <Resumen L={L} pz={pz} pzF={pzF} nTareas={ts.length} hechos={hechos} total={total} fase={fase} alAbrir={abrirPieza} alPestana={alPestana} />
      )}
      {esCal && (
        // La clave hace que al cambiar de lanzamiento, fase o pestaña el mes vuelva al de la fase o al del inicio
        <CalendarioLanz key={`${L.id}-${iFase}-${pest}`} L={L} piezas={pz} col={colPVista} fijo={pest === "calendario" ? undefined : (pest as CanalPieza)} fase={fase} alAbrir={abrirPieza} />
      )}
      {pest === "documentos" && <DocumentosLanz L={L} colL={colL} pz={pzF} ts={tsF} alAbrirPieza={(id) => abrirPieza(id)} />}
      {pest === "checklist" && <Checklist L={L} checks={checks} fase={fase} col={colC} />}
      {pest === "tareas" && (
        <>
          {sinDia > 0 && (
            <div className="mb-3.5 text-[12.5px] text-texto-3">
              {sinDia} tarea{sinDia === 1 ? "" : "s"} del lanzamiento no {sinDia === 1 ? "tiene" : "tienen"} día exacto y no {sinDia === 1 ? "sale" : "salen"} al filtrar por fase.
            </div>
          )}
          {tsF.length ? <Tablero tareas={tsF} /> : fase ? <Vacio icono="inbox" texto="Esta fase no tiene tareas con fecha." />
            : <Vacio icono="inbox" texto="Este lanzamiento aún no tiene tareas." boton={
              <button type="button" className="btn-secundario px-3 py-[7px] text-[12.5px]" onClick={() => nuevaTarea({ lanzamiento_id: L.id })}><Plus className="h-4 w-4" />Nueva tarea</button>} />}
        </>
      )}
      {pieza && <VentanaPieza key={pieza.id ?? "nueva"} L={L} col={colPVista} id={pieza.id} pre={pieza.pre} onCerrar={() => setPieza(null)} />}
    </div>
  );
}

function BotonFase({ sel, activa, pasada, Ico, n, rango, cuenta, title, onClick }: {
  sel: boolean; activa?: boolean; pasada?: boolean; Ico: LucideIcon; n: string; rango?: string; cuenta?: number; title?: string; onClick: () => void;
}) {
  return (
    <button type="button" aria-pressed={sel} title={title} onClick={onClick}
      className={`flex min-w-0 items-center gap-2 rounded-b-xl border-t-2 px-3.5 py-[11px] text-left text-[13px] text-texto-3 transition-colors hover:bg-panel-2 max-[820px]:px-2.5 max-[820px]:py-[9px] ${activa ? "border-primario" : pasada ? "border-ok" : "border-borde-fuerte"} ${sel ? "bg-panel-2 shadow-[inset_0_0_0_1px_var(--borde-fuerte)]" : ""}`}>
      <Ico className={`h-3.5 w-3.5 shrink-0 ${activa ? "text-primario" : pasada ? "text-ok" : ""}`} aria-hidden="true" />
      <b className={`whitespace-nowrap font-semibold ${sel ? "text-texto" : "text-texto-2"}`}>{n}</b>
      {rango && <span className="truncate text-xs">{rango}</span>}
      {cuenta != null && <span className={`ml-auto shrink-0 rounded-full px-[7px] py-px text-[11px] font-semibold ${sel ? "bg-primario text-white" : "bg-panel-2"}`}>{cuenta}</span>}
    </button>
  );
}
