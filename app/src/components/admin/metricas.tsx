"use client";

import { useState } from "react";
import { PencilLine, RotateCcw, Save } from "lucide-react";
import { Icono } from "@/components/icono";
import { toast } from "@/components/toasts";
import { apuntarMetrica } from "@/app/(panel)/admin/acciones";
import { BandaMetricas, useConfigMetricas } from "@/components/metricas/banda";
import { formatoMetrica, haceDias, METAS_INICIALES, progresoMeta, textoMeta } from "@/components/metricas/metricas";
import { AREAS, CABECERA_INICIAL, COCIENTES, DEPARTAMENTOS, METRICAS } from "@/lib/constantes";
import { useMetricas } from "@/lib/datos/metricas";
import type { Departamento, MetaSemana } from "@/lib/tipos";

type Metas = MetaSemana["metas"];
const pequeno = "btn-secundario min-h-[34px] px-3 py-[7px] text-[12.5px]";

function Opciones({ d, sinCocientes }: { d: Departamento; sinCocientes?: boolean }) {
  return Object.values(AREAS[d]).flatMap(([an, , ks]) =>
    ks.filter((k) => !sinCocientes || !(k in COCIENTES)).map((k) => <option key={k} value={k}>{an} · {METRICAS[k][0]}</option>));
}

