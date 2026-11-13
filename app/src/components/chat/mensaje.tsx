"use client";

import { CheckCheck, Eye, MessageSquareReply, SquareCheck, ThumbsUp, type LucideIcon } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { toast } from "@/components/toasts";
import { abrirTarea } from "@/components/tareas/ficha";
import { nuevaTarea } from "@/components/tareas/nueva";
import { REAC, horaMsg, trozos, type Reaccion } from "@/components/chat/chat";
import { Redactar } from "@/components/chat/redactar";
import { DEPARTAMENTOS } from "@/lib/constantes";
import { usePerfiles } from "@/lib/datos/perfiles";
import { useTareas } from "@/lib/datos/tareas";
import type { Departamento, Mensaje as TMensaje } from "@/lib/tipos";

const ICONO_REAC: Record<Reaccion, LucideIcon> = { visto: Eye, hecho: CheckCheck, ok: ThumbsUp };
const MINI = "grid h-[30px] w-[30px] shrink-0 place-items-center rounded-[9px] text-texto-3 hover:bg-panel-2 hover:text-texto [&>svg]:h-[15px] [&>svg]:w-[15px]";

// El texto de un mensaje: cada trozo como texto de React (nunca HTML). Menciones y códigos de tarea solo se
// resaltan si existen de verdad; si no, se quedan como texto (maqueta 2430).
function Texto({ texto }: { texto: string }) {
  const { perfiles } = usePerfiles();
  const { tareas } = useTareas();
  const nombres = Object.values(perfiles).map((p) => p.nombre);
  return trozos(texto).map((t, i) => {
    if (t.tipo === "mencion") {
      return nombres.includes(t.v)
        ? <span key={i} className="rounded-[5px] bg-primario-suave px-1 font-semibold text-primario">@{t.v}</span>
        : `@${t.v}`;
    }
    const tarea = t.tipo === "tarea" ? tareas.find((x) => x.id === t.v) : undefined;
    return tarea
      ? <button key={i} type="button" title={tarea.titulo} onClick={() => abrirTarea(tarea.id)} className="chip bg-panel-2 px-2 py-px text-texto-2 ring-1 ring-borde">{t.v}</button>
      : t.v;
  });
}

type Props = {
  m: TMensaje;
  respuestas: TMensaje[]; // vacío en las respuestas de un hilo
  hiloAbierto: boolean;
  alHilo: (id: string | null) => void;
  enviar: (texto: string, respondeA?: string) => Promise<void>;
  reaccionar: (id: string, r: Reaccion) => Promise<void>;
};

// Un mensaje con hora, reacciones, hilo y acciones al pasar el ratón (maqueta 2433-2451)
export function Mensaje({ m, respuestas, hiloAbierto, alHilo, enviar, reaccionar }: Props) {
  const { yo, perfiles } = usePerfiles();
  const esRespuesta = !!m.responde_a;
  const reacciones = (Object.keys(REAC) as Reaccion[]).filter((r) => (m.reacciones[r] ?? []).length);
  const reac = (r: Reaccion) => reaccionar(m.id, r).catch(() => toast("No se pudo guardar la reacción.", { tipo: "error" }));
  const aTarea = () => {
    const titulo = trozos(m.texto).filter((t) => t.tipo !== "mencion").map((t) => t.v).join("").replace(/\s+/g, " ").trim().slice(0, 120);
    nuevaTarea({ titulo, ...(m.canal in DEPARTAMENTOS ? { departamento: m.canal as Departamento } : {}) });
  };

  return (
    <div className={`relative flex gap-2.5 rounded-xl hover:bg-panel-2 focus-within:bg-panel-2 ${esRespuesta ? "p-1.5" : "p-2"}`}>
      <Avatar clave={m.autor} tamano={esRespuesta ? 26 : 34} />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <b>{perfiles[m.autor]?.nombre ?? m.autor}</b>
          <span className="text-[11.5px] text-texto-3">{horaMsg(m.creado_en)}</span>
        </div>
        <div className="mt-px whitespace-pre-wrap break-words leading-[1.45]"><Texto texto={m.texto} /></div>

        {(reacciones.length > 0 || (!esRespuesta && respuestas.length > 0)) && (
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {reacciones.map((r) => {
              const xs = m.reacciones[r] ?? [];
              const mia = xs.includes(yo.clave);
              const I = ICONO_REAC[r];
              return (
                <button
                  key={r}
                  type="button"
                  aria-pressed={mia}
                  title={`${REAC[r][1]}: ${xs.map((k) => perfiles[k]?.nombre ?? k).join(", ")}`}
                  onClick={() => reac(r)}
                  className={`inline-flex min-h-6 items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold ${mia ? "border-primario bg-primario-suave text-primario" : "border-borde text-texto-2"}`}
                >
                  <I className="h-[13px] w-[13px]" aria-hidden="true" />{REAC[r][1]} · {xs.length}
                </button>
              );
            })}
            {!esRespuesta && respuestas.length > 0 && (
              <button type="button" aria-expanded={hiloAbierto} onClick={() => alHilo(hiloAbierto ? null : m.id)} className="chip bg-panel-2 text-texto-2 ring-1 ring-borde">
                <MessageSquareReply className="h-[13px] w-[13px]" aria-hidden="true" />{respuestas.length} respuesta{respuestas.length === 1 ? "" : "s"}
              </button>
            )}
          </div>
        )}

        {!esRespuesta && (respuestas.length > 0 || hiloAbierto) && (
          <div className="mt-1.5 border-l-2 border-borde pl-2.5">
            {respuestas.map((x) => (
              <Mensaje key={x.id} m={x} respuestas={[]} hiloAbierto={false} alHilo={alHilo} enviar={enviar} reaccionar={reaccionar} />
            ))}
            {hiloAbierto && <Redactar hilo canal={m.canal} alEnviar={(t) => enviar(t, m.id)} />}
          </div>
        )}

        {/* Como .msg:hover>.cuerpo>.acc de la maqueta: solo sale la barra del mensaje señalado, no la de sus respuestas */}
        <div className="vidrio ventana absolute -top-3 right-2.5 flex rounded-[10px] border border-borde-fuerte p-0.5 opacity-0 transition-opacity duration-100 [:focus-within>*>&]:opacity-100 [:hover>*>&]:opacity-100 [@media(hover:none)]:static [@media(hover:none)]:mt-1.5 [@media(hover:none)]:w-fit [@media(hover:none)]:opacity-100">
          {(Object.keys(REAC) as Reaccion[]).map((r) => {
            const I = ICONO_REAC[r];
            return <button key={r} type="button" className={MINI} aria-label={REAC[r][1]} title={REAC[r][1]} onClick={() => reac(r)}><I aria-hidden="true" /></button>;
          })}
          {!esRespuesta && (
            <button type="button" className={MINI} aria-label="Responder en un hilo" title="Responder en un hilo" onClick={() => alHilo(m.id)}>
              <MessageSquareReply aria-hidden="true" />
            </button>
          )}
          <button type="button" className={MINI} aria-label="Convertir en tarea" title="Convertir en tarea" onClick={aTarea}>
            <SquareCheck aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
