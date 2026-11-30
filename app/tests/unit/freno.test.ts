import { expect, test } from "vitest";
import { esBaseLocal } from "../apoyo/base-local";

test("freno de integración: solo una base local", () => {
  expect(esBaseLocal("http://127.0.0.1:54321")).toBe(true);
  expect(esBaseLocal("http://localhost:54321")).toBe(true);
  expect(esBaseLocal("https://abcd.supabase.co")).toBe(false);
  expect(esBaseLocal("http://127.0.0.1.evil.com")).toBe(false);
  expect(esBaseLocal(undefined)).toBe(false);
});
