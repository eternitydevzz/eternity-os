"use client";
// Tema claro u oscuro (manual de marca 8.3): cambia la clase al momento y guarda la cookie eternity_tema un año.
// El layout raíz la lee en el servidor, así que al recargar sale el mismo tema sin parpadeo.
import { Moon, Sun } from "lucide-react";

function cambiarTemaAlInstante() {
  const html = document.documentElement;
  const oscuro = !html.classList.contains("dark");
  html.classList.toggle("dark", oscuro);
  document.cookie = `eternity_tema=${oscuro ? "oscuro" : "claro"}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax${location.protocol === "https:" ? "; secure" : ""}`;
}

// Como en la maqueta: sol en oscuro, luna en claro
export function Tema() {
  return (
    <button onClick={cambiarTemaAlInstante} className="vidrio relative z-10 grid h-[42px] w-[42px] shrink-0 place-items-center rounded-[14px] border border-borde hover:bg-panel-2" aria-label="Cambiar tema claro u oscuro">
      <Sun className="hidden h-[18px] w-[18px] dark:block" />
      <Moon className="h-[18px] w-[18px] dark:hidden" />
    </button>
  );
}
