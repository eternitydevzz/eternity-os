// Cambia de sitio un elemento de una lista (para ordenar arrastrando). Devuelve una lista nueva.
export function moverEn<T>(xs: T[], desde: number, hasta: number): T[] {
  if (desde === hasta || desde < 0 || hasta < 0 || desde >= xs.length || hasta >= xs.length) return [...xs];
  const r = [...xs];
  const [x] = r.splice(desde, 1);
  r.splice(hasta, 0, x);
  return r;
}

// Orden a mano dentro de un día de calendario (Cristian, 29 nov). `xs` llega en su orden natural (por hora…);
// el que tiene orden puesto va por él y el que no, por su sitio natural (empate: el natural).
export function ordenDia<T>(xs: T[], orden: (x: T) => number | null | undefined): T[] {
  return xs.map((x, i) => ({ x, i, k: orden(x) ?? i })).sort((a, b) => a.k - b.k || a.i - b.i).map((o) => o.x);
}

// Tras soltar en el mismo día: la lista ya ordenada, quién se mueve y a qué sitio. Devuelve solo los que cambian
// de orden (posición 0, 1, 2…), para no guardar de más.
export function cambiosOrdenDia<T>(lista: T[], desde: number, hasta: number, orden: (x: T) => number | null | undefined): [T, number][] {
  return moverEn(lista, desde, hasta).map((x, i): [T, number] => [x, i]).filter(([x, i]) => orden(x) !== i);
}
