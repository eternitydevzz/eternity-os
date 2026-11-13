// Piezas puras que usan los ganchos de datos (useTareas, useColeccion, useMetricas). Con tests: tests/unit/datos.test.ts.
import { COCIENTES } from "@/lib/constantes";

// Manda SOLO los campos que llegan en `cambios`: si dos personas cambian campos distintos de la misma fila
// a la vez, no se pisan (en el mismo campo gana el último).
export async function guardarCambios<T>(
  actualizar: (id: string, cambios: Partial<T>) => Promise<{ error: unknown }>,
  id: string,
  cambios: Partial<T>,
): Promise<void> {
  const { error } = await actualizar(id, cambios);
  if (error) throw new Error("No se pudo guardar el cambio. Revisa la conexión e inténtalo de nuevo.");
}

// Al volver a la pestaña se vuelven a pedir los datos (lo que pasó mientras estaba escondida o sin conexión)
export function alVolver(estado: "visible" | "hidden", recargar: () => void): void {
  if (estado === "visible") recargar();
}

// Valor de una métrica cociente en un rango = suma del numerador ÷ suma del denominador. Sin filas (o sin denominador), null.
// `filas`: una por día, con las claves de métrica como campos ({ gasto: 10, leads: 2 }).
export function valorCociente(filas: Record<string, number>[], clave: string): number | null {
  const par = COCIENTES[clave];
  if (!par || filas.length === 0) return null;
  const suma = (k: string) => filas.reduce((a, f) => a + (f[k] ?? 0), 0);
  const abajo = suma(par[1]);
  return abajo === 0 ? null : suma(par[0]) / abajo;
}
