import { expect, test } from "vitest";
import { enRango, fasesDe } from "@/components/lanzamientos/fases";

test("las 4 fases de un lanzamiento del 24 al 27 nov", () =>
  expect(fasesDe("2026-11-24", "2026-11-27")).toEqual([
    ["Preparación", null, "2026-11-16"],
    ["Calentamiento", "2026-11-17", "2026-11-23"],
    ["En directo", "2026-11-24", "2026-11-27"],
    ["Cierre", "2026-11-28", "2026-11-30"],
  ]));

test("las fases cruzan meses y años", () =>
  expect(fasesDe("2027-01-02", "2027-12-31")[0][2]).toBe("2026-12-25"));

test("enRango incluye los dos extremos y sin día no entra", () => {
  const [prep, , directo] = fasesDe("2026-11-24", "2026-11-27");
  expect(enRango(prep, "2020-01-01")).toBe(true);
  expect(enRango(prep, "2026-11-17")).toBe(false);
  expect(enRango(directo, "2026-11-24")).toBe(true);
  expect(enRango(directo, "2026-11-27")).toBe(true);
  expect(enRango(directo, "2026-11-28")).toBe(false);
  expect(enRango(directo, null)).toBe(false);
});
