import { expect, test } from "vitest";
import { buscar } from "@/components/cabecera/busqueda";

test("busca sin acentos ni mayúsculas", () =>
  expect(buscar("estrategia", { tareas: [{ id: "M10", titulo: "Estrategia del lanzamiento" }] })[0].id).toBe("M10"));
test("busca por código de tarea", () => expect(buscar("m10", { tareas: [{ id: "M10", titulo: "x" }] })).toHaveLength(1));
test("texto vacío no devuelve nada", () => expect(buscar("", { tareas: [{ id: "M1", titulo: "x" }] })).toEqual([]));
test("todas las palabras tienen que estar y como mucho 6 por grupo", () => {
  const tareas = Array.from({ length: 9 }, (_, i) => ({ id: `M${i + 1}`, titulo: `Guion del reel ${i}` }));
  expect(buscar("reel guion", { tareas })).toHaveLength(6);
  expect(buscar("reel landing", { tareas })).toEqual([]);
  expect(buscar("guión", { tareas: [{ id: "M1", titulo: "Guion" }] })).toHaveLength(1);
});
