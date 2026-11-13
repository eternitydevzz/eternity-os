"use client";
// Desplegable y calendario propios (maqueta 1390-1433): se cuelgan en <body>, se cierran con Esc, al tocar fuera
// o al desplazar la página, y el foco cae en lo elegido.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { Icono } from "@/components/icono";
import { Portal } from "@/components/portal";
import { isoDe } from "@/lib/formato";

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const p2 = (n: number) => String(n).padStart(2, "0");

export function Pop({ ancla, cerrar, children, rol, etiqueta, ancho }: {
  ancla: RefObject<HTMLElement | null>; cerrar: () => void; children: ReactNode; rol: "listbox" | "dialog"; etiqueta?: string; ancho?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: -9999, top: -9999, min: 0 });

  // Debajo del botón; si no cabe, encima (maqueta 1395-1397)
  useLayoutEffect(() => {
    const b = ancla.current, p = ref.current;
    if (!b || !p) return;
    const r = b.getBoundingClientRect(), h = p.offsetHeight, w = p.offsetWidth;
    setPos({
      left: Math.max(8, Math.min(r.left, innerWidth - w - 8)),
      top: r.bottom + 6 + h > innerHeight - 8 && r.top - 6 - h > 8 ? r.top - 6 - h : r.bottom + 6,
      min: r.width,
    });
    (p.querySelector<HTMLElement>("[aria-selected=true], [data-on]") ?? p.querySelector<HTMLElement>("button, input"))?.focus();
  }, [ancla]);

  useEffect(() => {
    const fuera = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!ref.current?.contains(t) && !ancla.current?.contains(t)) cerrar();
    };
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation(); // en captura: Esc cierra esto antes que la ventana
      cerrar();
      ancla.current?.focus();
    };
    const mover = (e: Event) => { if (!(e.target instanceof Node) || !ref.current?.contains(e.target)) cerrar(); };
    document.addEventListener("pointerdown", fuera, true);
    document.addEventListener("keydown", tecla, true);
    window.addEventListener("scroll", mover, true);
    return () => {
      document.removeEventListener("pointerdown", fuera, true);
      document.removeEventListener("keydown", tecla, true);
      window.removeEventListener("scroll", mover, true);
    };
  }, [ancla, cerrar]);

  return (
    <Portal>
      <div
        ref={ref}
        role={rol}
        aria-label={etiqueta}
        style={{ left: pos.left, top: pos.top, minWidth: ancho ?? Math.max(190, pos.min) }}
        className="vidrio ventana fixed z-[90] rounded-[14px] border border-borde-fuerte p-1.5"
      >
        {children}
      </div>
    </Portal>
  );
}

export const claseOpcion = "flex w-full items-center gap-2 rounded-[9px] px-2.5 py-2 text-left text-[13.5px] font-medium text-texto-2 hover:bg-panel-2 hover:text-texto focus-visible:bg-panel-2 focus-visible:text-texto focus-visible:outline-none";

export type Opcion = { v: string; n: string; icono?: string; color?: string };

// Botón que abre una lista de opciones. `children` es lo que se ve en el botón.
export function Selector({ opciones, valor, alElegir, etiqueta, className, children }: {
  opciones: Opcion[]; valor: string; alElegir: (v: string) => void; etiqueta: string; className: string; children: ReactNode;
}) {
  const [abierto, setAbierto] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);
  const actual = opciones.find((o) => o.v === valor)?.n ?? valor;
  return (
    <>
      <button ref={ref} type="button" className={className} aria-haspopup="listbox" aria-expanded={abierto}
        aria-label={`${etiqueta}: ${actual}. Cambiar`} title={actual} onClick={() => setAbierto((a) => !a)}>
        {children}
      </button>
      {abierto && (
        <Pop ancla={ref} cerrar={() => setAbierto(false)} rol="listbox" etiqueta={etiqueta}>
          {opciones.map((o) => (
            <button key={o.v} type="button" role="option" aria-selected={o.v === valor}
              className={`${claseOpcion} ${o.v === valor ? "font-semibold text-primario" : ""}`}
              onClick={() => { setAbierto(false); ref.current?.focus(); alElegir(o.v); }}>
              {o.icono && <Icono nombre={o.icono} className="h-3.5 w-3.5 shrink-0" style={{ color: `var(--${o.color ?? "texto-3"})` }} />}
              {o.n}
              {o.v === valor && <Check className="ml-auto h-3.5 w-3.5" aria-hidden="true" />}
            </button>
          ))}
        </Pop>
      )}
    </>
  );
}

