"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { entrar } from "./acciones";
import type { ClavePersona } from "@/lib/tipos";

type PerfilLogin = { clave: ClavePersona; nombre: string; rol: string; foto: string | null };
const FONDO: Record<ClavePersona, string> = {
  C: "bg-linear-135 from-primario to-eternity",
  J: "bg-linear-135 from-oro to-aviso",
  T: "bg-linear-135 from-morado to-primario",
};
const CLAVE_ULTIMO = "eternity-os-ultimo";
const CLAVE_CARGA = "eternity-os-carga";

export function Formulario({ perfiles }: { perfiles: PerfilLogin[] }) {
  const router = useRouter();
  const [elegido, setElegido] = useState<ClavePersona>("C");
  const [contrasena, setContrasena] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [carga, setCarga] = useState<"ver" | "saliendo" | "no">("no");

  useEffect(() => {
    try {
      const u = localStorage.getItem(CLAVE_ULTIMO) as ClavePersona | null;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- el último perfil usado solo se sabe en el navegador
      if (u && ["C", "J", "T"].includes(u)) setElegido(u);
      // Pantalla de carga solo la primera vez en cada sesión del navegador (maqueta 1135-1138)
      if (sessionStorage.getItem(CLAVE_CARGA) !== "1") {
        setCarga("ver");
        const a = setTimeout(() => setCarga("saliendo"), 2100);
        const b = setTimeout(() => {
          setCarga("no");
          try { sessionStorage.setItem(CLAVE_CARGA, "1"); } catch {}
        }, 2600);
        return () => { clearTimeout(a); clearTimeout(b); };
      }
    } catch {
      // sin almacenamiento: sin pantalla de carga
    }
  }, []);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setError("");
    const r = await entrar(elegido, contrasena);
    if (!r.ok) {
      setError(r.error);
      setEnviando(false);
      return;
    }
    try { localStorage.setItem(CLAVE_ULTIMO, elegido); } catch {}
    router.replace("/inicio");
    router.refresh();
  }

  return (
    <>
      {carga !== "no" && (
        <div className={`fixed inset-0 z-[100] grid place-items-center bg-fondo transition-opacity duration-500 ${carga === "saliendo" ? "opacity-0" : ""}`}>
          <div className="text-center">
            <Image src="/marca/eternity.png" alt="Eternity" width={84} height={84} className="entrada-logo mx-auto rounded-[22px]" priority />
            <div className="entrada-texto mt-[22px] text-[22px] font-semibold tracking-[-0.02em]" style={{ animationDelay: "0.3s" }}>Eternity OS</div>
            <div className="entrada-texto mt-1 text-[13px] text-texto-3" style={{ animationDelay: "0.5s" }}>Todo el equipo en un solo sitio</div>
            <div className="mx-auto mt-7 h-[3px] w-[180px] overflow-hidden rounded-full bg-panel-2">
              <div className="barra-carga h-full w-1/2 rounded-full bg-primario" />
            </div>
          </div>
        </div>
      )}
      <div className="fixed inset-0 grid place-items-center p-4">
        <form onSubmit={enviar} className="vidrio tarjeta entrada-texto w-[min(440px,100%)] px-[30px] py-9 text-center">
          <Image src="/marca/eternity.png" alt="" width={64} height={64} className="mx-auto rounded-[18px]" priority />
          <h2 className="mt-4 text-2xl font-semibold tracking-[-0.02em]">Bienvenido a Eternity</h2>
          <p className="mt-1 text-texto-3">Elige tu perfil para entrar</p>
          <div className="mb-[18px] mt-[26px] flex justify-center gap-3.5" role="radiogroup" aria-label="Perfil">
            {perfiles.map((p) => {
              const si = p.clave === elegido;
              return (
                <button
                  key={p.clave}
                  type="button"
                  role="radio"
                  aria-checked={si}
                  onClick={() => setElegido(p.clave)}
                  className={`flex min-w-[88px] flex-col items-center gap-2 rounded-[18px] p-2.5 transition-all duration-250 ${si ? "bg-panel-2 opacity-100" : "opacity-55"}`}
                >
                  <span
                    className={`grid h-16 w-16 place-items-center rounded-full text-[22px] font-bold text-white transition-all duration-250 ${p.foto ? "bg-cover bg-center" : FONDO[p.clave]} ${
                      si ? "scale-[1.06] shadow-[0_0_0_3px_var(--fondo),0_0_0_5px_var(--primario)]" : "shadow-[0_0_0_2px_var(--fondo)]"
                    }`}
                    style={p.foto ? { backgroundImage: `url(${JSON.stringify(p.foto)})` } : undefined}
                  >
                    {p.foto ? "" : p.nombre[0]}
                  </span>
                  <b>{p.nombre}</b>
                  <small className="text-xs text-texto-3">{p.rol}</small>
                </button>
              );
            })}
          </div>
          <label className="etiqueta-campo block text-left" htmlFor="clave-login">Contraseña</label>
          <input
            id="clave-login"
            className="campo w-full"
            type="password"
            autoComplete="current-password"
            value={contrasena}
            onChange={(e) => setContrasena(e.target.value)}
            aria-invalid={!!error}
            aria-describedby={error ? "error-login" : undefined}
          />
          {error && <p id="error-login" role="alert" className="mt-2 text-left text-sm text-mal">{error}</p>}
          <button className="btn-primario mt-3 flex w-full justify-center py-[13px]" type="submit" disabled={enviando}>
            {enviando ? "Entrando…" : "Entrar"} <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      </div>
    </>
  );
}
