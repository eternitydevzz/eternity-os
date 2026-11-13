"use client";

import { useState, type ReactNode } from "react";
import { ExternalLink, Folder, ListPlus, Play, PlayCircle, Upload, Video, type LucideIcon } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { ChipDepartamento } from "@/components/chips";
import { Modal } from "@/components/modal";
import { nuevaTarea } from "@/components/tareas/nueva";
import { toast } from "@/components/toasts";
import { TONOS, type Tono } from "@/components/ui";
import { Vacio } from "@/components/vacio";
import { DEPARTAMENTOS } from "@/lib/constantes";
import { usePerfiles } from "@/lib/datos/perfiles";
import { corto, normalizar, tipoDe, urlSegura } from "@/lib/formato";
import type { ClavePersona, Departamento, Elemento, Sop } from "@/lib/tipos";

// Tipo de enlace (maqueta 1084). Los colores de la maqueta eran hex sueltos; aquí van con tokens de marca.
export const TIPO: Record<Sop["tipo"], [nombre: string, fondo: string, icono: LucideIcon]> = {
  loom: ["Loom", "bg-morado", Video],
  video: ["Vídeo", "bg-primario", PlayCircle],
  drive: ["Drive", "bg-ok", Folder],
};
const DEGRADADO: Record<Sop["tipo"], string> = { loom: "from-morado", video: "from-primario", drive: "from-ok" };
const DEPS = Object.keys(DEPARTAMENTOS) as Departamento[];

export const filtrarSops = (xs: Elemento<Sop>[], dep: "todos" | Departamento, busca: string) =>
  xs.filter((s) => (dep === "todos" || s.datos.d === dep) && (!busca || normalizar(s.datos.n + " " + s.datos.pasos.join(" ")).includes(normalizar(busca))));

// Rejilla de SOPs con filtro por departamento y buscador (maqueta 2242-2258)
export function Sops({ sops, crear, pestanas }: { sops: Elemento<Sop>[]; crear: (s: Sop) => Promise<unknown>; pestanas: ReactNode }) {
  const [dep, setDep] = useState<"todos" | Departamento>("todos");
  const [busca, setBusca] = useState("");
  const [abierto, setAbierto] = useState<string | null>(null);
  const [subir, setSubir] = useState(false);
  const xs = filtrarSops(sops, dep, busca);
  const sop = sops.find((s) => s.id === abierto);
  const sub = (on: boolean) => `flex min-h-[34px] items-center gap-2 rounded-[10px] border py-[7px] pl-3 pr-2.5 text-[12.5px] font-semibold transition-all ${on ? "border-primario bg-primario-suave text-primario" : "border-borde text-texto-2 hover:bg-panel-2 hover:text-texto"}`;
  const n = (on: boolean) => `min-w-5 rounded-full px-1.5 py-px text-center text-[11px] ${on ? "bg-primario text-white" : "bg-panel-2 text-texto-3"}`;

  return (
    <>
      <div className="tarjeta mb-5 p-2">
        <div className="flex flex-wrap items-center gap-2">
          {pestanas}
          <button className="btn-primario ml-auto !px-3 !py-1.5 !text-[13px]" onClick={() => setSubir(true)}><Upload className="h-4 w-4" />Subir SOP</button>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-borde px-1.5 pb-1 pt-3">
          {(["todos", ...DEPS] as const).map((k) => (
            <button key={k} className={sub(dep === k)} onClick={() => setDep(k)}>
              {k === "todos" ? "Todos" : DEPARTAMENTOS[k].nombre}
              <span className={n(dep === k)}>{k === "todos" ? sops.length : sops.filter((s) => s.datos.d === k).length}</span>
            </button>
          ))}
          <input className="campo ml-auto max-w-[260px] !px-3 !py-2" placeholder="Buscar en los SOPs…" aria-label="Buscar en los SOPs" value={busca} onChange={(e) => setBusca(e.target.value)} />
        </div>
      </div>
      {xs.length ? (
        <div className="grid grid-cols-1 gap-4 min-[821px]:grid-cols-2 min-[1181px]:grid-cols-3">
          {xs.map((s) => <TarjetaSop key={s.id} s={s.datos} alAbrir={() => setAbierto(s.id)} />)}
        </div>
      ) : (
        <Vacio icono="book-open" texto={`No hay SOPs${busca ? ` con «${busca}»` : ""}. Prueba otra palabra o sube uno nuevo.`}
          boton={<button className="btn-secundario !px-3 !py-1.5 !text-[13px]" onClick={() => setSubir(true)}><Upload className="h-4 w-4" />Subir SOP</button>} />
      )}
      {sop && <FichaSop s={sop.datos} cerrar={() => setAbierto(null)} />}
      {subir && <SubirSop crear={crear} cerrar={() => setSubir(false)} alGuardar={() => { setDep("todos"); setBusca(""); }} />}
    </>
  );
}

