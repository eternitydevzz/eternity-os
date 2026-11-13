"use client";

import { useState, type ReactNode } from "react";
import { Menu } from "lucide-react";
import { BarraLateral } from "@/components/barra-lateral";
import { Buscador } from "@/components/cabecera/buscador";
import { Notificaciones } from "@/components/cabecera/notificaciones";
import { Tema } from "@/components/cabecera/tema";
import { ProveedorCabecera, useTitulos } from "@/components/ui";

// Armazón de la app (maqueta 718-737): barra lateral + cabecera (menú móvil, título, buscador, tema y campana) + pantalla
export function Armazon({ children }: { children: ReactNode }) {
  const [abierto, setAbierto] = useState(false);
  return (
    <ProveedorCabecera>
      <div className="flex min-h-screen">
        <BarraLateral abierto={abierto} alCerrar={() => setAbierto(false)} />
        {abierto && <div className="fixed inset-0 z-[60] bg-black/30 backdrop-blur-sm min-[821px]:hidden" onClick={() => setAbierto(false)} />}
        <main className="min-w-0 flex-1 pb-[60px] pl-5 pr-8 pt-5 max-[820px]:px-4 max-[820px]:pt-3.5">
          <BarraSuperior alAbrirMenu={() => setAbierto(true)} />
          {children}
        </main>
      </div>
    </ProveedorCabecera>
  );
}

function BarraSuperior({ alAbrirMenu }: { alAbrirMenu: () => void }) {
  const { titulo, subtitulo } = useTitulos();
  return (
    <div className="mb-6 flex items-center gap-3 max-[820px]:flex-wrap">
      <button onClick={alAbrirMenu} className="vidrio grid h-[42px] w-[42px] place-items-center rounded-[14px] border border-borde min-[821px]:hidden" aria-label="Abrir menú">
        <Menu className="h-[18px] w-[18px]" />
      </button>
      <div className="max-[820px]:order-3 max-[820px]:w-full">
        <h1 tabIndex={-1} className="text-[28px] font-semibold leading-[1.2] tracking-[-0.02em] max-[820px]:text-[23px]">{titulo}</h1>
        {subtitulo && <div className="mt-0.5 text-[13px] text-texto-3">{subtitulo}</div>}
      </div>
      <div className="ml-auto flex items-center gap-2.5">
        <Buscador />
        <Tema />
        <Notificaciones />
      </div>
    </div>
  );
}
