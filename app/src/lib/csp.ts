// Política de seguridad del navegador (guía «Content Security Policy» de Next 16, con nonces).
// Arreglo 36: los scripts solo se ejecutan si llevan el nonce de esa petición (ya no 'unsafe-inline');
// Next pone el nonce solo en sus scripts porque todas las páginas se generan en cada petición.
// Los estilos mantienen 'unsafe-inline': el nonce no cubre los atributos style="…" que usa la app.
// El navegador habla con Supabase para leer y escribir datos, subir archivos y los cambios en vivo (WebSocket).
export function politicaCsp(nonce: string, desarrollo = process.env.NODE_ENV === "development") {
  const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin : "";
  const supabaseWs = supabase.replace(/^http/, "ws");
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${desarrollo ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' blob: data:${supabase ? ` ${supabase}` : ""}`,
    `media-src 'self' blob:${supabase ? ` ${supabase}` : ""}`,
    "font-src 'self'",
    `connect-src 'self'${supabase ? ` ${supabase} ${supabaseWs}` : ""}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(desarrollo ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");
}
