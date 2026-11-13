"use client";
// Buscador global ⌘K / Ctrl+K (maqueta 2846-2899) y Escape, que cierra la ventana de encima (2921-2928)
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { buscar, elementos, type Resultado } from "@/components/cabecera/busqueda";
import { Icono } from "@/components/icono";
import { Portal } from "@/components/portal";
import { abrirTarea } from "@/components/tareas/ficha";
import { TONOS } from "@/components/ui";
import { Vacio } from "@/components/vacio";
import { useColeccion } from "@/lib/datos/coleccion";
import { usePerfiles } from "@/lib/datos/perfiles";
import { useTareas } from "@/lib/datos/tareas";
import { urlSegura } from "@/lib/formato";
import type { Daily, Documento, Landing, Lanzamiento, Pieza, Sistema, Sop } from "@/lib/tipos";

// Las ventanas (<Modal> y esta) llevan data-ventana; pulsar su fondo las cierra
const ventanas = () => document.querySelectorAll<HTMLElement>("[data-ventana]");

export function Buscador() {
  const [abierto, setAbierto] = useState(false);
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (document.querySelector("[data-paleta]")) return;
        ventanas().forEach((v) => v.click());
        setAbierto(true);
      } else if (e.key === "Escape") {
        const v = ventanas();
        if (v.length) v[v.length - 1].click();
      }
    };
    document.addEventListener("keydown", tecla);
    return () => document.removeEventListener("keydown", tecla);
  }, []);
  return (
    <>
      <button onClick={() => setAbierto(true)} className="vidrio relative z-10 flex h-[42px] items-center gap-2.5 rounded-[14px] border border-borde pl-3.5 pr-2.5 text-texto-3 min-[1181px]:min-w-[220px]" aria-label="Buscar (⌘K)">
        <Search className="h-[18px] w-[18px]" />
        <span className="hidden flex-1 text-left min-[1181px]:inline">Buscar…</span>
        <kbd className="hidden rounded-md border border-borde-fuerte px-1.5 py-0.5 font-mono text-[11px] font-semibold text-texto-3 min-[1181px]:inline">⌘K</kbd>
      </button>
      {abierto && <Paleta alCerrar={() => setAbierto(false)} />}
    </>
  );
}

// Las colecciones solo se leen mientras la paleta está abierta
function Paleta({ alCerrar }: { alCerrar: () => void }) {
  const router = useRouter();
  const { yo } = usePerfiles();
  const { tareas } = useTareas();
  const fuentes = {
    esAdmin: yo.es_admin, tareas,
    sops: useColeccion<Sop>("sop").items,
    piezas: useColeccion<Pieza>("pieza").items,
    lanzamientos: useColeccion<Lanzamiento>("lanzamiento").items,
    documentos: useColeccion<Documento>("documento").items,
    dailys: useColeccion<Daily>("daily").items,
    landings: useColeccion<Landing>("landing").items,
    sistemas: useColeccion<Sistema>("sistema").items,
  };
  const [texto, setTexto] = useState("");
  const [sel, setSel] = useState(0);
  const lista = texto.trim() ? buscar(texto, fuentes) : elementos(fuentes).filter((x) => x.g === "Ir a");
  const elegido = Math.min(sel, Math.max(0, lista.length - 1));
  const grupos = [...new Set(lista.map((x) => x.g))];
  const caja = useRef<HTMLDivElement>(null);
  useEffect(() => { caja.current?.querySelector("[aria-selected=true]")?.scrollIntoView({ block: "nearest" }); }, [elegido, texto]);

  const ejecutar = (x?: Resultado) => {
    if (!x) return;
    alCerrar();
    if (x.tarea) abrirTarea(x.tarea);
    else if (x.ruta) router.push(x.ruta);
    else if (x.url && urlSegura(x.url)) window.open(x.url, "_blank", "noopener,noreferrer");
  };

  return (
    <Portal>
      <div data-ventana data-paleta onClick={(e) => { if (e.target === e.currentTarget) alCerrar(); }}
        className="fixed inset-0 z-[60] grid place-items-start justify-center bg-black/45 p-4 pt-[12vh] backdrop-blur-[12px]">
        <div className="tarjeta ventana flex max-h-[70vh] w-[min(620px,calc(100vw-32px))] flex-col" role="dialog" aria-modal="true" aria-label="Buscar">
          <div className="flex items-center gap-3 border-b border-borde px-[18px] py-4">
            <Search className="h-[18px] w-[18px] shrink-0" />
            <input
              autoFocus value={texto} placeholder="Busca tareas, SOPs, dailys, landings, sistemas…" aria-label="Buscar" aria-controls="p-res" autoComplete="off"
              className="min-w-0 flex-1 bg-transparent text-base outline-none"
              onChange={(e) => { setTexto(e.target.value); setSel(0); }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") { e.preventDefault(); setSel(Math.min(elegido + 1, lista.length - 1)); }
                if (e.key === "ArrowUp") { e.preventDefault(); setSel(Math.max(elegido - 1, 0)); }
                if (e.key === "Enter") { e.preventDefault(); ejecutar(lista[elegido]); }
              }}
            />
            <kbd className="rounded-md border border-borde-fuerte px-1.5 py-0.5 font-mono text-[11px] font-semibold text-texto-3">Esc</kbd>
          </div>
          <div id="p-res" role="listbox" ref={caja} className="overflow-auto p-2">
            {lista.length ? grupos.map((g) => (
              <div key={g}>
                <div className="px-2.5 pb-1 pt-2.5 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-texto-3">{g}</div>
                {lista.map((x, i) => x.g !== g ? null : (
                  <button key={x.g + x.id} role="option" aria-selected={i === elegido} onClick={() => ejecutar(x)}
                    className={`flex w-full items-center gap-3 rounded-xl p-2.5 text-left hover:bg-panel-2 ${i === elegido ? "bg-panel-2 shadow-[inset_0_0_0_1px_var(--primario)]" : ""}`}>
                    <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-[11px] ${TONOS.neutro}`}><Icono nombre={x.i} /></span>
                    <span className="min-w-0 flex-1">
                      <b className="block truncate">{x.n}</b>
                      {x.sub && <span className="block truncate text-[13px] text-texto-3">{x.sub}</span>}
                    </span>
                    {i === elegido && <kbd className="rounded-md border border-borde-fuerte px-1.5 py-0.5 font-mono text-[11px] font-semibold text-texto-3">↵</kbd>}
                  </button>
                ))}
              </div>
            )) : <Vacio icono="search-x" texto={`Nada con «${texto}». Prueba con un número de tarea (M8), un sistema (Stripe) o un SOP (GHL).`} />}
          </div>
        </div>
      </div>
    </Portal>
  );
}
