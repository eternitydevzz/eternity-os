"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Camera, Eye } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { toast } from "@/components/toasts";
import { Cabecera } from "@/components/ui";
import { usePerfiles } from "@/lib/datos/perfiles";
import { useTareas } from "@/lib/datos/tareas";
import { navegador } from "@/lib/supabase/navegador";
import { cambiarContrasena } from "@/app/(panel)/perfil/acciones";

const pequeno = "btn-secundario min-h-[34px] px-3 py-[7px] text-[12.5px]";
const fila = "flex flex-wrap items-center gap-3.5 border-t border-borde px-5 py-3.5 sm:px-7 sm:py-[15px]";
const etiqueta = "w-full shrink-0 text-[13px] text-texto-3 sm:w-[120px]";

// Recorta al centro y reduce a 256 px (maqueta 2709-2716)
async function recortar(f: File): Promise<Blob> {
  const url = URL.createObjectURL(f);
  try {
    const img = new Image();
    await new Promise((ok, mal) => { img.onload = ok; img.onerror = mal; img.src = url; });
    const c = document.createElement("canvas"), l = Math.min(img.width, img.height);
    c.width = c.height = 256;
    c.getContext("2d")!.drawImage(img, (img.width - l) / 2, (img.height - l) / 2, l, l, 0, 0, 256, 256);
    return await new Promise<Blob>((ok, mal) => c.toBlob((b) => (b ? ok(b) : mal(new Error("sin imagen"))), "image/jpeg", 0.86));
  } finally {
    URL.revokeObjectURL(url);
  }
}

