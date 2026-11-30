// Tipos compartidos (contracts/codigo-compartido.md). No se cambian después de la Tarea 2.

export type ClavePersona = string; // una letra mayúscula (C, J, T y las personas nuevas); quién existe lo dice la tabla perfiles
export type Departamento = "mk" | "ve" | "de" | "fu";
export type Estado = "pendiente" | "curso" | "hecho";
export type Perfil = { id: string; clave: ClavePersona; nombre: string; rol: string; foto_url: string | null; es_admin: boolean };
export type Subtarea = { n: string; hecha: boolean };
export type Adjunto = { nombre: string; url: string };
export type Tarea = {
  id: string; titulo: string; departamento: Departamento; subarea: string; responsables: ClavePersona[];
  prioridad: 1 | 2 | 3; fecha: string | null; estado: Estado; descripcion: string; bloqueo: string; repeticion: string;
  lanzamiento_id: string | null; subtareas: Subtarea[]; adjuntos: Adjunto[]; actualizado_en: string;
  orden?: number | null; // orden a mano dentro de su columna (vacío = al final, orden automático)
  orden_dia?: number | null; // orden a mano dentro de su día en el calendario del departamento (vacío = natural)
};
export type Actividad = { id: string; tarea_id: string; autor: ClavePersona; tipo: "comentario" | "registro"; texto: string; creado_en: string };
export type Mensaje = { id: string; canal: string; autor: ClavePersona; texto: string; responde_a: string | null; reacciones: Record<string, ClavePersona[]>; creado_en: string };
export type Elemento<T> = { id: string; tipo: TipoElemento; datos: T; propietario: string | null; actualizado_en: string };
export type TipoElemento = "subareas" | "sop" | "documento" | "carpeta" | "evento" | "lanzamiento" | "pieza" | "check_lanzamiento"
  | "daily" | "config_dailys" | "nota_personal" | "foco" | "mision" | "aviso" | "aviso_visto" | "landing" | "sistema"
  | "carpeta_recurso" | "cabecera_metricas" | "meta_semana";

// Un tipo de `datos` por cada TipoElemento (data-model.md; mismos campos que la maqueta)
export type Color = "primario" | "oro" | "morado" | "ok" | "mal" | "aviso";
export type Subareas = { d: Departamento; nombres: string[]; pestanas?: string[] }; // pestanas: orden de las pestañas del departamento
export type Sop = { n: string; d: Departamento; q: ClavePersona; tipo: "loom" | "video" | "drive"; url: string; dur: string; rev: string; pasos: string[] };
export type Documento = { n: string; d: Departamento; q: ClavePersona; url: string; act: string; c?: string; fav?: boolean };
export type Carpeta = { n: string; color: Color; d: Departamento };
export type Evento = { tipo: "nota" | "evento"; t: string; f: string; hora?: string; q: ClavePersona[]; d: Departamento; orden?: number | null };
export type Lanzamiento = {
  n: string; ini: string; fin: string; nota: string;
  fases?: [nombre: string, desde: string | null, hasta: string][] | null; // fases a mano (vacío = automáticas)
  pestanas?: string[] | null; // orden de las pestañas
  docs?: MediaPieza[] | null; // documentos del lanzamiento (pestaña Documentos)
};
export type CanalPieza = "historias" | "reels" | "whatsapp" | "nota"; // nota: apunte en el calendario, no se publica
export type Pieza = { l: string; canal: CanalPieza; f: string; hora: string; t: string; q: ClavePersona | ""; est: "" | "idea" | "preparada" | "publicada"; copy: string; media?: MediaPieza[]; orden?: number | null };
// Archivo o link de una pieza: ruta en el cajón privado `archivos` (adjuntos/piezas/…); si tipo es "link", ruta es la URL
export type MediaPieza = { nombre: string; ruta: string; tipo: "imagen" | "audio" | "video" | "archivo" | "link" };
export type CheckLanzamiento = { l: string; f: string; n: string; q: ClavePersona; hecha: boolean };
export type Acuerdo = { t: string; q: ClavePersona; tarea: string };
export type Daily = { f: string; dur: string; q: ClavePersona[]; tipo: "loom" | "video" | "drive"; url: string; resumen: string; acuerdos: Acuerdo[] };
export type ExtraDaily = { id: string; f: string; hora: string; t: string; q: ClavePersona[]; orden?: number | null };
export type ConfigDailys = { hora: string; canceladas: string[]; horas: Record<string, string>; extras: ExtraDaily[]; ordenFija?: Record<string, number> }; // ordenFija: sitio de la daily fija en su día
export type NotaPersonal = { t: string; color: Color; fija?: boolean };
export type Foco = { f: string; t: string }; // f = día (AAAA-MM-DD), t = la prioridad del día
export type Mision = { d: Departamento; f: string; ids: string[] };
export type Aviso = { k: "semanal" | "entrada"; on: boolean; titulo: string; txt: string; v: number };
export type AvisoVisto = { t: number; v: number }; // t = cuándo lo vio (ms), v = qué versión del aviso semanal
export type Landing = { n: string; tag: string; url: string; variantes: string[] };
export type Sistema = { n: string; d: string; c: string; q: ClavePersona[]; url: string };
export type CarpetaRecurso = { pestana: "landings" | "sistemas" | "claves"; n: string; color: Color; dentro: string[] };
export type CabeceraMetricas = { d: Departamento; claves: [string, string, string, string] };
export type MetaSemana = { d: Departamento; metas: [texto: string, clave: string | null, objetivo: number][] };
