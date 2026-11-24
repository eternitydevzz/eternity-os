"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Send } from "lucide-react";
import { toast } from "@/components/toasts";
import { mencionados } from "@/components/tareas/menciones";
import { esDirecto, miembrosDe, otroDe } from "@/components/chat/chat";
import { CANALES } from "@/lib/constantes";
import { usePerfiles } from "@/lib/datos/perfiles";
import { notificar } from "@/lib/notificar";

export const nombreCanal = (canal: string, nombreOtro: string) =>
  esDirecto(canal) ? nombreOtro : "#" + (CANALES.find(([c]) => c === canal)?.[1] ?? canal);

// Escribir un mensaje: el pie del chat (con «Mencionar») o la respuesta dentro de un hilo (maqueta 2445, 2470-2473).
// Al enviar avisa a quien se menciona, si está en el canal.
export function Redactar({ canal, hilo = false, alEnviar }: { canal: string; hilo?: boolean; alEnviar: (texto: string) => Promise<void> }) {
  const { yo, perfiles, claves } = usePerfiles();
  const [texto, setTexto] = useState("");
  const campo = useRef<HTMLInputElement>(null);
  useEffect(() => { if (hilo) campo.current?.focus(); }, [hilo]);
  const dm = esDirecto(canal);
  const nombre = nombreCanal(canal, perfiles[otroDe(canal, yo.clave, claves)]?.nombre ?? "");

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    const t = texto.trim();
    if (!t) return;
    setTexto("");
    try {
      await alEnviar(t);
    } catch {
      setTexto(t);
      toast("No se pudo enviar el mensaje. Revisa la conexión.", { tipo: "error" });
      return;
    }
    campo.current?.focus();
    const para = mencionados(t, perfiles).filter((k) => k !== yo.clave && miembrosDe(canal, claves).includes(k));
    if (para.length) {
      void notificar(para, {
        icono: "at-sign", tono: "morado",
        titulo: `${yo.nombre} te ha mencionado en ${dm ? "un mensaje directo" : nombre}`,
        detalle: t.slice(0, 80),
        enlace: `/chat?canal=${encodeURIComponent(canal)}`,
      }).catch(() => {});
    }
  };

  const mencionar = (n: string) => {
    setTexto((v) => v + (v && !v.endsWith(" ") ? " " : "") + `@${n} `);
    campo.current?.focus();
  };

  if (hilo) {
    return (
      <form onSubmit={enviar} className="mt-1.5 flex gap-2">
        <input ref={campo} className="campo px-3 py-2" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Responder en el hilo…" aria-label="Responder en el hilo" autoComplete="off" maxLength={4000} />
        <button className="btn-primario min-h-[34px] px-3 py-[7px] text-[12.5px]" aria-label="Enviar respuesta"><Send className="h-4 w-4" aria-hidden="true" /></button>
      </form>
    );
  }

  const otros = dm ? [otroDe(canal, yo.clave, claves)] : miembrosDe(canal, claves).filter((k) => k !== yo.clave);
  return (
    <form onSubmit={enviar} className="border-t border-borde px-[18px] py-3 max-[820px]:px-3 max-[820px]:py-2.5">
      <div className="flex gap-2">
        <input ref={campo} className="campo" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder={`Escribe en ${nombre}…`} aria-label="Mensaje nuevo" autoComplete="off" maxLength={4000} />
        <button className="btn-primario" aria-label="Enviar"><Send className="h-4 w-4" aria-hidden="true" /><span>Enviar</span></button>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[13px] text-texto-3">
        Mencionar:
        {otros.map((k) => perfiles[k] && (
          <button key={k} type="button" className="chip bg-panel-2 text-texto-2 ring-1 ring-borde" onClick={() => mencionar(perfiles[k].nombre)}>@{perfiles[k].nombre}</button>
        ))}
        <span className="ml-auto">Enter envía · escribe M10 o V3 para enlazar una tarea</span>
      </div>
    </form>
  );
}