// Mi perfil (maqueta 2697-2752): nombre y foto desde el navegador (tabla perfiles y cajón archivos); contraseña en el servidor
export default function Pagina() {
  const { perfiles, yo } = usePerfiles();
  const { tareas } = useTareas();
  const router = useRouter();
  const archivo = useRef<HTMLInputElement>(null);
  const [abre, setAbre] = useState<"nombre" | "clave" | null>(null);
  const [nombre, setNombre] = useState(yo.nombre);
  const [errNombre, setErrNombre] = useState("");
  const [errClave, setErrClave] = useState("");
  const [ver, setVer] = useState<Record<string, boolean>>({});

  const mias = tareas.filter((t) => t.responsables.includes(yo.clave));
  const abiertas = mias.filter((t) => t.estado !== "hecho").length;
  const deps = new Set(mias.map((t) => t.departamento)).size;

  const guardarPerfil = async (cambios: { nombre?: string; foto_url?: string | null }) => {
    const { error } = await navegador().from("perfiles").update(cambios).eq("id", yo.id);
    if (error) throw new Error("No se pudo guardar. Inténtalo de nuevo.");
    router.refresh(); // el layout vuelve a leer los perfiles
  };

  const guardarNombre = async () => {
    const n = nombre.trim().replace(/\s+/g, " ");
    if (n.length < 2) return setErrNombre("Escribe al menos 2 letras");
    if (Object.values(perfiles).some((p) => p.clave !== yo.clave && p.nombre.toLowerCase() === n.toLowerCase())) return setErrNombre("Ese nombre ya lo usa otra persona del equipo");
    if (n === yo.nombre) return setAbre(null);
    try {
      await guardarPerfil({ nombre: n });
      setAbre(null);
      toast("Nombre actualizado");
    } catch (e) { setErrNombre((e as Error).message); }
  };

  const subirFoto = async (f?: File) => {
    if (!f) return;
    if (!f.type.startsWith("image/")) return toast("Elige una imagen (JPG o PNG)", { tipo: "error" });
    try {
      const ruta = `fotos/${yo.id}/foto.jpg`;
      const cajon = navegador().storage.from("archivos");
      const { error } = await cajon.upload(ruta, await recortar(f), { upsert: true, contentType: "image/jpeg" });
      if (error) throw error;
      // shortcut: el cajón es privado, así que se guarda un enlace firmado de 10 años; si se cambia de proyecto de Supabase, hay que volver a subir la foto
      const { data, error: e2 } = await cajon.createSignedUrl(ruta, 10 * 365 * 24 * 3600);
      if (e2 || !data) throw e2;
      await guardarPerfil({ foto_url: data.signedUrl });
      toast("Foto actualizada");
    } catch (e) {
      console.error("[perfil] foto:", e);
      toast("No se pudo subir la foto", { tipo: "error" });
    } finally {
      if (archivo.current) archivo.current.value = "";
    }
  };
  const quitarFoto = async () => {
    try {
      await guardarPerfil({ foto_url: null });
      await navegador().storage.from("archivos").remove([`fotos/${yo.id}/foto.jpg`]);
      toast("Foto quitada");
    } catch (e) { toast((e as Error).message, { tipo: "error" }); }
  };

  const guardarClave = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const [a, n, r] = ["a", "n", "r"].map((x) => String(f.get(x) ?? ""));
    if (!a) return setErrClave("Escribe tu contraseña actual");
    if (n.length < 8) return setErrClave("La nueva tiene que tener al menos 8 caracteres");
    if (n === a) return setErrClave("La nueva tiene que ser distinta de la actual");
    if (n !== r) return setErrClave("Las dos contraseñas nuevas no coinciden");
    const res = await cambiarContrasena(a, n);
    if (!res.ok) return setErrClave(res.error);
    setAbre(null);
    toast("Contraseña actualizada");
  };

  const campoClave = (id: string, etq: string, auto: string) => (
    <div className="relative">
      <input className="campo pr-[46px]" name={id} type={ver[id] ? "text" : "password"} autoComplete={auto} placeholder={etq} aria-label={etq} />
      <button type="button" className="absolute right-1 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-[14px] hover:bg-panel-2"
        aria-label={`Ver u ocultar: ${etq.toLowerCase()}`} onClick={() => setVer({ ...ver, [id]: !ver[id] })}><Eye className="h-4 w-4" aria-hidden="true" /></button>
    </div>
  );
  const botones = (guardar: React.ReactNode) => (
    <div className="mt-1 flex gap-2"><button type="button" className={pequeno} onClick={() => setAbre(null)}>Cancelar</button>{guardar}</div>
  );

  return (
    <>
      <Cabecera titulo="Mi perfil" subtitulo="Tu foto, tu nombre y tu contraseña" />
      <div className="tarjeta vidrio mx-auto max-w-[720px] overflow-hidden">
        <div className="flex flex-wrap items-center gap-[22px] p-5 sm:p-7">
          <label className="relative cursor-pointer rounded-full" title="Cambiar foto">
            <Avatar clave={yo.clave} tamano={88} />
            <span className="absolute -bottom-0.5 -right-0.5 grid h-8 w-8 place-items-center rounded-full bg-primario text-white shadow-[0_0_0_3px_var(--fondo)]"><Camera className="h-[15px] w-[15px]" aria-hidden="true" /></span>
            <input ref={archivo} type="file" accept="image/*" className="sr-only" aria-label="Subir foto de perfil" onChange={(e) => void subirFoto(e.target.files?.[0])} />
          </label>
          <div className="min-w-0 flex-1">
            <h2 className="text-2xl font-semibold tracking-[-0.02em] [overflow-wrap:anywhere]">{yo.nombre}</h2>
            <div className="mt-0.5 text-sm text-texto-2">{yo.rol}</div>
            <div className="mt-3.5 flex flex-wrap gap-[26px]">
              {([[abiertas, "tareas abiertas"], [mias.length - abiertas, "hechas"], [deps, deps === 1 ? "departamento" : "departamentos"]] as const).map(([v, l]) => (
                <div key={l}><b className="block text-[19px] font-semibold tabular-nums">{v}</b><span className="text-xs text-texto-3">{l}</span></div>
              ))}
            </div>
          </div>
        </div>

        <div className={`${fila} ${abre === "nombre" ? "items-start" : ""}`}>
          <span className={`${etiqueta} ${abre === "nombre" ? "sm:pt-[11px]" : ""}`}>Nombre</span>
          {abre === "nombre" ? (
            <div className="min-w-0 flex-1"><div className="grid max-w-[360px] gap-2.5">
              <input className="campo" value={nombre} maxLength={24} autoComplete="off" aria-label="Nombre" autoFocus
                onChange={(e) => { setNombre(e.target.value); setErrNombre(""); }}
                onKeyDown={(e) => { if (e.key === "Enter") void guardarNombre(); if (e.key === "Escape") setAbre(null); }} />
              <div className="min-h-[18px] text-[12.5px] text-mal" role="alert">{errNombre}</div>
              {botones(<button className="btn-primario min-h-[34px] px-3 py-[7px] text-[12.5px]" onClick={() => void guardarNombre()}>Guardar</button>)}
            </div></div>
          ) : (
            <><span className="min-w-0 flex-1 text-[14.5px]">{yo.nombre}</span><button className={pequeno} onClick={() => { setNombre(yo.nombre); setErrNombre(""); setAbre("nombre"); }}>Cambiar</button></>
          )}
        </div>

        <div className={fila}>
          <span className={etiqueta}>Foto</span>
          <span className={`min-w-0 flex-1 text-[14.5px] ${yo.foto_url ? "" : "text-texto-3"}`}>{yo.foto_url ? "Foto subida" : "Sin foto · se ve tu inicial"}</span>
          {yo.foto_url && <button className={pequeno} onClick={() => void quitarFoto()}>Quitar</button>}
          <button className={pequeno} onClick={() => archivo.current?.click()}>{yo.foto_url ? "Cambiar" : "Subir"}</button>
        </div>

        <div className={`${fila} ${abre === "clave" ? "items-start" : ""}`}>
          <span className={`${etiqueta} ${abre === "clave" ? "sm:pt-[11px]" : ""}`}>Contraseña</span>
          {abre === "clave" ? (
            <form className="min-w-0 flex-1" onSubmit={(e) => void guardarClave(e)} onInput={() => setErrClave("")} onKeyDown={(e) => { if (e.key === "Escape") setAbre(null); }}>
              <div className="grid max-w-[360px] gap-2.5">
                {campoClave("a", "Contraseña actual", "current-password")}
                {campoClave("n", "Contraseña nueva (mínimo 8)", "new-password")}
                {campoClave("r", "Repite la contraseña nueva", "new-password")}
                <div className="min-h-[18px] text-[12.5px] text-mal" role="alert">{errClave}</div>
                {botones(<button className="btn-primario min-h-[34px] px-3 py-[7px] text-[12.5px]" type="submit">Guardar</button>)}
              </div>
            </form>
          ) : (
            <><span className="min-w-0 flex-1 font-mono text-[14.5px] text-texto-2">••••••••</span><button className={pequeno} onClick={() => { setErrClave(""); setAbre("clave"); }}>Cambiar</button></>
          )}
        </div>
      </div>
    </>
  );
}
