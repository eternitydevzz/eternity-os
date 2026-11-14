import { describe, expect, it } from "vitest";
import { cumpleFiltro } from "@/lib/datos/almacen";

describe("cumpleFiltro", () => {
  it("sin filtro vale cualquier fila", () => expect(cumpleFiltro("tareas|", { id: "M1" })).toBe(true));
  it("con filtro solo la fila que coincide", () => {
    expect(cumpleFiltro("elementos|tipo=pieza", { tipo: "pieza" })).toBe(true);
    expect(cumpleFiltro("elementos|tipo=pieza", { tipo: "lanzamiento" })).toBe(false);
  });
});
