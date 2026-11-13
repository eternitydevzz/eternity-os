import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

// Cliente con la sesión del usuario (cookies), en el servidor: las reglas por fila se aplican igual.
// Se usa para saber quién es el usuario, iniciar y cerrar sesión.
export async function servidor() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(lista) {
          try {
            lista.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // Desde un Server Component no se pueden escribir cookies;
            // el proxy ya refresca la sesión en cada petición.
          }
        },
      },
    }
  );
}
