// Definiciones fijas que vienen de la maqueta (líneas 756-761, 877-884, 1075-1076, 1153-1167, 1863-1875, 2418).
import type { Departamento, Estado } from "@/lib/tipos";

export const DEPARTAMENTOS: Record<Departamento, { nombre: string; tono: string; color: string; icono: string; letra: string }> = {
  mk: { nombre: "Marketing", tono: "primario", color: "var(--primario)", icono: "megaphone", letra: "M" },
  ve: { nombre: "Ventas", tono: "oro", color: "var(--oro)", icono: "phone-call", letra: "V" },
  de: { nombre: "IA / Desarrollo", tono: "morado", color: "var(--morado)", icono: "cpu", letra: "D" },
  fu: { nombre: "Fulfillment", tono: "ok", color: "var(--ok)", icono: "graduation-cap", letra: "F" },
};

export const ESTADOS: Record<Estado, string> = { pendiente: "Por hacer", curso: "En curso", hecho: "Hecho" };

// [nombre, tono, icono de lucide]
export const PRIORIDADES: Record<1 | 2 | 3, [string, string, string]> = {
  1: ["Alta", "mal", "flame"],
  2: ["Media", "aviso", "circle-dot"],
  3: ["Baja", "neutro", "minus"],
};

// [clave, nombre que se ve, descripción]
export const CANALES: [string, string, string][] = [
  ["general", "general", "Todo el equipo"],
  ["mk", "marketing", "Marketing"],
  ["ve", "ventas", "Ventas"],
  ["de", "ia-desarrollo", "IA / Desarrollo"],
  ["fu", "fulfillment", "Fulfillment"],
  ["lanz", "lanzamiento", "Lanzamiento de Black Friday"],
];

export type Seccion = { k: string; n: string; i: string; g: string; ruta: string; dept?: Departamento; soloAdmin?: boolean };
export const SECCIONES: Seccion[] = [
  { k: "inicio", n: "Inicio", i: "house", g: "principal", ruta: "/inicio" },
  { k: "tareas", n: "Mis tareas", i: "list-checks", g: "principal", ruta: "/tareas" },
  ...(Object.entries(DEPARTAMENTOS) as [Departamento, (typeof DEPARTAMENTOS)[Departamento]][]).map(([d, x]) => ({
    k: "dep-" + d, n: x.nombre, i: x.icono, dept: d, g: "deps", ruta: "/departamento/" + d,
  })),
  { k: "sistemas", n: "Sistemas", i: "layout-grid", g: "sistemas", ruta: "/sistemas" }, // suelta, debajo de Fulfillment (Cristian, 13 nov)
  { k: "chat", n: "Chat", i: "message-square", g: "equipo", ruta: "/chat" },
  { k: "dailys", n: "Dailys", i: "video", g: "equipo", ruta: "/dailys" },
  { k: "sops", n: "SOPs y procesos", i: "book-open", g: "equipo", ruta: "/sops" },
  { k: "lanzamiento", n: "Lanzamientos", i: "rocket", g: "rec", ruta: "/lanzamientos" },
  { k: "recursos", n: "Recursos", i: "folder-open", g: "rec", ruta: "/recursos" },
  { k: "perfil", n: "Mi perfil", i: "settings", g: "oculto", ruta: "/perfil" },
  { k: "admin", n: "Administración", i: "shield-check", soloAdmin: true, g: "admin", ruta: "/admin" },
];
// [grupo, título] (sin título = no se puede plegar)
export const GRUPOS: [string, string][] = [["principal", ""], ["deps", "Departamentos"], ["sistemas", ""], ["rec", ""], ["equipo", "Equipo"], ["admin", ""]];

