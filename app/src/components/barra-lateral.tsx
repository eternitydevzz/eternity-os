"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, LogOut, Settings } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { Icono } from "@/components/icono";
import { salir } from "@/app/login/acciones";
import { CANALES, DEPARTAMENTOS, GRUPOS, SECCIONES, type Seccion } from "@/lib/constantes";
import { usePerfiles } from "@/lib/datos/perfiles";
import { useSinLeer } from "@/lib/datos/sin-leer";
import { useTareas } from "@/lib/datos/tareas";
import { dmId } from "@/lib/formato";
import type { ClavePersona } from "@/lib/tipos";

const CLAVE_PLEGADOS = "eternity-os-plegados";

// Menú agrupado y plegable con contadores reales (maqueta 720-724, 1153-1183)
export function BarraLateral({ abierto, alCerrar }: { abierto: boolean; alCerrar: () => void }) {
  const ruta = usePathname();
  const { yo } = usePerfiles();
  const { tareas } = useTareas();
  const sinLeer = useSinLeer();
  const [plegados, setPlegados] = useState<Record<string, boolean>>({});
  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- preferencia guardada en este navegador; solo existe en el cliente
      setPlegados(JSON.parse(localStorage.getItem(CLAVE_PLEGADOS) ?? "{}"));
    } catch {
      // sin almacenamiento: todo abierto
    }
  }, []);
  const plegar = (g: string) => {
    const nuevos = { ...plegados, [g]: !plegados[g] };
    setPlegados(nuevos);
    try { localStorage.setItem(CLAVE_PLEGADOS, JSON.stringify(nuevos)); } catch {}
  };

  const otros = (["C", "J", "T"] as ClavePersona[]).filter((k) => k !== yo.clave);
  const misCanales = [...CANALES.map(([c]) => c), ...otros.map((k) => dmId(yo.clave, k))];
  const abiertas = tareas.filter((t) => t.estado !== "hecho");
  const cuenta = (s: Seccion) =>
    s.k === "tareas" ? abiertas.filter((t) => t.responsables.includes(yo.clave)).length
    : s.dept ? abiertas.filter((t) => t.departamento === s.dept).length
    : s.k === "lanzamiento" ? abiertas.filter((t) => t.lanzamiento_id).length
    : s.k === "chat" ? misCanales.reduce((a, c) => a + (sinLeer[c] ?? 0), 0)
    : 0;
  const activa = (s: Seccion) => ruta === s.ruta || ruta.startsWith(s.ruta + "/");

  return (
    <aside
      aria-label="Menú"
      className={`vidrio tarjeta fixed left-0 top-0 z-[65] min-[821px]:z-auto m-3 flex h-[calc(100vh-24px)] w-64 shrink-0 flex-col rounded-[26px] transition-transform duration-300 min-[821px]:sticky min-[821px]:top-3 min-[821px]:translate-x-0 ${
        abierto ? "translate-x-0" : "-translate-x-[110%]"
      }`}
    >
      {/* Medidas iguales al menú del dashboard de ventas (VENTAS/app/src/components/barra-lateral.tsx) */}
      <div className="flex items-center gap-3 px-5 pb-5 pt-6">
        <Image src="/marca/eternity.png" alt="" width={36} height={36} className="rounded-lg" />
        <div className="leading-tight">
          <div className="font-semibold tracking-tight">Eternity OS</div>
          <div className="text-[11px] text-texto-3">Gestión del equipo</div>
        </div>
      </div>
      <nav className="mt-1 min-h-0 flex-1 space-y-5 overflow-y-auto px-3">
        {GRUPOS.map(([g, nombre]) => {
          const items = SECCIONES.filter((s) => s.g === g && (!s.soloAdmin || yo.es_admin));
          const visible = !plegados[g];
          return (
            <div key={g}>
              {nombre && (
                <button
                  onClick={() => plegar(g)}
                  aria-expanded={visible}
                  className="titulo-seccion mb-1.5 flex w-full items-center px-3"
                >
                  {nombre}<ChevronDown className={`ml-auto h-3.5 w-3.5 transition-transform duration-200 ${visible ? "" : "-rotate-90"}`} />
                </button>
              )}
              {items.filter((s) => visible || activa(s)).map((s) => {
                const c = cuenta(s);
                const act = activa(s);
                return (
                  <Link
                    key={s.k}
                    href={s.ruta}
                    onClick={alCerrar}
                    aria-current={act ? "page" : undefined}
                    className={`mb-0.5 flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-all duration-200 ${
                      act ? "bg-primario font-medium text-white shadow-[0_6px_18px_-8px_rgb(163_33_44/0.7)]" : "text-texto-2 hover:bg-panel-2 hover:text-texto"
                    }`}
                  >
                    <Icono nombre={s.i} className="h-[18px] w-[18px]" style={s.dept && !act ? { color: DEPARTAMENTOS[s.dept].color } : undefined} />
                    {s.n}
                    {c > 0 && (
                      <span className={`ml-auto rounded-full px-1.5 text-[11px] font-semibold ${act ? "bg-white/20 text-white" : "bg-aviso-suave text-aviso"}`}>{c}</span>
                    )}
                  </Link>
                );
              })}
            </div>
          );
        })}
      </nav>
      <div className="mt-3 flex items-center gap-3 border-t border-borde px-5 py-4">
        <Avatar clave={yo.clave} tamano={36} />
        <div className="min-w-0 flex-1 leading-tight">
          <div className="truncate text-sm font-medium">{yo.nombre}</div>
          <div className="truncate text-[11px] text-texto-3">{yo.rol.split(" · ")[0]}</div>
        </div>
        <Link href="/perfil" onClick={alCerrar} className="rounded-md p-1.5 text-texto-3 hover:bg-panel-2 hover:text-texto" aria-label="Configurar mi perfil" title="Mi perfil">
          <Settings className="h-4 w-4" />
        </Link>
        <form action={salir}>
          <button className="rounded-md p-1.5 text-texto-3 hover:bg-panel-2 hover:text-mal" aria-label="Cerrar sesión" title="Cerrar sesión">
            <LogOut className="h-4 w-4" />
          </button>
        </form>
      </div>
    </aside>
  );
}
