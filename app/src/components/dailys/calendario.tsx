"use client";

import { useState, type ReactNode } from "react";
import { CalendarX, Check, ChevronLeft, ChevronRight, Phone, Plus, Repeat, RotateCcw, Trash2, Upload, Video } from "lucide-react";
import { Pila } from "@/components/avatar";
import { Modal } from "@/components/modal";
import { toast } from "@/components/toasts";
import { TONOS } from "@/components/ui";
import { Vacio } from "@/components/vacio";
import { horaDaily, laborable, tocaDaily } from "@/components/dailys/dailys";
import { useColeccion } from "@/lib/datos/coleccion";
import { usePerfiles } from "@/lib/datos/perfiles";
import { corto, desdeIso, diaLargo, isoDe } from "@/lib/formato";
import { cambiosOrdenDia, ordenDia } from "@/lib/orden";
import type { ClavePersona, ConfigDailys, Daily, Elemento, ExtraDaily } from "@/lib/tipos";

const DEFECTO: ConfigDailys = { hora: "09:30", canceladas: [], horas: {}, extras: [] };
const p2 = (n: number) => String(n).padStart(2, "0");
const mas = (iso: string, n: number) => { const d = desdeIso(iso); d.setDate(d.getDate() + n); return isoDe(d); };
const mayus = (s: string) => s[0].toUpperCase() + s.slice(1);

// Una sola fila `config_dailys` (la crea el script de datos); si faltara, se crea al primer cambio
export function useConfigDailys() {
  const { items, crear, cambiar } = useColeccion<ConfigDailys>("config_dailys");
  const fila = items[0];
  const cfg = { ...DEFECTO, ...fila?.datos };
  const guardar = async (cambios: Partial<ConfigDailys>) => {
    try {
      if (fila) await cambiar(fila.id, cambios);
      else await crear({ ...DEFECTO, ...cambios });
    } catch {
      toast("No se pudo guardar. Revisa la conexión.", { tipo: "error" });
      throw new Error("sin guardar");
    }
  };
  return { cfg, guardar };
}

const EV = "mt-1 block w-full overflow-hidden text-ellipsis whitespace-nowrap rounded-[7px] px-[7px] py-1 text-left text-[11.5px] font-semibold [&_svg]:mr-[3px] [&_svg]:inline [&_svg]:h-[11px] [&_svg]:w-[11px] [&_svg]:align-[-1.5px]";
const GRANDE = "!whitespace-normal !text-[13px] !px-2.5 !py-2";

type Props = {
  cfg: ConfigDailys;
  guardar: (c: Partial<ConfigDailys>) => Promise<void>;
  dailys: Elemento<Daily>[];
  alSubir: (iso: string) => void;
  alVer: (id: string) => void;
  alExtra: (x: { id?: string; f?: string }) => void;
};

