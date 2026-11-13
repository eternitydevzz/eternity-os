import "server-only";
import { pedir, type Conector } from "@/lib/conexiones/tipos";

// Solo se guarda y se prueba (no da métricas)
export const gpt: Conector = {
  async probar(clave) {
    const r = await pedir("https://api.openai.com/v1/models", { headers: { Authorization: `Bearer ${clave}` } }, "ChatGPT", "la clave");
    return r.ok ? { ok: true } : r;
  },
};
