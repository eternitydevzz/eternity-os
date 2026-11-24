"use client";
import { createContext, createElement, useContext, type ReactNode } from "react";
import { ordenClaves } from "@/lib/formato";
import type { ClavePersona, Perfil } from "@/lib/tipos";

// Los perfiles los lee el servidor una vez en (panel)/layout.tsx y los pasa aquí.
// Tras cambiar nombre o foto, router.refresh() los vuelve a leer.
type Valor = { perfiles: Record<ClavePersona, Perfil>; yo: Perfil; claves: ClavePersona[] }; // claves: todas las personas, en orden
const Contexto = createContext<Valor | null>(null);

export function ProveedorPerfiles({ perfiles, yo, children }: Omit<Valor, "claves"> & { children: ReactNode }) {
  return createElement(Contexto.Provider, { value: { perfiles, yo, claves: ordenClaves(Object.keys(perfiles)) } }, children);
}

export function usePerfiles(): Valor {
  const v = useContext(Contexto);
  if (!v) throw new Error("usePerfiles necesita <ProveedorPerfiles> (está en (panel)/layout.tsx)");
  return v;
}
