// Datos iniciales de Eternity OS (data-model.md, «Datos iniciales»).
// Sin --confirmar solo cuenta lo que haría. Lanzarlo dos veces no duplica nada.
//   node --env-file=.env.local scripts/sembrar.mjs [--confirmar]
// Las contraseñas temporales de las cuentas nuevas van a scripts/salida/accesos.csv (no se sube a git).
import { createClient } from "@supabase/supabase-js";
import { randomBytes } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync } from "node:fs";

const CONFIRMAR = process.argv.includes("--confirmar");
const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });

const PERSONAS = [
  { clave: "C", email: "info@eternity.llc", nombre: "Cristian", rol: "Socio · Desarrollo, IA y formación", es_admin: true },
  { clave: "J", email: "jose@eternity.llc", nombre: "José", rol: "Socio · Anuncios y ventas", es_admin: false },
  { clave: "T", email: "thiagovoiro03@gmail.com", nombre: "Thiago", rol: "Marketing · Historias y WhatsApp · Closer LatAm", es_admin: false },
];

// Subáreas y tareas (maqueta 763-768 y 780-831; las mismas 51 de tareas.md). Sin fechas.
const SUBAREAS = {
  mk: { Anuncios: ["M1", "M2", "M3", "M4", "M5"], Contenido: ["M6", "M7", "M8", "M9"], Lanzamiento: ["M10", "M11", "M12", "M13", "M14", "M15", "M16", "M17", "M18"] },
  ve: { "Leads y agendas": ["V1", "V3", "V4"], Contratación: ["V2"], "Formación del equipo": ["V5", "V6", "V8"], "Guiones y marca": ["V7", "V9"] },
  de: { "Dashboard de ventas": ["D1", "D2", "D3", "D4", "D5", "D6", "D7", "D8"], Webs: ["D9", "D10", "D11"], "Apps nuevas": ["D12", "D13", "D14", "D15", "D16", "D17", "D18", "D19", "D20"] },
  fu: { Alumnos: ["F1", "F2", "F3"], Formación: ["F4"] },
};
const CJ = ["J", "C"];
const TAREAS = [
  ["M1", "Grabar nuevos anuncios", ["J"], 1], ["M2", "Editar los anuncios", ["J"], 1], ["M3", "Gestionar los anuncios", ["J"], 2],
  ["M4", "Crear campañas de ThruPlays y Follow Me Ads", ["J"], 1], ["M5", "Revisar anuncios y costes diarios", ["J"], 2],
  ["M6", "Editar los vídeos, organizarlos y subirlos", CJ, 2], ["M7", "Trial reels en el Instagram de Cristian", ["T"], 2],
  ["M8", "Hacer vídeos con Seedance (gratis solo 2 días)", CJ, 1], ["M9", "Clonar la voz de Cristian con IA", ["C"], 3],
  ["M10", "Estrategia del lanzamiento: ¿EE. UU. o seguidores de IG y leads del dashboard?", CJ, 1],
  ["M11", "Estrategia de anuncios de retargeting a seguidores", ["J"], 1], ["M12", "Pensar qué clases haremos (martes, miércoles y jueves)", CJ, 1],
  ["M13", "Hacer el webinar: pulirlo y terminarlo", CJ, 1], ["M14", "Secuencia de historias del lanzamiento", ["T"], 1],
  ["M15", "Comunicación de WhatsApp del lanzamiento", ["T"], 1], ["M16", "Píldoras de WhatsApp", ["T"], 2],
  ["M17", "Crear muchos reels para el lanzamiento", CJ, 2], ["M18", "SMS y email marketing", CJ, 2],
  ["V1", "Contactar a todos los leads agendados", CJ, 1], ["V2", "Entrevistar callers y closers (mínimo 1 closer)", CJ, 1],
  ["V3", "Revisar las agendas de Thiago y reasignarlas a mano", CJ, 1], ["V4", "Dar acceso a GHL a los callers (leads de EE. UU.)", CJ, 2],
  ["V5", "Grabar un Loom de cómo usar GHL para callers", ["C"], 2], ["V6", "Tutorial de cómo se usa toda la aplicación", ["C"], 2],
  ["V7", "Crear el guion de empresas", CJ, 2], ["V8", "Preparar el proceso del webinar para callers y ventas", CJ, 1],
  ["V9", "Foto del equipo de callers estilo Maestría (azul)", CJ, 3],
  ["D1", "Horario en español para Facu", ["C"], 1], ["D2", "Que cada persona configure su horario", ["C"], 2],
  ["D3", "Links de Stripe para Facu (España)", ["C"], 1], ["D4", "Separar perfiles: España, LatAm y EE. UU.", ["C"], 1],
  ["D5", "Recursos de España solo para perfiles de España", ["C"], 2], ["D6", "Links de membresía y precios en COP y ARS", ["C"], 2],
  ["D7", "Bono de 5 $ a callers por lead que agenda y asiste", ["C"], 2], ["D8", "Nuevo diseño del apartado de grabaciones", ["C"], 3],
  ["D9", "Web de testimonios", ["C"], 2], ["D10", "Cambiar el formulario de la biblioteca de recursos", ["C"], 2],
  ["D11", "Migrar proyectos al Vercel de empresa de Eternity", ["C"], 2], ["D12", "App de gestión de tareas y equipo (esta maqueta)", ["C"], 1],
  ["D13", "App de afiliados (servicios y mentorías)", ["C"], 3],
  ["D14", "Content Dashboard: programar, ManyChat con Zernio, setter IA, calendarios", ["C"], 2],
  ["D15", "Dar el Content Dashboard a los alumnos", ["C"], 3], ["D16", "Editor de vídeos Pro (estilos y animaciones, con Claude)", ["C"], 2],
  ["D17", "Dar el Editor de vídeos Pro a los alumnos", ["C"], 3], ["D18", "Skill para editar historias", ["C"], 2],
  ["D19", "Skill para las copies de las historias", ["C"], 2], ["D20", "Software de 2 clics para leads (pendiente de decidir)", CJ, 2],
  ["F1", "Crear el contrato de los alumnos", CJ, 1], ["F2", "Sin contrato firmado, sin acceso", ["C"], 1],
  ["F3", "Revisar el acceso automático a la academia", ["C"], 1], ["F4", "Grabar nuevos módulos de la mentoría", ["C"], 2],
].map(([id, titulo, responsables, prioridad]) => {
  const departamento = { M: "mk", V: "ve", D: "de", F: "fu" }[id[0]];
  const subarea = Object.entries(SUBAREAS[departamento]).find(([, ids]) => ids.includes(id))[0];
  return { id, titulo, departamento, subarea, responsables, prioridad, fecha: null, estado: "pendiente",
    repeticion: id === "M3" ? "cada semana" : id === "M5" ? "cada día" : "" };
});

