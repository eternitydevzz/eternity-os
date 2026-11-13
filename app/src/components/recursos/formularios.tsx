"use client";
// Formularios de Recursos (RF-016): no están en la maqueta; se hacen con <Modal>, `campo` y `etiqueta-campo`.
import { useState, type FormEvent, type ReactNode } from "react";
import { Avatar } from "@/components/avatar";
import { Modal } from "@/components/modal";
import { FONDO_COLOR } from "@/components/recursos/carpetas";
import { toast } from "@/components/toasts";
import { usePerfiles } from "@/lib/datos/perfiles";
import { urlSegura } from "@/lib/formato";
import { guardarClave, borrarClave, type ClaveLista } from "@/lib/claves";
import type { ClavePersona, Color, Elemento, Landing, Sistema } from "@/lib/tipos";

export const ETIQUETAS = ["Lanzamiento", "Ventas", "Marketing", "En construcción"];
const COLORES: [Color, string][] = [["primario", "Granate"], ["oro", "Oro"], ["morado", "Morado"], ["ok", "Verde"], ["aviso", "Naranja"], ["mal", "Frambuesa"]];
const PERSONAS: ClavePersona[] = ["C", "J", "T"];
type Col<T> = { crear(d: T): Promise<unknown>; cambiar(id: string, c: Partial<T>): Promise<void>; borrar(id: string): Promise<void> };

// Esqueleto común: título, campos, error y botones (Borrar a la izquierda con confirmación, Cancelar y Guardar)
function Formulario({ titulo, onCerrar, guardar, borrar, children }: {
  titulo: string; onCerrar: () => void; guardar: () => Promise<string | null>; borrar?: () => Promise<string | null>; children: ReactNode;
}) {
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [seguro, setSeguro] = useState(false);
  async function hacer(fn: () => Promise<string | null>) {
    setOcupado(true);
    setError("");
    try {
      const e = await fn();
      if (e) setError(e); else onCerrar();
    } catch (x) {
      setError(x instanceof Error ? x.message : "No se pudo guardar. Inténtalo de nuevo.");
    } finally { setOcupado(false); }
  }
  return (
    <Modal titulo={titulo} onCerrar={onCerrar}>
      <form className="space-y-4" onSubmit={(e: FormEvent) => { e.preventDefault(); void hacer(guardar); }}>
        {children}
        {error && <p role="alert" className="text-sm text-mal">{error}</p>}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {borrar && (
            <button type="button" className="btn-peligro" disabled={ocupado} onClick={() => (seguro ? void hacer(borrar) : setSeguro(true))}>
              {seguro ? "¿Seguro? Borrar" : "Borrar"}
            </button>
          )}
          <button type="button" className="btn-secundario ml-auto" onClick={onCerrar}>Cancelar</button>
          <button type="submit" className="btn-primario" disabled={ocupado}>{ocupado ? "Guardando…" : "Guardar"}</button>
        </div>
      </form>
    </Modal>
  );
}

