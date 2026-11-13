"use client";
// Panel de notificaciones en vivo (maqueta 2900-2917): las mías, las nuevas arriba con su número en la campana
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck, X } from "lucide-react";
import { Icono } from "@/components/icono";
import { Portal } from "@/components/portal";
import { toast } from "@/components/toasts";
import { TONOS } from "@/components/ui";
import { Vacio } from "@/components/vacio";
import { cambiarEnPantalla, useTabla } from "@/lib/datos/almacen";
import { usePerfiles } from "@/lib/datos/perfiles";
import { corto } from "@/lib/formato";
import { navegador } from "@/lib/supabase/navegador";

type Notificacion = { id: string; para: string; icono: string; tono: string; titulo: string; detalle: string; enlace: string; leida: boolean; creado_en: string };

// «hace 5 min», «hace 1 h», «ayer», «16 nov»
function hace(iso: string) {
  const min = Math.floor((Date.now() - new Date(iso).getTime()) / 6e4);
  if (min < 1) return "ahora";
  if (min < 60) return `hace ${min} min`;
  if (min < 24 * 60) return `hace ${Math.floor(min / 60)} h`;
  return min < 48 * 60 ? "ayer" : corto(new Date(iso));
}
// El tono llega como «ok» o «t-ok»; si no es uno conocido, neutro
const tonoDe = (t: string) => TONOS[t.replace(/^t-/, "") as keyof typeof TONOS] ?? TONOS.neutro;
// Solo rutas de la app: un enlace lo escribe otra persona y nunca puede ser «javascript:» ni otra web
const rutaSegura = (e: string) => e.startsWith("/") && !e.startsWith("//");

export function Notificaciones() {
  const router = useRouter();
  const { yo } = usePerfiles();
  const o = useMemo(() => ({ tabla: "notificaciones", filtro: { columna: "para", valor: yo.id }, orden: { columna: "creado_en", asc: false } }), [yo.id]);
  const { filas } = useTabla<Notificacion>(o);
  const mias = useMemo(() => [...filas].sort((a, b) => b.creado_en.localeCompare(a.creado_en)), [filas]);
  const nuevas = mias.filter((n) => !n.leida).length;
  const [abierto, setAbierto] = useState(false);
  const panel = useRef<HTMLElement>(null);
  const boton = useRef<HTMLButtonElement>(null);

  // Se cierra al pulsar fuera, y con Escape si no hay ninguna ventana encima
  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: MouseEvent) => { if (!panel.current?.contains(e.target as Node) && !boton.current?.contains(e.target as Node)) setAbierto(false); };
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape" && !document.querySelector("[data-ventana]")) setAbierto(false); };
    document.addEventListener("click", fuera);
    document.addEventListener("keydown", tecla);
    return () => { document.removeEventListener("click", fuera); document.removeEventListener("keydown", tecla); };
  }, [abierto]);

  const leerTodo = async () => {
    const ids = mias.filter((n) => !n.leida).map((n) => n.id);
    const { error } = await navegador().from("notificaciones").update({ leida: true }).in("id", ids);
    if (error) return toast("No se pudo marcar como leído. Inténtalo de nuevo.", { tipo: "error" });
    ids.forEach((id) => cambiarEnPantalla("notificaciones", id, { leida: true }));
  };

  return (
    <>
      <button ref={boton} onClick={() => setAbierto((a) => !a)} aria-expanded={abierto}
        className="vidrio relative z-10 grid h-[42px] w-[42px] shrink-0 place-items-center rounded-[14px] border border-borde hover:bg-panel-2"
        aria-label={`Notificaciones${nuevas ? `, ${nuevas} nuevas` : ""}`}>
        <Bell className="h-[18px] w-[18px]" />
        {nuevas > 0 && <span className="absolute right-[7px] top-[7px] grid h-[17px] min-w-[17px] place-items-center rounded-[9px] bg-primario px-1 text-[10px] font-bold text-white">{nuevas}</span>}
      </button>
      <Portal>
        <aside ref={panel} aria-label="Notificaciones" inert={!abierto}
          className={`tarjeta ventana fixed bottom-3 right-3 top-3 z-[70] flex w-[min(380px,calc(100vw-24px))] flex-col p-[18px] transition-transform duration-[350ms] ease-[cubic-bezier(.2,.8,.2,1)] ${abierto ? "translate-x-0" : "translate-x-[110%]"}`}>
          <div className="mb-3.5 flex items-center gap-3">
            <h2 className="text-lg font-semibold">Notificaciones</h2>
            {nuevas > 0 && <span className={`chip ${TONOS.primario}`}>{nuevas} nuevas</span>}
            <button onClick={() => setAbierto(false)} className="ml-auto grid h-9 w-9 place-items-center rounded-[14px] hover:bg-panel-2" aria-label="Cerrar notificaciones"><X className="h-[18px] w-[18px]" /></button>
          </div>
          <div className="flex-1 overflow-auto">
            {mias.map((n) => {
              const ir = rutaSegura(n.enlace) ? () => { setAbierto(false); router.push(n.enlace); } : undefined;
              return (
                <div key={n.id} className={`mb-1.5 flex gap-3 rounded-[14px] p-3 ${n.leida ? "" : "bg-panel-2"} ${ir ? "cursor-pointer" : ""}`}
                  {...(ir ? { role: "button", tabIndex: 0, onClick: ir, onKeyDown: (e: React.KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); ir(); } } } : {})}>
                  <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-[11px] ${tonoDe(n.tono)}`}><Icono nombre={n.icono} /></span>
                  <div className="flex-1">
                    <div className={`leading-[1.35] ${n.leida ? "font-medium" : "font-semibold"}`}>{n.titulo}</div>
                    <div className="mt-[3px] text-[13px] text-texto-3">{n.detalle} · {hace(n.creado_en)}</div>
                  </div>
                  {!n.leida && <span className={`chip h-fit ${TONOS.primario}`}>Nueva</span>}
                </div>
              );
            })}
            {mias.length === 0 && <Vacio icono="bell-off" texto="No tienes notificaciones" />}
          </div>
          <button className="btn btn-secundario mt-3 justify-center" onClick={() => void leerTodo()} disabled={!nuevas}>
            <CheckCheck className="h-4 w-4" />Marcar todo como leído
          </button>
        </aside>
      </Portal>
    </>
  );
}
