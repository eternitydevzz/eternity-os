import { expect, test } from "vitest";
import { ordenarDocs } from "@/components/documentos/orden";
import { racha } from "@/components/departamento/mision";
import { pendientes } from "@/components/avisos-entrada";

// Autocomprobación de la maqueta (línea 2947)
test("los favoritos van primero y luego por nombre", () => {
  const xs = [{ n: "b" }, { n: "A" }, { n: "z", fav: true }];
  expect(ordenarDocs(xs, "az").map((x) => x.n).join("")).toBe("zAb");
});
test("de la Z a la A, con los favoritos aún primero", () => {
  const xs = [{ n: "b" }, { n: "A" }, { n: "c", fav: true }];
  expect(ordenarDocs(xs, "za").map((x) => x.n).join("")).toBe("cbA");
});
test("más recientes primero y no cambia la lista de entrada", () => {
  const xs = [{ n: "a", act: "2026-11-01" }, { n: "b", act: "2026-11-12" }];
  expect(ordenarDocs(xs, "rec").map((x) => x.n)).toEqual(["b", "a"]);
  expect(xs[0].n).toBe("a");
});
test("racha: días seguidos con alguna tarea hecha, contando desde hoy o desde ayer", () => {
  expect(racha(["2026-11-13T10:00:00Z", "2026-11-12T09:00:00Z", "2026-11-10T09:00:00Z"], "2026-11-13")).toBe(2);
  expect(racha(["2026-11-12T09:00:00Z", "2026-11-11T09:00:00Z"], "2026-11-13")).toBe(2);
  expect(racha(["2026-11-10T09:00:00Z"], "2026-11-13")).toBe(0);
  expect(racha([], "2026-11-13")).toBe(0);
});

const aviso = (k: "semanal" | "entrada", v = 1) => ({ k, on: true, titulo: "T", txt: "Hola", v });
test("avisos: el semanal no vuelve en 7 días salvo versión nueva; el de entrada, una vez por sesión", () => {
  const ahora = Date.parse("2026-11-13T10:00:00Z");
  const xs = [aviso("semanal"), aviso("entrada")];
  expect(pendientes(xs, undefined, false, ahora).map((a) => a.k)).toEqual(["semanal", "entrada"]);
  expect(pendientes(xs, { t: ahora - 864e5, v: 1 }, true, ahora)).toEqual([]);
  expect(pendientes([aviso("semanal", 2)], { t: ahora - 864e5, v: 1 }, false, ahora)).toHaveLength(1);
  expect(pendientes(xs, { t: ahora - 8 * 864e5, v: 1 }, true, ahora)).toHaveLength(1);
  expect(pendientes([{ ...aviso("entrada"), on: false }], undefined, false, ahora)).toEqual([]);
});
