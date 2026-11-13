import { Sparkles } from "lucide-react";
import { TONOS } from "@/components/ui";
import { SKILLS } from "@/lib/constantes";

// Skills de Claude: lista fija (maqueta 877-884 y 2256)
export function Skills() {
  return (
    <div className="grid grid-cols-1 gap-4 min-[821px]:grid-cols-2 min-[1181px]:grid-cols-3">
      {SKILLS.map((s) => (
        <div key={s.n} className="tarjeta flex items-center gap-3 p-5">
          <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-[11px] ${TONOS.morado}`}><Sparkles className="h-4 w-4" /></span>
          <div className="min-w-0"><b className="font-mono">{s.n}</b><div className="mt-[3px] text-[13px] text-texto-3">{s.d}</div></div>
        </div>
      ))}
    </div>
  );
}
