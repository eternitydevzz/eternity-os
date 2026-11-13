import { expect, test, vi } from "vitest";
import { alVolver, guardarCambios, valorCociente } from "@/lib/datos/nucleo";

test("guardarCambios manda solo los campos cambiados", async () => {
  const actualizar = vi.fn().mockResolvedValue({ error: null });
  await guardarCambios(actualizar, "M1", { estado: "curso" });
  expect(actualizar).toHaveBeenCalledWith("M1", { estado: "curso" });
});
test("al volver a la pestaña se vuelven a pedir los datos; al esconderla, no", () => {
  const recargar = vi.fn();
  alVolver("visible", recargar);
  alVolver("hidden", recargar);
  expect(recargar).toHaveBeenCalledTimes(1);
});
test("valor de un cociente = suma ÷ suma", () => {
  expect(valorCociente([{ gasto: 10, leads: 2 }, { gasto: 20, leads: 8 }], "cpl")).toBe(3);
});
test("sin filas en el rango devuelve null", () => expect(valorCociente([], "cpl")).toBeNull());
