import { expect, test, vi } from "vitest";
import { apuntar, deshacerUltimo, quitarDeLaPila, tamanoPila } from "@/lib/deshacer";

test("Ctrl+Z deshace lo último primero y guarda como mucho 10 pasos", () => {
  const hechos: number[] = [];
  for (let i = 1; i <= 12; i++) apuntar(`paso ${i}`, () => hechos.push(i));
  expect(tamanoPila()).toBe(10);
  expect(deshacerUltimo()).toBe("paso 12");
  expect(deshacerUltimo()).toBe("paso 11");
  expect(hechos).toEqual([12, 11]);
});
test("si ya se deshizo con el botón, Ctrl+Z no lo repite", () => {
  while (deshacerUltimo()) { /* vaciar */ }
  const f = vi.fn();
  const id = apuntar("borrar M1", f);
  quitarDeLaPila(id);
  expect(deshacerUltimo()).toBeNull();
  expect(f).not.toHaveBeenCalled();
});
