"use client";

import { useState } from "react";
import { Modal } from "@/components/modal";
import { ERROR, ETIQUETA } from "./calendario";
import type { Fase } from "./fases";

// Cambiar el nombre y las fechas de las fases de un lanzamiento (Cristian, 14 nov).
// La primera fase puede no tener «desde» (todo lo anterior al lanzamiento).
export function EditarFases({ fases, alGuardar, alAutomaticas, onCerrar }: {
  fases: Fase[]; alGuardar: (f: Fase[]) => void; alAutomaticas: () => void; onCerrar: () => void;
}) {
  const [xs, setXs] = useState<Fase[]>(fases);
  const [error, setError] = useState("");
  const cambia = (i: number, j: 0 | 1 | 2, v: string) =>
    setXs((a) => a.map((f, k) => (k === i ? (Object.assign([...f], { [j]: j === 1 && !v ? null : v }) as Fase) : f)));

  const guardar = () => {
    for (const [n, d, h] of xs) {
      if (!n.trim()) return setError("Cada fase necesita un nombre.");
      if (!h) return setError(`Pon la fecha de fin de «${n}».`);
      if (d && d > h) return setError(`En «${n}» la fecha de inicio va después de la de fin.`);
    }
    alGuardar(xs.map(([n, d, h]) => [n.trim(), d, h]));
  };

  return (
    <Modal titulo="Editar fases" onCerrar={onCerrar} ancho="max-w-2xl">
      {xs.map(([n, d, h], i) => (
        <div key={i} className="mb-3 grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)] gap-3 max-[640px]:grid-cols-1">
          <div>
            <label className={ETIQUETA} htmlFor={`fa-n-${i}`}>Fase {i + 1}</label>
            <input className="campo" id={`fa-n-${i}`} value={n} maxLength={40} onChange={(e) => cambia(i, 0, e.target.value)} />
          </div>
          <div>
            <label className={ETIQUETA} htmlFor={`fa-d-${i}`}>Desde{i === 0 ? " (opcional)" : ""}</label>
            <input type="date" className="campo" id={`fa-d-${i}`} value={d ?? ""} onChange={(e) => cambia(i, 1, e.target.value)} />
          </div>
          <div>
            <label className={ETIQUETA} htmlFor={`fa-h-${i}`}>Hasta</label>
            <input type="date" className="campo" id={`fa-h-${i}`} value={h} onChange={(e) => cambia(i, 2, e.target.value)} />
          </div>
        </div>
      ))}
      {error && <div className={ERROR} role="alert">{error}</div>}
      <div className="mt-5 flex flex-wrap gap-2">
        <button type="button" className="btn-secundario" onClick={alAutomaticas}>Volver a las automáticas</button>
        <button type="button" className="btn-secundario ml-auto" onClick={onCerrar}>Cancelar</button>
        <button type="button" className="btn-primario" onClick={guardar}>Guardar</button>
      </div>
    </Modal>
  );
}