// Los 12 sistemas, solo nombre y descripción (maqueta 855-868)
const SISTEMAS = [
  ["GoHighLevel", "CRM, calendarios y workflows"], ["Dashboard Eternity", "Ventas, leads, callers y closers"], ["Vercel Eternity", "Webs y apps de la empresa"],
  ["Stripe", "Cobros y links de pago"], ["Zernio", "Publicar y automatizar redes"], ["Supabase", "Base de datos de las apps"], ["Meta Ads", "Anuncios y campañas"],
  ["Academia", "Formación y accesos de alumnos"], ["ManyChat", "Respuestas automáticas"], ["Claude", "IA, skills y agentes"],
  ["Loom", "Vídeos tutoriales del equipo"], ["WhatsApp Business", "Comunidad y difusión"],
].map(([n, d]) => ({ n, d, c: "", q: [], url: "" }));

// Autocomprobación (maqueta 2938: tiene que haber 51 tareas, cada una en una subárea de su departamento)
if (TAREAS.length !== 51 || new Set(TAREAS.map((t) => t.id)).size !== 51) throw new Error("Tienen que ser 51 tareas distintas");
if (SISTEMAS.length !== 12) throw new Error("Tienen que ser 12 sistemas");

function falla(que, error) {
  if (error) { console.error(`Error en ${que}: ${error.message}`); process.exit(1); }
}

async function elementos(tipo) {
  const { data, error } = await supabase.from("elementos").select("id, datos").eq("tipo", tipo);
  falla(`leer ${tipo}`, error);
  return data;
}

