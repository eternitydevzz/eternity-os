"use client";

import { useEffect, useState } from "react";
import { Check, ListPlus, Sparkles, Upload } from "lucide-react";
import { Avatar, Pila } from "@/components/avatar";
import { Modal } from "@/components/modal";
import { TIPO } from "@/components/sops/sops";
import { abrirTarea } from "@/components/tareas/ficha";
import { nuevaTarea } from "@/components/tareas/nueva";
import { toast } from "@/components/toasts";
import { TONOS } from "@/components/ui";
import { Vacio } from "@/components/vacio";
import { acuerdosDe } from "@/components/dailys/dailys";
import { usePerfiles } from "@/lib/datos/perfiles";
import { useTareas } from "@/lib/datos/tareas";
import { desdeIso, isoDe, tipoDe, urlSegura } from "@/lib/formato";
import type { ClavePersona, Daily, Elemento } from "@/lib/tipos";

const MES_C = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

type Props = {
  dailys: Elemento<Daily>[];
  cambiar: (id: string, c: Partial<Daily>) => Promise<void>;
  ver: string | null;
  alSubir: () => void;
};

// Grabaciones de las dailys con sus acuerdos (maqueta 2567-2580)
export function Grabaciones({ dailys, cambiar, ver, alSubir }: Props) {
  const { tareas } = useTareas();
  const [pendiente, setPendiente] = useState<{ id: string; i: number; t: string; antes: Set<string> } | null>(null);

  // shortcut: nuevaTarea() no devuelve la tarea creada; se enlaza la primera tarea nueva con el mismo título.
  // Si se cambia el título en la ventana, el acuerdo sigue con «Pasar a tarea». Mejorar si A añade un aviso al crear.
  useEffect(() => {
    if (!pendiente) return;
    const nueva = tareas.find((x) => !pendiente.antes.has(x.id) && x.titulo === pendiente.t);
    const d = nueva && dailys.find((x) => x.id === pendiente.id);
    if (!nueva || !d) return;
    const acuerdos = d.datos.acuerdos.map((a, i) => (i === pendiente.i ? { ...a, tarea: nueva.id } : a));
    void cambiar(d.id, { acuerdos }).catch(() => toast("No se pudo enlazar la tarea al acuerdo.", { tipo: "error" })).finally(() => setPendiente(null));
  }, [tareas, pendiente, dailys, cambiar]);

  useEffect(() => {
    if (ver) document.getElementById("dy-" + ver)?.scrollIntoView({ block: "center" });
  }, [ver]);

  const pasar = (d: Elemento<Daily>, i: number) => {
    const a = d.datos.acuerdos[i];
    setPendiente({ id: d.id, i, t: a.t, antes: new Set(tareas.map((x) => x.id)) });
    nuevaTarea({ titulo: a.t, responsables: [a.q] });
  };

  const orden = [...dailys].sort((a, b) => b.datos.f.localeCompare(a.datos.f));
  return (
    <>
      <div className="mb-4 flex">
        <button className="btn-secundario !px-3 !py-1.5 !text-[13px]" disabled title="Próximamente"><Sparkles className="h-4 w-4" />Transcribir con Claude · próximamente</button>
      </div>
      {orden.length ? orden.map((d) => {
        const y = d.datos, f = desdeIso(y.f), [tn, , Ti] = TIPO[y.tipo] ?? TIPO.loom;
        return (
          <div key={d.id} id={"dy-" + d.id} className={`tarjeta mb-3.5 grid grid-cols-[72px_1fr] gap-[18px] p-5 max-[820px]:grid-cols-1 ${ver === d.id ? "shadow-[inset_0_0_0_2px_var(--primario),var(--sombra)]" : ""}`}>
            <div className={`h-fit rounded-2xl py-2.5 text-center max-[820px]:flex max-[820px]:w-fit max-[820px]:items-baseline max-[820px]:gap-2 max-[820px]:px-3 max-[820px]:py-2 ${TONOS.primario}`}>
              <b className="block text-[26px] leading-none max-[820px]:text-xl">{f.getDate()}</b>{MES_C[f.getMonth()]}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <b className="text-base">Daily · {f.toLocaleDateString("es-ES", { weekday: "long" })}</b>
                <span className="text-[13px] text-texto-3">{y.dur}</span>
                <Pila claves={y.q} />
                {urlSegura(y.url) && (
                  <a className={`chip ml-auto !px-3 !py-1.5 ${TONOS.neutro}`} href={y.url} target="_blank" rel="noopener noreferrer"><Ti className="h-[13px] w-[13px]" />Ver en {tn}</a>
                )}
              </div>
              <p className="mt-2">{y.resumen}</p>
              <div className="titulo-seccion mb-1 mt-3.5">Acuerdos</div>
              {y.acuerdos.length ? y.acuerdos.map((a, i) => (
                <div key={i} className="flex items-center gap-2.5 border-t border-borde py-[9px]">
                  <Avatar clave={a.q} tamano={24} />
                  <span className="flex-1">{a.t}</span>
                  {a.tarea && tareas.some((x) => x.id === a.tarea) ? (
                    <button className={`chip !px-2.5 !py-[5px] ${TONOS.ok}`} onClick={() => abrirTarea(a.tarea)}><Check className="h-[13px] w-[13px]" />{a.tarea}</button>
                  ) : (
                    <button className="btn-secundario !px-3 !py-1.5 !text-[13px]" onClick={() => pasar(d, i)}><ListPlus className="h-4 w-4" />Pasar a tarea</button>
                  )}
                </div>
              )) : <p className="text-[13px] text-texto-3">Sin acuerdos.</p>}
            </div>
          </div>
        );
      }) : <Vacio icono="video" texto="Todavía no hay dailys" boton={<button className="btn-secundario !px-3 !py-1.5 !text-[13px]" onClick={alSubir}>Subir la primera</button>} />}
    </>
  );
}

