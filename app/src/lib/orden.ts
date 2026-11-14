// Cambia de sitio un elemento de una lista (para ordenar arrastrando). Devuelve una lista nueva.
export function moverEn<T>(xs: T[], desde: number, hasta: number): T[] {
  if (desde === hasta || desde < 0 || hasta < 0 || desde >= xs.length || hasta >= xs.length) return [...xs];
  const r = [...xs];
  const [x] = r.splice(desde, 1);
  r.splice(hasta, 0, x);
  return r;
}