// Administración › Métricas (maqueta 2661-2695): los 4 números de arriba, las 3 metas de la semana y «Apuntar a mano»
export function Metricas() {
  const [d, setD] = useState<Departamento>("mk");
  const { claves, metas, filaCab, filaMet, cab, met } = useConfigMetricas(d);
  const hoy = haceDias(0);
  const { valor } = useMetricas(haceDias(6), hoy);

  const guardarCab = async (nuevas: [string, string, string, string], ok: string) => {
    try {
      if (filaCab) await cab.cambiar(filaCab.id, { claves: nuevas });
      else await cab.crear({ d, claves: nuevas });
      toast(ok);
    } catch (e) { toast(e instanceof Error ? e.message : "No se pudo guardar", { tipo: "error" }); }
  };
  const guardarMetas = async (nuevas: Metas, ok: string) => {
    try {
      if (filaMet) await met.cambiar(filaMet.id, { metas: nuevas });
      else await met.crear({ d, metas: nuevas });
      toast(ok);
    } catch (e) { toast(e instanceof Error ? e.message : "No se pudo guardar", { tipo: "error" }); }
  };
  // Si ya estaba en otro hueco, se intercambian
  const cabCambiar = (i: number, k: string) => {
    const xs = [...claves] as [string, string, string, string];
    const j = xs.indexOf(k);
    if (j >= 0) xs[j] = xs[i];
    xs[i] = k;
    void guardarCab(xs, `Cabecera de ${DEPARTAMENTOS[d].nombre} actualizada`);
  };
  // Al cambiar de métrica se propone un objetivo un 10 % mejor que la semana actual (o 1 sin datos)
  const metaMetrica = (i: number, k: string) => {
    const v = valor(k, haceDias(6), hoy) ?? 0, pct = METRICAS[k][1] === "%", inv = METRICAS[k][2] === "inv";
    const obj = pct ? Math.max(0.01, Math.min(1, Math.round(v * 110) / 100)) : Math.max(1, Math.round(v * (inv ? 0.9 : 1.1)));
    const xs = metas.map((m) => [...m]) as Metas;
    xs[i] = [textoMeta(k, obj), k, obj];
    void guardarMetas(xs, "Meta cambiada · revisa el objetivo");
  };
  const metaObjetivo = (i: number, texto: string) => {
    const k = metas[i][1];
    if (!k) return;
    const n = parseFloat(texto.replace(",", ".")), pct = METRICAS[k][1] === "%";
    if (!(n > 0) || (pct && n > 100)) return toast(pct ? "Escribe un porcentaje entre 1 y 100" : "Escribe un objetivo mayor que 0", { tipo: "error" });
    const obj = pct ? n / 100 : n;
    const xs = metas.map((m) => [...m]) as Metas;
    xs[i] = [textoMeta(k, obj), k, obj];
    void guardarMetas(xs, "Objetivo actualizado");
  };
  const restablecer = async () => {
    await guardarCab([...CABECERA_INICIAL[d]], `${DEPARTAMENTOS[d].nombre}: métricas como al principio`);
    await guardarMetas(METAS_INICIALES[d], `${DEPARTAMENTOS[d].nombre}: métricas como al principio`);
  };

  return (
    <>
      <div className="mb-4 flex flex-wrap gap-2">
        {(Object.entries(DEPARTAMENTOS) as [Departamento, (typeof DEPARTAMENTOS)[Departamento]][]).map(([k, x]) => (
          <button key={k} aria-pressed={k === d} className={`${pequeno} ${k === d ? "border-primario text-texto" : "opacity-65"}`} onClick={() => setD(k)}>
            <Icono nombre={x.icono} />{x.nombre}
          </button>
        ))}
        <button className={`${pequeno} ml-auto`} onClick={() => void restablecer()}><RotateCcw className="h-4 w-4" aria-hidden="true" />Restablecer</button>
      </div>
      <span className="titulo-seccion">Así se ve arriba en {DEPARTAMENTOS[d].nombre}</span>
      <div className="pointer-events-none mb-5 mt-2.5" aria-hidden="true"><BandaMetricas d={d} /></div>

      <div className="grid items-start gap-4 min-[821px]:grid-cols-2">
        <div className="tarjeta vidrio min-w-0 p-5">
          <span className="titulo-seccion">Los 4 números de arriba</span>
          <p className="mt-1 text-sm text-texto-3">Si eliges uno que ya está en otro hueco, se intercambian.</p>
          {claves.map((k, i) => (
            <div key={i}>
              <label className="etiqueta-campo mt-3" htmlFor={`cab-${i}`}>Hueco {i + 1}</label>
              <select className="campo" id={`cab-${i}`} value={k} onChange={(e) => cabCambiar(i, e.target.value)}><Opciones d={d} /></select>
            </div>
          ))}
        </div>
        <div className="tarjeta vidrio min-w-0 p-5">
          <span className="titulo-seccion">Las 3 metas de la semana</span>
          <p className="mt-1 text-sm text-texto-3">Elige la métrica y su objetivo para 7 días.</p>
          {metas.map(([n, k, obj], i) => (
            <div key={`${d}-${i}-${k}-${obj}`}>
              <label className="etiqueta-campo mt-3" htmlFor={`mt-k-${i}`}>
                Meta {i + 1} · <span className="font-normal text-texto-3">{n} · {progresoMeta(k, obj, k ? valor(k, haceDias(6), hoy) : null).texto}</span>
              </label>
              <div className="flex items-center gap-2">
                <select className="campo min-w-0 flex-1" id={`mt-k-${i}`} value={k ?? ""} onChange={(e) => e.target.value && metaMetrica(i, e.target.value)}>
                  {!k && <option value="">Fija · no sale de una métrica</option>}
                  <Opciones d={d} />
                </select>
                <input className="campo w-24 shrink-0" inputMode="decimal" aria-label={`Objetivo de la meta ${i + 1}`} disabled={!k}
                  defaultValue={k ? String(METRICAS[k][1] === "%" ? Math.round(obj * 100) : obj).replace(".", ",") : obj}
                  onBlur={(e) => { if (e.target.value !== e.target.defaultValue) metaObjetivo(i, e.target.value); }} />
                <span className="w-3.5 text-sm text-texto-3">{k ? METRICAS[k][1] : ""}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
      <ApuntarAMano key={d} d={d} />
    </>
  );
}

// Para lo que ninguna conexión trae (por ejemplo «Asisten a la llamada»). Fuente «manual»; gana el último que escribe.
function ApuntarAMano({ d }: { d: Departamento }) {
  const [k, setK] = useState("");
  const [fecha, setFecha] = useState(haceDias(0));
  const [v, setV] = useState("");
  const [err, setErr] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const clave = k || (Object.values(AREAS[d])[0][2].find((c) => !(c in COCIENTES)) ?? "");
  const { valor } = useMetricas(fecha, fecha);
  const actual = valor(clave, fecha, fecha);

  const guardar = async () => {
    const n = parseFloat(v.replace(",", "."));
    if (!Number.isFinite(n) || n < 0) return setErr("Escribe un número de 0 en adelante");
    setOcupado(true);
    const r = await apuntarMetrica(clave, fecha, n);
    setOcupado(false);
    if (!r.ok) return setErr(r.error);
    setV("");
    toast(`${METRICAS[clave][0]} del ${fecha.split("-").reverse().join("/")}: guardado · se ve al recargar`);
  };

  return (
    <div className="tarjeta vidrio mt-4 p-5">
      <span className="titulo-seccion">Apuntar a mano</span>
      <p className="mt-1 text-sm text-texto-3">Para lo que no llega de ninguna conexión. Si ya había un dato ese día, se sustituye.</p>
      <div className="mt-3 grid gap-3 min-[821px]:grid-cols-[minmax(0,1fr)_170px_130px_auto] min-[821px]:items-end">
        <div>
          <label className="etiqueta-campo" htmlFor="am-k">Métrica</label>
          <select className="campo" id="am-k" value={clave} onChange={(e) => { setK(e.target.value); setErr(""); }}><Opciones d={d} sinCocientes /></select>
        </div>
        <div>
          <label className="etiqueta-campo" htmlFor="am-f">Día</label>
          <input className="campo" id="am-f" type="date" value={fecha} max={haceDias(0)} onChange={(e) => { setFecha(e.target.value); setErr(""); }} />
        </div>
        <div>
          <label className="etiqueta-campo" htmlFor="am-v">Valor{METRICAS[clave]?.[1] ? ` (${METRICAS[clave][1]})` : ""}</label>
          <input className="campo" id="am-v" inputMode="decimal" value={v} placeholder={actual === null ? "" : formatoMetrica(clave, actual)}
            onChange={(e) => { setV(e.target.value); setErr(""); }} onKeyDown={(e) => { if (e.key === "Enter") void guardar(); }} />
        </div>
        <button className="btn-primario" onClick={() => void guardar()} disabled={ocupado || !v.trim()}>
          {ocupado ? <PencilLine className="h-4 w-4" aria-hidden="true" /> : <Save className="h-4 w-4" aria-hidden="true" />}Guardar
        </button>
      </div>
      <div className="mt-1.5 min-h-[18px] text-[12.5px] text-mal" role="alert">{err}</div>
    </div>
  );
}