// Calendario de dailys (maqueta 2542-2563 y 2504-2541)
export function CalendarioDailys({ cfg, guardar, dailys, alSubir, alVer, alExtra }: Props) {
  const { claves } = usePerfiles();
  const hoy = isoDe(new Date());
  const [mes, setMes] = useState(() => ({ y: new Date().getFullYear(), m: new Date().getMonth() }));
  const [nueva, setNueva] = useState<{ f: string; txt: string; hora: string } | null>(null);
  const [dia, setDia] = useState<string | null>(null);
  const { y, m } = mes;
  const hueco = (new Date(y, m, 1).getDay() + 6) % 7, diasMes = new Date(y, m + 1, 0).getDate();
  const primera = dailys.map((x) => x.datos.f).sort()[0] || hoy; // antes de la primera grabación no se marca «sin grabación»

  const [arrastrada, setArrastrada] = useState<string | null>(null); // "f" (la daily) o "x:<id>" (una llamada), con su día: "<iso>|<ref>"
  const [encima, setEncima] = useState<string | null>(null);

  // Lo de un día en orden: la daily y las llamadas por hora; si alguien lo ordenó arrastrando, por ese orden (Cristian, 29 nov)
  type Cosa = { ref: string; orden?: number | null; nodo: ReactNode };
  const cosasDe = (iso: string, grande = false): Cosa[] => {
    const g = grande ? ` ${GRANDE}` : "";
    const rec = dailys.find((x) => x.datos.f === iso);
    const parar = (f: () => void) => (e: React.MouseEvent) => { e.stopPropagation(); f(); };
    const fija = rec ? (
      <button key="f" className={`${EV} ${TONOS.ok}${g}`} onClick={parar(() => alVer(rec.id))} title="Ver la grabación y los acuerdos"><Check />Daily · {rec.datos.dur}</button>
    ) : !laborable(iso) ? null : cfg.canceladas.includes(iso) ? (
      <button key="f" className={`${EV} ${TONOS.neutro} line-through${g}`} onClick={parar(() => setDia(iso))} title="Cancelada · toca para activarla">Daily cancelada</button>
    ) : iso >= hoy ? (
      <button key="f" className={`${EV} ${TONOS.primario}${g}`} onClick={parar(() => setDia(iso))} title="Daily fija"><Video />{horaDaily(iso, cfg)} · Daily</button>
    ) : iso >= primera ? (
      <button key="f" className={`${EV} ${TONOS.neutro}${g}`} onClick={parar(() => alSubir(iso))} title="Subir la grabación de este día"><Upload />Sin grabación</button>
    ) : null;
    const extras = cfg.extras.filter((x) => x.f === iso).sort((a, b) => a.hora.localeCompare(b.hora)).map((x): Cosa => ({
      ref: "x:" + x.id, orden: x.orden,
      nodo: <button className={`${EV} ${TONOS.morado}${g}`} onClick={parar(() => alExtra({ id: x.id }))} title={x.t}><Phone />{x.hora} · {x.t}</button>,
    }));
    return ordenDia<Cosa>([...(fija ? [{ ref: "f", orden: cfg.ordenFija?.[iso], nodo: fija }] : []), ...extras], (c) => c.orden);
  };

  // Soltar una cosa encima de otra del mismo día: se pone en su sitio (la daily guarda su sitio en ordenFija)
  async function reordenar(iso: string, ref: string, destino: string) {
    const cosas = cosasDe(iso), desde = cosas.findIndex((c) => c.ref === ref), hasta = cosas.findIndex((c) => c.ref === destino);
    const cambios = desde < 0 || hasta < 0 ? [] : cambiosOrdenDia(cosas, desde, hasta, (c) => c.orden);
    if (!cambios.length) return;
    const nuevo = new Map(cambios.map(([c, i]) => [c.ref, i]));
    const antes = { extras: cfg.extras, ordenFija: cfg.ordenFija ?? {} };
    const extras = cfg.extras.map((x) => (nuevo.has("x:" + x.id) ? { ...x, orden: nuevo.get("x:" + x.id) } : x));
    const ordenFija = nuevo.has("f") ? { ...antes.ordenFija, [iso]: nuevo.get("f")! } : antes.ordenFija;
    try { await guardar({ extras, ordenFija }); } catch { return; }
    toast(`Orden del ${corto(iso)} cambiado`, { deshacer: () => void guardar(antes).catch(() => {}) });
  }

  const delDia = (iso: string, grande = false): ReactNode[] => cosasDe(iso, grande).map((c) => {
    const yo = `${iso}|${c.ref}`;
    return (
      <div key={c.ref} draggable title="Arrastra para cambiar el orden"
        className={`rounded-[7px] ${arrastrada === yo ? "opacity-40" : ""} ${encima === yo ? "ring-2 ring-primario" : ""}`}
        onDragStart={(e) => { e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", yo); setArrastrada(yo); }}
        onDragEnd={() => { setArrastrada(null); setEncima(null); }}
        onDragOver={(e) => { if (!arrastrada?.startsWith(iso + "|") || arrastrada === yo) return; e.preventDefault(); setEncima(yo); }}
        onDragLeave={() => setEncima((s) => (s === yo ? null : s))}
        onDrop={(e) => { e.preventDefault(); if (arrastrada) void reordenar(iso, arrastrada.slice(11), c.ref); setArrastrada(null); setEncima(null); }}>
        {c.nodo}
      </div>
    );
  });

  const crearExtra = async () => {
    if (!nueva) return;
    const t = nueva.txt.trim();
    if (!t) return document.getElementById("dl-in")?.focus();
    const x: ExtraDaily = { id: siguienteExtra(cfg.extras), f: nueva.f, hora: nueva.hora || "16:00", t, q: claves };
    const antes = cfg.extras;
    try { await guardar({ extras: [...antes, x] }); } catch { return; }
    setNueva(null);
    toast(`Llamada «${t}» · ${corto(x.f)} a las ${x.hora}`, { deshacer: () => void guardar({ extras: antes }).catch(() => {}) });
  };
  const abrirCreador = (iso: string) => setNueva((n) => (n?.f === iso ? n : { f: iso, txt: "", hora: "16:00" }));

  const celdas: ReactNode[] = [];
  for (let i = 0; i < 42; i++) {
    const n = i - hueco + 1, dentro = n >= 1 && n <= diasMes, iso = `${y}-${p2(m + 1)}-${p2(n)}`;
    if (!dentro && i >= 35) break;
    celdas.push(
      <div
        key={i}
        className={`group min-h-[108px] rounded-[14px] border border-borde bg-panel-2 p-2 ${dentro ? "relative cursor-pointer hover:border-borde-fuerte" : "opacity-35"} ${dentro && iso === hoy ? "!border-primario shadow-[inset_0_0_0_1px_var(--primario)]" : ""}`}
        onClick={dentro ? (e) => { if (!(e.target as HTMLElement).closest("button,[data-creador]")) abrirCreador(iso); } : undefined}
      >
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-bold text-texto-2">{dentro ? n : ""}</span>
          {dentro && iso === hoy && <span className={`chip ${TONOS.primario}`}>Hoy</span>}
          {dentro && (
            <button
              className="ml-auto grid h-[22px] w-[22px] place-items-center rounded-[7px] text-texto-2 opacity-0 transition-opacity hover:bg-panel hover:text-primario focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100"
              aria-label={`Añadir una llamada el ${n} de ${desdeIso(iso).toLocaleDateString("es-ES", { month: "long" })}`}
              onClick={(e) => { e.stopPropagation(); abrirCreador(iso); }}
            ><Plus className="h-3.5 w-3.5" /></button>
          )}
        </div>
        {dentro && delDia(iso)}
        {dentro && nueva?.f === iso && (
          <div
            data-creador
            className={`ventana vidrio absolute z-[6] w-[252px] cursor-default rounded-[14px] border border-borde-fuerte p-2.5 ${i % 7 >= 5 ? "right-1" : "left-1"} ${i >= 28 ? "bottom-1" : "top-8"}`}
            onClick={(e) => e.stopPropagation()}
          >
            <input
              id="dl-in" className="campo !px-2.5 !py-2 !text-[13px]" autoFocus autoComplete="off" value={nueva.txt}
              placeholder="Llamada extra… y Enter" aria-label="Título de la llamada"
              onChange={(e) => setNueva({ ...nueva, txt: e.target.value })}
              onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Enter") void crearExtra(); if (e.key === "Escape") setNueva(null); }}
            />
            <div className="mt-2 flex items-center gap-2">
              <label className="text-[13px] text-texto-3" htmlFor="dl-hora">Hora</label>
              <input type="time" id="dl-hora" className="campo !w-auto !px-2.5 !py-2 !text-[13px]" value={nueva.hora}
                onChange={(e) => setNueva({ ...nueva, hora: e.target.value })}
                onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Enter") void crearExtra(); }} />
            </div>
            <div className="mt-2 flex items-center gap-1.5">
              <span className="text-[11.5px] text-texto-3">Enter guarda · Esc cierra</span>
              <button className="ml-auto inline-flex min-h-7 items-center rounded-lg border border-borde px-[9px] py-[5px] text-xs font-semibold text-texto-2" onClick={() => setNueva(null)}>Cerrar</button>
              <button className="inline-flex min-h-7 items-center rounded-lg border border-primario bg-primario-suave px-[9px] py-[5px] text-xs font-semibold text-primario" onClick={() => void crearExtra()}>Guardar</button>
            </div>
          </div>
        )}
      </div>,
    );
  }

  const mover = (k: number) => { const d = new Date(y, m + k, 1); setNueva(null); setMes({ y: d.getFullYear(), m: d.getMonth() }); };
  let prox: string | null = null;
  for (let k = 0; k < 14 && !prox; k++) { const iso = mas(hoy, k); if (tocaDaily(iso, cfg) && !dailys.some((x) => x.datos.f === iso)) prox = iso; }
  const conAlgo = Array.from({ length: diasMes }, (_, k) => `${y}-${p2(m + 1)}-${p2(k + 1)}`).filter((iso) => delDia(iso).length);

  return (
    <>
      <div className="mb-3.5 flex flex-wrap items-center gap-2.5 text-[13px]">
        <span className="flex items-center gap-2">
          <Repeat className="h-3.5 w-3.5 text-primario" aria-hidden="true" />
          <span>Daily fija de lunes a viernes a las</span>
          <input
            type="time" className="campo !w-auto !px-2.5 !py-1.5 !text-[13px]" aria-label="Hora habitual de la daily" defaultValue={cfg.hora} key={cfg.hora}
            onBlur={(e) => { const h = e.target.value; if (h && h !== cfg.hora) void guardar({ hora: h }).then(() => toast("Daily fija a las " + h)).catch(() => {}); }}
          />
        </span>
        <span className="text-texto-3">{prox ? `Próxima: ${prox === hoy ? "hoy" : diaLargo(prox)} a las ${horaDaily(prox, cfg)}` : "No hay ninguna en los próximos 14 días"}</span>
        <button className="btn-secundario ml-auto !px-3 !py-1.5 !text-[13px]" disabled title="Próximamente"><Video className="h-4 w-4" />Entrar a la llamada</button>
      </div>
      <div className="tarjeta p-5">
        <div className="mb-3.5 flex flex-wrap items-center">
          <button className="grid h-9 w-9 place-items-center rounded-[14px] hover:bg-panel-2" aria-label="Mes anterior" onClick={() => mover(-1)}><ChevronLeft className="h-5 w-5" /></button>
          <b className="min-w-[160px] text-center text-[17px]">{mayus(new Date(y, m, 1).toLocaleDateString("es-ES", { month: "long" }))} {y}</b>
          <button className="grid h-9 w-9 place-items-center rounded-[14px] hover:bg-panel-2" aria-label="Mes siguiente" onClick={() => mover(1)}><ChevronRight className="h-5 w-5" /></button>
          <span className="ml-auto text-[13px] text-texto-3">Verde = con grabación · toca una daily para cambiarle la hora o cancelarla · clic en un día para añadir una llamada extra · arrastra para cambiar el orden</span>
        </div>
        <div className="overflow-x-auto max-[820px]:hidden">
          <div className="grid min-w-[720px] grid-cols-[repeat(7,minmax(100px,1fr))] gap-1.5">
            {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((x) => (
              <div key={x} className="px-2 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-texto-3">{x}</div>
            ))}
            {celdas}
          </div>
        </div>
        <div className="hidden max-[820px]:block">
          {conAlgo.length ? conAlgo.map((iso) => (
            <div key={iso} className="border-b border-borde py-3"><b>{corto(iso)}{iso === hoy ? " · hoy" : ""}</b>{delDia(iso, true)}</div>
          )) : <Vacio icono="calendar" texto="No hay llamadas en este mes" />}
        </div>
      </div>
      {dia && <VentanaDia iso={dia} cfg={cfg} guardar={guardar} cerrar={() => setDia(null)} />}
    </>
  );
}

export const siguienteExtra = (xs: ExtraDaily[]) => "E" + (Math.max(0, ...xs.map((z) => +z.id.slice(1) || 0)) + 1);

// Una daily fija de un día concreto: cambiarle la hora o cancelarla (maqueta 2490-2500)
function VentanaDia({ iso, cfg, guardar, cerrar }: { iso: string; cfg: ConfigDailys; guardar: Props["guardar"]; cerrar: () => void }) {
  const { claves } = usePerfiles();
  const cancelada = cfg.canceladas.includes(iso);
  const [h, setH] = useState(horaDaily(iso, cfg));
  const alternar = async () => {
    try { await guardar({ canceladas: cancelada ? cfg.canceladas.filter((x) => x !== iso) : [...cfg.canceladas, iso] }); } catch { return; }
    cerrar();
    toast(cancelada ? "Daily activada otra vez" : `Daily del ${corto(iso)} cancelada`);
  };
  const guardarHora = async () => {
    const horas = { ...cfg.horas };
    if (h && h !== cfg.hora) horas[iso] = h; else delete horas[iso];
    try { await guardar({ horas }); } catch { return; }
    cerrar();
    toast(`Daily del ${corto(iso)} a las ${horas[iso] || cfg.hora}`);
  };
  return (
    <Modal titulo={`Daily del ${diaLargo(iso)}`} onCerrar={cerrar} ancho="max-w-[640px]">
      <div className="-mt-3 mb-2 text-[13px] text-texto-3">{cancelada ? "Cancelada" : "Daily fija de lunes a viernes"}</div>
      {!cancelada && (
        <>
          <div className="grid grid-cols-2 gap-3 max-[820px]:grid-cols-1">
            <div><label className="etiqueta-campo mt-3.5" htmlFor="dd-h">Hora de este día</label><input type="time" className="campo" id="dd-h" value={h} onChange={(e) => setH(e.target.value)} /></div>
            <div><span className="etiqueta-campo mt-3.5">Quién asiste</span><div className="pt-1"><Pila claves={claves} /></div></div>
          </div>
          <p className="mt-2.5 text-[12.5px] text-texto-3">La hora habitual es {cfg.hora}. Cambiarla aquí solo afecta a este día.</p>
        </>
      )}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <button className="btn-secundario" onClick={() => void alternar()}>
          {cancelada ? <RotateCcw className="h-4 w-4" /> : <CalendarX className="h-4 w-4" />}{cancelada ? "Volver a activarla" : "Cancelar esta daily"}
        </button>
        {!cancelada && (
          <>
            <button className="btn-secundario ml-auto" disabled title="Próximamente"><Video className="h-4 w-4" />Entrar</button>
            <button className="btn-primario" onClick={() => void guardarHora()}>Guardar hora</button>
          </>
        )}
      </div>
    </Modal>
  );
}

// Llamada extra: crear, cambiar o quitar (maqueta 2501-2516)
export function VentanaExtra({ id, f, cfg, guardar, cerrar }: { id?: string; f?: string; cfg: ConfigDailys; guardar: Props["guardar"]; cerrar: () => void }) {
  const { perfiles, yo, claves } = usePerfiles();
  const x = (id && cfg.extras.find((z) => z.id === id)) || { id: "", f: f || mas(isoDe(new Date()), 1), hora: "16:00", t: "", q: claves };
  const [t, setT] = useState(x.t), [dia, setDia] = useState(x.f), [hora, setHora] = useState(x.hora), [q, setQ] = useState<ClavePersona[]>(x.q);
  const [error, setError] = useState(false);
  const quitar = async () => {
    const antes = cfg.extras;
    try { await guardar({ extras: antes.filter((z) => z.id !== id) }); } catch { return; }
    cerrar();
    toast(`Llamada «${x.t}» quitada`, { deshacer: () => void guardar({ extras: antes }).catch(() => {}) });
  };
  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    const titulo = t.trim();
    if (!titulo) { setError(true); return document.getElementById("ex-t")?.focus(); }
    const nueva: ExtraDaily = { id: id || siguienteExtra(cfg.extras), t: titulo, f: dia || x.f, hora: hora || "16:00", q: q.length ? q : [yo.clave] };
    try { await guardar({ extras: id ? cfg.extras.map((z) => (z.id === id ? nueva : z)) : [...cfg.extras, nueva] }); } catch { return; }
    cerrar();
    toast(id ? "Guardado" : `Llamada «${titulo}» creada`);
  };
  return (
    <Modal titulo={id ? "Llamada" : "Nueva llamada"} onCerrar={cerrar} ancho="max-w-[640px]">
      <form noValidate onSubmit={(e) => void enviar(e)}>
        <label className="etiqueta-campo" htmlFor="ex-t">Título *</label>
        <input className="campo" id="ex-t" autoFocus value={t} onChange={(e) => { setT(e.target.value); setError(false); }} placeholder="Por ejemplo: Repaso del lanzamiento" />
        {error && <div className="mt-1.5 text-[12.5px] font-semibold text-mal" role="alert">Escribe un título.</div>}
        <div className="grid grid-cols-2 gap-3 max-[820px]:grid-cols-1">
          <div><label className="etiqueta-campo mt-3.5" htmlFor="ex-f">Día</label><input type="date" className="campo" id="ex-f" value={dia} onChange={(e) => setDia(e.target.value)} /></div>
          <div><label className="etiqueta-campo mt-3.5" htmlFor="ex-h">Hora</label><input type="time" className="campo" id="ex-h" value={hora} onChange={(e) => setHora(e.target.value)} /></div>
        </div>
        <fieldset>
          <legend className="etiqueta-campo mt-3.5">Quién asiste</legend>
          <div className="flex flex-wrap items-center gap-2">
            {(Object.keys(perfiles) as ClavePersona[]).map((k) => (
              <label key={k} className="pastilla gap-2">
                <input type="checkbox" checked={q.includes(k)} onChange={(e) => setQ(e.target.checked ? [...q, k] : q.filter((z) => z !== k))} />{perfiles[k].nombre}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          {id && <button type="button" className="btn-secundario" onClick={() => void quitar()}><Trash2 className="h-4 w-4" />Quitar</button>}
          <button type="button" className="btn-secundario ml-auto" onClick={cerrar}>Cancelar</button>
          <button className="btn-primario" type="submit">Guardar</button>
        </div>
      </form>
    </Modal>
  );
}
