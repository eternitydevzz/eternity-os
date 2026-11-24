"use client";

import { useEffect, useState, type ComponentType } from "react";
import { Bot, Eye, LayoutDashboard, Megaphone, RefreshCw, Sparkles } from "lucide-react";
import { ClaveMcp } from "@/components/admin/clave-mcp";
import { toast } from "@/components/toasts";
import { Insignia } from "@/components/ui";
import { actualizarMetricas, conectar, desconectar, estadoConexiones, probarConexion, type EstadoConexion } from "@/app/(panel)/admin/acciones";
import { usePerfiles } from "@/lib/datos/perfiles";
import { corto } from "@/lib/formato";

type Clave = EstadoConexion["clave"];
type Via = "windsor" | "token";
// Maqueta 2633-2639, sin GoHighLevel (fuera de esta versión). Meta: Windsor.ai es la vía principal; el token, la segunda.
const DEF: { k: Clave; n: string; I: ComponentType<{ className?: string }>; sub: string; campo?: string; vias?: Record<Via, [string, string]> }[] = [
  { k: "meta", n: "Meta Ads", I: Megaphone, sub: "Datos de los anuncios", vias: { windsor: ["Windsor.ai", "Clave de API de Windsor.ai"], token: ["Token de Meta", "Token de acceso de Meta"] } },
  { k: "dash", n: "Dashboard de ventas", I: LayoutDashboard, sub: "MCP del dashboard de Eternity", campo: "Token del MCP" },
  { k: "claude", n: "Claude", I: Sparkles, sub: "API de Claude", campo: "Clave de API de Claude" },
  { k: "gpt", n: "ChatGPT", I: Bot, sub: "API de ChatGPT · opcional", campo: "Clave de API de ChatGPT" },
];

// Administración › Conexiones (maqueta 2632-2660): conectar prueba la clave en el servidor y, si vale, la guarda cifrada
export function Conexiones() {
  const [estados, setEstados] = useState<EstadoConexion[] | null>(null);
  const [error, setError] = useState("");
  const [actualizando, setActualizando] = useState(false);
  const cargar = async () => {
    const r = await estadoConexiones();
    if (r.ok) setEstados(r.dato);
    else setError(r.error);
  };
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial desde el servidor (el setState llega después del await)
    void cargar();
  }, []);

  const actualizar = async () => {
    setActualizando(true);
    const r = await actualizarMetricas(2);
    setActualizando(false);
    if (!r.ok) return toast(r.error, { tipo: "error" });
    toast(r.dato.errores.length ? `${r.dato.filas} datos guardados · con errores: ${r.dato.errores.join(" · ")}` : `${r.dato.filas} datos guardados`, { tipo: r.dato.errores.length ? "error" : "ok" });
    void cargar();
  };

  return (
    <>
      <ClaveMcp />
      <div className="mb-3.5 flex flex-wrap items-center gap-3">
        <p className="flex-1 text-sm text-texto-3">De aquí salen los datos reales de la app. Las claves se prueban al conectar y se guardan cifradas en el servidor; no se vuelven a enseñar.</p>
        <button className="btn-secundario min-h-[34px] px-3 py-[7px] text-[12.5px]" onClick={() => void actualizar()} disabled={actualizando}>
          <RefreshCw className={`h-4 w-4 ${actualizando ? "animate-spin" : ""}`} aria-hidden="true" />{actualizando ? "Actualizando…" : "Actualizar ahora"}
        </button>
      </div>
      {error && <p className="mb-3 text-sm text-mal" role="alert">{error}</p>}
      <div className="grid items-start gap-4" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(min(100%,320px),1fr))" }}>
        {DEF.map((x) => {
          const e = estados?.find((s) => s.clave === x.k);
          return <Tarjeta key={x.k + (e?.conectado_en ?? "")} def={x} e={e} alCambiar={(n) => setEstados((xs) => xs && xs.map((s) => (s.clave === n.clave ? n : s)))} recargar={cargar} />;
        })}
      </div>
    </>
  );
}

