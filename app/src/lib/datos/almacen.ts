"use client";
// Almacén compartido de una tabla en el navegador: una sola carga y una sola suscripción en vivo por
// tabla y filtro, aunque la usen varias pantallas a la vez (barra lateral, tablero, Inicio…).
// Cada cambio en vivo sustituye solo la fila afectada; al reconectar o volver a la pestaña, se recarga todo.
import { useEffect, useSyncExternalStore } from "react";
import type { RealtimePostgresChangesPayload } from "@supabase/supabase-js";
import { navegador } from "@/lib/supabase/navegador";
import { alVolver } from "@/lib/datos/nucleo";

type Fila = Record<string, unknown>;
type Opciones = {
  tabla: string;
  filtro?: { columna: string; valor: string }; // también se usa para la suscripción en vivo
  clave?: string; // columna que identifica la fila (por defecto "id")
  orden?: { columna: string; asc: boolean };
  enVivo?: false; // tablas sin cambios en vivo en Supabase (lecturas): se cargan al abrir y al volver a la pestaña
};
type Almacen = {
  filas: Fila[];
  cargando: boolean;
  oyentes: Set<() => void>;
  usos: number;
  version: number; // sube con cada cambio en vivo o en pantalla
  cerrar?: () => void;
  recargar: () => Promise<void>;
  instantanea: { filas: Fila[]; cargando: boolean };
};

const almacenes = new Map<string, Almacen>();
const VACIO = { filas: [] as Fila[], cargando: true };

function idDe(o: Opciones) {
  return `${o.tabla}|${o.filtro ? `${o.filtro.columna}=${o.filtro.valor}` : ""}`;
}

function avisar(a: Almacen) {
  a.instantanea = { filas: a.filas, cargando: a.cargando };
  a.oyentes.forEach((f) => f());
}

function crear(o: Opciones): Almacen {
  const clave = o.clave ?? "id";
  const a: Almacen = {
    filas: [], cargando: true, oyentes: new Set(), usos: 0, version: 0, instantanea: VACIO,
    recargar: async () => {
      const v = a.version;
      let q = navegador().from(o.tabla).select("*");
      if (o.filtro) q = q.eq(o.filtro.columna, o.filtro.valor);
      if (o.orden) q = q.order(o.orden.columna, { ascending: o.orden.asc });
      const { data, error } = await q;
      // Si algo cambió mientras llegaba la lectura, esta ya es vieja y pisaría lo nuevo: se pide otra vez
      if (a.version !== v) return a.recargar();
      if (error) console.error(`[datos] no se pudo leer ${o.tabla}:`, error.message);
      else a.filas = data ?? [];
      a.cargando = false;
      avisar(a);
    },
  };

  const alCambiar = (p: RealtimePostgresChangesPayload<Fila>) => {
    a.version++;
    if (p.eventType === "DELETE") {
      const id = (p.old as Fila)[clave];
      a.filas = a.filas.filter((f) => f[clave] !== id);
    } else {
      const nueva = p.new as Fila;
      const i = a.filas.findIndex((f) => f[clave] === nueva[clave]);
      a.filas = i === -1 ? [...a.filas, nueva] : a.filas.map((f, j) => (j === i ? nueva : f));
    }
    avisar(a);
  };

  const abrir = () => {
    const supabase = navegador();
    let canal: ReturnType<typeof supabase.channel> | null = null;
    let cerrado = false;
    void (async () => {
      if (o.enVivo === false) return void a.recargar();
      // La conexión en vivo tiene que ir con la sesión del usuario: sin ella entra como anónimo y las reglas
      // por fila no le dejan ver ningún cambio (pasaba al suscribirse antes de que la sesión estuviera cargada)
      const { data } = await supabase.auth.getSession();
      await supabase.realtime.setAuth(data.session?.access_token ?? null);
      if (cerrado) return;
      canal = supabase
        .channel(`vivo:${idDe(o)}:${Math.random().toString(36).slice(2)}`)
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: o.tabla, ...(o.filtro ? { filter: `${o.filtro.columna}=eq.${o.filtro.valor}` } : {}) },
          alCambiar,
        );
      // Supabase no envía los borrados a una escucha con filtro (solo trae el id): se escuchan aparte, sin filtro.
      // Quitar por id algo que este almacén no tiene no hace nada. (Antes lo borrado no se iba hasta recargar.)
      if (o.filtro) canal = canal.on("postgres_changes", { event: "DELETE", schema: "public", table: o.tabla }, alCambiar);
      canal = canal
        .subscribe((estado) => {
          // Al (re)conectar se piden los datos: así no se pierde nada de lo que pasó mientras estaba cortado
          if (estado === "SUBSCRIBED") void a.recargar();
        });
    })();
    const visible = () => alVolver(document.visibilityState === "visible" ? "visible" : "hidden", () => void a.recargar());
    document.addEventListener("visibilitychange", visible);
    a.cerrar = () => {
      cerrado = true;
      document.removeEventListener("visibilitychange", visible);
      if (canal) void supabase.removeChannel(canal);
    };
  };

  return Object.assign(a, { abrir });
}

