"use client";

import { useEffect, useState } from "react";
import { Copy, KeyRound, Trash2 } from "lucide-react";
import { estadoClaveMcp, generarClaveMcp, quitarClaveMcp } from "@/app/(panel)/admin/acciones";
import { toast } from "@/components/toasts";
import { Insignia } from "@/components/ui";
import { corto } from "@/lib/formato";

const URL_MCP = "https://os.eternity.llc/api/mcp";
const comando = (clave: string) => `claude mcp add --scope user --transport http eternity-os ${URL_MCP} --header "Authorization: Bearer ${clave}"`;

// Claude (MCP): cada administrador genera su clave; lo que haga Claude con ella queda a su nombre.
// La clave solo se enseña una vez (en la base queda su resumen).
export function ClaveMcp() {
  const [estado, setEstado] = useState<{ creada_en: string; usada_en: string | null } | null | undefined>(undefined);
  const [nueva, setNueva] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const cargar = async () => { const r = await estadoClaveMcp(); setEstado(r.ok ? r.dato : null); };
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial desde el servidor (el setState llega después del await)
    void cargar();
  }, []);

  const generar = async () => {
    if (estado && !confirm("Se creará una clave nueva y la anterior dejará de funcionar. ¿Seguir?")) return;
    setOcupado(true);
    const r = await generarClaveMcp();
    setOcupado(false);
    if (!r.ok) return toast(r.error, { tipo: "error" });
    setNueva(r.dato);
    void cargar();
  };
  const quitar = async () => {
    if (!confirm("Claude dejará de poder entrar en la app con tu clave. ¿Quitarla?")) return;
    const r = await quitarClaveMcp();
    if (!r.ok) return toast(r.error, { tipo: "error" });
    setNueva("");
    toast("Clave del MCP quitada");
    void cargar();
  };
  const copiar = (txt: string) => navigator.clipboard.writeText(txt).then(() => toast("Copiado"), () => toast("No se pudo copiar: selecciónalo a mano", { tipo: "error" }));

  return (
    <div className="tarjeta mb-4 p-5">
      <div className="flex flex-wrap items-center gap-3">
        <KeyRound className="h-5 w-5 text-primario" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <h3 className="text-[15px] font-semibold">Claude (MCP)</h3>
          <p className="text-[13px] text-texto-3">Conecta Claude Code con la app: lo que haga Claude queda a tu nombre.</p>
        </div>
        {estado && <Insignia tono="ok">Clave activa · {estado.usada_en ? `usada el ${corto(estado.usada_en)}` : "sin usar"}</Insignia>}
        <button type="button" className="btn-primario" disabled={ocupado || estado === undefined} onClick={() => void generar()}>
          {estado ? "Generar otra clave" : "Generar mi clave"}
        </button>
        {estado && <button type="button" className="btn-secundario" onClick={() => void quitar()}><Trash2 className="h-4 w-4" aria-hidden="true" />Quitar</button>}
      </div>
      {nueva && (
        <div className="mt-4 rounded-[14px] border border-oro/40 bg-oro-suave p-3.5 text-[13px]">
          <p className="font-semibold text-oro">Cópiala ahora: no se vuelve a enseñar. Pega este comando en tu terminal:</p>
          <code className="mt-2 block break-all rounded-[10px] bg-panel-2 p-2.5 text-texto">{comando(nueva)}</code>
          <button type="button" className="btn-secundario mt-2.5" onClick={() => void copiar(comando(nueva))}><Copy className="h-4 w-4" aria-hidden="true" />Copiar comando</button>
        </div>
      )}
    </div>
  );
}
