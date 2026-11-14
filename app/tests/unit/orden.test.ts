import { expect, test } from "vitest";
import { moverEn } from "@/lib/orden";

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
