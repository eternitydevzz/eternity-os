// Freno (29 nov 2026): los tests de integración crean y BORRAN datos (perfiles C, J y T incluidos).
// En el Mac, .env.local apunta a la base REAL: aquí se niegan a arrancar si la base no es un Supabase local.
import { esBaseLocal } from "./base-local";

if (!esBaseLocal(process.env.NEXT_PUBLIC_SUPABASE_URL)) {
  throw new Error("Tests de integración parados: la base no es un Supabase local (solo corren en GitHub). En el Mac usa: npx vitest run tests/unit");
}
