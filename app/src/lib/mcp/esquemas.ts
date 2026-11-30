import "server-only";
import { z } from "zod";

// Forma de `datos` de cada tipo de la tabla elementos (copia de src/lib/tipos.ts, que es la que manda).
// Sirve para que Claude no guarde datos mal formados que luego rompan una pantalla.
export const DEP = z.enum(["mk", "ve", "de", "fu"]).describe("Departamento: mk Marketing, ve Ventas, de IA/Desarrollo, fu Fulfillment");
export const CLAVE = z.string().regex(/^[A-Z]$/).describe("Clave de una persona (ver listar_personas)");
export const DIA = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe("Fecha AAAA-MM-DD");
const HORA = z.string().regex(/^(\d{2}:\d{2})?$/).describe("HH:MM o vacío");
const COLOR = z.enum(["primario", "oro", "morado", "ok", "mal", "aviso"]);
const URL_ = z.string().max(2000);
const TXT = (max = 200) => z.string().max(max);
const MEDIA = z.object({ nombre: TXT(), ruta: URL_, tipo: z.enum(["imagen", "audio", "video", "archivo", "link"]) })
  .describe("Archivo del almacén (ruta adjuntos/…) o link (tipo link, ruta = URL https)");

export const ESQUEMAS = {
  subareas: z.object({ d: DEP, nombres: z.array(TXT(60)), pestanas: z.array(TXT(40)).optional() }),
  sop: z.object({ n: TXT(), d: DEP, q: CLAVE, tipo: z.enum(["loom", "video", "drive"]), url: URL_, dur: TXT(20), rev: TXT(40), pasos: z.array(TXT(500)) }),
  documento: z.object({ n: TXT(), d: DEP, q: CLAVE, url: URL_, act: TXT(40), c: z.string().optional().describe("id de su carpeta"), fav: z.boolean().optional() }),
  carpeta: z.object({ n: TXT(80), color: COLOR, d: DEP }),
  evento: z.object({ tipo: z.enum(["nota", "evento"]), t: TXT(), f: DIA, hora: HORA.optional(), q: z.array(CLAVE), d: DEP, orden: z.number().nullable().optional().describe("sitio a mano dentro de su día (0, 1, 2…); vacío = por hora") }),
  lanzamiento: z.object({
    n: TXT(120), ini: DIA, fin: DIA, nota: TXT(5000),
    fases: z.array(z.tuple([TXT(40), DIA.nullable(), DIA])).nullable().optional().describe("4 fases [nombre, desde|null, hasta]; vacío = automáticas"),
    pestanas: z.array(TXT(40)).nullable().optional(), docs: z.array(MEDIA).nullable().optional(),
  }),
  pieza: z.object({
    l: z.string().uuid().describe("id del lanzamiento"), canal: z.enum(["historias", "reels", "whatsapp", "nota"]), f: DIA, hora: HORA, t: TXT(),
    q: z.union([CLAVE, z.literal("")]), est: z.enum(["", "idea", "preparada", "publicada"]), copy: TXT(10000), media: z.array(MEDIA).optional(),
    orden: z.number().nullable().optional().describe("sitio a mano dentro de su día (0, 1, 2…); vacío = por hora"),
  }),
  check_lanzamiento: z.object({ l: z.string().uuid(), f: DIA, n: TXT(), q: CLAVE, hecha: z.boolean() }),
  daily: z.object({
    f: DIA, dur: TXT(20), q: z.array(CLAVE), tipo: z.enum(["loom", "video", "drive"]), url: URL_, resumen: TXT(10000),
    acuerdos: z.array(z.object({ t: TXT(500), q: CLAVE, tarea: TXT(20).describe("código de tarea o vacío") })),
  }),
  config_dailys: z.object({
    hora: HORA, canceladas: z.array(DIA), horas: z.record(z.string(), HORA),
    extras: z.array(z.object({ id: TXT(40), f: DIA, hora: HORA, t: TXT(), q: z.array(CLAVE), orden: z.number().nullable().optional().describe("sitio a mano dentro de su día (0, 1, 2…); vacío = por hora") })),
    ordenFija: z.record(z.string(), z.number()).optional().describe("día → sitio de la daily fija en ese día"),
  }),
  nota_personal: z.object({ t: TXT(2000), color: COLOR, fija: z.boolean().optional() }),
  foco: z.object({ f: DIA, t: TXT(300).describe("la prioridad del día") }),
  mision: z.object({ d: DEP, f: DIA, ids: z.array(TXT(20)).describe("códigos de tareas") }),
  aviso: z.object({ k: z.enum(["semanal", "entrada"]), on: z.boolean(), titulo: TXT(), txt: TXT(5000), v: z.number().int() }),
  aviso_visto: z.object({ t: z.number(), v: z.number().int() }),
  landing: z.object({ n: TXT(), tag: TXT(40), url: URL_, variantes: z.array(TXT(40)) }),
  sistema: z.object({ n: TXT(60), d: TXT(120), c: TXT(20).describe("color"), q: z.array(CLAVE), url: URL_ }),
  carpeta_recurso: z.object({ pestana: z.enum(["landings", "sistemas", "claves"]), n: TXT(80), color: COLOR, dentro: z.array(z.string()).describe("ids dentro") }),
  cabecera_metricas: z.object({ d: DEP, claves: z.tuple([TXT(40), TXT(40), TXT(40), TXT(40)]) }),
  meta_semana: z.object({ d: DEP, metas: z.array(z.tuple([TXT(), TXT(40).nullable(), z.number()])) }),
} as const;

export type TipoMcp = keyof typeof ESQUEMAS;
export const TIPOS = Object.keys(ESQUEMAS) as [TipoMcp, ...TipoMcp[]];
// Estos son de cada persona (propietario = quien usa la clave); el resto es del equipo
export const PROPIOS: TipoMcp[] = ["nota_personal", "foco", "aviso_visto"];

export const DESCRIPCION_TIPOS = `Tipos: landing (Recursos › Landings), sistema (Sistemas), carpeta_recurso (carpetas de Recursos), documento y carpeta (Documentos de un departamento), sop (SOPs y procesos), evento (calendario del departamento), subareas (subáreas y orden de pestañas de un departamento), mision y meta_semana (misión y metas del departamento), cabecera_metricas, lanzamiento, pieza (calendario de un lanzamiento), check_lanzamiento (checklist), daily y config_dailys (Dailys), aviso (avisos semanal y de entrada, solo admin), nota_personal, foco y aviso_visto (de cada persona). Usa campos_de_elemento para ver los campos de un tipo.`;

// Mensaje corto con lo que está mal (para que Claude lo corrija)
export const problemas = (e: z.ZodError) => e.issues.slice(0, 8).map((i) => `${i.path.join(".") || "datos"}: ${i.message}`).join("; ");
