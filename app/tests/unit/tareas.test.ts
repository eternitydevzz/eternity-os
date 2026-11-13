import { expect, test } from "vitest";
import { mencionados, siguienteId } from "@/components/tareas/menciones";
import type { ClavePersona, Perfil } from "@/lib/tipos";

const p = (clave: ClavePersona, nombre: string) => ({ id: clave, clave, nombre, rol: "", foto_url: null, es_admin: false }) as Perfil;
const perfiles = { C: p("C", "Cristian"), J: p("J", "José"), T: p("T", "Thiago") };

test("mencionados saca las personas con @", () =>
  expect(mencionados("@José mira esto, y @Thiago también", perfiles)).toEqual(["J", "T"]));
test("no menciona a quien no existe", () => expect(mencionados("@Pedro hola", perfiles)).toEqual([]));
test("la mención no distingue acentos ni mayúsculas", () => expect(mencionados("@jose revisa", perfiles)).toEqual(["J"]));
test("siguienteId sigue la numeración del departamento", () => {
  expect(siguienteId("mk", ["M1", "M18", "V9"])).toBe("M19");
  expect(siguienteId("fu", [])).toBe("F1");
});
