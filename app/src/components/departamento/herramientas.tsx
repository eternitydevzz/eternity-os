"use client";

import { ArrowUpRight } from "lucide-react";
import { Pila } from "@/components/avatar";
import { Vacio } from "@/components/vacio";
import { useColeccion } from "@/lib/datos/coleccion";
import { urlSegura } from "@/lib/formato";
import type { Departamento, Sistema } from "@/lib/tipos";

// Herramientas del departamento (maqueta 843, 1825-1827, 2829-2832): los sistemas guardados que usa cada uno.
const HERRAMIENTAS: Record<Departamento, string[]> = {
  mk: ["Meta Ads", "Zernio", "ManyChat", "WhatsApp Business", "Claude"],
  ve: ["GoHighLevel", "Dashboard Eternity", "Stripe", "Loom"],
  de: ["Vercel Eternity", "Supabase", "Claude", "Dashboard Eternity"],
  fu: ["Academia", "Stripe", "Loom", "WhatsApp Business"],
};

export function Herramientas({ d }: { d: Departamento }) {
  const { items, cargando } = useColeccion<Sistema>("sistema");
  const xs = items.filter((s) => HERRAMIENTAS[d].includes(s.datos.n)).sort((a, b) => HERRAMIENTAS[d].indexOf(a.datos.n) - HERRAMIENTAS[d].indexOf(b.datos.n));
  if (!cargando && !xs.length) return <div className="tarjeta"><Vacio icono="settings" texto="Sin datos" /></div>;
  return (
    <div className="grid grid-cols-4 gap-4 max-[1180px]:grid-cols-2 max-[820px]:gap-2.5">
      {xs.map(({ id, datos: s }) => (
        <div key={id} className="tarjeta flex flex-col gap-3 p-[18px]">
          <div className="flex items-center gap-3">
            {/* El color del sistema es un dato guardado; sin color, el granate de marca */}
            <span className={`grid h-[46px] w-[46px] shrink-0 place-items-center rounded-[14px] text-[17px] font-extrabold text-white ${s.c ? "" : "bg-primario"}`} style={s.c ? { background: s.c } : undefined}>{s.n[0]}</span>
            <div className="min-w-0 flex-1"><b>{s.n}</b><div className="text-[13px] text-texto-3">{s.d}</div></div>
          </div>
          <div className="flex items-center gap-3"><span className="text-[13px] text-texto-3">Acceso</span><span className="ml-auto">{s.q.length ? <Pila claves={s.q} /> : <span className="text-[13px] text-texto-3">Sin datos</span>}</span></div>
          {urlSegura(s.url) ? (
            <a className="btn-secundario" href={s.url} target="_blank" rel="noopener noreferrer"><ArrowUpRight className="h-4 w-4" />Abrir {s.n}</a>
          ) : (
            <button className="btn-secundario" disabled title="Este sistema aún no tiene enlace (se pone en Recursos › Sistemas)"><ArrowUpRight className="h-4 w-4" />Abrir {s.n}</button>
          )}
        </div>
      ))}
    </div>
  );
}
