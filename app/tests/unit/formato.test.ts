import { expect, test } from "vitest";
import { dmId, docTipoDe, isoDe, tipoDe, urlSegura, urlValida, ordenClaves, claveLibre } from "@/lib/formato";

test("dmId ordena las dos claves", () => expect(dmId("J", "C")).toBe("dm:C-J"));
test("isoDe", () => expect(isoDe(new Date(2026, 0, 5))).toBe("2026-01-05"));
test("docTipoDe", () => {
  expect(docTipoDe("https://docs.google.com/document/d/x")).toBe("doc");
  expect(docTipoDe("https://docs.google.com/spreadsheets/d/x")).toBe("sheet");
  expect(docTipoDe("https://docs.google.com/presentation/d/x")).toBe("slide");
  expect(docTipoDe("https://drive.google.com/drive/u/0/folders/x")).toBe("carpeta");
  expect(docTipoDe("https://drive.google.com/file/d/x")).toBe("archivo");
  expect(docTipoDe("https://notion.so/x")).toBe("notion");
  expect(docTipoDe("https://x.com/a.pdf")).toBe("pdf");
});
test("tipoDe", () => {
  expect(tipoDe("https://www.loom.com/share/x")).toBe("loom");
  expect(tipoDe("https://drive.google.com/x")).toBe("drive");
  expect(tipoDe("https://youtu.be/x")).toBe("video");
});
test("urlSegura solo deja https", () => {
  expect(urlSegura("https://loom.com/x")).toBe(true);
  expect(urlSegura("javascript:alert(1)")).toBe(false);
  expect(urlSegura("http://x.com")).toBe(false);
});

test("urlValida: pone https, rechaza lo peligroso y lo que no es un link", () => {
  expect(urlValida(" canva.com/design/x ")).toBe("https://canva.com/design/x");
  expect(urlValida("https://drive.google.com/a")).toBe("https://drive.google.com/a");
  expect(urlValida("javascript:alert(1)")).toBeNull();
  expect(urlValida("http://x.com")).toBeNull();
  expect(urlValida("hola")).toBeNull();
});

test("ordenClaves: C, J, T primero y las nuevas detrás por letra", () =>
  expect(ordenClaves(["O", "T", "A", "C", "J"])).toEqual(["C", "J", "T", "A", "O"]));
test("claveLibre: primera letra libre del nombre, si no cualquiera", () => {
  expect(claveLibre("Jordi", ["C", "J", "T"])).toBe("O");
  expect(claveLibre("Ángela", ["C", "J", "T"])).toBe("A");
  expect(claveLibre("Jo", ["C", "J", "T", "O"])).toBe("A");
  expect(claveLibre("X", [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"])).toBeNull();
});
