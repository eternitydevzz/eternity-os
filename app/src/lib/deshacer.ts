// Pila de «Deshacer» de la app (Ctrl+Z / ⌘Z): las últimas 10 acciones que se pueden deshacer, la más nueva arriba.
type Paso = { id: number; texto: string; deshacer: () => void };
const MAX = 10;
let pila: Paso[] = [];
let siguiente = 1;

export function apuntar(texto: string, deshacer: () => void): number {
  const id = siguiente++;
  pila = [...pila, { id, texto, deshacer }].slice(-MAX);
  return id;
}

// Cuando se deshace con el botón del aviso, el paso sale de la pila para que Ctrl+Z no lo repita
export function quitarDeLaPila(id: number) {
  pila = pila.filter((p) => p.id !== id);
}

// Deshace el último paso; devuelve su texto (o null si no hay nada)
export function deshacerUltimo(): string | null {
  const p = pila.at(-1);
  if (!p) return null;
  pila = pila.slice(0, -1);
  p.deshacer();
  return p.texto;
}

export const tamanoPila = () => pila.length;
