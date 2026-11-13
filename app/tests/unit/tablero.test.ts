import { expect, test } from "vitest";
import { columnas, ordenFoco } from "@/components/tablero";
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
