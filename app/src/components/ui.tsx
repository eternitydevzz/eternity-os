"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Tono = "primario" | "oro" | "ok" | "mal" | "aviso" | "morado";

// Clases de cada tono (manual de marca: pareja bg-<tono>-suave text-<tono>; el morado usa el fondo granate suave)
export const TONOS: Record<"neutro" | Tono, string> = {
  neutro: "bg-panel-2 text-texto-2 ring-1 ring-borde",
  primario: "bg-primario-suave text-primario",
  oro: "bg-oro-suave text-oro",
  ok: "bg-ok-suave text-ok",
  mal: "bg-mal-suave text-mal",
  aviso: "bg-aviso-suave text-aviso",
  morado: "bg-primario-suave text-morado",
};

// Título y subtítulo de la pantalla: cada página pone <Cabecera titulo subtitulo />
// y la barra de arriba del armazón (maqueta 727-735) los enseña junto al buscador, el tema y la campana.
type Titulos = { titulo: string; subtitulo?: ReactNode };
const ContextoCabecera = createContext<(t: Titulos) => void>(() => {});
const ContextoTitulos = createContext<Titulos>({ titulo: "" });

export function ProveedorCabecera({ children }: { children: ReactNode }) {
  const [titulos, setTitulos] = useState<Titulos>({ titulo: "" });
  return (
    <ContextoCabecera.Provider value={setTitulos}>
      <ContextoTitulos.Provider value={titulos}>{children}</ContextoTitulos.Provider>
    </ContextoCabecera.Provider>
  );
}
export const useTitulos = () => useContext(ContextoTitulos);

export function Cabecera({ titulo, subtitulo }: Titulos) {
  const poner = useContext(ContextoCabecera);
  useEffect(() => {
    poner({ titulo, subtitulo });
    document.title = titulo ? `${titulo} · Eternity OS` : "Eternity OS";
  }, [poner, titulo, subtitulo]);
  return null;
}

export function Contenido({ children }: { children: ReactNode }) {
  return <div className="space-y-5">{children}</div>;
}

export function Seccion({ titulo, acciones, children, className = "" }: { titulo?: string; acciones?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`tarjeta p-4 sm:p-5 ${className}`}>
      {(titulo || acciones) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          {titulo && <h2 className="titulo-seccion">{titulo}</h2>}
          {acciones}
        </div>
      )}
      {children}
    </section>
  );
}

export function Insignia({ children, tono = "neutro" }: { children: ReactNode; tono?: "neutro" | Tono }) {
  return <span className={`chip ${TONOS[tono]}`}>{children}</span>;
}
