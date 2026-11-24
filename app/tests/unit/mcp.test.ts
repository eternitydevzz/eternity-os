import { expect, test } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { crearServidor } from "@/lib/mcp/servidor";

// El servidor MCP arranca, se presenta y anuncia sus herramientas (sin tocar la base)
test("MCP: conecta y lista todas las herramientas", async () => {
  const [a, b] = InMemoryTransport.createLinkedPair();
  await crearServidor({ id: "x", clave: "C", nombre: "Cristian", rol: "Socio", foto_url: null, es_admin: true }).connect(a);
  const cliente = new Client({ name: "prueba", version: "1" });
  await cliente.connect(b);
  expect(cliente.getInstructions()).toContain("Cristian");
  const { tools } = await cliente.listTools();
  expect(tools.map((t) => t.name).sort()).toEqual([
    "actualizar_metricas", "borrar_claves", "borrar_elementos", "borrar_tarea", "cambiar_elemento", "cambiar_persona", "cambiar_tarea",
    "campos_de_elemento", "comentar_tarea", "crear_elemento", "crear_persona", "crear_tarea", "enviar_mensaje", "estado_conexiones",
    "guardar_clave", "leer_metricas", "listar_claves", "listar_elementos", "listar_mensajes", "listar_personas", "listar_tareas",
    "vaciar_seccion", "ver_clave", "ver_elemento", "ver_secreto_conexion", "ver_tarea",
  ]);
  // Lo que borra va marcado para que Claude pida confirmación
  for (const n of ["borrar_tarea", "borrar_elementos", "borrar_claves", "vaciar_seccion"]) expect(tools.find((t) => t.name === n)?.annotations?.destructiveHint).toBe(true);
  expect(tools.find((t) => t.name === "borrar_tarea")?.annotations?.destructiveHint).toBe(true);
  expect(tools.find((t) => t.name === "crear_tarea")?.inputSchema.required).toEqual(["titulo", "departamento"]);
  // Los datos de un elemento se validan con su esquema (sin tocar la base: falla antes)
  const mal = await cliente.callTool({ name: "crear_elemento", arguments: { tipo: "landing", datos: { n: "x" } } });
  expect(mal.isError).toBe(true);
  expect(JSON.stringify(mal.content)).toContain("Datos no válidos para landing");
  // vaciar sin la frase exacta no se ejecuta
  const sin = await cliente.callTool({ name: "vaciar_seccion", arguments: { seccion: "tareas", confirmacion: "si" } });
  expect(sin.isError).toBe(true);
  await cliente.close();
});