function Campo({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return <label className="block"><span className="etiqueta-campo">{etiqueta}</span>{children}</label>;
}

function Personas({ etiqueta, valor, fija, onCambiar }: { etiqueta: string; valor: ClavePersona[]; fija?: ClavePersona; onCambiar: (v: ClavePersona[]) => void }) {
  const { perfiles } = usePerfiles();
  return (
    <fieldset>
      <legend className="etiqueta-campo">{etiqueta}</legend>
      <div className="flex flex-wrap gap-3">
        {PERSONAS.map((k) => (
          <label key={k} className="flex cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" checked={k === fija || valor.includes(k)} disabled={k === fija}
              onChange={(e) => onCambiar(e.target.checked ? [...valor, k] : valor.filter((x) => x !== k))} />
            <Avatar clave={k} tamano={22} />{perfiles[k]?.nombre ?? k}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const revisarUrl = (url: string) => (url && !urlSegura(url) ? "El enlace tiene que empezar por https://" : null);

export function FormLanding({ inicial, col, onCerrar }: { inicial?: Elemento<Landing>; col: Col<Landing>; onCerrar: () => void }) {
  const [n, setN] = useState(inicial?.datos.n ?? "");
  const [tag, setTag] = useState(inicial?.datos.tag ?? ETIQUETAS[0]);
  const [url, setUrl] = useState(inicial?.datos.url ?? "");
  const [variantes, setVariantes] = useState((inicial?.datos.variantes ?? []).join(", "));
  async function guardar() {
    const d: Landing = { n: n.trim().slice(0, 80), tag, url: url.trim(), variantes: variantes.split(",").map((v) => v.trim().slice(0, 20)).filter(Boolean).slice(0, 10) };
    if (!d.n) return "Pon un nombre";
    const e = revisarUrl(d.url);
    if (e) return e;
    if (inicial) await col.cambiar(inicial.id, d); else await col.crear(d);
    toast(inicial ? "Landing guardada" : "Landing añadida");
    return null;
  }
  return (
    <Formulario titulo={inicial ? "Editar landing" : "Añadir landing"} onCerrar={onCerrar} guardar={guardar}
      borrar={inicial && (async () => { await col.borrar(inicial.id); toast("Landing borrada"); return null; })}>
      <Campo etiqueta="Nombre"><input className="campo" value={n} onChange={(e) => setN(e.target.value)} maxLength={80} autoFocus required /></Campo>
      <Campo etiqueta="Etiqueta">
        <select className="campo" value={tag} onChange={(e) => setTag(e.target.value)}>
          {[...new Set([...ETIQUETAS, tag])].map((t) => <option key={t}>{t}</option>)}
        </select>
      </Campo>
      <Campo etiqueta="Enlace"><input className="campo" type="url" inputMode="url" placeholder="https://" value={url} onChange={(e) => setUrl(e.target.value)} /></Campo>
      <Campo etiqueta="Variantes (separadas por comas)"><input className="campo" placeholder="A, B, C" value={variantes} onChange={(e) => setVariantes(e.target.value)} /></Campo>
    </Formulario>
  );
}

export function FormSistema({ inicial, col, onCerrar }: { inicial?: Elemento<Sistema>; col: Col<Sistema>; onCerrar: () => void }) {
  const [n, setN] = useState(inicial?.datos.n ?? "");
  const [d, setD] = useState(inicial?.datos.d ?? "");
  const [c, setC] = useState(inicial?.datos.c || "primario");
  const [q, setQ] = useState<ClavePersona[]>(inicial?.datos.q ?? []);
  const [url, setUrl] = useState(inicial?.datos.url ?? "");
  async function guardar() {
    const s: Sistema = { n: n.trim().slice(0, 60), d: d.trim().slice(0, 120), c, q: PERSONAS.filter((k) => q.includes(k)), url: url.trim() };
    if (!s.n) return "Pon un nombre";
    const e = revisarUrl(s.url);
    if (e) return e;
    if (inicial) await col.cambiar(inicial.id, s); else await col.crear(s);
    toast(inicial ? "Sistema guardado" : "Sistema añadido");
    return null;
  }
  return (
    <Formulario titulo={inicial ? "Editar sistema" : "Añadir sistema"} onCerrar={onCerrar} guardar={guardar}
      borrar={inicial && (async () => { await col.borrar(inicial.id); toast("Sistema borrado"); return null; })}>
      <Campo etiqueta="Nombre"><input className="campo" value={n} onChange={(e) => setN(e.target.value)} maxLength={60} autoFocus required /></Campo>
      <Campo etiqueta="Descripción"><input className="campo" value={d} onChange={(e) => setD(e.target.value)} maxLength={120} /></Campo>
      <fieldset>
        <legend className="etiqueta-campo">Color</legend>
        <div className="grupo-pastillas">
          {COLORES.map(([k, nombre]) => (
            <label key={k} className="pastilla gap-1.5">
              <input type="radio" name="color" checked={c === k} onChange={() => setC(k)} />
              <span className={`h-3 w-3 rounded-full ${FONDO_COLOR[k]}`} aria-hidden="true" />{nombre}
            </label>
          ))}
        </div>
      </fieldset>
      <Personas etiqueta="Quién tiene acceso" valor={q} onCambiar={setQ} />
      <Campo etiqueta="Enlace"><input className="campo" type="url" inputMode="url" placeholder="https://" value={url} onChange={(e) => setUrl(e.target.value)} /></Campo>
    </Formulario>
  );
}

export function FormClave({ inicial, onCerrar, alGuardar }: { inicial?: ClaveLista; onCerrar: () => void; alGuardar: () => void }) {
  const { yo } = usePerfiles();
  const [servicio, setServicio] = useState(inicial?.servicio ?? "");
  const [usuario, setUsuario] = useState(inicial?.usuario ?? "");
  const [secreto, setSecreto] = useState("");
  const [q, setQ] = useState<ClavePersona[]>(inicial?.quien_ve ?? [yo.clave]);
  async function guardar() {
    const r = await guardarClave({ id: inicial?.id, servicio, usuario, secreto, quien_ve: q });
    if (!r.ok) return r.error;
    toast(inicial ? "Contraseña guardada" : "Contraseña añadida");
    alGuardar();
    return null;
  }
  return (
    <Formulario titulo={inicial ? "Editar contraseña" : "Añadir contraseña"} onCerrar={onCerrar} guardar={guardar}
      borrar={inicial && (async () => {
        const r = await borrarClave(inicial.id);
        if (!r.ok) return r.error;
        toast("Contraseña borrada");
        alGuardar();
        return null;
      })}>
      <Campo etiqueta="Servicio"><input className="campo" value={servicio} onChange={(e) => setServicio(e.target.value)} maxLength={80} autoFocus required /></Campo>
      <Campo etiqueta="Usuario"><input className="campo" value={usuario} onChange={(e) => setUsuario(e.target.value)} maxLength={120} autoComplete="off" /></Campo>
      <Campo etiqueta="Contraseña">
        <input className="campo font-mono" type="password" value={secreto} onChange={(e) => setSecreto(e.target.value)} maxLength={500} autoComplete="new-password"
          required={!inicial} placeholder={inicial ? "Déjala vacía para no cambiarla" : ""} />
      </Campo>
      <Personas etiqueta="Quién la ve" valor={q} fija={yo.clave} onCambiar={setQ} />
    </Formulario>
  );
}
