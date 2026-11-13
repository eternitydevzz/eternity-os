"use client";

import { useEffect, useRef, useState } from "react";
import { entero } from "@/lib/formato";
import { METRICAS } from "@/lib/constantes";
import { formatoMetrica, techo } from "@/components/metricas/metricas";

// Gráfico de línea por día (maqueta 1991-2041): eje con 0, mitad y techo; 3 fechas abajo; cursor y globo al pasar.
// Los días sin dato no se dibujan (la línea solo une los que tienen).
export function Grafico({ k, valores, fechas }: { k: string; valores: (number | null)[]; fechas: string[] }) {
  const caja = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(600);
  const [i, setI] = useState<number | null>(null);
  useEffect(() => {
    const el = caja.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth || 600));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const n = valores.length;
  const H = W < 500 ? 200 : 260, ml = 52, mr = 14, mt = 12, mb = 26;
  const conDato = valores.map((v, j) => [j, v] as const).filter((p): p is readonly [number, number] => p[1] !== null);
  const max = techo(Math.max(0, ...conDato.map(([, v]) => v)));
  const x = (j: number) => ml + ((W - ml - mr) * j) / Math.max(1, n - 1);
  const y = (v: number) => mt + (H - mt - mb) * (1 - v / max);
  const pts = conDato.map(([j, v]) => `${x(j).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const u = METRICAS[k]?.[1];
  const eje = (v: number) => (u === "%" || (u === "$" && max < 10 && v) ? formatoMetrica(k, v) : u === "$" ? `${entero(v)} $` : v >= 1000 ? `${(v / 1000).toLocaleString("es-ES", { maximumFractionDigits: 1 })} k` : String(v));
  const ult = conDato.at(-1);
  const vi = i === null ? null : valores[i];

  return (
    <div ref={caja} className="relative mt-3 touch-pan-y">
      <svg width={W} height={H} className="block" role="img"
        aria-label={`${METRICAS[k]?.[0]} por día, últimos ${n} días.${ult ? ` Último dato: ${formatoMetrica(k, ult[1])} el ${fechas[ult[0]]}.` : " Sin datos."}`}
        onPointerMove={(e) => setI(Math.max(0, Math.min(n - 1, Math.round(((e.clientX - e.currentTarget.getBoundingClientRect().left - ml) / (W - ml - mr)) * (n - 1)))))}
        onPointerLeave={() => setI(null)}>
        <defs><linearGradient id="mk-relleno" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--primario)" stopOpacity=".28" /><stop offset="1" stopColor="var(--primario)" stopOpacity="0" /></linearGradient></defs>
        {[0, 0.5, 1].map((f) => (
          <g key={f}>
            <line x1={ml} x2={W - mr} y1={y(max * f)} y2={y(max * f)} stroke="var(--borde)" />
            <text x={ml - 8} y={y(max * f) + 4} textAnchor="end" className="fill-texto-3 text-[11px] tabular-nums">{eje(max * f)}</text>
          </g>
        ))}
        {conDato.length > 1 && <polygon points={`${x(conDato[0][0])},${y(0)} ${pts} ${x(ult![0])},${y(0)}`} fill="url(#mk-relleno)" />}
        {conDato.length > 1 && <polyline points={pts} fill="none" stroke="var(--primario)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />}
        {ult && <circle cx={x(ult[0])} cy={y(ult[1])} r="4" fill="var(--primario)" stroke="var(--fondo-2)" strokeWidth="2" />}
        {([[0, "start"], [Math.floor((n - 1) / 2), "middle"], [n - 1, "end"]] as const).map(([j, an]) => (
          <text key={j} x={x(j)} y={H - 6} textAnchor={an} className="fill-texto-3 text-[11px] tabular-nums">{fechas[j]}</text>
        ))}
        {i !== null && (
          <g>
            <line x1={x(i)} x2={x(i)} y1={mt} y2={H - mb} stroke="var(--borde-fuerte)" />
            {vi !== null && <circle cx={x(i)} cy={y(vi)} r="5" fill="var(--primario)" stroke="var(--fondo-2)" strokeWidth="2" />}
          </g>
        )}
      </svg>
      {i !== null && (
        <div className="ventana pointer-events-none absolute top-0 whitespace-nowrap rounded-[10px] border border-borde-fuerte bg-panel px-2.5 py-2 text-[12.5px] shadow-panel"
          style={{ left: x(i) > W - 150 ? undefined : x(i) + 12, right: x(i) > W - 150 ? W - x(i) + 12 : undefined, top: Math.max(0, (vi === null ? mt : y(vi)) - 24) }}>
          <b>{formatoMetrica(k, vi)}</b>
          <div className="text-texto-3">{fechas[i]}</div>
        </div>
      )}
    </div>
  );
}

// Chispa de 14 días (maqueta 1897-1900)
export function Chispa({ valores }: { valores: (number | null)[] }) {
  const pts = valores.map((v, j) => [j, v] as const).filter((p): p is readonly [number, number] => p[1] !== null);
  if (pts.length < 2) return null;
  const vs = pts.map(([, v]) => v), min = Math.min(...vs), max = Math.max(...vs), n = valores.length - 1 || 1;
  return (
    <svg className="ml-auto block h-[26px] w-[54px] shrink-0 max-[1180px]:hidden" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true">
      <polyline fill="none" stroke="var(--primario)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke"
        points={pts.map(([j, v]) => `${((j / n) * 100).toFixed(1)},${(27 - ((v - min) / (max - min || 1)) * 24).toFixed(1)}`).join(" ")} />
    </svg>
  );
}