function Tarjeta({ def: x, e, alCambiar, recargar }: { def: (typeof DEF)[number]; e?: EstadoConexion; alCambiar: (e: EstadoConexion) => void; recargar: () => Promise<void> }) {
  const { perfiles } = usePerfiles();
  const [via, setVia] = useState<Via>(e?.via ?? "windsor");
  const [clave, setClave] = useState("");
  const [ver, setVer] = useState(false);
  const [err, setErr] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const on = !!e?.conectada;
  const campo = x.vias ? x.vias[via][1] : x.campo!;

  const enviar = async () => {
    if (clave.trim().length < 8) return setErr("Pega la clave completa (mínimo 8 caracteres)");
    setOcupado(true);
    const r = await conectar(x.k, x.vias ? via : null, clave);
    setOcupado(false);
    if (!r.ok) return setErr(r.error);
    setClave("");
    alCambiar(r.dato);
    toast(`${x.n} conectado`);
  };
  const probar = async () => {
    setOcupado(true);
    const r = await probarConexion(x.k);
    setOcupado(false);
    toast(r.ok ? `${x.n}: conexión correcta` : r.error, { tipo: r.ok ? "ok" : "error" });
    await recargar();
  };
  const quitar = async () => {
    const r = await desconectar(x.k);
    if (!r.ok) return toast(r.error, { tipo: "error" });
    toast(`${x.n} desconectado`);
    await recargar();
  };

  return (
    <div className="tarjeta vidrio p-5">
      <div className="flex items-center gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[11px] bg-primario-suave text-primario"><x.I className="h-[18px] w-[18px]" /></span>
        <div className="min-w-0"><b>{x.n}</b><div className="text-sm text-texto-3">{x.sub}</div></div>
        <span className="ml-auto"><Insignia tono={on ? "ok" : "neutro"}>{on ? "Conectado" : "Sin conectar"}</Insignia></span>
      </div>
      {x.vias && (
        <div className="mt-3.5 flex flex-wrap gap-2" role="radiogroup" aria-label={`Por dónde entra ${x.n}`}>
          {(Object.entries(x.vias) as [Via, [string, string]][]).map(([v, [vn]]) => (
            <button key={v} role="radio" aria-checked={v === via} disabled={on}
              className={`btn-secundario min-h-[34px] px-3 py-[7px] text-[12.5px] ${v === via ? "border-primario text-texto" : "opacity-65"}`}
              onClick={() => { setVia(v); setErr(""); }}>{vn}</button>
          ))}
        </div>
      )}
      {on ? (
        <>
          <p className="mt-3.5 text-sm text-texto-2">
            Conectado{e.conectado_en ? ` el ${corto(e.conectado_en)}` : ""}{e.conectado_por ? ` por ${perfiles[e.conectado_por]?.nombre ?? ""}` : ""}{x.vias && e.via ? ` · vía ${x.vias[e.via][0]}` : ""}
          </p>
          {e.ultimo_error ? <p className="mt-1.5 text-[12.5px] text-mal" role="alert">Último error: {e.ultimo_error}</p>
            : e.ultimo_ok && <p className="mt-1.5 text-[12.5px] text-texto-3">Último dato bueno: {corto(e.ultimo_ok)}</p>}
          <div className="mt-3.5 flex justify-end gap-2">
            <button className="btn-secundario min-h-[34px] px-3 py-[7px] text-[12.5px]" onClick={() => void probar()} disabled={ocupado}>Probar</button>
            <button className="btn-secundario min-h-[34px] px-3 py-[7px] text-[12.5px]" onClick={() => void quitar()} disabled={ocupado}>Desconectar</button>
          </div>
        </>
      ) : (
        <>
          <label className="etiqueta-campo mt-3.5" htmlFor={`cx-${x.k}`}>{campo}</label>
          <div className="relative">
            <input className="campo pr-[46px]" id={`cx-${x.k}`} type={ver ? "text" : "password"} autoComplete="off" value={clave}
              onChange={(ev) => { setClave(ev.target.value); setErr(""); }} onKeyDown={(ev) => { if (ev.key === "Enter") void enviar(); }} />
            <button type="button" className="absolute right-1 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-[14px] hover:bg-panel-2"
              aria-label={`Ver u ocultar la clave de ${x.n}`} onClick={() => setVer(!ver)}><Eye className="h-4 w-4" aria-hidden="true" /></button>
          </div>
          <div className="mt-1.5 min-h-[18px] text-[12.5px] text-mal" role="alert">{err}</div>
          <div className="flex justify-end">
            <button className="btn-primario min-h-[34px] px-3 py-[7px] text-[12.5px]" onClick={() => void enviar()} disabled={ocupado}>{ocupado ? "Probando…" : "Conectar"}</button>
          </div>
        </>
      )}
    </div>
  );
}
