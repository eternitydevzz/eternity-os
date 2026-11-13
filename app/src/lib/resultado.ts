import { unstable_rethrow } from "next/navigation";
import { ErrorUsuario } from "@/lib/error-usuario";

// Errores pensados para que los lea el usuario («No tienes permiso», «Pon un nombre»…).
// En producción Next oculta el mensaje de cualquier error lanzado desde una acción,
// así que las acciones DEVUELVEN el error en vez de lanzarlo (guía «expected errors» de Next 16).
export { ErrorUsuario };

// Lo que devuelve toda acción de servidor (contracts/servidor-y-conexiones.md)
export type Resultado<T> = { ok: true; dato: T } | { ok: false; error: string };

// Envuelve el cuerpo de una acción: lo esperado vuelve como { ok: false, error }, lo inesperado
// se registra en el servidor y el usuario ve un mensaje genérico (sin detalles internos).
export async function seguro<T>(fn: () => Promise<T>): Promise<Resultado<T>> {
  try {
    return { ok: true, dato: await fn() };
  } catch (e) {
    unstable_rethrow(e); // redirect(), notFound()… siguen funcionando
    if (e instanceof ErrorUsuario) return { ok: false, error: e.message };
    console.error("[acción] error inesperado:", e);
    return { ok: false, error: "Algo ha fallado. Inténtalo de nuevo y, si se repite, avisa a Cristian." };
  }
}
