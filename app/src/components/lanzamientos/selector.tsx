"use client";

import { useState, type FormEvent } from "react";
import { Check, Pencil, Plus, Rocket, Trash2, TriangleAlert } from "lucide-react";
import { Modal } from "@/components/modal";
import { toast } from "@/components/toasts";
import { useTareas } from "@/lib/datos/tareas";
import { corto, desdeIso } from "@/lib/formato";
import type { CheckLanzamiento, Elemento, Lanzamiento, Pieza } from "@/lib/tipos";
import { ERROR, ETIQUETA, type Col } from "./calendario";

// Selector de lanzamientos con crear, editar y borrar (maqueta 2064-2083, 2216-2218)
type Props = {
  lanzs: Elemento<Lanzamiento>[]; L: Elemento<Lanzamiento> | undefined; alElegir: (id: string) => void; alCrear: (id: string) => void;
  colL: Col<Lanzamiento>; colP: Col<Pieza>; colC: Col<CheckLanzamiento>;
};
const fallo = (texto: string) => toast(texto, { tipo: "error" });
const pl = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

export function estadoLanz(l: Lanzamiento, ahora = new Date()) {
  const a = desdeIso(l.ini), b = desdeIso(l.fin);
  b.setDate(b.getDate() + 1);
  return ahora < a ? `empieza en ${Math.ceil((+a - +ahora) / 864e5)} días` : ahora < b ? "en marcha" : "terminado";
}

export function Selector({ lanzs, L, alElegir, alCrear, colL, colP, colC }: Props) {
  const [ventana, setVentana] = useState<null | "nuevo" | "editar" | "borrar">(null);
  const cerrar = () => setVentana(null);
  return (
    <div className="flex flex-wrap gap-2.5">
      {lanzs.map((l) => {
        const on = l.id === L?.id;
        return (
          <button key={l.id} type="button" aria-pressed={on} onClick={() => alElegir(l.id)}
            className={`tarjeta flex min-w-[190px] flex-col gap-0.5 rounded-2xl px-4 py-3 text-left transition-all max-[820px]:min-w-0 max-[820px]:flex-[1_1_150px] ${on ? "border-primario shadow-[inset_0_0_0_1px_var(--primario),var(--sombra)]" : ""}`}>
            <b>{l.datos.n}</b>
            <span className="text-[12.5px] text-texto-3">{corto(l.datos.ini)} – {corto(l.datos.fin)} · {estadoLanz(l.datos)}</span>
          </button>
        );
      })}
      <button type="button" onClick={() => setVentana("nuevo")}
        className="flex min-w-[190px] items-center justify-center gap-2 rounded-2xl border border-dashed border-borde px-4 py-3 font-semibold text-texto-3 transition-all hover:border-primario hover:text-primario max-[820px]:min-w-0 max-[820px]:flex-[1_1_150px]">
        <Plus className="h-4 w-4" />Nuevo lanzamiento
      </button>
      {L && (
        <span className="ml-auto flex self-center">
          <button type="button" className="grid h-[30px] w-[30px] place-items-center rounded-[9px] text-texto-3 hover:bg-panel-2 hover:text-texto" aria-label={`Editar el lanzamiento ${L.datos.n}`} title={`Editar «${L.datos.n}»`} onClick={() => setVentana("editar")}><Pencil className="h-[15px] w-[15px]" /></button>
          <button type="button" className="grid h-[30px] w-[30px] place-items-center rounded-[9px] text-texto-3 hover:bg-panel-2 hover:text-texto" aria-label={`Borrar el lanzamiento ${L.datos.n}`} title={`Borrar «${L.datos.n}»`} onClick={() => lanzs.length === 1 ? toast("Tiene que quedar al menos un lanzamiento") : setVentana("borrar")}><Trash2 className="h-[15px] w-[15px]" /></button>
        </span>
      )}
      {ventana === "nuevo" && <VentanaLanzamiento colL={colL} onCerrar={cerrar} alCrear={alCrear} />}
      {ventana === "editar" && L && <VentanaLanzamiento E={L} colL={colL} onCerrar={cerrar} alCrear={alCrear} />}
      {ventana === "borrar" && L && <VentanaBorrar L={L} lanzs={lanzs} colL={colL} colP={colP} colC={colC} alElegir={alElegir} onCerrar={cerrar} />}
    </div>
  );
}

