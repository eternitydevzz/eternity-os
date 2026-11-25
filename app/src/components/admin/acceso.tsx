"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Copy, Link2 } from "lucide-react";
import { accesoDe, cambiarContrasena, cambiarEmail, cambiarRol, crearEnlaceMagico } from "@/app/(panel)/admin/acceso";
import { Modal } from "@/components/modal";
import { toast } from "@/components/toasts";
import type { Perfil } from "@/lib/tipos";

// Ficha «Acceso» de una persona (Cristian, 25 nov; como la del dashboard de ventas). Solo la abre Cristian.
export function FichaAcceso({ p, onCerrar }: { p: Perfil; onCerrar: () => void }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [enlace, setEnlace] = useState("");
  const [rol, setRol] = useState(p.rol);
  const [esAdmin, setEsAdmin] = useState(p.es_admin);
  const [ocupado, setOcupado] = useState("");
  useEffect(() => {
    void accesoDe(p.clave).then((r) => (r.ok ? setEmail(r.dato.email) : toast(r.error, { tipo: "error" })));
  }, [p.clave]);

  const hacer = async (que: string, fn: () => Promise<{ ok: true } | { ok: false; error: string }>, bien: string) => {
    setOcupado(que);
    const r = await fn();
    setOcupado("");
    if (!r.ok) return toast(r.error, { tipo: "error" });
    toast(bien);
    return true;
  };
  const enlaceNuevo = async () => {
    setOcupado("enlace");
    const r = await crearEnlaceMagico(p.clave);
    setOcupado("");
    if (!r.ok) return toast(r.error, { tipo: "error" });
    setEnlace(r.dato);
  };
  const copiar = () => navigator.clipboard.writeText(enlace).then(() => toast("Enlace copiado"), () => toast("No se pudo copiar: selecciónalo a mano", { tipo: "error" }));

  return (
    <Modal titulo={`Acceso · ${p.nombre}`} onCerrar={onCerrar} ancho="max-w-xl">
      <section className="space-y-3.5">
        <h3 className="text-[15px] font-semibold">Entrar en la app</h3>
        <div>
          <label className="etiqueta-campo" htmlFor="ac-email">Email de acceso</label>
          <div className="flex gap-2">
            <input id="ac-email" className="campo min-w-0 flex-1" type="email" autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} />
            <button type="button" className="btn-secundario shrink-0" disabled={!!ocupado || !email}
              onClick={() => void hacer("email", () => cambiarEmail(p.clave, email), "Email cambiado")}>Cambiar email</button>
          </div>
        </div>
        <div>
          <label className="etiqueta-campo" htmlFor="ac-pass">Nueva contraseña</label>
          <div className="flex gap-2">
            <input id="ac-pass" className="campo min-w-0 flex-1" type="password" autoComplete="new-password" placeholder="Mínimo 8 caracteres"
              value={contrasena} onChange={(e) => setContrasena(e.target.value)} />
            <button type="button" className="btn-secundario shrink-0" disabled={!!ocupado || contrasena.length < 8}
              onClick={() => void hacer("pass", () => cambiarContrasena(p.clave, contrasena), "Contraseña cambiada").then((ok) => ok && setContrasena(""))}>Cambiar contraseña</button>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className="btn-primario" disabled={!!ocupado} onClick={() => void enlaceNuevo()}>
            <Link2 className="h-4 w-4" aria-hidden="true" />{ocupado === "enlace" ? "Creando…" : "Crear enlace mágico"}
          </button>
          <span className="text-[13px] text-texto-3">Para entrar sin contraseña. Se usa una sola vez.</span>
        </div>
        {enlace && (
          <div className="rounded-[14px] border border-oro/40 bg-oro-suave p-3.5 text-[13px]">
            <p className="font-semibold text-oro">Mándaselo a {p.nombre} por WhatsApp. Al abrirlo entra directo a la app.</p>
            <code className="mt-2 block break-all rounded-[10px] bg-panel-2 p-2.5 text-texto">{enlace}</code>
            <button type="button" className="btn-secundario mt-2.5" onClick={() => void copiar()}><Copy className="h-4 w-4" aria-hidden="true" />Copiar enlace</button>
          </div>
        )}
      </section>
      <section className="mt-6 space-y-3.5 border-t border-borde pt-5">
        <h3 className="text-[15px] font-semibold">Rol y administrador</h3>
        <div>
          <label className="etiqueta-campo" htmlFor="ac-rol">Rol</label>
          <input id="ac-rol" className="campo" maxLength={40} value={rol} onChange={(e) => setRol(e.target.value)} />
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input type="checkbox" checked={esAdmin} onChange={(e) => setEsAdmin(e.target.checked)} />Administrador (ve Administración)
        </label>
        <button type="button" className="btn-secundario" disabled={!!ocupado}
          onClick={() => void hacer("rol", () => cambiarRol(p.clave, { rol, es_admin: esAdmin }), "Guardado").then((ok) => ok && router.refresh())}>Guardar rol</button>
      </section>
    </Modal>
  );
}
