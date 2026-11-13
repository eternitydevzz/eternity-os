import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

// Cliente del navegador: clave pública + sesión del usuario (cookies). Las reglas por fila deciden qué ve.
// Uno solo para toda la pestaña (una sola conexión en vivo).
let cliente: SupabaseClient | null = null;
export function navegador() {
  cliente ??= createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);
  return cliente;
}
