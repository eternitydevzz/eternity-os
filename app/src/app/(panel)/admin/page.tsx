import Link from "next/link";
import { redirect } from "next/navigation";
import { ChartColumn, Megaphone, Plug, Users } from "lucide-react";
import { Conexiones } from "@/components/admin/conexiones";
import { Mensajes } from "@/components/admin/mensajes";
import { Metricas } from "@/components/admin/metricas";
import { Personas } from "@/components/admin/personas";
import { Cabecera } from "@/components/ui";
import { sesion } from "@/lib/sesion";

const PESTANAS = [
  ["personas", "Personas", Users],
  ["mensajes", "Mensajes al entrar", Megaphone],
  ["conexiones", "Conexiones", Plug],
  ["metricas", "Métricas", ChartColumn],
] as const;

// Administración (maqueta 2690-2695). Solo el administrador; la pestaña va en la dirección (?p=conexiones).
export default async function Pagina({ searchParams }: PageProps<"/admin">) {
  const yo = await sesion();
  if (!yo.es_admin) redirect("/inicio");
  const p = (await searchParams).p;
  const pest = PESTANAS.find(([k]) => k === p)?.[0] ?? "personas";
  return (
    <>
      <Cabecera titulo="Administración" subtitulo={`Solo lo ve ${yo.nombre} · personas, mensajes, conexiones y métricas`} />
      <div className="tarjeta vidrio mb-5 p-2">
        <div className="inline-flex flex-wrap gap-0.5" role="tablist">
          {PESTANAS.map(([k, n, I]) => (
            <Link key={k} href={`/admin?p=${k}`} role="tab" aria-selected={pest === k} replace scroll={false}
              className={`flex min-h-9 items-center gap-1.5 rounded-[10px] px-3.5 py-2 text-[13px] font-semibold ${pest === k ? "bg-primario text-white shadow-[0_4px_14px_rgb(163_33_44/.3)]" : "text-texto-2 hover:bg-panel-2"}`}>
              <I className="h-[15px] w-[15px]" aria-hidden="true" />{n}
            </Link>
          ))}
        </div>
      </div>
      {pest === "personas" ? <Personas /> : pest === "mensajes" ? <Mensajes /> : pest === "conexiones" ? <Conexiones /> : <Metricas />}
    </>
  );
}