// Subir daily (maqueta 2582-2597)
export function SubirDaily({ fecha, crear, cerrar, alGuardar }: { fecha?: string; crear: (d: Daily) => Promise<unknown>; cerrar: () => void; alGuardar: () => void }) {
  const { perfiles, yo } = usePerfiles();
  const claves = Object.keys(perfiles) as ClavePersona[];
  const [f, setF] = useState(fecha || isoDe(new Date()));
  const [dur, setDur] = useState(""), [url, setUrl] = useState(""), [resumen, setResumen] = useState(""), [acuerdos, setAcuerdos] = useState("");
  const [q, setQ] = useState<ClavePersona[]>(claves);
  const [error, setError] = useState(false), [guardando, setGuardando] = useState(false);
  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    const u = url.trim();
    if (!urlSegura(u)) { setError(true); return document.getElementById("y-url")?.focus(); }
    setGuardando(true);
    try {
      await crear({
        f: f || isoDe(new Date()), dur: dur.trim() || "—", q: q.length ? q : [yo.clave], tipo: tipoDe(u) === "drive" ? "drive" : "loom",
        url: u, resumen: resumen.trim() || "Sin resumen.", acuerdos: acuerdosDe(acuerdos, perfiles, yo.clave),
      });
    } catch {
      setGuardando(false);
      return toast("No se pudo guardar la daily. Revisa la conexión.", { tipo: "error" });
    }
    cerrar();
    alGuardar();
    toast("Daily guardada");
  };
  return (
    <Modal titulo="Subir daily" onCerrar={cerrar} ancho="max-w-[640px]">
      <form noValidate onSubmit={(e) => void enviar(e)}>
        <div className="grid grid-cols-2 gap-3 max-[820px]:grid-cols-1">
          <div><label className="etiqueta-campo" htmlFor="y-f">Fecha</label><input className="campo" type="date" id="y-f" value={f} onChange={(e) => setF(e.target.value)} /></div>
          <div><label className="etiqueta-campo" htmlFor="y-dur">Duración</label><input className="campo" id="y-dur" placeholder="20 min" value={dur} onChange={(e) => setDur(e.target.value)} /></div>
        </div>
        <label className="etiqueta-campo mt-3.5" htmlFor="y-url">Enlace de la grabación (Loom o Drive) *</label>
        <input className="campo" type="url" id="y-url" placeholder="https://www.loom.com/share/…" value={url} onChange={(e) => { setUrl(e.target.value); setError(false); }} />
        {error && <div className="mt-1.5 text-[12.5px] font-semibold text-mal" role="alert">Pega un enlace que empiece por https://</div>}
        <fieldset>
          <legend className="etiqueta-campo mt-3.5">Quién estuvo</legend>
          <div className="flex flex-wrap items-center gap-2">
            {claves.map((k) => (
              <label key={k} className="pastilla gap-2">
                <input type="checkbox" checked={q.includes(k)} onChange={(e) => setQ(e.target.checked ? [...q, k] : q.filter((z) => z !== k))} />{perfiles[k].nombre}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="etiqueta-campo mt-3.5" htmlFor="y-r">Resumen</label>
        <textarea className="campo" id="y-r" rows={2} placeholder="De qué se habló, en una o dos frases" value={resumen} onChange={(e) => setResumen(e.target.value)} />
        <label className="etiqueta-campo mt-3.5" htmlFor="y-a">Acuerdos (uno por línea; empieza con @José, @Thiago o @Cristian para asignarlo)</label>
        <textarea className="campo" id="y-a" rows={3} placeholder="@José Revisar costes del fin de semana" value={acuerdos} onChange={(e) => setAcuerdos(e.target.value)} />
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" className="btn-secundario" onClick={cerrar}>Cancelar</button>
          <button className="btn-primario" type="submit" disabled={guardando}><Upload className="h-4 w-4" />Guardar daily</button>
        </div>
      </form>
    </Modal>
  );
}