function TarjetaSop({ s, alAbrir }: { s: Sop; alAbrir: () => void }) {
  const [tn, fondo, I] = TIPO[s.tipo] ?? TIPO.video;
  return (
    <div
      role="button" tabIndex={0} onClick={alAbrir}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); alAbrir(); } }}
      className="tarjeta flex cursor-pointer flex-col gap-3 p-[18px] transition-all duration-200 hover:-translate-y-[3px]"
    >
      <div className="flex items-center gap-3">
        <span className={`grid h-[46px] w-[46px] shrink-0 place-items-center rounded-[14px] text-white ${fondo}`}><I className="h-5 w-5" /></span>
        <div className="min-w-0"><b>{s.n}</b><div className="text-[13px] text-texto-3">{tn}{s.dur ? " · " + s.dur : ""} · {s.pasos.length} pasos</div></div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <ChipDepartamento d={s.d} />
        <span className="ml-auto flex items-center gap-3 text-[13px] text-texto-3"><Avatar clave={s.q} tamano={22} />revisado {s.rev}</span>
      </div>
    </div>
  );
}

// Vista previa del enlace (maqueta 2259-2263)
function Previa({ s }: { s: Sop }) {
  const [tn, , I] = TIPO[s.tipo] ?? TIPO.video;
  if (s.tipo === "drive") return (
    <div className="flex aspect-video flex-col gap-[9px] rounded-2xl border border-borde bg-panel-2 p-[22px] [&>i]:block [&>i]:h-[9px] [&>i]:rounded-[5px] [&>i]:bg-borde-fuerte">
      <div className="flex"><span className={`chip ${TONOS.ok}`}><Folder className="h-[13px] w-[13px]" />Google Drive</span></div>
      <i style={{ width: "60%", height: 14 }} /><i /><i style={{ width: "90%" }} /><i style={{ width: "75%" }} /><i style={{ width: "85%" }} /><i style={{ width: "40%" }} />
    </div>
  );
  return (
    <div className={`relative grid aspect-video place-items-center overflow-hidden rounded-2xl bg-linear-135 to-black/80 text-white ${DEGRADADO[s.tipo] ?? DEGRADADO.video}`}>
      <span className="chip absolute left-3 top-3 bg-black/45 text-white"><I className="h-[13px] w-[13px]" />{tn}</span>
      {urlSegura(s.url) && (
        <a href={s.url} target="_blank" rel="noopener noreferrer" aria-label="Reproducir" className="grid h-16 w-16 place-items-center rounded-full bg-white/90 text-black shadow-[0_10px_30px_rgb(0_0_0/.35)]"><Play className="ml-[3px] h-[26px] w-[26px]" /></a>
      )}
      {s.dur && <span className="absolute bottom-3 right-3 rounded-[7px] bg-black/55 px-2 py-[3px] text-xs font-bold">{s.dur}</span>}
    </div>
  );
}