// Botón que abre un calendario (lunes primero) con «Hoy» abajo
export function SelectorFecha({ valor, alElegir, etiqueta, className, children }: {
  valor: string; alElegir: (iso: string) => void; etiqueta: string; className: string; children: ReactNode;
}) {
  const [abierto, setAbierto] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button ref={ref} type="button" className={className} aria-haspopup="dialog" aria-expanded={abierto}
        aria-label={`${etiqueta}: ${valor || "sin fecha"}. Cambiar`} onClick={() => setAbierto((a) => !a)}>
        {children}
      </button>
      {abierto && (
        <Pop ancla={ref} cerrar={() => setAbierto(false)} rol="dialog" etiqueta="Elegir fecha" ancho={262}>
          <Calendario valor={valor} alElegir={(v) => { setAbierto(false); ref.current?.focus(); alElegir(v); }} />
        </Pop>
      )}
    </>
  );
}

function Calendario({ valor, alElegir }: { valor: string; alElegir: (iso: string) => void }) {
  const base = valor ? new Date(valor + "T12:00") : new Date();
  const [mes, setMes] = useState({ y: base.getFullYear(), m: base.getMonth() });
  const hoy = isoDe(new Date());
  const hueco = (new Date(mes.y, mes.m, 1).getDay() + 6) % 7, dias = new Date(mes.y, mes.m + 1, 0).getDate();
  const pasar = (n: number) => { const d = new Date(mes.y, mes.m + n, 1); setMes({ y: d.getFullYear(), m: d.getMonth() }); };
  return (
    <div className="p-1.5">
      <div className="mb-1 flex items-center gap-1">
        <b className="flex-1 pl-1 text-sm">{MESES[mes.m][0].toUpperCase() + MESES[mes.m].slice(1)} {mes.y}</b>
        <button type="button" className="grid h-[30px] w-[30px] place-items-center rounded-[9px] text-texto-3 hover:bg-panel-2" aria-label="Mes anterior" onClick={() => pasar(-1)}><ChevronLeft className="h-[15px] w-[15px]" /></button>
        <button type="button" className="grid h-[30px] w-[30px] place-items-center rounded-[9px] text-texto-3 hover:bg-panel-2" aria-label="Mes siguiente" onClick={() => pasar(1)}><ChevronRight className="h-[15px] w-[15px]" /></button>
      </div>
      <div className="grid grid-cols-7 gap-0.5 text-center text-[12.5px]">
        {["L", "M", "X", "J", "V", "S", "D"].map((x) => <span key={x} className="pb-1 pt-1.5 text-[10.5px] font-semibold text-texto-3">{x}</span>)}
        {Array.from({ length: hueco }, (_, i) => <span key={"h" + i} />)}
        {Array.from({ length: dias }, (_, i) => {
          const d = `${mes.y}-${p2(mes.m + 1)}-${p2(i + 1)}`;
          return (
            <button key={d} type="button" data-on={d === valor ? "" : undefined} onClick={() => alElegir(d)}
              aria-label={`${i + 1} de ${MESES[mes.m]}${d === valor ? ", elegido" : ""}`}
              className={`h-8 rounded-[9px] text-[13px] tabular-nums ${d === valor ? "bg-primario font-bold text-white" : d === hoy ? "text-texto shadow-[inset_0_0_0_1px_var(--borde-fuerte)] hover:bg-panel-2" : "text-texto-2 hover:bg-panel-2 hover:text-texto"}`}>
              {i + 1}
            </button>
          );
        })}
      </div>
      <div className="mt-2 flex"><button type="button" className={`${claseOpcion} w-auto text-primario`} onClick={() => alElegir(hoy)}>Hoy</button></div>
    </div>
  );
}
