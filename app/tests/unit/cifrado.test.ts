import { beforeAll, expect, test } from "vitest";
import { randomBytes } from "node:crypto";
import { cifrar, descifrar } from "@/lib/cifrado";

beforeAll(() => { process.env.CLAVE_CIFRADO = randomBytes(32).toString("base64"); });
test("ida y vuelta", () => {
  const c = cifrar("Gh!-real-4821");
  expect(c.startsWith("v1:")).toBe(true);
  expect(c).not.toContain("Gh!-real-4821");
  expect(descifrar(c, "la contraseña")).toBe("Gh!-real-4821");
});
test("con otra clave maestra da error claro", () => {
  const c = cifrar("x");
  process.env.CLAVE_CIFRADO = randomBytes(32).toString("base64");
  expect(() => descifrar(c, "la contraseña")).toThrow("Hay que volver a pegar la contraseña");
});
