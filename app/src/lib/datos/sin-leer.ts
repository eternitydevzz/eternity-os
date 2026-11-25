"use client";
import { useMemo } from "react";
import { navegador } from "@/lib/supabase/navegador";
import { ponerEnPantalla, useTabla } from "@/lib/datos/almacen";
import { usePerfiles } from "@/lib/datos/perfiles";
import type { Mensaje } from "@/lib/tipos";

type Lectura = { persona: string; canal: string; leido_hasta: string };
const MENSAJES = { tabla: "mensajes" };

// Mensajes de otros posteriores a mi `lecturas.leido_hasta`, por canal. Lo usan la barra lateral y el chat.
// shortcut: lee todos los mensajes que puedo ver (3 personas, poco volumen); si crece, contar en la base.
export function useSinLeer(): Record<string, number> {
  const { yo } = usePerfiles();
  const { filas: mensajes } = useTabla<Mensaje>(MENSAJES);
  const o = useMemo(() => ({ tabla: "lecturas", filtro: { columna: "persona", valor: yo.id }, clave: "canal", enVivo: false as const }), [yo.id]);
  const { filas: lecturas } = useTabla<Lectura>(o);
  return useMemo(() => {
    const hasta = Object.fromEntries(lecturas.map((l) => [l.canal, l.leido_hasta]));
    const cuenta: Record<string, number> = {};
    for (const m of mensajes) {
      if (m.autor === yo.clave) continue;
      if (hasta[m.canal] && m.creado_en <= hasta[m.canal]) continue;
      cuenta[m.canal] = (cuenta[m.canal] ?? 0) + 1;
    }
    return cuenta;
  }, [mensajes, lecturas, yo.clave]);
}

// Marca un canal como leído hasta ahora (la lectura es mía: persona = mi id). La usa el chat al abrir un canal.
// `lecturas` no tiene aviso en vivo: el contador de la barra lateral se pone al día aquí mismo.
export async function marcarLeido(personaId: string, canal: string): Promise<void> {
  const fila = { persona: personaId, canal, leido_hasta: new Date().toISOString() };
  const { error } = await navegador().from("lecturas").upsert(fila, { onConflict: "persona,canal" });
  if (error) throw new Error("No se pudo marcar el canal como leído.");
  ponerEnPantalla("lecturas", fila, "canal");
}