function VentanaLanzamiento({ E, colL, onCerrar, alCrear }: { E?: Elemento<Lanzamiento>; colL: Col<Lanzamiento>; onCerrar: () => void; alCrear: (id: string) => void }) {
  const [d, setD] = useState<Lanzamiento>(E?.datos ?? { n: "", ini: "", fin: "", nota: "" });
  const [errores, setErrores] = useState({ n: false, f: false });

  async function guardar(e: FormEvent) {
    e.preventDefault();
    const n = d.n.trim(), fechasOk = !!d.ini && !!d.fin && d.fin >= d.ini;
    setErrores({ n: !n, f: !fechasOk });
    if (!n) return document.getElementById("l-n")?.focus();
    if (!fechasOk) return document.getElementById("l-i")?.focus();
    const datos: Lanzamiento = { n, ini: d.ini, fin: d.fin, nota: d.nota.trim() };
    onCerrar();
    try {
      if (E) {
        const antes = E.datos;
        const cambios = Object.fromEntries(Object.entries(datos).filter(([k, v]) => antes[k as keyof Lanzamiento] !== v)) as Partial<Lanzamiento>;
        if (Object.keys(cambios).length) await colL.cambiar(E.id, cambios);
        toast(`Lanzamiento «${n}» actualizado`, { deshacer: () => void colL.cambiar(E.id, antes).catch(() => fallo("No se pudo deshacer.")) });
      } else {
        const nuevo = await colL.crear(datos);
        alCrear(nuevo.id);
        toast(`Lanzamiento «${n}» creado`, { deshacer: () => void colL.borrar(nuevo.id).catch(() => fallo("No se pudo deshacer.")) });
      }
    } catch { fallo("No se pudo guardar. Revisa la conexión."); }
  }

  return (
    <Modal titulo={E ? "Editar lanzamiento" : "Nuevo lanzamiento"} onCerrar={onCerrar}>
      <form noValidate onSubmit={guardar}>
        <label className={ETIQUETA} htmlFor="l-n">Nombre *</label>
        <input className="campo" id="l-n" autoFocus value={d.n} onChange={(e) => setD({ ...d, n: e.target.value })} placeholder="Por ejemplo: Reto de enero" />
        {errores.n && <div className={ERROR} role="alert">Escribe un nombre.</div>}
        <div className="grid grid-cols-2 gap-3 max-[820px]:grid-cols-1">
          <div><label className={ETIQUETA} htmlFor="l-i">Empieza *</label><input type="date" className="campo" id="l-i" value={d.ini} onChange={(e) => setD({ ...d, ini: e.target.value })} /></div>
          <div><label className={ETIQUETA} htmlFor="l-f">Termina *</label><input type="date" className="campo" id="l-f" value={d.fin} onChange={(e) => setD({ ...d, fin: e.target.value })} /></div>
        </div>
        {errores.f && <div className={ERROR} role="alert">Pon las dos fechas, y que termine el mismo día o después de empezar.</div>}
        <label className={ETIQUETA} htmlFor="l-nota">Nota (opcional)</label>
        <input className="campo" id="l-nota" value={d.nota} onChange={(e) => setD({ ...d, nota: e.target.value })} placeholder="Algo que haya que tener presente" />
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" className="btn-secundario" onClick={onCerrar}>Cancelar</button>
          <button className="btn-primario" type="submit">{E ? <><Check className="h-4 w-4" />Guardar cambios</> : <><Rocket className="h-4 w-4" />Crear lanzamiento</>}</button>
        </div>
      </form>
    </Modal>
  );
}

// Al borrar: se van sus piezas y su checklist; sus tareas se quedan (la base les quita el lanzamiento: «on delete set null»)
function VentanaBorrar({ L, lanzs, colL, colP, colC, alElegir, onCerrar }: {
  L: Elemento<Lanzamiento>; lanzs: Elemento<Lanzamiento>[]; colL: Col<Lanzamiento>; colP: Col<Pieza>; colC: Col<CheckLanzamiento>; alElegir: (id: string) => void; onCerrar: () => void;
}) {
  const { tareas, cambiarTarea } = useTareas();
  const pz = colP.items.filter((z) => z.datos.l === L.id), ck = colC.items.filter((c) => c.datos.l === L.id), ts = tareas.filter((t) => t.lanzamiento_id === L.id);

  async function borrar() {
    onCerrar();
    try {
      await Promise.all([...pz.map((z) => colP.borrar(z.id)), ...ck.map((c) => colC.borrar(c.id))]);
      await colL.borrar(L.id);
    } catch { return fallo("No se pudo borrar del todo. Revisa la conexión."); }
    alElegir(lanzs.find((l) => l.id !== L.id)?.id ?? "");
    // Deshacer lo vuelve a crear (con otro id) y le devuelve sus piezas, su checklist y sus tareas
    toast(`Lanzamiento «${L.datos.n}» borrado`, {
      deshacer: () => void (async () => {
        const nuevo = await colL.crear(L.datos);
        await Promise.all([
          ...pz.map((z) => colP.crear({ ...z.datos, l: nuevo.id })),
          ...ck.map((c) => colC.crear({ ...c.datos, l: nuevo.id })),
          ...ts.map((t) => cambiarTarea(t.id, { lanzamiento_id: nuevo.id })),
        ]);
        alElegir(nuevo.id);
      })().catch(() => fallo("No se pudo deshacer del todo.")),
    });
  }

  return (
    <Modal titulo={`¿Borrar el lanzamiento «${L.datos.n}»?`} onCerrar={onCerrar}>
      <div className="flex gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-mal-suave text-mal"><TriangleAlert className="h-[18px] w-[18px]" /></span>
        <ul className="list-disc pl-5 leading-[1.7]">
          <li>Se borran <b>{pl(pz.length, "pieza", "piezas")}</b> del calendario (historias, reels y WhatsApp).</li>
          <li>Se {ck.length === 1 ? "borra" : "borran"} <b>{pl(ck.length, "punto", "puntos")}</b> de su checklist.</li>
          <li><b>{pl(ts.length, "tarea se conserva", "tareas se conservan")}</b> en {ts.length === 1 ? "su departamento" : "sus departamentos"}; solo {ts.length === 1 ? "deja" : "dejan"} de estar en este lanzamiento.</li>
        </ul>
      </div>
      <p className="mt-2.5 text-[12.5px] text-texto-3">Tendrás 5 segundos para deshacerlo.</p>
      <div className="mt-5 flex justify-end gap-2">
        <button type="button" className="btn-secundario" onClick={onCerrar}>Cancelar</button>
        <button type="button" className="btn-peligro" onClick={() => void borrar()}><Trash2 className="h-4 w-4" />Borrar lanzamiento</button>
      </div>
    </Modal>
  );
}
