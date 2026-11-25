import { NextResponse, type NextRequest } from "next/server";
import { servidor } from "@/lib/supabase/servidor";

// Enlace mágico (lo crea Cristian en Administración › Personas › Acceso): convierte el token en sesión y entra.
// Si ya se usó o caducó, vuelve al login con un aviso.
export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token_hash");
  const destino = request.nextUrl.clone();
  destino.search = "";
  if (token) {
    const { error } = await (await servidor()).auth.verifyOtp({ type: "magiclink", token_hash: token });
    if (!error) {
      destino.pathname = "/inicio";
      return NextResponse.redirect(destino);
    }
  }
  destino.pathname = "/login";
  destino.searchParams.set("enlace", "caducado");
  return NextResponse.redirect(destino);
}
