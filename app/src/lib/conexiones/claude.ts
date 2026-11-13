import "server-only";
import { pedir, type Conector } from "@/lib/conexiones/tipos";

// Solo se guarda y se prueba (no da métricas)
export const claude: Conector = {
  async probar(clave) {
    const r = await pedir("https://api.anthropic.com/v1/models", { headers: { "x-api-key": clave, "anthropic-version": "2023-06-01" } }, "Claude", "la clave");
    return r.ok ? { ok: true } : r;
  },
};
