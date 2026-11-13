"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowUpRight, Check, Lock, Plus, Rocket, Sun } from "lucide-react";
import { Pila } from "@/components/avatar";
import { ChipDepartamento, ChipPrioridad } from "@/components/chips";
import { Icono } from "@/components/icono";
import { ordenFoco, useMover } from "@/components/tablero";
import { abrirTarea } from "@/components/tareas/ficha";
import { nuevaTarea } from "@/components/tareas/nueva";
import { Cabecera } from "@/components/ui";
import { Vacio } from "@/components/vacio";
import { DEPARTAMENTOS } from "@/lib/constantes";
import { useColeccion } from "@/lib/datos/coleccion";
import { usePerfiles } from "@/lib/datos/perfiles";
import { useTareas } from "@/lib/datos/tareas";
import { corto, desdeIso, isoDe } from "@/lib/formato";
import type { Departamento, Lanzamiento, Pieza, Tarea } from "@/lib/tipos";

const sinSuscripcion = () => () => {};

// Enter o espacio en las filas que actúan como botón (maqueta 2929-2931)
const comoBoton = (abrir: () => void) => ({
  role: "button", tabIndex: 0, onClick: abrir,
  onKeyDown: (e: React.KeyboardEvent) => { if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); abrir(); } },
});
const filaTarea = "group flex cursor-pointer items-center gap-3 border-b border-borde px-1 py-3 last:border-0";