function obtener(o: Opciones) {
  const id = idDe(o);
  let a = almacenes.get(id);
  if (!a) {
    a = crear(o);
    almacenes.set(id, a);
  }
  return a as Almacen & { abrir: () => void };
}

// Contar quién usa cada almacén: con el primero se abre la suscripción, con el último se corta
// (el almacén se queda en memoria con sus filas por si vuelve a hacer falta)
function engancharse(id: string) {
  const a = almacenes.get(id) as (Almacen & { abrir: () => void }) | undefined;
  if (!a) return () => {};
  a.usos++;
  if (a.usos === 1) a.abrir();
  return () => {
    a.usos--;
    if (a.usos === 0) a.cerrar?.();
  };
}

// Filas de una tabla, en vivo. `o` tiene que ser estable (mismos valores en cada render).
export function useTabla<T>(o: Opciones): { filas: T[]; cargando: boolean; recargar: () => Promise<void> } {
  const a = obtener(o);
  const id = idDe(o);
  useEffect(() => engancharse(id), [id]);
  const s = useSyncExternalStore(
    (f) => { a.oyentes.add(f); return () => a.oyentes.delete(f); },
    () => a.instantanea,
    () => VACIO,
  );
  return { filas: s.filas as T[], cargando: s.cargando, recargar: a.recargar };
}

// Cambia una fila en pantalla al momento (antes de que llegue el aviso en vivo), en todos los almacenes de esa tabla
export function cambiarEnPantalla(tabla: string, id: string, cambios: Fila, clave = "id") {
  almacenes.forEach((a, k) => {
    if (!k.startsWith(tabla + "|")) return;
    a.version++;
    a.filas = a.filas.map((f) => (f[clave] === id ? { ...f, ...cambios } : f));
    avisar(a);
  });
}

// Añade o sustituye una fila en pantalla (sin esperar al aviso en vivo), solo en los almacenes cuyo filtro la incluye
export function ponerEnPantalla(tabla: string, fila: Fila, clave = "id") {
  almacenes.forEach((a, k) => {
    if (!k.startsWith(tabla + "|") || !cumpleFiltro(k, fila)) return;
    a.version++;
    const i = a.filas.findIndex((f) => f[clave] === fila[clave]);
    a.filas = i === -1 ? [...a.filas, fila] : a.filas.map((f, j) => (j === i ? { ...f, ...fila } : f));
    avisar(a);
  });
}

// Quita una fila de la pantalla sin tocar la base (borrado con «Deshacer»: se borra de verdad unos segundos después)
export function quitarDePantalla(tabla: string, id: string, clave = "id") {
  almacenes.forEach((a, k) => {
    if (!k.startsWith(tabla + "|")) return;
    a.version++;
    a.filas = a.filas.filter((f) => f[clave] !== id);
    avisar(a);
  });
}

// "tareas|departamento=mk" → la fila tiene que tener departamento "mk"; sin filtro, vale todo
export function cumpleFiltro(k: string, fila: Fila) {
  const filtro = k.slice(k.indexOf("|") + 1);
  if (!filtro) return true;
  const [col, valor] = filtro.split("=");
  return String(fila[col]) === valor;
}