// Las 48 métricas de la maqueta: [nombre, unidad ("" | "$" | "%"), sentido ("" = más es mejor | "inv" | "neutro")]
export type DefMetrica = [nombre: string, unidad: "" | "$" | "%", sentido: "" | "inv" | "neutro"];
export const METRICAS: Record<string, DefMetrica> = {
  gasto: ["Gasto en anuncios", "$", "neutro"], leads: ["Leads nuevos", "", ""], cpl: ["Coste por lead", "$", "inv"], thru: ["ThruPlays", "", ""],
  seg: ["Seguidores nuevos", "", ""], vistas: ["Vistas de reels", "", ""], historias: ["Historias publicadas", "", ""], guardados: ["Guardados", "", ""],
  reg: ["Registros a las clases", "", ""], cpr: ["Coste por registro", "$", "inv"], grupo: ["Entran al grupo de WhatsApp", "", ""], visitas: ["Visitas a la optin", "", ""],
  llam: ["Llamadas hechas", "", ""], contactos: ["Leads contactados", "", ""], agendas: ["Agendas", "", ""], tagenda: ["Agendan de los contactados", "%", ""],
  asist: ["Asisten a la llamada", "", ""], cierres: ["Ventas cerradas", "", ""], fact: ["Facturación", "$", ""], tcierre: ["Cierran de los que asisten", "%", ""],
  recont: ["Recontactos", "", ""], noshow: ["No se presentan", "", "inv"], reag: ["Reagendadas", "", ""], msj: ["Mensajes enviados", "", ""],
  tcerr: ["Tareas cerradas", "", ""], desp: ["Despliegues", "", ""], cambios: ["Cambios subidos", "", ""], foco: ["Horas de foco", "", ""],
  fnuevos: ["Fallos nuevos", "", "inv"], fres: ["Fallos resueltos", "", ""], caida: ["Minutos de caída", "", "inv"], avisos: ["Avisos de error", "", "inv"],
  sesiones: ["Sesiones en las apps", "", ""], leadsG: ["Leads guardados", "", ""], carr: ["Carruseles creados", "", ""], ia: ["Llamadas a la IA", "", "neutro"],
  altas: ["Alumnos nuevos", "", ""], accesos: ["Accesos dados", "", ""], contratos: ["Contratos firmados", "", ""], bajas: ["Bajas", "", "inv"],
  clases: ["Clases vistas", "", ""], lecciones: ["Lecciones completadas", "", ""], minutos: ["Minutos vistos", "", ""], dudas: ["Dudas resueltas", "", ""],
  tickets: ["Consultas recibidas", "", "neutro"], resueltas: ["Consultas resueltas", "", ""], tresuelta: ["Resueltas de las recibidas", "%", ""], reemb: ["Reembolsos", "", "inv"],
  bienv: ["Bienvenidas enviadas", "", ""],
};

// Las 5 métricas que son un cociente: [numerador, denominador]. No se guardan: se calculan al enseñarlas.
export const COCIENTES: Record<string, [string, string]> = {
  cpl: ["gasto", "leads"], cpr: ["gastoLanz", "reg"], tagenda: ["agendas", "contactos"], tcierre: ["cierres", "asist"], tresuelta: ["resueltas", "tickets"],
};

// Áreas de métricas de cada departamento: [nombre, icono, 4 claves]
export const AREAS: Record<Departamento, Record<string, [string, string, string[]]>> = {
  mk: { anuncios: ["Anuncios", "megaphone", ["gasto", "leads", "cpl", "thru"]], contenido: ["Contenido", "clapperboard", ["seg", "vistas", "historias", "guardados"]], lanzamiento: ["Lanzamiento", "rocket", ["reg", "cpr", "grupo", "visitas"]] },
  ve: { llamadas: ["Llamadas", "phone", ["llam", "contactos", "agendas", "tagenda"]], cierres: ["Cierres", "handshake", ["asist", "cierres", "fact", "tcierre"]], seguimiento: ["Seguimiento", "repeat", ["recont", "noshow", "reag", "msj"]] },
  de: { entregas: ["Entregas", "rocket", ["tcerr", "desp", "cambios", "foco"]], calidad: ["Calidad", "bug", ["fnuevos", "fres", "caida", "avisos"]], uso: ["Uso de las apps", "activity", ["sesiones", "leadsG", "carr", "ia"]] },
  fu: { alumnos: ["Alumnos", "graduation-cap", ["altas", "accesos", "contratos", "bajas"]], formacion: ["Formación", "book-open", ["clases", "lecciones", "minutos", "dudas"]], soporte: ["Soporte", "life-buoy", ["tickets", "resueltas", "tresuelta", "reemb"]] },
};

// Los 4 números de cabecera por defecto (el administrador los cambia: elemento `cabecera_metricas`)
export const CABECERA_INICIAL: Record<Departamento, [string, string, string, string]> = {
  mk: ["gasto", "cpl", "leads", "seg"], ve: ["llam", "agendas", "cierres", "fact"], de: ["tcerr", "desp", "fnuevos", "sesiones"], fu: ["altas", "accesos", "lecciones", "tickets"],
};

export const SKILLS: { n: string; d: string }[] = [
  { n: "crear-plan-apps", d: "Plan de una app nueva paso a paso" },
  { n: "secuencia-whatsapp-webinar", d: "Comunicación de WhatsApp para clases" },
  { n: "conectar-web-al-dashboard", d: "Conecta una landing al dashboard" },
  { n: "adaptar-para-subir", d: "Deja fotos y vídeos listos para Meta" },
  { n: "Cristian-crear-estilo-videos", d: "Saca el estilo de edición de un reel" },
  { n: "relink-youtube", d: "Link de YouTube que abre la app" },
];
