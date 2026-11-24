import { expect, test } from "vitest";
import { canalesDe, trozos } from "@/components/chat/chat";

test("canalesDe: los 6 canales y mis 2 directos", () =>
  expect(canalesDe("C", ["C", "J", "T"])).toEqual(["general", "mk", "ve", "de", "fu", "lanz", "dm:C-J", "dm:C-T"]));
test("canalesDe: los directos de José llevan las claves en orden", () =>
  expect(canalesDe("J", ["C", "J", "T"]).slice(6)).toEqual(["dm:C-J", "dm:J-T"]));
test("canalesDe: con una persona nueva (O) hay un directo más", () =>
  expect(canalesDe("C", ["C", "J", "T", "O"]).slice(6)).toEqual(["dm:C-J", "dm:C-T", "dm:C-O"]));
test("trozos parte menciones y códigos de tarea, y no interpreta HTML", () =>
  expect(trozos("<b>hola</b> @José mira M10")).toEqual([
    { tipo: "texto", v: "<b>hola</b> " }, { tipo: "mencion", v: "José" },
    { tipo: "texto", v: " mira " }, { tipo: "tarea", v: "M10" },
  ]));
test("trozos: una etiqueta peligrosa queda como texto", () =>
  expect(trozos("<img src=x onerror=alert(1)>")).toEqual([{ tipo: "texto", v: "<img src=x onerror=alert(1)>" }]));
test("trozos: un código pegado a letras no es tarea", () =>
  expect(trozos("XM10 y M10b")).toEqual([{ tipo: "texto", v: "XM10 y M10b" }]));
