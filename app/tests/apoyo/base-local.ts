// ¿La URL es la de un Supabase local (el de GitHub)? La base real es https://….supabase.co
export const esBaseLocal = (url: string | undefined) => /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?(\/|$)/.test(url ?? "");
