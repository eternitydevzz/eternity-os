import { expect, test } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { crearServidor } from "@/lib/mcp/servidor";

// El servidor MCP arranca, se presenta y anuncia sus herramientas (sin tocar la base)
test("MCP: conecta y lista las herramientas de tareas", async () => {
  const [a, b] = InMemoryTransport.createLinkedPair();
  await crearServidor({ id: "x", clave: "C", nombre: "Cristian", rol: "Socio", foto_url: null, es_admin: true }).connect(a);
  const cliente = new Client({ name: "prueba", version: "1" });
  await cliente.connect(b);
  expect(cliente.getInstructions()).toContain("Cristian");
  const { tools } = await cliente.listTools();
  expect(tools.map((t) => t.name).sort()).toEqual(["borrar_tarea", "crear_tarea", "listar_tareas"]);
  expect(tools.find((t) => t.name === "borrar_tarea")?.annotations?.destructiveHint).toBe(true);
  expect(tools.find((t) => t.name === "crear_tarea")?.inputSchema.required).toEqual(["titulo", "departamento"]);
  await cliente.close();
});
