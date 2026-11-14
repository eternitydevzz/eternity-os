import { expect, test } from "vitest";
import { colocar, columnas, ordenFoco } from "@/components/tablero";
import type { Estado, Tarea } from "@/lib/tipos";

const t = (id: string, estado: Estado, prioridad: 1 | 2 | 3, bloqueo = "") => ({ id, estado, prioridad, bloqueo }) as Tarea;

test("reparte por estado", () => {
  const c = columnas([t("M1", "pendiente", 1), t("M2", "curso", 2), t("M3", "hecho", 3)]);
  expect(c.pendiente.map((x) => x.id)).toEqual(["M1"]);
  expect(c.curso.map((x) => x.id)).toEqual(["M2"]);
  expect(c.hecho.map((x) => x.id)).toEqual(["M3"]);
});
test("orden de foco: sin bloqueo antes, en curso antes, prioridad alta antes", () => {
  const xs = [t("A", "pendiente", 1, "frenada"), t("B", "pendiente", 2), t("C", "curso", 3)].sort(ordenFoco);
  expect(xs.map((x) => x.id)).toEqual(["C", "B", "A"]);
});

test("el orden a mano manda; las tareas sin orden van al final, ordenadas como siempre", () => {
  const xs = [
    { ...t("A", "pendiente", 1), orden: null },
    { ...t("B", "pendiente", 3), orden: 2 },
    { ...t("C", "pendiente", 2), orden: 1 },
  ] as Tarea[];
  expect(columnas(xs).pendiente.map((x) => x.id)).toEqual(["C", "B", "A"]);
});
test("colocar una tarjeta da orden 1..n a toda la columna con la tarjeta en su sitio", () => {
  const col = [t("A", "pendiente", 1), t("B", "pendiente", 1), t("C", "pendiente", 1)];
  expect(colocar(col, t("C", "pendiente", 1), 0)).toEqual([{ id: "C", orden: 1 }, { id: "A", orden: 2 }, { id: "B", orden: 3 }]);
  // viene de otra columna: entra en la posición indicada
  expect(colocar(col, t("X", "curso", 2), 1)).toEqual([{ id: "A", orden: 1 }, { id: "X", orden: 2 }, { id: "B", orden: 3 }, { id: "C", orden: 4 }]);
});
