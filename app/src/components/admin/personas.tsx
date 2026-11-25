"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KeyRound, ListChecks, UserPlus } from "lucide-react";
import { crearPersona } from "@/app/(panel)/admin/acciones";
import { FichaAcceso } from "@/components/admin/acceso";
import { Modal } from "@/components/modal";
import { toast } from "@/components/toasts";
import { Avatar } from "@/components/avatar";
import { ChipDepartamento } from "@/components/chips";
import { Insignia } from "@/components/ui";
import { usePerfiles } from "@/lib/datos/perfiles";
import { useTareas } from "@/lib/datos/tareas";
import type { ClavePersona, Estado } from "@/lib/tipos";

// Administración › Personas (maqueta 2230-2240): cada persona con sus tareas por estado y sus departamentos,
// y «Añadir persona» (solo se ve en Administración, que ya es solo para administradores)
export function Personas() {
  const { perfiles, yo, claves } = usePerfiles();
  const { tareas } = useTareas();
  const [anadiendo, setAnadiendo] = useState(false);
  const [acceso, setAcceso] = useState<ClavePersona | null>(null);
  const esCristian = yo.clave === "C"; // la ficha de acceso solo es para Cristian (el servidor lo vuelve a comprobar)
  return (
    <>
    <div className="mb-4 flex justify-end">
      <button type="button" className="btn-primario" onClick={() => setAnadiendo(true)}><UserPlus className="h-4 w-4" aria-hidden="true" />Añadir persona</button>
    </div>
    {anadiendo && <VentanaPersona onCerrar={() => setAnadiendo(false)} />}
    {acceso && perfiles[acceso] && <FichaAcceso key={acceso} p={perfiles[acceso]} onCerrar={() => setAcceso(null)} />}
    <div className="grid gap-4 min-[1181px]:grid-cols-3 min-[821px]:grid-cols-2">
      {claves.map((k: ClavePersona) => {
        const p = perfiles[k];
        const ts = tareas.filter((t) => t.responsables.includes(k));
        const n = (e: Estado) => ts.filter((t) => t.estado === e).length;
        return (
          <div key={k} className="tarjeta vidrio px-5 py-7 text-center">
            <div className="flex justify-center"><Avatar clave={k} tamano={84} /></div>
            <h3 className="mt-3.5 text-xl">{p.nombre}{k === yo.clave && <> <Insignia tono="ok">Tú</Insignia></>}</h3>
            <div className="mt-1 min-h-9 text-sm text-texto-3">{p.rol}</div>
            <div className="my-[18px] grid grid-cols-3 gap-2">
              {([["Por hacer", n("pendiente")], ["En curso", n("curso")], ["Hecho", n("hecho")]] as const).map(([l, v]) => (
                <div key={l} className="rounded-[14px] bg-panel-2 p-2.5"><div className="text-[22px] font-semibold">{v}</div><div className="text-xs text-texto-3">{l}</div></div>
              ))}
            </div>
            <div className="flex flex-wrap justify-center gap-1.5">
              {[...new Set(ts.map((t) => t.departamento))].map((d) => <ChipDepartamento key={d} d={d} />)}
            </div>
            {/* shortcut: lleva a Mis tareas sin filtrar por la persona; filtrar depende de cómo lo haga el agente A */}
            <Link href="/tareas" className="btn-secundario mt-[18px] w-full justify-center"><ListChecks className="h-4 w-4" aria-hidden="true" />Ver sus tareas</Link>
            {esCristian && (
              <button type="button" className="btn-secundario mt-2 w-full justify-center" onClick={() => setAcceso(k)}>
                <KeyRound className="h-4 w-4" aria-hidden="true" />Acceso
              </button>
            )}
          </div>
        );
      })}
    </div>
    </>
  );
}

function VentanaPersona({ onCerrar }: { onCerrar: () => void }) {
  const router = useRouter();
  const [f, setF] = useState({ nombre: "", rol: "", email: "", contrasena: "", es_admin: false });
  const [error, setError] = useState("");
  const [creando, setCreando] = useState(false);
  const campo = (k: "nombre" | "rol" | "email" | "contrasena") => ({
    id: `pe-${k}`, value: f[k], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value }),
  });
  async function crear(e: React.FormEvent) {
    e.preventDefault();
    setCreando(true);
    const r = await crearPersona(f);
    setCreando(false);
    if (!r.ok) return setError(r.error);
    toast(`${f.nombre.trim()} ya está en el equipo. Puede entrar con su contraseña.`);
    onCerrar();
    router.refresh(); // el layout vuelve a leer los perfiles
  }
  return (
    <Modal titulo="Añadir persona" onCerrar={onCerrar}>
      <form onSubmit={crear} noValidate className="space-y-3.5">
        <div><label className="etiqueta-campo" htmlFor="pe-nombre">Nombre *</label><input className="campo" autoFocus maxLength={40} autoComplete="off" {...campo("nombre")} /></div>
        <div><label className="etiqueta-campo" htmlFor="pe-rol">Rol</label><input className="campo" maxLength={40} placeholder="Socio, Editor…" autoComplete="off" {...campo("rol")} /></div>
        <div><label className="etiqueta-campo" htmlFor="pe-email">Email *</label><input className="campo" type="email" autoComplete="off" {...campo("email")} /></div>
        <div>
          <label className="etiqueta-campo" htmlFor="pe-contrasena">Contraseña inicial *</label>
          <input className="campo" type="password" autoComplete="new-password" minLength={8} {...campo("contrasena")} />
          <p className="mt-1.5 text-[12.5px] text-texto-3">Mínimo 8 caracteres. Luego la puede cambiar en su Perfil.</p>
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input type="checkbox" checked={f.es_admin} onChange={(e) => setF({ ...f, es_admin: e.target.checked })} />Administrador (ve Administración)
        </label>
        {error && <div className="text-[13px] font-semibold text-mal" role="alert">{error}</div>}
        <div className="flex gap-2 pt-1">
          <button type="button" className="btn-secundario ml-auto" onClick={onCerrar}>Cancelar</button>
          <button type="submit" className="btn-primario" disabled={creando}>{creando ? "Creando…" : "Crear"}</button>
        </div>
      </form>
    </Modal>
  );
}
