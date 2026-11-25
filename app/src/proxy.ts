import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { politicaCsp } from "@/lib/csp";

// Refresca la sesión de Supabase en cada petición y manda al login a quien no ha iniciado sesión.
// Los permisos reales se comprueban en el servidor (src/lib/sesion.ts) y en la base (reglas por fila), no aquí.
export async function proxy(request: NextRequest) {
  // La tarea diaria (Vercel Cron) llama sin sesión; la ruta comprueba CRON_SECRET
  if (request.nextUrl.pathname.startsWith("/api/cron/")) return NextResponse.next();
  // El MCP llama sin sesión; la ruta comprueba la clave del MCP (Authorization: Bearer eos_…)
  if (request.nextUrl.pathname === "/api/mcp") return NextResponse.next();
  // Un nonce nuevo en cada petición; Next lo lee de la cabecera CSP de la petición
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const csp = politicaCsp(nonce);
  const cabeceras = () => {
    const h = new Headers(request.headers);
    h.set("x-nonce", nonce);
    h.set("Content-Security-Policy", csp);
    return h;
  };
  let response = NextResponse.next({ request: { headers: cabeceras() } });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(lista) {
          lista.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request: { headers: cabeceras() } });
          lista.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    }
  );

  // getClaims verifica la sesión aquí mismo y la renueva si está a punto de caducar
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims?.sub;

  const ruta = request.nextUrl.pathname;
  // /auth/confirmar es la puerta del enlace mágico: se entra sin sesión y es la que la crea
  if (!user && !ruta.startsWith("/login") && ruta !== "/auth/confirmar") {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|marca/).*)"],
};