// Ficha de un SOP (maqueta 2264-2276)
function FichaSop({ s, cerrar }: { s: Sop; cerrar: () => void }) {
  const { perfiles } = usePerfiles();
  const [tn] = TIPO[s.tipo] ?? TIPO.video;
  const tono = DEPARTAMENTOS[s.d].tono as Tono;
  return (
    <Modal titulo={s.n} onCerrar={cerrar} ancho="max-w-[980px]">
      <div className="-mt-2 mb-4 flex flex-wrap items-center gap-2">
        <ChipDepartamento d={s.d} /><span className="text-[13px] text-texto-3">revisado {s.rev} por {perfiles[s.q]?.nombre ?? s.q}</span>
      </div>
      <div className="grid grid-cols-2 items-start gap-5 max-[820px]:grid-cols-1">
        <div>
          <Previa s={s} />
          <div className="mt-2 break-all font-mono text-texto-3">{s.url}</div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {urlSegura(s.url) && <a className="btn-secundario" href={s.url} target="_blank" rel="noopener noreferrer"><ExternalLink className="h-4 w-4" />Abrir en {tn}</a>}
            <button className="btn-primario" onClick={() => { cerrar(); nuevaTarea({ titulo: s.n, departamento: s.d, responsables: [s.q], subtareas: s.pasos.map((n) => ({ n, hecha: false })) }); }}>
              <ListPlus className="h-4 w-4" />Crear tarea con estos pasos
            </button>
          </div>
        </div>
        <div>
          <span className="titulo-seccion">Pasos</span>
          {s.pasos.map((p, i) => (
            <div key={i} className="flex items-start gap-3 border-b border-borde py-[11px]">
              <span className={`grid h-[26px] w-[26px] shrink-0 place-items-center rounded-full text-xs font-bold ${TONOS[tono]}`}>{i + 1}</span><span>{p}</span>
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
}

// Subir SOP (maqueta 2278-2299)
function SubirSop({ crear, cerrar, alGuardar }: { crear: (s: Sop) => Promise<unknown>; cerrar: () => void; alGuardar: () => void }) {
  const { perfiles, yo } = usePerfiles();
  const [n, setN] = useState(""), [url, setUrl] = useState(""), [d, setD] = useState<Departamento>("mk"), [q, setQ] = useState<ClavePersona>(yo.clave), [pasos, setPasos] = useState("");
  const [errN, setErrN] = useState(false), [errU, setErrU] = useState(false), [guardando, setGuardando] = useState(false);
  const u = url.trim();
  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    const titulo = n.trim(), okU = urlSegura(u);
    setErrN(!titulo); setErrU(!okU);
    if (!titulo) return document.getElementById("s-n")?.focus();
    if (!okU) return document.getElementById("s-url")?.focus();
    setGuardando(true);
    try {
      await crear({ n: titulo, d, q, tipo: tipoDe(u), url: u, dur: "", rev: corto(new Date()), pasos: pasos.split("\n").map((x) => x.trim()).filter(Boolean) });
    } catch {
      setGuardando(false);
      return toast("No se pudo guardar el SOP. Revisa la conexión.", { tipo: "error" });
    }
    cerrar();
    alGuardar();
    toast(`SOP «${titulo}» guardado`);
  };
  return (
    <Modal titulo="Subir SOP" onCerrar={cerrar} ancho="max-w-[640px]">
      <form noValidate onSubmit={(e) => void enviar(e)}>
        <label className="etiqueta-campo" htmlFor="s-n">Título *</label>
        <input className="campo" id="s-n" autoFocus placeholder="Por ejemplo: Cómo cerrar una venta por WhatsApp" value={n} onChange={(e) => { setN(e.target.value); setErrN(false); }} />
        {errN && <div className="mt-1.5 text-[12.5px] font-semibold text-mal" role="alert">Escribe un título.</div>}
        <label className="etiqueta-campo mt-3.5" htmlFor="s-url">Enlace del Loom, vídeo o Drive *</label>
        <input className="campo" id="s-url" type="url" placeholder="https://www.loom.com/share/…" value={url} onChange={(e) => { setUrl(e.target.value); setErrU(false); }} />
        <div className="mt-1 text-[12.5px] text-texto-3">{u ? `Detectado: ${TIPO[tipoDe(u)][0]}` : "Pega el enlace y detecto si es Loom, vídeo o Drive."}</div>
        {errU && <div className="mt-1.5 text-[12.5px] font-semibold text-mal" role="alert">Pega un enlace que empiece por https://</div>}
        <div className="grid grid-cols-2 gap-3 max-[820px]:grid-cols-1">
          <div>
            <label className="etiqueta-campo mt-3.5" htmlFor="s-d">Departamento</label>
            <select className="campo" id="s-d" value={d} onChange={(e) => setD(e.target.value as Departamento)}>
              {DEPS.map((k) => <option key={k} value={k}>{DEPARTAMENTOS[k].nombre}</option>)}
            </select>
          </div>
          <div>
            <label className="etiqueta-campo mt-3.5" htmlFor="s-q">Responsable</label>
            <select className="campo" id="s-q" value={q} onChange={(e) => setQ(e.target.value as ClavePersona)}>
              {(Object.keys(perfiles) as ClavePersona[]).map((k) => <option key={k} value={k}>{perfiles[k].nombre}</option>)}
            </select>
          </div>
        </div>
        <label className="etiqueta-campo mt-3.5" htmlFor="s-p">Pasos (uno por línea)</label>
        <textarea className="campo" id="s-p" rows={4} placeholder={"Abrir GHL\nBuscar el lead\n…"} value={pasos} onChange={(e) => setPasos(e.target.value)} />
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" className="btn-secundario" onClick={cerrar}>Cancelar</button>
          <button className="btn-primario" type="submit" disabled={guardando}><Upload className="h-4 w-4" />Guardar SOP</button>
        </div>
      </form>
    </Modal>
  );
}
