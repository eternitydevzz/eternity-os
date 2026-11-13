"use client";

import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, ChevronLeft, Copy, ExternalLink, Folder, LayoutGrid, List, Plus, Search, Star, Trash2 } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { ChipDepartamento } from "@/components/chips";
import { Modal } from "@/components/modal";
import { toast } from "@/components/toasts";
import { Vacio } from "@/components/vacio";
import { RejillaCarpetas, TEXTO, esDoc, leerArrastre, nuevaCarpeta, useCarpetas } from "@/components/documentos/carpetas";
import { ORDENES, ordenarDocs, tipoDoc, type Orden } from "@/components/documentos/orden";
import { DEPARTAMENTOS } from "@/lib/constantes";
import { useColeccion } from "@/lib/datos/coleccion";
import { usePerfiles } from "@/lib/datos/perfiles";
import { corto, isoDe, normalizar, urlSegura } from "@/lib/formato";
import type { ClavePersona, Departamento, Documento, Elemento } from "@/lib/tipos";

// Documentos de un departamento: carpetas, favoritos, orden, buscador, vista en lista o cuadrícula y «Mover a» (maqueta 2301-2414).
// Con d = null es la vista de Recursos › Documentos: elige el departamento arriba (maqueta 2302-2305).

// «Añadir documento» vive en la barra de pestañas del departamento: lo abre quien llame a subirDoc(d)
let abrirSubir: ((d: Departamento) => void) | null = null;
export function subirDoc(d: Departamento): void {
  abrirSubir?.(d);
}

export function Documentos({ d }: { d: Departamento | null }) {
  const [recDept, setRecDept] = useState<Departamento>("mk");
  const [subir, setSubir] = useState<Departamento | null>(null);
  const [carpeta, setCarpeta] = useState<string | null>(null);
  const { items } = useColeccion<Documento>("documento");
  useEffect(() => {
    abrirSubir = setSubir;
    return () => { abrirSubir = null; };
  }, []);
  const dep = d ?? recDept;

  return (
    <div>
      {d === null && (
        <div className="mb-[22px] flex flex-wrap items-center gap-1.5">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Departamento">
            {(Object.keys(DEPARTAMENTOS) as Departamento[]).map((k) => (
              <button key={k} aria-pressed={recDept === k} onClick={() => setRecDept(k)}
                className={`flex min-h-[34px] items-center gap-2 rounded-[10px] border py-[7px] pl-3 pr-2.5 text-[12.5px] font-semibold transition-all ${recDept === k ? "border-primario bg-primario-suave text-primario" : "border-borde text-texto-2 hover:bg-panel-2 hover:text-texto"}`}>
                {DEPARTAMENTOS[k].nombre}
                <span className={`min-w-5 rounded-full px-1.5 py-px text-center text-[11px] ${recDept === k ? "bg-primario text-white" : "bg-panel-2 text-texto-3"}`}>{items.filter((x) => x.datos.d === k).length}</span>
              </button>
            ))}
          </div>
          <button className="btn-primario ml-auto !px-3 !py-[7px] text-[12.5px]" onClick={() => setSubir(recDept)}><Plus className="h-4 w-4" />Añadir documento</button>
        </div>
      )}
      <DocsDepartamento key={dep} d={dep} carpeta={carpeta} setCarpeta={setCarpeta} alSubir={() => setSubir(dep)} />
      {subir && <NuevoDocumento d={subir} carpeta={subir === dep ? carpeta : null} alCerrar={() => setSubir(null)} />}
    </div>
  );
}

