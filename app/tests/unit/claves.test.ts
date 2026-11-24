import { expect, test } from "vitest";
import { conMovido, haceCuanto, puedeVer, quienVeAlGuardar } from "@/components/recursos/reglas";

test("puedeVer", () => {
  expect(puedeVer("C", ["C", "J"])).toBe(true);
  expect(puedeVer("T", ["C", "J"])).toBe(false);
});

test("quien guarda siempre queda en «Quién la ve», sin repetir y solo C, J o T", () => {
  const TODAS = ["C", "J", "T", "O"];
  expect(quienVeAlGuardar(["J"], "C", TODAS)).toEqual(["C", "J"]);
  expect(quienVeAlGuardar(["C", "C", "T"], "C", TODAS)).toEqual(["C", "T"]);
  expect(quienVeAlGuardar(["X", "T", "O"], "J", TODAS)).toEqual(["J", "T", "O"]);
});

test("haceCuanto dice la fecha como en la maqueta", () => {
  const ahora = new Date("2026-11-13T12:00:00Z");
  expect(haceCuanto("2026-11-13T08:00:00Z", ahora)).toBe("hoy");
  expect(haceCuanto("2026-11-12T08:00:00Z", ahora)).toBe("ayer");
  expect(haceCuanto("2026-11-10T12:00:00Z", ahora)).toBe("hace 3 días");
  expect(haceCuanto("2026-10-30T12:00:00Z", ahora)).toBe("hace 2 semanas");
  expect(haceCuanto("2026-10-10T12:00:00Z", ahora)).toBe("hace 1 mes");
  expect(haceCuanto("2026-05-10T12:00:00Z", ahora)).toBe("hace 6 meses");
});

test("mover a una carpeta lo saca de la otra; mover a «Sin carpeta» lo saca de todas", () => {
  const lista = [{ id: "R1", datos: { dentro: ["a", "b"] } }, { id: "R2", datos: { dentro: [] as string[] } }];
  expect(conMovido(lista, "a", "R2").map((c) => c.datos.dentro)).toEqual([["b"], ["a"]]);
  expect(conMovido(lista, "a", "").map((c) => c.datos.dentro)).toEqual([["b"], []]);
  expect(lista[0].datos.dentro).toEqual(["a", "b"]); // no cambia la lista de entrada
});