// Inicio (maqueta 1568-1620): portada con saludo, Mi día, Después, lanzamiento, departamentos y bloqueos
export default function Pagina() {
  const { yo } = usePerfiles();
  const { tareas } = useTareas();
  const mover = useMover();
  // La hora es la del navegador: en el servidor (UTC) el saludo y la fecha podrían salir distintos
  const enNavegador = useSyncExternalStore(sinSuscripcion, () => true, () => false);
  const hoy = new Date();
  const fecha = enNavegador ? hoy.toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" }) : "";
  const hora = hoy.getHours();
  const saludo = hora < 13 ? "Buenos días" : hora < 20 ? "Buenas tardes" : "Buenas noches";
  const pend = tareas.filter((t) => t.responsables.includes(yo.clave) && t.estado !== "hecho").sort(ordenFoco);
  const foco = pend.slice(0, 3), despues = pend.slice(3, 8);
  const bloqueadas = tareas.filter((t) => t.bloqueo && t.estado !== "hecho");

  return (
    <>
      {/* En la maqueta el título va escondido en Inicio: el saludo sale en la portada */}
      <Cabecera titulo="" />
      <div className="relative -mt-[66px] mb-5 flex min-h-[98px] flex-wrap items-center gap-6 overflow-hidden rounded-[28px] border border-white/[0.08] py-3.5 pl-7 pr-[380px] text-white bg-[radial-gradient(55%_90%_at_10%_8%,var(--portada-luz-1),transparent_62%),radial-gradient(42%_80%_at_90%_-5%,var(--portada-luz-2),transparent_62%),radial-gradient(70%_110%_at_68%_115%,var(--portada-luz-3),transparent_66%),linear-gradient(135deg,var(--portada-fondo-1),var(--portada-fondo-2))] before:pointer-events-none before:absolute before:-right-[140px] before:-top-[260px] before:h-[520px] before:w-[520px] before:rounded-full before:border before:border-white/[0.07] after:pointer-events-none after:absolute after:-right-[290px] after:-top-[410px] after:h-[820px] after:w-[820px] after:rounded-full after:border after:border-white/[0.07] max-[820px]:-mt-[78px] max-[640px]:min-h-0 max-[640px]:px-[18px] max-[640px]:pb-4 max-[640px]:pt-[70px]">
        <div className="relative min-w-[220px] flex-1">
          <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/70">{fecha}</div>
          <div className="mt-1 text-[28px] font-semibold leading-[1.1] tracking-[-0.03em] [overflow-wrap:anywhere] max-[640px]:text-[26px]">{enNavegador && `${saludo}, ${yo.nombre}`}&nbsp;</div>
        </div>
      </div>

      <div className="grid grid-cols-[1.4fr_1fr] gap-4 max-[1180px]:grid-cols-1">
        <div className="grid content-start gap-4">
          <div className="tarjeta p-5">
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[11px] bg-primario-suave text-primario"><Sun className="h-[18px] w-[18px]" /></span>
              <div><b className="text-[17px]">Mi día</b><div className="text-[13px] text-texto-3">Tus 3 tareas más importantes ahora</div></div>
              <button className="btn btn-secundario ml-auto min-h-[34px] px-3 py-[7px] text-[12.5px]" onClick={() => nuevaTarea()}><Plus className="h-4 w-4" />Nueva tarea</button>
            </div>
            {foco.length ? (
              <div className="mt-3.5 grid grid-cols-3 gap-3 max-[820px]:grid-cols-1">
                {foco.map((t) => (
                  <div key={t.id} {...comoBoton(() => abrirTarea(t.id))} aria-label={`${t.id}: ${t.titulo}`}
                    className="flex min-h-[150px] cursor-pointer flex-col gap-2.5 rounded-[18px] border border-borde bg-panel-2 p-4">
                    <div className="flex items-center gap-1.5"><ChipDepartamento d={t.departamento} /><span className="ml-auto text-[13px] text-texto-3">{t.id}</span></div>
                    <div className="flex-1 text-[15px] font-semibold leading-[1.35]">{t.titulo}</div>
                    <div className="flex items-center gap-2">
                      <ChipPrioridad p={t.prioridad} />
                      {t.fecha && <span className="text-[13px] text-texto-3">{corto(t.fecha)}</span>}
                      <button
                        aria-label={`Marcar ${t.id} como hecha`}
                        onClick={(e) => { e.stopPropagation(); void mover(t, "hecho"); }}
                        className="ml-auto grid h-[30px] w-[30px] shrink-0 place-items-center rounded-full border-2 border-borde-fuerte text-transparent transition-all duration-200 hover:border-ok hover:text-ok"
                      ><Check className="h-4 w-4" /></button>
                    </div>
                  </div>
                ))}
              </div>
            ) : <Vacio icono="party-popper" texto="No tienes nada pendiente. ¡Buen trabajo!" />}
          </div>

          <div className="tarjeta p-5">
            <div className="mb-1 flex items-center gap-3">
              <span className="titulo-seccion">Después</span>
              <Link href="/tareas" className="btn btn-secundario ml-auto min-h-[34px] px-3 py-[7px] text-[12.5px]">Ver todas</Link>
            </div>
            {despues.map((t) => (
              <div key={t.id} {...comoBoton(() => abrirTarea(t.id))} className={filaTarea}>
                <div className="min-w-0 flex-1">
                  <div className="font-semibold group-hover:text-primario">{t.titulo}</div>
                  <div className="mt-[3px] text-[13px] text-texto-3">{t.id} · {DEPARTAMENTOS[t.departamento].nombre}</div>
                </div>
                <Pila claves={t.responsables} />
                <ChipPrioridad p={t.prioridad} />
                {t.fecha && <span className="chip bg-panel-2 text-texto-2 ring-1 ring-borde">{corto(t.fecha)}</span>}
              </div>
            ))}
            {despues.length === 0 && <Vacio icono="inbox" texto="Nada más por ahora" />}
          </div>
        </div>

        <div className="grid content-start gap-4">
          <TarjetaLanzamiento tareas={tareas} />
          <div className="tarjeta p-5">
            <span className="titulo-seccion">Departamentos</span>
            {(Object.entries(DEPARTAMENTOS) as [Departamento, (typeof DEPARTAMENTOS)[Departamento]][]).map(([k, d]) => {
              const ts = tareas.filter((t) => t.departamento === k);
              const h = ts.filter((t) => t.estado === "hecho").length, c = ts.filter((t) => t.estado === "curso").length;
              return (
                <Link key={k} href={`/departamento/${k}`} className="mt-3.5 block">
                  <div className="flex items-center gap-3">
                    <Icono nombre={d.icono} style={{ color: d.color }} /><b>{d.nombre}</b>
                    <span className="ml-auto text-[13px] text-texto-3">{h} hechas · {c} en curso · {ts.length}</span>
                  </div>
                  <div className="mt-2 h-[7px] overflow-hidden rounded-[9px] bg-panel-2">
                    <i className="block h-full rounded-[9px]" style={{ width: `${Math.max(ts.length ? (h / ts.length) * 100 : 0, 3)}%`, background: d.color }} />
                  </div>
                </Link>
              );
            })}
          </div>
          <div className="tarjeta p-5">
            <div className="flex items-center gap-3">
              <span className="titulo-seccion">Bloqueos del equipo</span>
              <span className="chip ml-auto bg-aviso-suave text-aviso">{bloqueadas.length}</span>
            </div>
            {bloqueadas.map((t) => (
              <div key={t.id} {...comoBoton(() => abrirTarea(t.id))} className={filaTarea}>
                <Lock className="h-4 w-4 shrink-0 text-mal" />
                <div className="min-w-0 flex-1">
                  <b>{t.id} · {t.titulo}</b>
                  <div className="text-[13px] text-texto-3">{t.bloqueo}</div>
                </div>
                <Pila claves={t.responsables} />
              </div>
            ))}
            {bloqueadas.length === 0 && <Vacio icono="shield-check" texto="Nada bloqueado" />}
          </div>
        </div>
      </div>
    </>
  );
}

