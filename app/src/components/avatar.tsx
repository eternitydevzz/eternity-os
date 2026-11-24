"use client";

import { usePerfiles } from "@/lib/datos/perfiles";
import type { ClavePersona } from "@/lib/tipos";

// Color de cada persona (maqueta 108-110), con los tokens de marca
const FONDO: Record<ClavePersona, string> = {
  C: "bg-linear-135 from-primario to-eternity",
  J: "bg-linear-135 from-oro to-aviso",
  T: "bg-linear-135 from-morado to-primario",
};

const FONDO_NUEVO = "bg-linear-135 from-ok to-primario"; // personas añadidas después de C, J y T

export function Avatar({ clave, tamano = 32 }: { clave: ClavePersona; tamano?: number }) {
  const { perfiles } = usePerfiles();
  const p = perfiles[clave];
  const foto = p?.foto_url;
  return (
    <span
      title={p?.nombre ?? ""}
      className={`grid shrink-0 place-items-center rounded-full font-bold text-white shadow-[0_0_0_2px_var(--fondo)] ${foto ? "bg-cover bg-center" : (FONDO[clave] ?? FONDO_NUEVO)}`}
      style={{ width: tamano, height: tamano, fontSize: tamano * 0.38, ...(foto ? { backgroundImage: `url(${JSON.stringify(foto)})` } : {}) }}
    >
      {foto ? "" : (p?.nombre ?? "?")[0]}
    </span>
  );
}

export function Pila({ claves }: { claves: ClavePersona[] }) {
  return (
    <span className="flex [&>*:not(:first-child)]:-ml-1.5">
      {claves.map((k) => <Avatar key={k} clave={k} tamano={24} />)}
    </span>
  );
}
