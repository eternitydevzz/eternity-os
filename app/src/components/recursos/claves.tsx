"use client";
// Contraseñas (maqueta 2835-2843). La lista y el texto vienen del servidor (lib/claves.ts): el texto solo se pide
// al pulsar el ojo o copiar. No está en vivo: la tabla `claves` no se lee desde el navegador; se recarga al guardar.
import { useCallback, useEffect, useState } from "react";
import { Copy, Eye, EyeOff, Pencil, Plus } from "lucide-react";
import { Pila } from "@/components/avatar";
import { CarpetasRecurso, botonMini } from "@/components/recursos/carpetas";
import { FormClave } from "@/components/recursos/formularios";
import { haceCuanto } from "@/components/recursos/reglas";
import { toast } from "@/components/toasts";
import { Cabecera } from "@/components/ui";
import { listarClaves, verClave, type ClaveLista } from "@/lib/claves";

const OCULTA = "••••••••••";
const botonIcono = "grid h-9 w-9 shrink-0 place-items-center rounded-[14px] hover:bg-panel-2 [&>svg]:h-4 [&>svg]:w-4";

export function Claves() {
  const [lista, setLista] = useState<ClaveLista[] | null>(null);
  const [error, setError] = useState("");
  const [vistas, setVistas] = useState<Record<string, string>>({});
  const [form, setForm] = useState<ClaveLista | "nueva" | null>(null);

  const cargar = useCallback(async () => {
    const r = await listarClaves();
    if (r.ok) { setLista(r.dato); setError(""); } else setError(r.error);
    setVistas({}); // al recargar se vuelven a ocultar
  }, []);
  useEffect(() => {
    let vivo = true;
    listarClaves().then((r) => { if (!vivo) return; if (r.ok) setLista(r.dato); else setError(r.error); });
    return () => { vivo = false; };
  }, []);

  async function texto(c: ClaveLista) {
    if (vistas[c.id] !== undefined) return vistas[c.id];
    const r = await verClave(c.id);
    if (!r.ok) { toast(r.error, { tipo: "error" }); return null; }
    return r.dato;
  }
  async function ojo(c: ClaveLista) {
    if (vistas[c.id] !== undefined) return setVistas((v) => Object.fromEntries(Object.entries(v).filter(([k]) => k !== c.id)));
    const t = await texto(c);
    if (t !== null) setVistas((v) => ({ ...v, [c.id]: t }));
  }
  async function copiar(c: ClaveLista) {
    const t = await texto(c);
    if (t === null) return;
    try {
      await navigator.clipboard.writeText(t);
      toast(`Contraseña de ${c.servicio} copiada`); // la maqueta enseña el texto en el aviso; aquí no (CE-003)
    } catch {
      setVistas((v) => ({ ...v, [c.id]: t }));
      toast("No se pudo copiar: ya la ves en la fila, cópiala a mano", { tipo: "error" });
    }
  }

  const xs = lista ?? [];
  return (
    <>
      <Cabecera titulo="Recursos" subtitulo="Solo ves las de los sistemas a los que tienes acceso" />
      <CarpetasRecurso pestana="claves" items={xs} clave={(c) => c.id} nombre="contraseñas"
        vacio={error || (lista ? "Sin datos. Añade la primera contraseña." : "Cargando…")}
        acciones={<button className="btn-primario" onClick={() => setForm("nueva")}><Plus className="h-4 w-4" />Añadir contraseña</button>}
        pintar={(filas, h) => (
          <div className="tarjeta overflow-x-auto">
            <table className="tabla">
              <thead><tr><th>Servicio</th><th>Usuario</th><th>Contraseña</th><th>Quién la ve</th><th>Actualizada</th><th><span className="sr-only">Editar y mover</span></th></tr></thead>
              <tbody>
                {filas.map((c) => (
                  <tr key={c.id} {...h.arrastrable(c.id, c.servicio)}>
                    <td><b>{c.servicio}</b></td>
                    <td className="font-mono text-texto-3">{c.usuario}</td>
                    <td>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono">{vistas[c.id] ?? OCULTA}</span>
                        <button className={botonIcono} aria-label={`Ver u ocultar la contraseña de ${c.servicio}`} onClick={() => void ojo(c)}>
                          {vistas[c.id] !== undefined ? <EyeOff /> : <Eye />}
                        </button>
                        <button className={botonIcono} aria-label={`Copiar la contraseña de ${c.servicio}`} onClick={() => void copiar(c)}><Copy /></button>
                      </div>
                    </td>
                    <td><Pila claves={c.quien_ve} /></td>
                    <td className="whitespace-nowrap text-xs text-texto-3">{haceCuanto(c.actualizado_en)}</td>
                    <td>
                      <div className="flex">
                        <button className={botonMini} aria-label={`Editar ${c.servicio}`} title="Editar" onClick={() => setForm(c)}><Pencil /></button>
                        {h.mover(c.id, c.servicio)}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )} />
      {form && <FormClave inicial={form === "nueva" ? undefined : form} onCerrar={() => setForm(null)} alGuardar={() => void cargar()} />}
    </>
  );
}
