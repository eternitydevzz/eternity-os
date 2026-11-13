import { expect, test } from "vitest";
import { filasDeFunnel } from "@/lib/conexiones/dash";
import { diferencia } from "@/components/metricas/metricas";

test("filasDeFunnel pasa los campos a claves de métrica", () =>
  expect(filasDeFunnel("2026-11-12", { llamadas: 30, agendados: 5, ventas: 1, facturacion: 1997, noShow: 2, citasHechas: 3 })).toEqual([ // citasHechas no se usa
    { clave: "llam", fecha: "2026-11-12", valor: 30 }, { clave: "agendas", fecha: "2026-11-12", valor: 5 },
    { clave: "cierres", fecha: "2026-11-12", valor: 1 }, { clave: "fact", fecha: "2026-11-12", valor: 1997 },
    { clave: "noshow", fecha: "2026-11-12", valor: 2 },
  ]));
test("filasDeFunnel salta los campos que no llegan", () =>
  expect(filasDeFunnel("2026-11-12", { llamadas: 4 })).toEqual([{ clave: "llam", fecha: "2026-11-12", valor: 4 }]));
test("diferencia: en una métrica inversa, bajar es bueno", () =>
  expect(diferencia(3, 4, "inv")).toEqual({ pct: -25, bueno: true }));
test("diferencia: en una normal, subir es bueno; en una neutra, ni bueno ni malo", () => {
  expect(diferencia(5, 4, "")).toEqual({ pct: 25, bueno: true });
  expect(diferencia(5, 4, "neutro")).toEqual({ pct: 25, bueno: null });
});
test("diferencia sin dato anterior es null", () => expect(diferencia(3, null, "")).toBeNull());
test("diferencia con el anterior en 0 es null (no se divide por cero)", () => expect(diferencia(3, 0, "")).toBeNull());
