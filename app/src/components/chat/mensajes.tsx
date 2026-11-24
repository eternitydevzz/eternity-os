"use client";

import { useEffect, useRef, useState } from "react";
import { Hash } from "lucide-react";
import { Avatar, Pila } from "@/components/avatar";
import { Vacio } from "@/components/vacio";
import { Canales } from "@/components/chat/canales";
import { canalesDe, esDirecto, miembrosDe, otroDe } from "@/components/chat/chat";
import { Mensaje } from "@/components/chat/mensaje";
import { Redactar, nombreCanal } from "@/components/chat/redactar";
import { CANALES } from "@/lib/constantes";
import { useMensajes } from "@/lib/datos/mensajes";
import { usePerfiles } from "@/lib/datos/perfiles";
import { marcarLeido } from "@/lib/datos/sin-leer";

// Pantalla del chat (maqueta 2453-2477). `canalInicial` viene de /chat?canal=…; si no es uno de los míos, #general.
export function Chat({ canalInicial }: { canalInicial?: string }) {
  const { yo, perfiles, claves } = usePerfiles();
  const [canal, setCanal] = useState(() => (canalInicial && canalesDe(yo.clave, claves).includes(canalInicial) ? canalInicial : "general"));
  const [hilo, setHilo] = useState<string | null>(null);
  const { mensajes, enviar, reaccionar } = useMensajes(canal);
  const caja = useRef<HTMLDivElement>(null);

  // Abrir un canal lo marca como leído; y mientras está abierto, también lo que va llegando de otros
  const deOtros = mensajes.filter((m) => m.autor !== yo.clave).length;
  useEffect(() => {
    marcarLeido(yo.id, canal).catch((e) => console.error("[chat]", e.message));
  }, [yo.id, canal, deOtros]);

  // Como la maqueta (1204): al pintar, abajo del todo
  const total = mensajes.length;
  useEffect(() => {
    if (caja.current) caja.current.scrollTop = caja.current.scrollHeight;
  }, [canal, total]);

  const elegir = (c: string) => { setCanal(c); setHilo(null); };
  const dm = esDirecto(canal);
  const otro = otroDe(canal, yo.clave, claves);
  const def = CANALES.find(([c]) => c === canal);
  const nombre = nombreCanal(canal, perfiles[otro]?.nombre ?? "");
  const principales = mensajes.filter((m) => !m.responde_a);

  return (
    <div className="tarjeta grid h-[calc(100vh-150px)] min-h-[440px] grid-cols-[230px_minmax(0,1fr)] overflow-hidden max-[820px]:h-auto max-[820px]:grid-cols-[minmax(0,1fr)]">
      <Canales actual={canal} alElegir={elegir} />
      <div className="flex min-h-0 min-w-0 flex-col">
        <div className="flex items-center gap-2.5 border-b border-borde px-[18px] py-3 max-[820px]:px-3 max-[820px]:py-2.5">
          {dm
            ? <Avatar clave={otro} tamano={30} />
            : <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[11px] bg-primario-suave text-primario"><Hash className="h-4 w-4" aria-hidden="true" /></span>}
          <div className="min-w-0">
            <b className="text-base">{dm ? perfiles[otro]?.nombre : def?.[1]}</b>
            <div className="text-[13px] text-texto-3">{dm ? "Mensaje directo · solo lo veis vosotros dos" : def?.[2]}</div>
          </div>
          <span className="ml-auto"><Pila claves={miembrosDe(canal, claves)} /></span>
        </div>
        <div ref={caja} role="log" aria-label={`Mensajes de ${nombre}`} className="flex-1 overflow-auto px-3 py-3.5 max-[820px]:max-h-[56vh] max-[820px]:px-1.5 max-[820px]:py-2.5">
          {principales.length === 0
            ? <Vacio icono="message-square" texto="Todavía no hay mensajes aquí. Escribe el primero." />
            : principales.map((m) => (
              <Mensaje
                key={m.id}
                m={m}
                respuestas={mensajes.filter((x) => x.responde_a === m.id)}
                hiloAbierto={hilo === m.id}
                alHilo={setHilo}
                enviar={enviar}
                reaccionar={reaccionar}
              />
            ))}
        </div>
        <Redactar key={canal} canal={canal} alEnviar={(t) => enviar(t)} />
      </div>
    </div>
  );
}
