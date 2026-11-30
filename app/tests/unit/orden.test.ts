import { expect, test } from "vitest";
import { cambiosOrdenDia, moverEn, ordenDia } from "@/lib/orden";

test("mover hacia la derecha y hacia la izquierda", () => {
  expect(moverEn(["a", "b", "c", "d"], 0, 2)).toEqual(["b", "c", "a", "d"]);
  expect(moverEn(["a", "b", "c", "d"], 3, 1)).toEqual(["a", "d", "b", "c"]);
});
test("no toca la lista original y se queda igual si el destino no vale", () => {
  const xs = ["a", "b"];
  expect(moverEn(xs, 0, 0)).toEqual(["a", "b"]);
  expect(moverEn(xs, 0, 5)).toEqual(["a", "b"]);
  expect(xs).toEqual(["a", "b"]);
});

type M = { t: string; o?: number | null };
const o = (x: M) => x.o;
test("ordenDia: sin orden puesto se queda el natural (por hora)", () => {
  expect(ordenDia<M>([{ t: "05" }, { t: "08" }, { t: "12" }], o).map((x) => x.t)).toEqual(["05", "08", "12"]);
});
test("ordenDia: manda el orden a mano aunque la hora diga otra cosa", () => {
  expect(ordenDia<M>([{ t: "05", o: 1 }, { t: "08", o: 2 }, { t: "12", o: 0 }], o).map((x) => x.t)).toEqual(["12", "05", "08"]);
});
test("cambiosOrdenDia: subir el 3.º al 1.º guarda las tres posiciones nuevas", () => {
  const dia: M[] = [{ t: "a" }, { t: "b" }, { t: "c" }];
  expect(cambiosOrdenDia(dia, 2, 0, o).map(([x, i]) => `${x.t}${i}`)).toEqual(["c0", "a1", "b2"]);
});
test("cambiosOrdenDia: solo devuelve los que cambian", () => {
  const dia: M[] = [{ t: "a", o: 0 }, { t: "b", o: 1 }, { t: "c", o: 2 }, { t: "d", o: 3 }];
  expect(cambiosOrdenDia(dia, 2, 1, o).map(([x, i]) => `${x.t}${i}`)).toEqual(["c1", "b2"]);
});
