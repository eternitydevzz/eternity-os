"use client";
// Carpetas de Recursos (maqueta 2770-2812): una pieza común para landings, sistemas y contraseñas.
// Un nivel; crear, renombrar, color, borrar, y mover arrastrando o con el botón «Mover a».
// Cada carpeta guarda los ids de lo que tiene dentro (`dentro`).
import { useEffect, useState, type ReactNode } from "react";
import { Check, ChevronLeft, Folder, FolderInput, Palette, Pencil, Plus, Trash2 } from "lucide-react";
import { Portal } from "@/components/portal";
import { conMovido } from "@/components/recursos/reglas";
import { toast } from "@/components/toasts";
import { Vacio } from "@/components/vacio";
import { useColeccion } from "@/lib/datos/coleccion";
import type { CarpetaRecurso, Color, Elemento } from "@/lib/tipos";

export const FONDO_COLOR: Record<Color, string> = {
  primario: "bg-primario", oro: "bg-oro", morado: "bg-morado", ok: "bg-ok", mal: "bg-mal", aviso: "bg-aviso",
};
export const TEXTO_COLOR: Record<Color, string> = {
  primario: "text-primario", oro: "text-oro", morado: "text-morado", ok: "text-ok", mal: "text-mal", aviso: "text-aviso",
};
const COLORES_C: Color[] = ["primario", "oro", "morado", "ok", "aviso"];

type Pestana = CarpetaRecurso["pestana"];
type Carpeta = Elemento<CarpetaRecurso>;
export type Herramientas = {
  mover: (id: string, nombre: string) => ReactNode; // botón «Mover a una carpeta»
  arrastrable: (id: string, nombre: string) => { draggable: true; onDragStart: () => void; onDragEnd: () => void };
};

export const botonMini = "grid h-[30px] w-[30px] shrink-0 place-items-center rounded-[9px] text-texto-3 hover:bg-panel-2 hover:text-texto [&>svg]:h-[15px] [&>svg]:w-[15px]";