// --- Qué falta
const { data: lista, error: eLista } = await supabase.auth.admin.listUsers({ perPage: 1000 });
falla("leer usuarios", eLista);
const usuarios = new Map(lista.users.map((u) => [u.email.toLowerCase(), u]));
const faltanUsuarios = PERSONAS.filter((p) => !usuarios.has(p.email.toLowerCase()));
const subareasHay = new Set((await elementos("subareas")).map((x) => x.datos.d));
const faltanSubareas = Object.keys(SUBAREAS).filter((d) => !subareasHay.has(d));
const { data: tareasHay, error: eTareas } = await supabase.from("tareas").select("id");
falla("leer tareas", eTareas);
const idsHay = new Set(tareasHay.map((t) => t.id));
const faltanTareas = TAREAS.filter((t) => !idsHay.has(t.id));
const sistemasHay = new Set((await elementos("sistema")).map((x) => x.datos.n));
const faltanSistemas = SISTEMAS.filter((s) => !sistemasHay.has(s.n));
const faltaConfig = (await elementos("config_dailys")).length === 0;
const avisosHay = new Set((await elementos("aviso")).map((x) => x.datos.k));
const faltanAvisos = ["semanal", "entrada"].filter((k) => !avisosHay.has(k));

if (!CONFIRMAR) {
  console.log(`Se crearían: ${faltanUsuarios.length} usuarios, ${faltanSubareas.length} subáreas, ${faltanTareas.length} tareas, ${faltanSistemas.length} sistemas` +
    `${faltaConfig ? ", la configuración de dailys" : ""}${faltanAvisos.length ? `, ${faltanAvisos.length} avisos apagados` : ""}.`);
  console.log("Para hacerlo: añade --confirmar");
  process.exit(0);
}

// --- Usuarios y perfiles
if (faltanUsuarios.length) {
  mkdirSync("scripts/salida", { recursive: true });
  if (!existsSync("scripts/salida/accesos.csv")) appendFileSync("scripts/salida/accesos.csv", "persona,email,contrasena_temporal\n", { mode: 0o600 });
}
for (const p of PERSONAS) {
  let u = usuarios.get(p.email.toLowerCase());
  if (!u) {
    const contrasena = randomBytes(12).toString("base64url");
    const { data, error } = await supabase.auth.admin.createUser({ email: p.email, password: contrasena, email_confirm: true });
    falla(`crear la cuenta de ${p.nombre}`, error);
    u = data.user;
    appendFileSync("scripts/salida/accesos.csv", `${p.nombre},${p.email},${contrasena}\n`);
  }
  // Si el perfil ya existe no se toca (nombre y foto los cambia cada uno)
  const { error } = await supabase.from("perfiles").upsert(
    { id: u.id, clave: p.clave, nombre: p.nombre, rol: p.rol, es_admin: p.es_admin },
    { onConflict: "id", ignoreDuplicates: true },
  );
  falla(`perfil de ${p.nombre}`, error);
}

// --- El resto, solo lo que falta
const nuevos = [
  ...faltanSubareas.map((d) => ({ tipo: "subareas", datos: { d, nombres: Object.keys(SUBAREAS[d]) } })),
  ...faltanSistemas.map((s) => ({ tipo: "sistema", datos: s })),
  ...(faltaConfig ? [{ tipo: "config_dailys", datos: { hora: "09:30", canceladas: [], horas: {}, extras: [] } }] : []),
  ...faltanAvisos.map((k) => ({ tipo: "aviso", datos: { k, on: false, titulo: "", txt: "", v: 1 } })),
];
if (nuevos.length) falla("guardar elementos", (await supabase.from("elementos").insert(nuevos)).error);
if (faltanTareas.length) falla("guardar tareas", (await supabase.from("tareas").insert(faltanTareas)).error);

console.log(`Hecho. Creados: ${faltanUsuarios.length} usuarios, ${faltanSubareas.length} subáreas, ${faltanTareas.length} tareas, ${faltanSistemas.length} sistemas.` +
  (faltanUsuarios.length ? " Contraseñas temporales en scripts/salida/accesos.csv" : ""));