function DocsDepartamento({ d, carpeta, setCarpeta, alSubir }: { d: Departamento; carpeta: string | null; setCarpeta: (c: string | null) => void; alSubir: () => void }) {
  const { perfiles } = usePerfiles();
  const { items, cambiar } = useColeccion<Documento>("documento");
  const carpetas = useCarpetas(d);
  const [busca, setBusca] = useState("");
  const [orden, setOrden] = useState<Orden>("az");
  const [vista, setVista] = useState<"rejilla" | "lista">("rejilla");
  const [renombrando, setRenombrando] = useState<string | null>(null);
  const [abierto, setAbierto] = useState<string | null>(null);
  const [sobreMiga, setSobreMiga] = useState(false);

  // Al entrar en otro departamento se empieza sin carpeta abierta
  useEffect(() => () => setCarpeta(null), [setCarpeta]);

  const carpetaDe = (id?: string) => (id ? carpetas.mias.find((c) => c.id === id) : undefined);
  const cp = carpetaDe(carpeta ?? undefined);
  const todos = items.filter((x) => x.datos.d === d);
  const q = normalizar(busca.trim());
  const nombreDe = (k: string) => perfiles[k as ClavePersona]?.nombre ?? k;
  const filtrados = q
    ? todos.filter((x) => normalizar(`${x.datos.n} ${tipoDoc(x.datos.url)[0]} ${carpetaDe(x.datos.c)?.datos.n ?? ""}`).includes(q))
    : todos.filter((x) => (cp ? x.datos.c === cp.id : !carpetaDe(x.datos.c)));
  // ordenarDocs trabaja con los datos; se vuelve a cada elemento por su posición
  const xs = ordenarDocs(filtrados.map((x, i) => ({ ...x.datos, i })), orden, nombreDe).map((x) => filtrados[x.i]);

  const mover = async (id: string, destino: string) => {
    const x = items.find((z) => z.id === id);
    const antes = x?.datos.c ?? "";
    if (!x || antes === destino) return;
    try {
      await cambiar(id, { c: destino });
      toast(`«${x.datos.n}» ${destino ? `movido a «${carpetaDe(destino)?.datos.n ?? ""}»` : "sacado de la carpeta"}`, {
        deshacer: () => void cambiar(id, { c: antes }).catch(() => toast("No se pudo deshacer.", { tipo: "error" })),
      });
    } catch { toast("No se pudo mover el documento.", { tipo: "error" }); }
  };
  const fav = (x: Elemento<Documento>) => void cambiar(x.id, { fav: !x.datos.fav }).catch(() => toast("No se pudo guardar.", { tipo: "error" }));
  const nc = carpetas.mias.length;

  const btnFav = (x: Elemento<Documento>) => (
    <button className={`grid h-[30px] w-[30px] shrink-0 place-items-center rounded-[9px] hover:bg-panel-2 ${x.datos.fav ? "text-oro" : "text-texto-3 hover:text-texto"}`}
      aria-pressed={!!x.datos.fav} aria-label={`${x.datos.fav ? "Quitar de favoritos" : "Marcar como favorito"}: ${x.datos.n}`}
      onClick={(e) => { e.stopPropagation(); fav(x); }}>
      <Star className={`h-[15px] w-[15px] ${x.datos.fav ? "fill-current" : ""}`} />
    </button>
  );
  const chipCarpeta = (x: Elemento<Documento>) => {
    const c = carpetaDe(x.datos.c);
    return c ? <span className="chip bg-panel-2 text-texto-2 ring-1 ring-borde"><Folder className={`h-[13px] w-[13px] ${TEXTO[c.datos.color]}`} />{c.datos.n}</span> : null;
  };
  const logo = (x: Elemento<Documento>, chico = false) => {
    const [, fondo, I] = tipoDoc(x.datos.url);
    return <span className={`grid shrink-0 place-items-center text-white ${fondo} ${chico ? "h-[30px] w-[30px] rounded-[9px]" : "h-[46px] w-[46px] rounded-[14px]"}`}><I className="h-[18px] w-[18px]" /></span>;
  };
  const arrastrar = (x: Elemento<Documento>) => ({
    draggable: true,
    onDragStart: (e: React.DragEvent) => { e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", "doc:" + x.id); e.currentTarget.classList.add("opacity-40"); },
    onDragEnd: (e: React.DragEvent) => e.currentTarget.classList.remove("opacity-40"),
  });
  const flecha = (...m: Orden[]) => (m.includes(orden) ? orden === "za" ? <ArrowUp className="inline h-3 w-3 align-[-2px]" /> : <ArrowDown className="inline h-3 w-3 align-[-2px]" /> : null);
  const th = (txt: string, modo: Orden, ...act: Orden[]) => (
    <th className="cursor-pointer select-none whitespace-nowrap hover:text-texto" role="button" tabIndex={0} aria-label={`Ordenar por ${txt.toLowerCase()}`}
      onClick={() => setOrden(modo)} onKeyDown={(e) => { if (e.key === "Enter") setOrden(modo); }}>{txt} {flecha(...act)}</th>
  );
  const abrirConTeclado = (id: string) => (e: React.KeyboardEvent) => { if (e.key === "Enter" && e.target === e.currentTarget) setAbierto(id); };

  const docs = !xs.length ? (
    <Vacio
      icono={q ? "inbox" : "folder-open"}
      texto={q ? `No hay documentos con «${busca}».` : cp ? "Esta carpeta está vacía. Arrastra documentos aquí desde «Documentos» o añade uno." : "No hay documentos sueltos."}
      boton={<button className="btn-secundario !px-3 !py-[7px] text-[12.5px]" onClick={alSubir}><Plus className="h-4 w-4" />Añadir documento</button>}
    />
  ) : vista === "lista" ? (
    <div className="tarjeta overflow-x-auto">
      <table className="tabla">
        <thead><tr><th className="w-11"></th>{th("Nombre", orden === "az" ? "za" : "az", "az", "za")}{th("Tipo", "tipo", "tipo")}<th>Carpeta</th>{th("Responsable", "quien", "quien")}{th("Actualizado", "rec", "rec")}</tr></thead>
        <tbody>
          {xs.map((x) => (
            <tr key={x.id} role="button" tabIndex={0} className="cursor-pointer hover:bg-panel-2" {...arrastrar(x)} onClick={() => setAbierto(x.id)} onKeyDown={abrirConTeclado(x.id)}>
              <td>{btnFav(x)}</td>
              <td><div className="flex items-center gap-2.5">{logo(x, true)}<b>{x.datos.n}</b></div></td>
              <td className="text-[13px] text-texto-3">{tipoDoc(x.datos.url)[0]}</td>
              <td>{chipCarpeta(x) ?? <span className="text-[13px] text-texto-3">—</span>}</td>
              <td><div className="flex items-center gap-2 text-[13px]"><Avatar clave={x.datos.q} tamano={22} />{nombreDe(x.datos.q)}</div></td>
              <td className="text-[13px] text-texto-3">{x.datos.act ? corto(x.datos.act) : "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <div className="grid grid-cols-3 gap-4 max-[1180px]:grid-cols-2 max-[820px]:grid-cols-1">
      {xs.map((x) => (
        <div key={x.id} role="button" tabIndex={0} {...arrastrar(x)} aria-label={`Abrir ${x.datos.n}`} onClick={() => setAbierto(x.id)} onKeyDown={abrirConTeclado(x.id)}
          className="tarjeta flex cursor-pointer flex-col gap-3 p-[18px] transition-all duration-200 hover:-translate-y-[3px]">
          <div className="flex items-center gap-3">{logo(x)}<div className="min-w-0 flex-1"><b>{x.datos.n}</b><div className="text-[13px] text-texto-3">{tipoDoc(x.datos.url)[0]}</div></div>{btnFav(x)}</div>
          <div className="flex flex-wrap items-center gap-2">
            {q ? chipCarpeta(x) : null}
            <span className="ml-auto flex items-center gap-3 text-[13px] text-texto-3"><Avatar clave={x.datos.q} tamano={22} />actualizado {x.datos.act ? corto(x.datos.act) : "—"}</span>
          </div>
        </div>
      ))}
    </div>
  );

  const doc = items.find((x) => x.id === abierto);
  return (
    <div>
      <div className="-mt-2.5 mb-[26px] flex min-h-[34px] flex-wrap items-center gap-2">
        <nav className="flex items-center gap-0.5" aria-label="Dónde estás">
          {cp ? (
            <>
              <button
                className={`inline-flex items-center gap-1.5 rounded-[9px] border px-2.5 py-1.5 font-semibold hover:bg-panel-2 ${sobreMiga ? "border-primario shadow-[inset_0_0_0_2px_var(--primario)]" : "border-transparent"}`}
                onClick={() => setCarpeta(null)}
                onDragOver={(e) => { if (!esDoc(e)) return; e.preventDefault(); setSobreMiga(true); }}
                onDragLeave={() => setSobreMiga(false)}
                onDrop={(e) => { e.preventDefault(); setSobreMiga(false); const id = leerArrastre(e); if (id) void mover(id, ""); }}
              ><ChevronLeft className="h-4 w-4" />Todas las carpetas</button>
              <span className="text-texto-3">/</span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 font-semibold"><Folder className={`h-4 w-4 ${TEXTO[cp.datos.color]}`} />{cp.datos.n}</span>
            </>
          ) : (
            <span className="titulo-seccion !text-[10.5px]">{todos.length} documento{todos.length === 1 ? "" : "s"} · {nc} carpeta{nc === 1 ? "" : "s"}</span>
          )}
        </nav>
        <label className="ml-auto flex min-h-[34px] items-center gap-1.5 rounded-full border border-borde px-3 text-texto-3 focus-within:border-primario focus-within:text-texto">
          <Search className="h-3.5 w-3.5 shrink-0" />
          <input className="w-[200px] min-w-0 border-0 bg-transparent text-[13px] outline-none" placeholder="Buscar en todas las carpetas…" aria-label="Buscar documento" value={busca} onChange={(e) => setBusca(e.target.value)} />
        </label>
        <select className="campo !w-auto rounded-full !border-transparent !bg-transparent !px-2.5 !py-1.5 !text-[13px] text-texto-2 hover:!border-borde-fuerte" aria-label="Ordenar documentos" value={orden} onChange={(e) => setOrden(e.target.value as Orden)}>
          {(Object.entries(ORDENES) as [Orden, string][]).map(([k, n]) => <option key={k} value={k}>{n}</option>)}
        </select>
        <div className="flex gap-0.5" role="group" aria-label="Vista">
          {([["rejilla", LayoutGrid, "Ver en cuadrícula"], ["lista", List, "Ver en lista"]] as const).map(([k, I, t]) => (
            <button key={k} className={`grid h-[30px] w-[30px] place-items-center rounded-[9px] hover:bg-panel-2 ${vista === k ? "text-oro" : "text-texto-3"}`} aria-pressed={vista === k} aria-label={t} title={t} onClick={() => setVista(k)}>
              <I className="h-[15px] w-[15px]" />
            </button>
          ))}
        </div>
        {!cp && (
          <button className="flex min-h-8 items-center gap-1.5 rounded-full border border-dashed border-borde px-3 py-1.5 text-[13px] font-semibold text-texto-3 hover:text-texto"
            onClick={() => { setBusca(""); void nuevaCarpeta(d, carpetas.items.length, carpetas.crear, setRenombrando); }}>
            <Plus className="h-3.5 w-3.5" />Nueva carpeta
          </button>
        )}
      </div>
      {!q && !cp && (
        <RejillaCarpetas d={d} docs={todos} alAbrir={setCarpeta} alSoltar={(id, c) => void mover(id, c)} renombrando={renombrando} setRenombrando={setRenombrando} />
      )}
      {docs}
      {doc && <FichaDocumento x={doc} alCerrar={() => setAbierto(null)} alMover={(c) => void mover(doc.id, c)} />}
    </div>
  );
}

// Ventana de un documento (maqueta 2306-2322)
function FichaDocumento({ x, alCerrar, alMover }: { x: Elemento<Documento>; alCerrar: () => void; alMover: (carpeta: string) => void }) {
  const { perfiles } = usePerfiles();
  const { borrar, crear } = useColeccion<Documento>("documento");
  const { mias } = useCarpetas(x.datos.d);
  const [tn, fondo, I] = tipoDoc(x.datos.url);
  const copiar = () => navigator.clipboard.writeText(x.datos.url).then(() => toast("Link copiado"), () => toast(`Cópialo a mano: ${x.datos.url}`, { tipo: "error" }));
  const quitar = () => {
    alCerrar();
    borrar(x.id).then(
      () => toast(`Documento «${x.datos.n}» quitado`, { deshacer: () => void crear(x.datos).catch(() => toast("No se pudo deshacer.", { tipo: "error" })) }),
      () => toast("No se pudo quitar.", { tipo: "error" }),
    );
  };
  return (
    <Modal titulo={x.datos.n} onCerrar={alCerrar}>
      <div className="flex flex-wrap items-center gap-2">
        <ChipDepartamento d={x.datos.d} />
        <span className="text-[13px] text-texto-3">actualizado {x.datos.act ? corto(x.datos.act) : "—"} por {perfiles[x.datos.q]?.nombre ?? "—"}</span>
      </div>
      <div className="my-4 flex items-center gap-3">
        <span className={`grid h-[46px] w-[46px] shrink-0 place-items-center rounded-[14px] text-white ${fondo}`}><I className="h-5 w-5" /></span>
        <div className="min-w-0"><div className="text-[13px] text-texto-3">{tn}</div></div>
      </div>
      <div className="break-all font-mono text-[12.5px] text-texto-3">{x.datos.url}</div>
      <label className="etiqueta-campo mt-3.5" htmlFor="doc-carpeta">Carpeta</label>
      <select className="campo" id="doc-carpeta" defaultValue={mias.some((c) => c.id === x.datos.c) ? x.datos.c : ""} onChange={(e) => alMover(e.target.value)}>
        <option value="">Sin carpeta</option>
        {mias.map((c) => <option key={c.id} value={c.id}>{c.datos.n}</option>)}
      </select>
      <div className="mt-4 flex flex-wrap gap-2">
        {urlSegura(x.datos.url)
          ? <a className="btn-primario" href={x.datos.url} target="_blank" rel="noopener noreferrer"><ExternalLink className="h-4 w-4" />Abrir en {tn}</a>
          : <button className="btn-primario" disabled title="Solo se abren enlaces https"><ExternalLink className="h-4 w-4" />Abrir en {tn}</button>}
        <button className="btn-secundario" onClick={copiar}><Copy className="h-4 w-4" />Copiar link</button>
        <button className="btn-peligro ml-auto" onClick={quitar}><Trash2 className="h-4 w-4" />Quitar</button>
      </div>
    </Modal>
  );
}

// Añadir documento (maqueta 2323-2347). Solo enlaces https (regla de la app; la maqueta aceptaba http).
const AYUDA = "Pega cualquier link: Google Docs, Drive, Notion, un vídeo, una web… Detecto el tipo solo.";
function NuevoDocumento({ d, carpeta, alCerrar }: { d: Departamento; carpeta: string | null; alCerrar: () => void }) {
  const { perfiles, yo } = usePerfiles();
  const { crear } = useColeccion<Documento>("documento");
  const [n, setN] = useState("");
  const [url, setUrl] = useState("");
  const [dep, setDep] = useState<Departamento>(d);
  const [q, setQ] = useState<ClavePersona>(yo.clave);
  const [errores, setErrores] = useState({ n: false, url: false });
  const u = url.trim();
  return (
    <Modal titulo="Añadir documento" onCerrar={alCerrar}>
      <form noValidate onSubmit={(e) => {
        e.preventDefault();
        const err = { n: !n.trim(), url: !urlSegura(u) };
        setErrores(err);
        if (err.n) return document.getElementById("d-n")?.focus();
        if (err.url) return document.getElementById("d-url")?.focus();
        crear({ n: n.trim(), d: dep, q, url: u, act: isoDe(new Date()), ...(carpeta && dep === d ? { c: carpeta } : {}) }).then(
          () => { alCerrar(); toast(`Documento «${n.trim()}» guardado en ${DEPARTAMENTOS[dep].nombre}`); },
          () => toast("No se pudo guardar. Inténtalo de nuevo.", { tipo: "error" }),
        );
      }}>
        <label className="etiqueta-campo" htmlFor="d-n">Nombre *</label>
        <input className="campo" id="d-n" autoFocus placeholder="Por ejemplo: Guion de llamadas España" value={n} onChange={(e) => { setN(e.target.value); setErrores({ ...errores, n: false }); }} />
        {errores.n && <div className="mt-1.5 text-[12.5px] font-semibold text-mal" role="alert">Escribe un nombre.</div>}
        <label className="etiqueta-campo mt-3.5" htmlFor="d-url">Link *</label>
        <input className="campo" id="d-url" type="url" placeholder="https://…" value={url} onChange={(e) => { setUrl(e.target.value); setErrores({ ...errores, url: false }); }} />
        <div className="mt-1.5 text-[12.5px] text-texto-3">{!u ? AYUDA : urlSegura(u) ? `Detectado: ${tipoDoc(u)[0]}` : "Tiene que empezar por https://"}</div>
        {errores.url && <div className="mt-1.5 text-[12.5px] font-semibold text-mal" role="alert">Pega un link completo, que empiece por https://</div>}
        <div className="mt-3.5 grid grid-cols-2 gap-3 max-[820px]:grid-cols-1">
          <div><label className="etiqueta-campo" htmlFor="d-d">Departamento</label>
            <select className="campo" id="d-d" value={dep} onChange={(e) => setDep(e.target.value as Departamento)}>
              {(Object.entries(DEPARTAMENTOS) as [Departamento, { nombre: string }][]).map(([k, z]) => <option key={k} value={k}>{z.nombre}</option>)}
            </select></div>
          <div><label className="etiqueta-campo" htmlFor="d-q">Responsable</label>
            <select className="campo" id="d-q" value={q} onChange={(e) => setQ(e.target.value as ClavePersona)}>
              {(Object.keys(perfiles) as ClavePersona[]).map((k) => <option key={k} value={k}>{perfiles[k].nombre}</option>)}
            </select></div>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" className="btn-secundario" onClick={alCerrar}>Cancelar</button>
          <button className="btn-primario" type="submit"><Plus className="h-4 w-4" />Guardar documento</button>
        </div>
      </form>
    </Modal>
  );
}

