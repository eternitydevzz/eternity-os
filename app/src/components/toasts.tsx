"use client";

import { useEffect, useState } from "react";
import { Check, CircleAlert } from "lucide-react";

// Aviso flotante abajo en el centro, como en la maqueta (1093-1098): uno a la vez, 3 s (5 s si se puede deshacer).
type Aviso = { id: number; texto: string; tipo: "ok" | "error"; deshacer?: () => void };
let poner: ((a: Aviso) => void) | null = null;
let siguiente = 1;

export function toast(texto: string, opciones?: { tipo?: "ok" | "error"; deshacer?: () => void }) {
  poner?.({ id: siguiente++, texto, tipo: opciones?.tipo ?? "ok", deshacer: opciones?.deshacer });
}

export function Toasts() {
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [ver, setVer] = useState(false);
  useEffect(() => {
    poner = (a) => { setAviso(a); setVer(true); };
    return () => { poner = null; };
  }, []);
  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setVer(false), aviso.deshacer ? 5000 : 3000);
    return () => clearTimeout(t);
  }, [aviso]);
  return (
    <div
      role={aviso?.tipo === "error" ? "alert" : "status"}
      aria-live="polite"
      className={`vidrio tarjeta fixed bottom-[22px] left-1/2 z-[90] flex items-center gap-2.5 rounded-[14px] py-2.5 pl-[18px] pr-3 font-semibold transition-transform duration-300 ${
        ver ? "-translate-x-1/2 translate-y-0" : "-translate-x-1/2 translate-y-[140px]"
      } ${aviso?.tipo === "error" ? "text-mal" : ""}`}
    >
      {aviso && (aviso.tipo === "error" ? <CircleAlert className="h-4 w-4 shrink-0" /> : <Check className="h-4 w-4 shrink-0 text-ok" />)}
      <span>{aviso?.texto}</span>
      {aviso?.deshacer && (
        <button className="btn-secundario px-3 py-1.5 text-xs" onClick={() => { aviso.deshacer?.(); setVer(false); }}>Deshacer</button>
      )}
    </div>
  );
}