export function CarpetasRecurso<T>({ pestana, items, clave, nombre, acciones, vacio, pintar }: {
  pestana: Pestana; items: T[]; clave: (x: T) => string; nombre: string; acciones?: ReactNode; vacio: string;
  pintar: (xs: T[], h: Herramientas) => ReactNode;
}) {
  const col = useColeccion<CarpetaRecurso>("carpeta_recurso");
  const carpetas = col.items.filter((c) => c.datos.pestana === pestana);
  const [abierta, setAbierta] = useState<string | null>(null);
  const [renombrando, setRenombrando] = useState<string | null>(null);
  const [arrastrando, setArrastrando] = useState<{ id: string; n: string } | null>(null);
  const [sobre, setSobre] = useState<string | null>(null);

  const cp = carpetas.find((c) => c.id === abierta) ?? null;
  const carpetaDe = (id: string) => carpetas.find((c) => c.datos.dentro.includes(id))?.id ?? "";
  const xs = items.filter((x) => (cp ? carpetaDe(clave(x)) === cp.id : !carpetaDe(clave(x))));
  const fallo = () => toast("No se pudo guardar. Revisa la conexión.", { tipo: "error" });

  // Guarda solo las carpetas cuyo contenido cambia de `antes` a `despues` (mismas carpetas, mismo orden)
  const guardar = (antes: Carpeta[], despues: Carpeta[]) =>
    Promise.all(despues.filter((c, i) => c.datos.dentro.length !== antes[i].datos.dentro.length).map((c) => col.cambiar(c.id, { dentro: c.datos.dentro })));
  async function mover(id: string, nombreItem: string, destino: string) {
    const antes = carpetaDe(id);
    if (antes === destino) return;
    const despues = conMovido(carpetas, id, destino);
    try { await guardar(carpetas, despues); } catch { return fallo(); }
    const n = carpetas.find((c) => c.id === destino)?.datos.n;
    // «Deshacer» parte de la lista que dejó este movimiento (no de la de antes, que ya no vale)
    toast(`«${nombreItem}» ${destino ? `movido a «${n}»` : "sacado de la carpeta"}`, { deshacer: () => void guardar(despues, conMovido(despues, id, antes)).catch(fallo) });
  }
  async function nueva() {
    try {
      const c = await col.crear({ pestana, n: "Carpeta nueva", color: COLORES_C[carpetas.length % COLORES_C.length], dentro: [] });
      setAbierta(null);
      setRenombrando(c.id);
    } catch { fallo(); }
  }
  function renombrar(c: Carpeta, v: string) {
    setRenombrando(null);
    const n = v.trim().slice(0, 40);
    if (n && n !== c.datos.n) col.cambiar(c.id, { n }).catch(fallo);
  }
  async function borrar(c: Carpeta) {
    try { await col.borrar(c.id); } catch { return fallo(); }
    toast(`Carpeta «${c.datos.n}» borrada · lo que tenía dentro queda suelto`, { deshacer: () => void col.crear(c.datos).catch(fallo) });
  }

  // Soltar sobre una carpeta (o sobre «Todas las carpetas» para sacarlo)
  const zona = (destino: string) => ({
    onDragOver: (e: React.DragEvent) => { if (!arrastrando) return; e.preventDefault(); setSobre(destino); },
    onDragLeave: () => setSobre((s) => (s === destino ? null : s)),
    onDrop: (e: React.DragEvent) => {
      if (!arrastrando) return;
      e.preventDefault();
      setSobre(null);
      setArrastrando(null);
      void mover(arrastrando.id, arrastrando.n, destino);
    },
  });

  const h: Herramientas = {
    mover: (id, n) => <BotonMover opciones={carpetas} valor={carpetaDe(id)} nombre={n} alElegir={(v) => void mover(id, n, v)} />,
    arrastrable: (id, n) => ({ draggable: true, onDragStart: () => setArrastrando({ id, n }), onDragEnd: () => { setArrastrando(null); setSobre(null); } }),
  };
  const resaltar = (k: string) => (sobre === k ? "border-primario shadow-[inset_0_0_0_2px_var(--primario)]" : "");

  return (
    <div>
      <div className="-mt-2.5 mb-[26px] flex min-h-[34px] flex-wrap items-center gap-2">
        <nav className="flex items-center gap-0.5" aria-label="Dónde estás">
          {cp ? (
            <>
              <button className={`inline-flex items-center gap-1.5 rounded-[9px] border border-transparent px-2.5 py-1.5 font-semibold hover:bg-panel-2 ${resaltar("")}`} onClick={() => setAbierta(null)} {...zona("")}>
                <ChevronLeft className="h-4 w-4" />Todas las carpetas
              </button>
              <span className="text-texto-3">/</span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 font-semibold">
                <Folder className={`h-4 w-4 ${TEXTO_COLOR[cp.datos.color]}`} />{cp.datos.n}
              </span>
            </>
          ) : (
            <span className="titulo-seccion text-[10.5px]">{items.length} {nombre} · {carpetas.length} carpeta{carpetas.length === 1 ? "" : "s"}</span>
          )}
        </nav>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {!cp && (
            <button className="flex min-h-[32px] items-center gap-1.5 rounded-full border border-dashed border-borde px-3 py-1.5 text-[13px] font-semibold text-texto-3 hover:text-texto" onClick={() => void nueva()}>
              <Plus className="h-3.5 w-3.5" />Nueva carpeta
            </button>
          )}
          {acciones}
        </div>
      </div>

      {!cp && carpetas.length > 0 && (
        <>
          <div className="mb-[22px] grid grid-cols-2 gap-2.5 sm:gap-4 min-[1181px]:grid-cols-4">
            {[...carpetas].sort((a, b) => a.datos.n.localeCompare(b.datos.n, "es")).map((c) => {
              const n = items.filter((x) => carpetaDe(clave(x)) === c.id).length;
              return (
                <div key={c.id} role="button" tabIndex={0} aria-label={`Abrir la carpeta ${c.datos.n}, ${n} dentro`}
                  className={`tarjeta group relative flex min-w-0 cursor-pointer flex-col gap-2.5 p-4 text-left transition-all duration-200 hover:-translate-y-[3px] ${resaltar(c.id)}`}
                  onClick={() => setAbierta(c.id)} onKeyDown={(e) => { if (e.key === "Enter" && e.target === e.currentTarget) setAbierta(c.id); }} {...zona(c.id)}>
                  <span className={`grid h-11 w-11 place-items-center rounded-[13px] text-white ${FONDO_COLOR[c.datos.color]}`}><Folder className="h-5 w-5" /></span>
                  {renombrando === c.id ? (
                    <input className="campo py-[7px]" defaultValue={c.datos.n} aria-label="Nombre de la carpeta" autoFocus onFocus={(e) => e.target.select()}
                      onClick={(e) => e.stopPropagation()}
                      onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Enter") e.currentTarget.blur(); if (e.key === "Escape") { e.currentTarget.value = ""; e.currentTarget.blur(); } }}
                      onBlur={(e) => renombrar(c, e.target.value)} />
                  ) : (
                    <div className="min-w-0"><b className="block truncate">{c.datos.n}</b><div className="text-xs text-texto-3">{n} dentro</div></div>
                  )}
                  <div className="absolute right-2.5 top-2.5 flex gap-0.5 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
                    <button className={botonMini} aria-label={`Cambiar el color de ${c.datos.n}`} title="Cambiar color"
                      onClick={(e) => { e.stopPropagation(); col.cambiar(c.id, { color: COLORES_C[(COLORES_C.indexOf(c.datos.color) + 1) % COLORES_C.length] }).catch(fallo); }}><Palette /></button>
                    <button className={botonMini} aria-label={`Cambiar el nombre de ${c.datos.n}`} title="Cambiar nombre"
                      onClick={(e) => { e.stopPropagation(); setRenombrando(c.id); }}><Pencil /></button>
                    <button className={botonMini} aria-label={`Borrar la carpeta ${c.datos.n}`} title="Borrar carpeta"
                      onClick={(e) => { e.stopPropagation(); void borrar(c); }}><Trash2 /></button>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="titulo-seccion mb-3">Sin carpeta</div>
        </>
      )}

      {xs.length ? pintar(xs, h) : (
        <Vacio icono="folder-open" texto={!items.length ? vacio
          : cp ? "Esta carpeta está vacía. Arrastra aquí algo desde «Todas las carpetas» o usa su botón de mover."
          : "No queda nada suelto: todo está en carpetas."} />
      )}
    </div>
  );
}

// Botón «Mover a una carpeta» con su lista (maqueta 2788-2789, popLista). En <Portal> para que no lo corte la tarjeta.
function BotonMover({ opciones, valor, nombre, alElegir }: { opciones: Carpeta[]; valor: string; nombre: string; alElegir: (v: string) => void }) {
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  useEffect(() => {
    if (!pos) return;
    const cerrar = () => setPos(null);
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); cerrar(); } };
    window.addEventListener("click", cerrar);
    window.addEventListener("keydown", tecla, true);
    window.addEventListener("scroll", cerrar, true);
    return () => { window.removeEventListener("click", cerrar); window.removeEventListener("keydown", tecla, true); window.removeEventListener("scroll", cerrar, true); };
  }, [pos]);
  const lista: [string, string, Color | null][] = [["", "Sin carpeta", null], ...opciones.map((c): [string, string, Color] => [c.id, c.datos.n, c.datos.color])];
  return (
    <>
      <button type="button" className={botonMini} aria-label={`Mover ${nombre} a una carpeta`} title="Mover a una carpeta" aria-expanded={!!pos} aria-haspopup="listbox"
        onClick={(e) => {
          e.stopPropagation();
          const r = e.currentTarget.getBoundingClientRect();
          setPos(pos ? null : { top: r.bottom + 6, left: Math.max(8, Math.min(r.right - 220, window.innerWidth - 228)) });
        }}>
        <FolderInput />
      </button>
      {pos && (
        <Portal>
          <div role="listbox" aria-label="Mover a" className="tarjeta ventana fixed z-[70] w-[220px] rounded-2xl p-1.5" style={pos} onClick={(e) => e.stopPropagation()}>
            {lista.map(([v, n, color]) => (
              <button key={v || "-"} role="option" aria-selected={v === valor}
                className={`flex w-full items-center gap-2 rounded-[10px] px-2.5 py-2 text-left text-sm hover:bg-panel-2 ${v === valor ? "font-semibold text-ok" : ""}`}
                onClick={() => { setPos(null); alElegir(v); }}>
                {color && <Folder className={`h-4 w-4 shrink-0 ${TEXTO_COLOR[color]}`} />}
                <span className="min-w-0 flex-1 truncate">{n}</span>
                {v === valor && <Check className="h-4 w-4 shrink-0" />}
              </button>
            ))}
          </div>
        </Portal>
      )}
    </>
  );
}
