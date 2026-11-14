"use client";

import { useEffect, useState } from "react";
import { FileText, Link2 } from "lucide-react";
import { toast } from "@/components/toasts";
import { abrirTarea } from "@/components/tareas/ficha";
import { Vacio } from "@/components/vacio";
import { navegador } from "@/lib/supabase/navegador";
import type { Elemento, Lanzamiento, Pieza, Tarea } from "@/lib/tipos";
import { CANALES_L, MediaDePieza, type Col } from "./calendario";

type Doc = { nombre: string; ruta: string; link: boolean };
type Card = { clave: string; titulo: string; etiqueta: string; abrir: () => void; docs: Doc[] };

// Pestaña Documentos (Cristian, 14 nov): arriba los documentos del propio lanzamiento (se guardan en el lanzamiento);
// abajo, solos, los archivos y links que hay dentro de las piezas y de las tareas, cada uno con su card.
export function DocumentosLanz({ L, colL, pz, ts, alAbrirPieza }: {
  L: Elemento<Lanzamiento>; colL: Col<Lanzamiento>; pz: Elemento<Pieza>[]; ts: Tarea[]; alAbrirPieza: (id: string) => void;
}) {
  const cards: Card[] = [
    ...pz.filter((z) => z.datos.media?.length).map((z) => ({
      clave: z.id, titulo: z.datos.t, etiqueta: `${CANALES_L[z.datos.canal].n} · ${z.datos.f.slice(8)}/${z.datos.f.slice(5, 7)}`,
      abrir: () => alAbrirPieza(z.id), docs: (z.datos.media ?? []).map((m) => ({ nombre: m.nombre, ruta: m.ruta, link: m.tipo === "link" })),
    })),
    ...ts.filter((t) => t.adjuntos.length).map((t) => ({
      clave: t.id, titulo: t.titulo, etiqueta: `Tarea ${t.id}`,
      abrir: () => abrirTarea(t.id), docs: t.adjuntos.map((a) => ({ nombre: a.nombre, ruta: a.url, link: !a.url.startsWith("adjuntos/") })),
    })),
  ];
  const urls = useFirmadas(cards.flatMap((c) => c.docs.filter((d) => !d.link).map((d) => d.ruta)));

  return (
    <div className="grid grid-cols-1 items-start gap-4 min-[981px]:grid-cols-2">
      <section className="tarjeta p-5">
        <h3 className="mb-1 text-[15px] font-semibold">Del lanzamiento</h3>
        <p className="mb-4 text-[13px] text-texto-3">Guion, briefing, accesos… lo que vale para todo el lanzamiento.</p>
        <MediaDePieza media={L.datos.docs ?? []} guardadas={[]}
          alCambiar={(docs) => void colL.cambiar(L.id, { docs }).catch(() => toast("No se pudo guardar. Revisa la conexión.", { tipo: "error" }))} />
      </section>
      <section className="tarjeta p-5">
        <h3 className="mb-1 text-[15px] font-semibold">De las cards</h3>
        <p className="mb-4 text-[13px] text-texto-3">Archivos y links que hay dentro de las piezas y las tareas. Pulsa la card para abrirla.</p>
        {cards.length ? (
          <div className="space-y-2.5">
            {cards.map((c) => (
              <div key={c.clave} className="rounded-[14px] border border-borde bg-panel-2 p-3">
                <button type="button" onClick={c.abrir} className="flex w-full items-baseline gap-2 text-left hover:text-primario">
                  <b className="min-w-0 flex-1 truncate text-[14px] font-semibold">{c.titulo}</b>
                  <span className="shrink-0 text-xs text-texto-3">{c.etiqueta}</span>
                </button>
                <ul className="mt-2 space-y-1">
                  {c.docs.map((d, i) => {
                    const href = d.link ? d.ruta : urls[d.ruta];
                    const Ico = d.link ? Link2 : FileText;
                    return (
                      <li key={i} className="flex items-center gap-2 text-[13px] text-texto-2">
                        <Ico className="h-3.5 w-3.5 shrink-0 text-texto-3" aria-hidden="true" />
                        {href ? <a href={href} target="_blank" rel="noopener noreferrer" className="min-w-0 truncate hover:underline">{d.nombre}</a>
                          : <span className="min-w-0 truncate">{d.nombre}</span>}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        ) : <Vacio icono="inbox" texto="Ninguna pieza ni tarea tiene archivos o links todavía." />}
      </section>
    </div>
  );
}

// Enlaces firmados de 1 hora para los archivos del cajón privado
function useFirmadas(rutas: string[]) {
  const [urls, setUrls] = useState<Record<string, string>>({});
  const clave = rutas.join("|");
  useEffect(() => {
    if (!clave) return;
    let vivo = true;
    void navegador().storage.from("archivos").createSignedUrls(clave.split("|"), 3600).then(({ data }) => {
      if (vivo && data) setUrls(Object.fromEntries(data.filter((x) => x.signedUrl && x.path).map((x) => [x.path as string, x.signedUrl as string])));
    });
    return () => { vivo = false; };
  }, [clave]);
  return urls;
}
