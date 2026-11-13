"use client";

import { useEffect, useRef, useState } from "react";
import { CalendarDays, Check, LogIn, Megaphone } from "lucide-react";
import { Modal } from "@/components/modal";
import { useColeccion } from "@/lib/datos/coleccion";
import { usePerfiles } from "@/lib/datos/perfiles";
import type { Aviso, AvisoVisto, Elemento } from "@/lib/tipos";

// Ventana de mensajes al entrar (maqueta 2600-2618). Ya montada en (panel)/layout.tsx.
// Semanal: sale hasta que lo ves; no vuelve en 7 días salvo que el administrador lo cambie (sube su versión `v`).
// Entrada: sale una vez por sesión del navegador.
const SEMANA = 7 * 864e5;

export function pendientes(avisos: Aviso[], visto: AvisoVisto | undefined, yaEnSesion: boolean, ahora: number): Aviso[] {
  const s = avisos.find((a) => a.k === "semanal"), e = avisos.find((a) => a.k === "entrada");
  const vioSemanal = !!visto && !!s && visto.v === s.v && ahora - visto.t < SEMANA;
  return [s?.on && s.txt.trim() && !vioSemanal ? s : null, e?.on && e.txt.trim() && !yaEnSesion ? e : null].filter((a): a is Aviso => !!a);
}

export function AvisosEntrada() {
  const { perfiles, yo } = usePerfiles();
  const avisos = useColeccion<Aviso>("aviso");
  const vistos = useColeccion<AvisoVisto>("aviso_visto", { mio: true });
  const [lista, setLista] = useState<Aviso[]>([]);
  const hecho = useRef(false);
  const claveSesion = "eternity-os-aviso-" + yo.clave;

  useEffect(() => {
    if (hecho.current || avisos.cargando || vistos.cargando) return;
    hecho.current = true;
    let yaEnSesion = false;
    try { yaEnSesion = sessionStorage.getItem(claveSesion) === "1"; } catch { /* sin almacenamiento: sale cada vez */ }
    const visto: Elemento<AvisoVisto> | undefined = vistos.items[0];
    const xs = pendientes(avisos.items.map((a) => a.datos), visto?.datos, yaEnSesion, Date.now());
    if (!xs.length) return;
    setLista(xs);
    // Se da por visto al mostrarlo
    for (const a of xs) {
      if (a.k === "entrada") {
        try { sessionStorage.setItem(claveSesion, "1"); } catch { /* nada */ }
      } else {
        const nuevo = { t: Date.now(), v: a.v };
        (visto ? vistos.cambiar(visto.id, nuevo) : vistos.crear(nuevo)).catch((e: unknown) => console.error("[avisos] no se pudo apuntar como visto:", e));
      }
    }
  }, [avisos, vistos, claveSesion]);

  if (!lista.length) return null;
  const admin = Object.values(perfiles).find((p) => p.es_admin);
  return (
    <Modal titulo={`Mensaje${lista.length > 1 ? "s" : ""} de ${admin?.nombre ?? "Administración"}`} onCerrar={() => setLista([])} ancho="max-w-lg">
      <div className="flex items-center gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[11px] bg-primario-suave text-primario"><Megaphone className="h-4 w-4" /></span>
        <div className="text-[13px] text-texto-3">Hola, {yo.nombre}</div>
      </div>
      {lista.map((a) => (
        <div key={a.k} className="mt-4 rounded-2xl border border-borde bg-panel-2 p-4">
          <span className={`chip ${a.k === "semanal" ? "bg-oro-suave text-oro" : "bg-primario-suave text-morado"}`}>
            {a.k === "semanal" ? <CalendarDays className="h-[13px] w-[13px]" /> : <LogIn className="h-[13px] w-[13px]" />}
            {a.k === "semanal" ? "Mensaje de la semana" : "Cada vez que entras"}
          </span>
          <h3 className="mb-1.5 mt-2.5 text-[17px] font-semibold tracking-[-0.01em]">{a.titulo}</h3>
          <p className="whitespace-pre-wrap leading-normal text-texto-2">{a.txt}</p>
        </div>
      ))}
      <div className="mt-5 flex justify-end">
        <button className="btn-primario" onClick={() => setLista([])}><Check className="h-4 w-4" />Entendido</button>
      </div>
    </Modal>
  );
}
