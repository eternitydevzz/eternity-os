import { expect, test } from "vitest";
import { acuerdosDe, horaDaily, tocaDaily } from "@/components/dailys/dailys";
import { filtrarSops } from "@/components/sops/sops";
import type { ClavePersona, ConfigDailys, Elemento, Perfil, Sop } from "@/lib/tipos";

const cfg: ConfigDailys = { hora: "09:30", canceladas: ["2026-11-17"], horas: { "2026-11-18": "11:00" }, extras: [] };
test("hay daily de lunes a viernes", () => {
  expect(tocaDaily("2026-11-16", cfg)).toBe(true);   // lunes
  expect(tocaDaily("2026-11-14", cfg)).toBe(false);  // sábado
});
test("un día cancelado no tiene daily", () => expect(tocaDaily("2026-11-17", cfg)).toBe(false));
test("la hora de un día suelto manda sobre la fija", () => {
  expect(horaDaily("2026-11-18", cfg)).toBe("11:00");
  expect(horaDaily("2026-11-19", cfg)).toBe("09:30");
});

const p = (clave: ClavePersona, nombre: string): Perfil => ({ id: clave, clave, nombre, rol: "", foto_url: null, es_admin: false });
const perfiles = { C: p("C", "Cristian"), J: p("J", "José"), T: p("T", "Thiago") };
test("acuerdos: uno por línea; @Nombre al principio lo asigna (sin acentos) y si no, a mí", () =>
  expect(acuerdosDe("@jose Revisar costes\n\n  Mandar el borrador  \n@Thiago   Llamar a Facu", perfiles, "C")).toEqual([
    { t: "Revisar costes", q: "J", tarea: "" },
    { t: "Mandar el borrador", q: "C", tarea: "" },
    { t: "Llamar a Facu", q: "T", tarea: "" },
  ]));

const sop = (n: string, d: Sop["d"], pasos: string[]) => ({ id: n, datos: { n, d, pasos } }) as unknown as Elemento<Sop>;
test("SOPs: filtra por departamento y busca sin acentos en título y pasos", () => {
  const xs = [sop("Alta de un alumno", "fu", ["Pago en Stripe"]), sop("GHL para callers", "ve", ["Llamar desde el marcador"])];
  expect(filtrarSops(xs, "todos", "stripe").map((s) => s.id)).toEqual(["Alta de un alumno"]);
  expect(filtrarSops(xs, "ve", "")).toHaveLength(1);
  expect(filtrarSops(xs, "fu", "marcadór")).toEqual([]);
});