// El lanzamiento que toca ahora: el primero que no ha terminado; si todos acabaron, el último
function TarjetaLanzamiento({ tareas }: { tareas: Tarea[] }) {
  const { items: lanzs } = useColeccion<Lanzamiento>("lanzamiento");
  const { items: piezas } = useColeccion<Pieza>("pieza");
  const hoy = isoDe(new Date());
  const orden = [...lanzs].sort((a, b) => a.datos.ini.localeCompare(b.datos.ini));
  const L = orden.find((l) => l.datos.fin >= hoy) ?? orden.at(-1);
  const clase = "tarjeta block p-5 text-white bg-[linear-gradient(135deg,var(--lanz-luz-1),var(--lanz-luz-2))]";
  if (!L) {
    return (
      <Link href="/lanzamientos" className={clase}>
        <div className="flex items-center gap-3"><Rocket className="h-4 w-4" /><span className="titulo-seccion text-white">Lanzamiento</span><ArrowUpRight className="ml-auto h-4 w-4" /></div>
        <div className="mt-3 text-[22px] font-semibold tracking-[-0.02em]">Sin datos</div>
      </Link>
    );
  }
  const { n, ini, fin } = L.datos;
  const ts = tareas.filter((t) => t.lanzamiento_id === L.id);
  const dias = Math.round((desdeIso(ini).getTime() - desdeIso(hoy).getTime()) / 864e5); // días de calendario
  const cuando = hoy < ini ? `empieza en ${dias} días` : hoy <= fin ? "en marcha" : "terminado";
  return (
    <Link href="/lanzamientos" className={clase} aria-label={`Abrir el lanzamiento ${n}`}>
      <div className="flex items-center gap-3"><Rocket className="h-4 w-4" /><span className="titulo-seccion text-white">Lanzamiento · {n}</span><ArrowUpRight className="ml-auto h-4 w-4" /></div>
      <div className="mt-3 text-[22px] font-semibold tracking-[-0.02em]">{ini === fin ? corto(ini) : `Del ${corto(ini)} al ${corto(fin)}`} · {cuando}</div>
      <div className="mt-1 text-[13px] opacity-85">
        {ts.filter((t) => t.estado === "hecho").length} de {ts.length} tareas hechas · {piezas.filter((z) => z.datos.l === L.id).length} piezas en el calendario
      </div>
    </Link>
  );
}
