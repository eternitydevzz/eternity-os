"use client";

import { useState } from "react";
import { CalendarDays, Check, Eye, LogIn, Megaphone, Save } from "lucide-react";
import { Modal } from "@/components/modal";
import { toast } from "@/components/toasts";
import { Insignia } from "@/components/ui";
import { useColeccion } from "@/lib/datos/coleccion";
import { usePerfiles } from "@/lib/datos/perfiles";
import type { Aviso, Elemento } from "@/lib/tipos";

type K = Aviso["k"];
const TARJETAS: [K, string, string][] = [
  ["semanal", "Mensaje de la semana", "Le sale a cada persona 1 vez por semana, y otra vez si lo cambias"],
  ["entrada", "Mensaje al entrar", "Le sale a cada persona cada vez que entra en la app"],
];

// Administración › Mensajes al entrar (maqueta 2619-2631). La ventana que ve el equipo la hace el agente C (avisos-entrada.tsx).
// «Visto esta semana» de la maqueta no se hace: cada `aviso_visto` es privado de su persona y el administrador no puede leerlo.
export function Mensajes() {
  const avisos = useColeccion<Aviso>("aviso");
  const [vista, setVista] = useState<{ k: K; titulo: string; txt: string } | null>(null);
  return (
    <div className="grid gap-4 min-[821px]:grid-cols-2">
      {TARJETAS.map(([k, titulo, cuando]) => {
        const item = avisos.items.find((a) => a.datos.k === k);
        return <TarjetaAviso key={(item?.id ?? k) + (item?.datos.v ?? "")} k={k} titulo={titulo} cuando={cuando} item={item} avisos={avisos} verPrevia={setVista} />;
      })}
      {vista && <VistaPrevia {...vista} onCerrar={() => setVista(null)} />}
    </div>
  );
}

function TarjetaAviso({ k, titulo, cuando, item, avisos, verPrevia }: {
  k: K; titulo: string; cuando: string; item?: Elemento<Aviso>; avisos: ReturnType<typeof useColeccion<Aviso>>;
  verPrevia: (x: { k: K; titulo: string; txt: string }) => void;
}) {
  const [t, setT] = useState(item?.datos.titulo ?? "");
  const [x, setX] = useState(item?.datos.txt ?? "");
  const on = !!item?.datos.on;
  const Ic = k === "semanal" ? CalendarDays : LogIn;

  const guardar = async (cambios: Partial<Aviso>, ok: string) => {
    try {
      if (item) await avisos.cambiar(item.id, cambios);
      else await avisos.crear({ k, on: false, titulo: "", txt: "", v: 0, ...cambios });
      toast(ok);
    } catch (e) {
      toast(e instanceof Error ? e.message : "No se pudo guardar", { tipo: "error" });
    }
  };
  const guardarTexto = () => {
    if (!x.trim()) return toast("Escribe un mensaje antes de guardar", { tipo: "error" });
    void guardar({ titulo: t.trim() || "Mensaje", txt: x.trim(), v: Date.now() },
      k === "semanal" ? "Guardado · todos lo verán la próxima vez que entren" : "Guardado · saldrá cada vez que alguien entre");
  };

  return (
    <div className="tarjeta vidrio p-5">
      <div className="flex items-center gap-3">
        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-[11px] ${k === "semanal" ? "bg-oro-suave text-oro" : "bg-primario-suave text-morado"}`}><Ic className="h-[18px] w-[18px]" aria-hidden="true" /></span>
        <div className="min-w-0 flex-1"><b className="text-[17px]">{titulo}</b><div className="text-sm text-texto-3">{cuando}</div></div>
        <label className="flex items-center gap-2 text-sm">
          {on ? "Activado" : "Apagado"}
          <input type="checkbox" className="interruptor" checked={on} aria-label={`Activar: ${titulo}`}
            onChange={(e) => void guardar({ on: e.target.checked }, e.target.checked ? `${titulo}: activado` : `${titulo}: apagado`)} />
        </label>
      </div>
      <label className="etiqueta-campo mt-4" htmlFor={`av-t-${k}`}>Título</label>
      <input className="campo" id={`av-t-${k}`} value={t} onChange={(e) => setT(e.target.value)} maxLength={120} />
      <label className="etiqueta-campo mt-3" htmlFor={`av-x-${k}`}>Mensaje</label>
      <textarea className="campo" id={`av-x-${k}`} rows={4} value={x} onChange={(e) => setX(e.target.value)} maxLength={2000} />
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <button className="btn-secundario" onClick={() => verPrevia({ k, titulo: t, txt: x })}><Eye className="h-4 w-4" aria-hidden="true" />Ver cómo queda</button>
        <button className="btn-primario" onClick={guardarTexto}><Save className="h-4 w-4" aria-hidden="true" />Guardar</button>
      </div>
    </div>
  );
}

// Igual que la ventana del equipo (maqueta 2609-2612), con «Vista previa: así lo verá el equipo»
function VistaPrevia({ k, titulo, txt, onCerrar }: { k: K; titulo: string; txt: string; onCerrar: () => void }) {
  const { perfiles } = usePerfiles();
  const admin = Object.values(perfiles).find((p) => p.es_admin);
  return (
    <Modal titulo={`Mensaje de ${admin?.nombre ?? "Cristian"}`} onCerrar={onCerrar} ancho="max-w-lg">
      <div className="-mt-3 flex items-center gap-2 text-sm text-texto-3"><Megaphone className="h-4 w-4 text-primario" aria-hidden="true" />Vista previa: así lo verá el equipo</div>
      <div className="mt-4 rounded-2xl border border-borde bg-panel-2 p-4">
        <Insignia tono={k === "semanal" ? "oro" : "morado"}>{k === "semanal" ? <CalendarDays className="h-3 w-3" /> : <LogIn className="h-3 w-3" />}{k === "semanal" ? "Mensaje de la semana" : "Cada vez que entras"}</Insignia>
        <h3 className="mb-1.5 mt-2.5 text-[17px] font-semibold tracking-[-0.01em]">{titulo || "Mensaje"}</h3>
        <p className="whitespace-pre-wrap leading-normal text-texto-2">{txt}</p>
      </div>
      <div className="mt-5 flex justify-end"><button className="btn-primario" onClick={onCerrar}><Check className="h-4 w-4" aria-hidden="true" />Entendido</button></div>
    </Modal>
  );
}
