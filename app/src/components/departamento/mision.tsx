"use client";

import { useEffect, useRef } from "react";
import { Check, Flame, Trophy } from "lucide-react";
import { Pila } from "@/components/avatar";
import { ordenFoco, useMover } from "@/components/tablero";
import { abrirTarea } from "@/components/tareas/ficha";
import { DEPARTAMENTOS, METRICAS } from "@/lib/constantes";
import { useColeccion } from "@/lib/datos/coleccion";
import { useMetricas } from "@/lib/datos/metricas";
import { useTareas } from "@/lib/datos/tareas";
import { corto, desdeIso, dinero, entero, isoDe } from "@/lib/formato";
import type { Departamento, MetaSemana, Mision as DatosMision, Tarea } from "@/lib/tipos";

// Misión de hoy, puntos, nivel, racha y metas de la semana (maqueta 1883, 1916-1952).
// Puntos solo de tareas reales hechas: sin puntos de partida inventados (XP_BASE = 0).
const XP_P = { 1: 30, 2: 20, 3: 10 } as const;
const XP_NIVEL = 250;
const C2 = 2 * Math.PI * 27;

// Días seguidos con al menos una tarea hecha. Si hoy aún no hay ninguna, cuenta desde ayer (la racha sigue viva).
export function racha(hechos: string[], hoy: string): number {
  const dias = new Set(hechos.map((h) => isoDe(new Date(h))));
  const d = desdeIso(hoy);
  if (!dias.has(hoy)) d.setDate(d.getDate() - 1);
  let n = 0;
  while (dias.has(isoDe(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

// Mismo formato que la maqueta (mkFmt, línea 1891)
const fmt = (k: string, v: number) => METRICAS[k]?.[1] === "%" ? `${Math.round(v * 100)} %` : METRICAS[k]?.[1] === "$" ? dinero(v) : entero(v);

// `hecho_en` lo pone la base al pasar a «Hecho» (data-model.md); no está en el tipo compartido Tarea
const hechoEn = (t: Tarea) => (t as Tarea & { hecho_en?: string | null }).hecho_en ?? null;

export function Mision({ d }: { d: Departamento }) {
  const { tareas, cargando } = useTareas();
  const misiones = useColeccion<DatosMision>("mision");
  const metas = useColeccion<MetaSemana>("meta_semana");
  const mover = useMover();
  const hoy = isoDe(new Date());
  const hace7 = new Date(); hace7.setDate(hace7.getDate() - 6);
  const desde = isoDe(hace7);
  const { valor } = useMetricas(desde, hoy);

  const todas = tareas.filter((t) => t.departamento === d);
  const guardada = misiones.items.find((x) => x.datos.d === d);
  const vale = !!guardada && guardada.datos.f === hoy && guardada.datos.ids.every((id) => tareas.some((t) => t.id === id));
  const nuevas = todas.filter((t) => t.estado !== "hecho").sort(ordenFoco).slice(0, 3).map((t) => t.id);
  const ids = vale && guardada ? guardada.datos.ids : nuevas;

  // La misión se fija una vez al día: así el anillo se rellena al completar, en vez de cambiar de tareas
  const pedido = useRef("");
  useEffect(() => {
    if (cargando || misiones.cargando || vale) return;
    const clave = `${d}|${hoy}|${nuevas.join()}`;
    if (pedido.current === clave) return;
    pedido.current = clave;
    (guardada ? misiones.cambiar(guardada.id, { f: hoy, ids: nuevas }) : misiones.crear({ d, f: hoy, ids: nuevas }).then(() => {}))
      .catch((e: unknown) => console.error("[misión] no se pudo guardar:", e));
  }, [cargando, misiones, vale, guardada, d, hoy, nuevas]);

  const obj = ids.map((id) => tareas.find((t) => t.id === id)).filter((t): t is Tarea => !!t);
  const hechos = obj.filter((t) => t.estado === "hecho").length;
  const pct = hechos / (obj.length || 1);
  const xp = todas.filter((t) => t.estado === "hecho").reduce((a, t) => a + XP_P[t.prioridad], 0);
  const nivel = Math.floor(xp / XP_NIVEL) + 1;
  const dentro = xp % XP_NIVEL;
  const dias = racha(todas.map(hechoEn).filter((h): h is string => !!h), hoy);
  const frase = !obj.length ? `No queda nada pendiente en ${DEPARTAMENTOS[d].nombre}.`
    : pct === 1 ? "Día completado. Lo que hagáis ahora es extra."
    : hechos === 0 ? "Tres objetivos para hoy. Empezad por el primero."
    : hechos === obj.length - 1 ? "Solo queda uno. A por él." : "Uno menos. Seguid así.";

  const listaMetas = (metas.items.find((x) => x.datos.d === d)?.datos.metas ?? []).map(([n, k, o]) => {
    const v = k ? valor(k, desde, hoy) : null;
    if (!k || v === null) return { n, p: 0, txt: "Sin datos" };
    const inv = METRICAS[k]?.[2] === "inv";
    return { n, p: Math.min(1, inv ? o / v : v / o), txt: inv || METRICAS[k]?.[1] === "%" ? `${fmt(k, v)} ahora` : `${fmt(k, v)} de ${fmt(k, o)}` };
  });

  return (
    <div className="tarjeta mb-4 grid grid-cols-[236px_minmax(0,1fr)_290px] overflow-hidden max-[1180px]:grid-cols-[220px_minmax(0,1fr)] max-[820px]:grid-cols-1 [&>div]:min-w-0 [&>div]:px-4 [&>div]:py-3">
      <div className="flex items-center gap-3">
        <div className="relative h-16 w-16 shrink-0" role="progressbar" aria-valuenow={hechos} aria-valuemin={0} aria-valuemax={obj.length || 1} aria-label="Objetivos de hoy completados">
          <svg viewBox="0 0 64 64" className="h-full w-full -rotate-90">
            <circle cx="32" cy="32" r="27" fill="none" stroke="var(--panel-2)" strokeWidth="6" />
            <circle cx="32" cy="32" r="27" fill="none" opacity={pct ? 1 : 0} stroke={pct === 1 ? "var(--ok)" : "var(--primario)"} strokeWidth="6" strokeLinecap="round" strokeDasharray={`${(C2 * pct).toFixed(1)} ${C2.toFixed(1)}`} />
          </svg>
          <div className="absolute inset-0 grid place-content-center text-center"><b className="text-[17px] font-semibold leading-none tracking-[-0.03em]">{hechos}/{obj.length}</b></div>
        </div>
        <div className="min-w-0">
          <span className="titulo-seccion">Misión de hoy</span>
          <div className="mb-1.5 mt-[3px] text-[13px] font-semibold leading-[1.3]">{frase}</div>
          <span className="chip bg-oro-suave text-oro"><Flame className="h-[13px] w-[13px]" />{dias ? `Racha de ${dias} día${dias === 1 ? "" : "s"}` : "Sin racha todavía"}</span>
        </div>
      </div>
      <div className="border-l border-borde max-[820px]:border-l-0 max-[820px]:border-t">
        {obj.map((t) => (
          <div
            key={t.id}
            role="button"
            tabIndex={0}
            onClick={() => abrirTarea(t.id)}
            onKeyDown={(e) => { if (e.key === "Enter") abrirTarea(t.id); }}
            title={t.titulo}
            aria-label={`${t.id}: ${t.titulo}`}
            className="group mt-[5px] flex min-h-9 cursor-pointer items-center gap-2.5 rounded-[10px] border border-borde bg-panel-2 px-2 py-[5px] first:mt-0"
          >
            <button
              aria-label={`${t.estado === "hecho" ? "Desmarcar" : "Marcar"} ${t.id} como hecha`}
              onClick={(e) => { e.stopPropagation(); void mover(t, t.estado === "hecho" ? "pendiente" : "hecho"); }}
              className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 transition-all ${t.estado === "hecho" ? "border-ok bg-ok text-white" : "border-borde-fuerte text-transparent hover:border-ok hover:text-ok"}`}
            ><Check className="h-[13px] w-[13px]" /></button>
            <span className={`min-w-0 flex-1 truncate text-[13.5px] font-semibold group-hover:text-primario ${t.estado === "hecho" ? "text-texto-3 line-through" : ""}`}>{t.titulo}</span>
            {t.fecha && <span className="whitespace-nowrap text-xs text-texto-3">{corto(t.fecha)}</span>}
            <Pila claves={t.responsables} />
            <span className="whitespace-nowrap text-xs font-bold text-oro">+{XP_P[t.prioridad]}</span>
          </div>
        ))}
        {!obj.length && <div className="text-[13px] text-texto-3">Nada pendiente. ¡Buen trabajo!</div>}
      </div>
      <div className="border-l border-borde max-[1180px]:col-span-full max-[1180px]:border-l-0 max-[1180px]:border-t">
        <div className="flex items-center gap-1.5 text-[13px]">
          <Trophy className="h-3.5 w-3.5 text-oro" /><b>Nivel {nivel}</b>
          <span className="ml-auto text-xs text-texto-3">{dentro} de {XP_NIVEL} pts</span>
        </div>
        <div className="mt-[5px] h-1.5 overflow-hidden rounded-[9px] bg-panel-2" role="progressbar" aria-valuenow={dentro} aria-valuemin={0} aria-valuemax={XP_NIVEL} aria-label={`Puntos del nivel ${nivel}`}>
          <i className="block h-full rounded-[9px] bg-linear-90 from-oro to-primario" style={{ width: `${(dentro / XP_NIVEL) * 100}%` }} />
        </div>
        {listaMetas.map(({ n, p, txt }) => (
          <div key={n} className="mt-[7px]">
            <div className="flex items-center gap-2 text-xs"><b className="truncate">{n}</b><span className="ml-auto whitespace-nowrap text-texto-3">{txt}</span></div>
            <div className="mt-[3px] h-1 overflow-hidden rounded-[9px] bg-panel-2" role="progressbar" aria-valuenow={Math.round(p * 100)} aria-valuemin={0} aria-valuemax={100} aria-label={n}>
              <i className={`block h-full rounded-[9px] ${p >= 1 ? "bg-ok" : "bg-primario"}`} style={{ width: `${p * 100}%` }} />
            </div>
          </div>
        ))}
        {!listaMetas.length && <div className="mt-[7px] text-xs text-texto-3">Sin metas de la semana</div>}
      </div>
    </div>
  );
}
