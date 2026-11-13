# Eternity OS · Plan de implementación

> **Para los agentes:** SUB-SKILL OBLIGATORIA: usa `superpowers:executing-plans` para ejecutar este plan tarea a tarea. **Sin revisor por tarea** (Cristian, 13 nov 2026: la ejecución tiene que ser rápida): la única revisión completa es la Tarea 11. Los pasos llevan casillas (`- [ ]`) para ir marcando. Cristian autorizó agentes en paralelo **solo para esta app** (13 nov 2026).

**Objetivo:** que Cristian, José y Thiago usen a diario la app real con todo lo que se ve en `maqueta.html`: datos compartidos en vivo, login real, contraseñas cifradas y métricas reales.

**Arquitectura:** una app Next.js en `app/` sobre un proyecto nuevo de Supabase (base, login, archivos y cambios en vivo), publicada en Vercel. Las pantallas se dibujan en el navegador y leen la base con reglas por fila; las contraseñas guardadas y las claves de conexiones solo se tocan en el servidor. Primero una tarea de punta a punta que deja congelados el esquema y el código compartido; después 8 agentes en paralelo, cada uno con sus carpetas.

**Tecnología:** Next.js 16.4.3 · React 19.3.0 · Tailwind 4 · `@supabase/ssr` 0.12.7 · `@supabase/supabase-js` 2.117.3 · `lucide-react` · Vitest 4 · TypeScript 5 · Node 25 en el Mac, Node 24 en Vercel y GitHub (`"engines": { "node": "24.x" }`; Vercel no admite la 25).

**Especificación:** [`specs/001-eternity-os/spec.md`](specs/001-eternity-os/spec.md). Acompañan: [`research.md`](specs/001-eternity-os/research.md) (qué está comprobado), [`data-model.md`](specs/001-eternity-os/data-model.md), [`contracts/`](specs/001-eternity-os/contracts/) y [`quickstart.md`](specs/001-eternity-os/quickstart.md). La especificación visual es `maqueta.html`. Quien ejecuta lee todo eso.

**Estado (13 nov 2026):** pendiente del visto bueno de Cristian. Nada construido.

## Reglas para todo el plan

- La maqueta manda: mismos textos, tamaños y comportamiento. Si algo no se puede hacer igual, se para y se pregunta.
- `app/src/app/globals.css` se copia entero del apartado 8.1 de `VENTAS/app/docs/manual-branding-rojo.md`. Ningún color suelto. Toda ventana va en `<Portal>`.
- Español de España en textos, archivos, tablas y funciones.
- Una sola migración: `app/supabase/migrations/20261113000000_inicio.sql`. Después de la Tarea 1 nadie crea otra.
- Lo de `contracts/codigo-compartido.md` no se cambia después de la Tarea 2. Quien lo necesite distinto, para y lo pide.
- Cada agente toca solo las carpetas de su tarea, en su rama (`tarea-a`, `tarea-b`…) y su copia de trabajo (`git worktree`).
- **Sesión de Cristian (13 nov 2026):** un solo proyecto de Supabase, el real. Claude no escribe contraseñas: cuando necesita probar con sesión, Cristian entra con su perfil en el navegador integrado (`localhost`) y Claude trabaja con esa sesión. Lo que pide dos personas a la vez (cambios en vivo, permisos entre cuentas) se prueba con un script desde el servidor y con el test de permisos de GitHub, y Cristian lo mira en las paradas.
- **El Mac tiene 8 GB de RAM** (medido el 13 nov: 5,3 de 6 GB de intercambio ya usados). Por eso: agentes en 2 tandas de 4, `node_modules` compartido (sin `npm ci` por agente) y sin `npm run dev` en los agentes.
- Secretos: nunca en el navegador, el repositorio ni un mensaje. Variables: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `CLAVE_CIFRADO`, `CRON_SECRET`.
- Texto de usuarios siempre como texto de React; prohibido `dangerouslySetInnerHTML`. Enlaces guardados: solo `https://`.
- No se carga ningún dato de ejemplo de la maqueta. Sin dato se escribe «Sin datos».
- Sin Docker. Tests unitarios en el Mac (`npm run test:unit`); integración en GitHub.
- Cuentas: `info@eternity.llc` (Cristian, administrador), `jose@eternity.llc` (José), `Thiagovoiro03@gmail.com` (Thiago). Dirección: `os.eternity.llc`.
- Conexiones de esta versión: Dashboard de ventas, Meta Ads (Windsor.ai y token), Claude y ChatGPT. **GoHighLevel no entra.**
- **Rápido (Cristian, 13 nov 2026): un solo commit por tarea, al final de la tarea. Nunca un commit por paso. Sin pull requests. Sin esperar a los tests de GitHub para seguir** (solo se miran en la Tarea 11). Solo se sube a GitHub en las Tareas 0, 2 y 11.
- Commits: `tipo: descripción`, **sin firma** (sin línea `Co-Authored-By`; Cristian, 13 nov 2026).

## Dónde mirar al revisar

Los cinco fallos más probables que la especificación no nombra uno a uno. Cada uno tiene su test en la tarea que se indica.

1. **Dos personas cambian la misma tarea a la vez** → no se pierde el cambio del otro en campos distintos. Test en la Tarea 1 (`cambiarTarea` manda solo lo cambiado).
2. **Se corta la conexión en vivo** → al volver, la pantalla se pone al día sola. Test en la Tarea 1 (recarga al volver a la pestaña).
3. **Alguien sin permiso pide una contraseña guardada** → error y nada más. Test en la Tarea E.
4. **Una conexión falla o su clave caduca** → error en su tarjeta, las demás siguen, las métricas guardan lo último. Test en la Tarea H.
5. **Texto con HTML o un enlace `javascript:`** en chat, comentarios o documentos → se ve como texto y el enlace se rechaza. Tests en las Tareas 1 (`urlSegura`) y F.

## Mapa de la maqueta

Límites de sección sacados de sus comentarios de cabecera (exactos). Dentro de cada sección, los de cada pantalla son donde empieza su función.

| Líneas | Qué hay |
|---|---|
| 1-690 | CSS |
| 692-741 | HTML: carga, login y armazón |
| 745-999 | Datos de ejemplo y definiciones |
| 1001-1058 | Estado guardado en el navegador (lo que pasa a la base) |
| 1060-1110 | Ayudas (formato, avatar, chips, toast, ventana) |
| 1112-1149 | Carga, login y sesión |
| 1151-1213 | Navegación |
| 1215-1330 | Animaciones «cristal» |
| 1331-1566 | Tareas: mover, tarjeta, tablero, arrastrar, campos, ficha (1434-1531), nueva tarea (1533-1566) |
| 1568-1620 | Inicio |
| 1621-1670 | Mis tareas |
| 1671-1780 | Calendario del departamento |
| 1781-1849 | Lista, subáreas, herramientas |
| 1850-2043 | Cabecera, misión y métricas del departamento |
| 2045-2229 | Lanzamientos |
| 2230-2241 | Personas (Administración) |
| 2242-2300 | SOPs y skills |
| 2301-2416 | Documentos y carpetas |
| 2418-2478 | Chat |
| 2480-2598 | Dailys |
| 2600-2631 | Mensajes al entrar |
| 2632-2660 | Conexiones |
| 2661-2695 | Métricas (Administración) |
| 2697-2752 | Mi perfil |
| 2754-2764 | Marca |
| 2765-2845 | Recursos: carpetas, landings, sistemas, contraseñas |
| 2846-2899 | Buscador ⌘K |
| 2900-2933 | Notificaciones, tema y teclado |
| 2935-2951 | Autocomprobaciones (pasan a ser tests) |

## Orden y tiempos

Los tiempos son el objetivo de Cristian (2 horas). **Ninguno está medido.**

| Tramo | Tareas | Quién | Objetivo |
|---|---|---|---|
| Preparación | 0 | Claude, con las CLI | antes del reloj |
| Punta a punta | 1 y 2, seguidas | 1 agente | 30 min |
| **Parada** | Cristian comprueba la Tarea 2 | Cristian | 5 min |
| Pantallas | Tanda 1: A, C, H, B · Tanda 2: D, E, F, G | 4 agentes a la vez | 45 min por tanda |
| Juntar | 11 | 1 agente y Cristian | 30 min |
| Arranque | 12 | Cristian | 10 min |

---

### Tarea 0: Crear el repositorio, el proyecto de Supabase y el proyecto de Vercel

La hace Claude con las CLI, que ya tienen sesión en este Mac (comprobado el 13 nov 2026: Supabase 2.90.0 en «eternitydevzz's Org»; Vercel 51.8.0 en el equipo «Eternity Group», `info-79696548s-projects`; GitHub con `gh`). Autorizado por Cristian el 13 nov 2026. Ningún secreto se escribe en el chat ni en el repositorio: van a `app/scripts/salida/secretos.env` (no se sube) y de ahí a Vercel.

**Archivos:**
- Crear: `.gitignore`, `app/.env.local` y `app/scripts/salida/secretos.env` (ninguno de los dos se sube), `app/.env.example`

**Interfaces:**
- Produce: repositorio `eternitydevzz/eternity-os`, proyecto de Supabase `eternity-os`, proyecto de Vercel `eternity-os` con «Root Directory» = `app`, y las 5 variables en Vercel y en `app/.env.local`.

- [x] **Paso 1: Repositorio local.** `.gitignore` con `.maqueta-*.html`, `maestria.png`, `node_modules`, `.next`, `.vercel`, `.env*` (menos `.env.example`) y `app/scripts/salida/`.

```bash
git init -b main && mkdir -p app/scripts/salida
```

- [x] **Paso 2: Generar los secretos** en el archivo, sin enseñarlos.

```bash
{ echo "DB_PASSWORD=$(openssl rand -base64 24)"; echo "CLAVE_CIFRADO=$(openssl rand -base64 32)"; echo "CRON_SECRET=$(openssl rand -hex 32)"; } > app/scripts/salida/secretos.env
```

Esperado: el archivo existe con 3 líneas. Cristian copia `CLAVE_CIFRADO` y `DB_PASSWORD` a su gestor de contraseñas: si se pierde `CLAVE_CIFRADO`, hay que volver a pegar todas las contraseñas guardadas.

- [x] **Paso 3: Crear el proyecto de Supabase.**

```bash
source app/scripts/salida/secretos.env && supabase projects create eternity-os --org-id uclzskrolbzcrtggyfsg --region us-east-1 --db-password "$DB_PASSWORD"
```

Esperado: `supabase projects list` enseña una quinta fila, `eternity-os`, en East US (North Virginia). Apuntar su ref (20 letras).

- [x] **Paso 4: Guardar sus claves** en `app/.env.local` con los nombres de siempre: `NEXT_PUBLIC_SUPABASE_URL` (`https://<ref>.supabase.co`), `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, más `CLAVE_CIFRADO` y `CRON_SECRET` del paso 2.

```bash
supabase projects api-keys --project-ref <ref>
```

Esperado: salen la clave pública y la secreta. Se copian al archivo sin pegarlas en el chat. Si la CLI solo da las claves de nombre antiguo (`anon` y `service_role`), se usan esas con los mismos nombres de variable.

- [x] **Paso 5: Repositorio en GitHub** (privado).

```bash
gh repo create eternitydevzz/eternity-os --private --source . --remote origin
```

Esperado: `git remote -v` enseña `eternitydevzz/eternity-os`. Si la sesión de `gh` no es de `eternitydevzz`, parar y avisar a Cristian.

- [x] **Paso 6: Crear el proyecto de Vercel** en «Eternity Group» y enlazarlo.

```bash
cd app && vercel link --yes --project eternity-os --scope info-79696548s-projects
```

```bash
vercel git connect https://github.com/eternitydevzz/eternity-os --scope info-79696548s-projects
```

Esperado: `vercel project ls --scope info-79696548s-projects` enseña `eternity-os`. Después, poner «Root Directory» = `app` en el proyecto. **Sin comprobar:** si la CLI 51.8.0 deja ponerlo; si no, se hace con la API de Vercel o lo pone Cristian en Settings → Build and Deployment.

- [x] **Paso 7: Las 5 variables en Vercel** (Production y Preview), leídas del archivo, sin enseñarlas. Además, Node 24 en el proyecto. Para cada una:

```bash
grep '^CLAVE_CIFRADO=' .env.local | cut -d= -f2- | tr -d '\n' | vercel env add CLAVE_CIFRADO production --scope info-79696548s-projects
```

Esperado: `vercel env ls` enseña las 5 en Production.

- [x] **Paso 8: Dominio.**

```bash
vercel domains add os.eternity.llc eternity-os --scope info-79696548s-projects
```

Esperado: el dominio queda asignado. **Sin comprobar:** dónde están los DNS de `eternity.llc`. Si no los lleva Vercel, Cristian añade el registro CNAME que Vercel indique. Mientras, la app se prueba en su dirección `*.vercel.app`.

- [x] **Paso 9: Commit y subida.**

```bash
git add .gitignore PLAN.md maqueta.html tareas.md eternity.png specs .specify app/.env.example && git commit -m "docs: plan y especificación de Eternity OS" && git push -u origin main
```

Esperado: el repositorio en GitHub tiene el plan y la maqueta, y **ningún** archivo `.env.local` ni `secretos.env` (`git ls-files | grep -c "env.local\|secretos"` da 0).

---

### Tarea 1: Armazón, base de datos y código compartido

**Archivos:**
- Crear: `app/package.json`, `app/tsconfig.json`, `app/eslint.config.mjs`, `app/vitest.config.mts`, `app/next.config.ts`, y `.github/workflows/tests.yml` en la raíz del repositorio, con `working-directory: app`
- Crear: `app/supabase/migrations/20261113000000_inicio.sql`, `app/scripts/sembrar.mjs`
- Crear: todo `app/src/lib/` de `contracts/codigo-compartido.md` y `app/src/proxy.ts`
- Crear: `app/src/app/globals.css`, `app/src/app/layout.tsx`, `app/public/marca/eternity.png`
- Tests: `app/tests/unit/cifrado.test.ts`, `formato.test.ts`, `datos.test.ts`, `app/tests/integracion/permisos.test.ts`

**Interfaces:**
- Usa: `VENTAS/app` como fuente para copiar (`package.json`, `src/lib/cifrado.ts`, `src/lib/resultado.ts`, `src/lib/supabase/`, `src/proxy.ts`, `tests.yml`).
- Produce: todo `contracts/codigo-compartido.md` menos las piezas de pantalla, y el esquema de `data-model.md`. Además `SKILLS` en `constantes.ts` (maqueta 877-884), `useSinLeer(): Record<string, number>` en `src/lib/datos/sin-leer.ts` (mensajes de otros posteriores a mi `lecturas.leido_hasta`, por canal; lo usa la barra lateral) y `marcarLeido(personaId: string, canal: string): Promise<void>` en el mismo archivo (la tabla `lecturas` no tiene cambios en vivo: esta función pone al día el contador al momento), `<ProveedorPerfiles perfiles yo>` en `src/lib/datos/perfiles.ts` (lo monta `(panel)/layout.tsx`; sin él `usePerfiles` no funciona), `urlSegura(url: string): boolean` en `src/lib/formato.ts`, y en `src/lib/datos/nucleo.ts` (lo usan `useTareas` y `useColeccion` por dentro): `guardarCambios<T>(actualizar: (id: string, cambios: Partial<T>) => Promise<{ error: unknown }>, id: string, cambios: Partial<T>): Promise<void>`, `alVolver(estado: "visible" | "hidden", recargar: () => void): void` y `valorCociente(filas: Record<string, number>[], clave: string): number | null`.

- [x] **Paso 1: Crear la app.** Copiar la configuración de `VENTAS/app` dejando solo estas dependencias: `next`, `react`, `react-dom`, `@supabase/ssr`, `@supabase/supabase-js`, `lucide-react`, `server-only`; y de desarrollo: `tailwindcss`, `@tailwindcss/turbopack`, `typescript`, `vitest`, `eslint`, `eslint-config-next`, `@types/*`. Mismas versiones que ventas.

```bash
cd app && npm install && npx tsc --noEmit
```

Esperado: sin errores.

- [x] **Paso 2: Tests que fallan** (`formato.test.ts`; los valores salen de las autocomprobaciones de la maqueta, líneas 2943-2951).

```ts
import { expect, test } from "vitest";
import { dmId, docTipoDe, isoDe, tipoDe, urlSegura } from "@/lib/formato";

test("dmId ordena las dos claves", () => expect(dmId("J", "C")).toBe("dm:C-J"));
test("isoDe", () => expect(isoDe(new Date(2026, 0, 5))).toBe("2026-01-05"));
test("docTipoDe", () => {
  expect(docTipoDe("https://docs.google.com/document/d/x")).toBe("doc");
  expect(docTipoDe("https://docs.google.com/spreadsheets/d/x")).toBe("sheet");
  expect(docTipoDe("https://docs.google.com/presentation/d/x")).toBe("slide");
  expect(docTipoDe("https://drive.google.com/drive/u/0/folders/x")).toBe("carpeta");
  expect(docTipoDe("https://drive.google.com/file/d/x")).toBe("archivo");
  expect(docTipoDe("https://notion.so/x")).toBe("notion");
  expect(docTipoDe("https://x.com/a.pdf")).toBe("pdf");
});
test("tipoDe", () => {
  expect(tipoDe("https://www.loom.com/share/x")).toBe("loom");
  expect(tipoDe("https://drive.google.com/x")).toBe("drive");
  expect(tipoDe("https://youtu.be/x")).toBe("video");
});
test("urlSegura solo deja https", () => {
  expect(urlSegura("https://loom.com/x")).toBe(true);
  expect(urlSegura("javascript:alert(1)")).toBe(false);
  expect(urlSegura("http://x.com")).toBe(false);
});
```

`cifrado.test.ts`:

```ts
import { beforeAll, expect, test } from "vitest";
import { randomBytes } from "node:crypto";
import { cifrar, descifrar } from "@/lib/cifrado";

beforeAll(() => { process.env.CLAVE_CIFRADO = randomBytes(32).toString("base64"); });
test("ida y vuelta", () => {
  const c = cifrar("Gh!-real-4821");
  expect(c.startsWith("v1:")).toBe(true);
  expect(c).not.toContain("Gh!-real-4821");
  expect(descifrar(c, "la contraseña")).toBe("Gh!-real-4821");
});
test("con otra clave maestra da error claro", () => {
  const c = cifrar("x");
  process.env.CLAVE_CIFRADO = randomBytes(32).toString("base64");
  expect(() => descifrar(c, "la contraseña")).toThrow("Hay que volver a pegar la contraseña");
});
```

`datos.test.ts` (funciones puras de `src/lib/datos/nucleo.ts`, sin navegador ni red):

```ts
import { expect, test, vi } from "vitest";
import { alVolver, guardarCambios, valorCociente } from "@/lib/datos/nucleo";

test("guardarCambios manda solo los campos cambiados", async () => {
  const actualizar = vi.fn().mockResolvedValue({ error: null });
  await guardarCambios(actualizar, "M1", { estado: "curso" });
  expect(actualizar).toHaveBeenCalledWith("M1", { estado: "curso" });
});
test("al volver a la pestaña se vuelven a pedir los datos; al esconderla, no", () => {
  const recargar = vi.fn();
  alVolver("visible", recargar);
  alVolver("hidden", recargar);
  expect(recargar).toHaveBeenCalledTimes(1);
});
test("valor de un cociente = suma ÷ suma", () => {
  expect(valorCociente([{ gasto: 10, leads: 2 }, { gasto: 20, leads: 8 }], "cpl")).toBe(3);
});
test("sin filas en el rango devuelve null", () => expect(valorCociente([], "cpl")).toBeNull());
```

- [x] **Paso 3: Ver que fallan.**

```bash
npm run test:unit
```

Esperado: FALLA con «Cannot find module '@/lib/formato'».

- [x] **Paso 4: Escribir `src/lib/`** con las firmas exactas de `contracts/codigo-compartido.md`. `cifrado.ts` y `resultado.ts` se copian de ventas sin tocar. `formato.ts` y `constantes.ts` se pasan de la maqueta (líneas 756-768, 1067-1091, 1153-1167, 1863-1873, 2051, 2418-2422).

- [x] **Paso 5: Ver que pasan.**

```bash
npm run test:unit
```

Esperado: todos en verde.

- [x] **Paso 6: La migración**, con las tablas, reglas por fila, disparadores (`actualizado_en`, `hecho_en`), el cajón `archivos` y los cambios en vivo de `data-model.md`.

- [x] **Paso 7: Test de integración de permisos** (`tests/integracion/permisos.test.ts`; corre en GitHub).

```ts
test("sin sesión no se leen tareas", async () => expect((await anonimo.from("tareas").select()).data).toEqual([]));
test("Thiago no lee un directo de Cristian y José", async () =>
  expect((await thiago.from("mensajes").select().eq("canal", "dm:C-J")).data).toEqual([]));
test("José no lee una nota personal de Cristian", async () =>
  expect((await jose.from("elementos").select().eq("tipo", "nota_personal")).data).toEqual([]));
test("nadie lee claves ni conexiones desde el navegador", async () => {
  expect((await cristian.from("claves").select()).data).toEqual([]);
  expect((await cristian.from("conexiones").select()).data).toEqual([]);
});
test("José no puede cambiar un aviso (solo el admin)", async () =>
  expect((await jose.from("elementos").update({ datos: {} }).eq("tipo", "aviso").select()).data).toEqual([]));
```

- [x] **Paso 8: Aplicar la migración en la nube** (la lanza Claude con la CLI).

```bash
supabase link --project-ref <ref> && supabase db push
```

Esperado: «Finished supabase db push». En el panel aparecen las 10 tablas.

- [x] **Paso 9: `scripts/sembrar.mjs`.** Crea los 3 usuarios (contraseña temporal aleatoria, escrita en `app/scripts/salida/accesos.csv`, que no se sube), sus perfiles, las 4 `subareas`, las 51 tareas de `tareas.md` **sin fecha** (M3 con `repeticion` «cada semana» y M5 «cada día»), los 12 sistemas, `config_dailys` y 2 avisos apagados. Sin `--confirmar` solo cuenta.

```bash
node --env-file=.env.local scripts/sembrar.mjs
```

Esperado: «Se crearían: 3 usuarios, 4 subáreas, 51 tareas, 12 sistemas».

```bash
node --env-file=.env.local scripts/sembrar.mjs --confirmar
```

Esperado: «Hecho». Lanzarlo dos veces no duplica nada.

- [x] **Paso 10: Commit.**

```bash
git add app .github && git commit -m "feat: armazón, base de datos y código compartido"
```

---

### Tarea 2: Entrar, armazón de pantalla y tablero en vivo (punta a punta)

**Archivos:**
- Crear: `app/src/app/login/{page.tsx,formulario.tsx,acciones.ts}`, `app/src/app/(panel)/layout.tsx`
- Crear: una `page.tsx` por ruta de `contracts/codigo-compartido.md`; las no hechas, con `<EnConstruccion />`
- Crear: `app/src/app/(panel)/departamento/[d]/page.tsx` con la pestaña Tablero
- Crear: todo `app/src/components/` compartido del contrato
- Crear **los huecos**: archivos en su ruta final, con su firma final y un cuerpo mínimo marcado con el comentario `// HUECO`, ya montados donde van. Cada uno lo rellena después **un solo agente** (tabla «Quién toca qué»)
- Test: `app/tests/unit/tablero.test.ts`

**Interfaces:**
- Usa: `useTareas`, `usePerfiles`, `sesion`, `constantes`, `formato` (Tarea 1).
- Produce: `<Tablero tareas alAbrir />`, `<TarjetaTarea tarea />`, `<Avatar />`, `<Pila />`, `<ChipDepartamento />`, `<ChipPrioridad />`, `<Modal />`, `<Portal />`, `toast()`, `<BarraLateral />`, los huecos del paso 5b, y `entrar(clave: ClavePersona, contrasena: string): Promise<Resultado<null>>`.

- [x] **Paso 1: Test que falla** (`tablero.test.ts`).

```ts
import { columnas, ordenFoco } from "@/components/tablero";
const t = (id: string, estado: Estado, prioridad: 1 | 2 | 3, bloqueo = "") => ({ id, estado, prioridad, bloqueo }) as Tarea;

test("reparte por estado", () => {
  const c = columnas([t("M1", "pendiente", 1), t("M2", "curso", 2), t("M3", "hecho", 3)]);
  expect(c.pendiente.map((x) => x.id)).toEqual(["M1"]);
  expect(c.curso.map((x) => x.id)).toEqual(["M2"]);
  expect(c.hecho.map((x) => x.id)).toEqual(["M3"]);
});
test("orden de foco: sin bloqueo antes, en curso antes, prioridad alta antes", () => {
  const xs = [t("A", "pendiente", 1, "frenada"), t("B", "pendiente", 2), t("C", "curso", 3)].sort(ordenFoco);
  expect(xs.map((x) => x.id)).toEqual(["C", "B", "A"]);
});
```

- [x] **Paso 2: Ver que falla.** `npm run test:unit` → FALLA con «Cannot find module '@/components/tablero'».

- [x] **Paso 3: Login** como en la maqueta (692-716, 1112-1149): pantalla de carga, 3 perfiles, contraseña, «Entrar». `entrar` busca el email del perfil elegido y llama a `signInWithPassword`; si falla devuelve «Contraseña incorrecta». Sin el texto «Maqueta: vale cualquier contraseña».

- [x] **Paso 4: Armazón** (718-741, 1151-1213): barra lateral con grupos plegables y contadores reales, cabecera con buscador, tema y campana (los tres como botones sin función todavía; los rellena el agente B), menú móvil. Administración solo si `yo.es_admin`.

- [x] **Paso 5: Tablero** (1331-1368): 3 columnas, tarjeta de tarea, arrastrar y soltar que llama a `cambiarTarea(id, { estado })`, y `columnas` y `ordenFoco` como funciones exportadas.

- [x] **Paso 5b: Crear los huecos** y montarlos. Así ningún agente de la tanda paralela crea un archivo que otro también necesita.

| Archivo (hueco) | Firma | Dónde queda montado | Lo rellena |
|---|---|---|---|
| `components/tareas/ficha.tsx` | `abrirTarea(id: string): void` y `<FichaTarea />` (donde se dibuja la ficha) | `abrirTarea` en el tablero y la tarjeta; `<FichaTarea />` en `(panel)/layout.tsx` | A |
| `components/tareas/nueva.tsx` | `nuevaTarea(pre?: Partial<Tarea>): void` y `<VentanaNuevaTarea />` | `nuevaTarea` en el tablero vacío; `<VentanaNuevaTarea />` en `(panel)/layout.tsx` | A |
| `components/tareas/menciones.ts` | `mencionados(texto, perfiles): ClavePersona[]` (devuelve `[]`) | — | A |
| `components/cabecera/buscador.tsx`, `notificaciones.tsx`, `tema.tsx` | `<Buscador />`, `<Notificaciones />`, `<Tema />` | Cabecera del armazón | B |
| `components/avisos-entrada.tsx` | `<AvisosEntrada />` | `(panel)/layout.tsx` | C |
| `components/documentos/documentos.tsx` | `<Documentos d />` | — | C |
| `components/metricas/departamento.tsx`, `banda.tsx` | `<MetricasDepartamento d />`, `<BandaMetricas d />` | `departamento/[d]/page.tsx` | H |

- [x] **Paso 6: Ver que pasan** los tests y que compila.

```bash
npm run test:unit && npm run build
```

Esperado: todo en verde y «Compiled successfully».

- [ ] **Paso 7: Publicar.**

```bash
git add app && git commit -m "feat: login, armazón y tablero en vivo" && git push
```

Esperado: Vercel publica y `https://os.eternity.llc/login` carga. Antes de subir, en `localhost`: Cristian entra con su perfil en el navegador integrado; Claude comprueba que se ve el tablero, mueve M1 y, con un script desde el servidor, cambia otra tarea y mide que la pantalla se pone al día sola en menos de 2 s.

- [ ] **Paso 8: Comprobación de Cristian (parada), en la app real con las cuentas reales.** Los puntos 1 y 2 de `quickstart.md`: entrar con tu email, contraseña mala no entra, mover «M1» y verla cambiar en el navegador de José en menos de 2 s, y que dos cambios a la vez en campos distintos se conservan. **Hasta tu «visto» no arranca nada más.**

---

## Tanda paralela: 8 agentes (Tareas A a H)

Uno por tarea, **en 2 tandas de 4** por la RAM del Mac (8 GB): tanda 1 `A`, `C`, `H`, `B`; tanda 2 `D`, `E`, `F`, `G`. La tanda 2 arranca cuando acaba la 1. Todos: `git worktree add ../os-<letra> -b tarea-<letra>`, enlazan el `node_modules` de la carpeta principal (`ln -s "<raíz>/app/node_modules" node_modules`; sin `npm ci`), y al terminar `npx tsc --noEmit && npm run lint && npm run test:unit` en verde antes del commit. **Sin comprobar:** que `tsc`, `eslint` y `vitest` funcionen con el `node_modules` enlazado; si fallan por eso, el agente para y lo dice.

### Reglas para que no se pisen

1. **Cada agente crea o cambia solo los archivos de la columna «Suyos»** de la tabla de abajo. Cualquier otro archivo es de solo lectura. Si necesita cambiar uno ajeno o uno compartido, **para y lo dice en su informe**; no lo toca.
2. **Lo que necesita de otro agente ya existe como hueco** (Tarea 2, paso 5b): se importa de su ruta final y se usa tal cual. Nadie crea un archivo de la carpeta de otro.
3. **Nadie toca** `package.json` (sin dependencias nuevas), `supabase/` (sin migraciones), `src/lib/` (salvo los archivos nuevos que la tabla le da), `globals.css`, `(panel)/layout.tsx` ni `components/` compartidos.
4. **Ningún agente arranca `npm run dev` ni `npm run build`** (la RAM del Mac no da). Su paso «Comprobar en el navegador» queda como lista escrita en su informe y lo hace Claude en la Tarea 11, en `localhost` con la sesión de Cristian.
5. **Todos comparten la misma base de la nube.** Los datos de prueba llevan el prefijo `PRUEBA-<letra>` en el título o nombre y el agente los borra al acabar. Nadie cambia ni borra las 51 tareas reales, salvo moverlas de estado y devolverlas.
6. **Nadie hace `git push` ni une ramas.** Solo commits en su rama. Unir es la Tarea 11.
7. **`app/.env.local` no está en git:** cada agente lo copia de la carpeta principal a su copia de trabajo antes de arrancar (`cp "<raíz>/app/.env.local" app/.env.local`). No lo enseña ni lo sube.

### Quién toca qué

Comprobado el 13 nov 2026 con un guion sobre este plan: 105 archivos declarados y **ninguno aparece en dos tareas de la tanda**. Los dos únicos archivos compartidos entre tareas (`ficha.tsx` y `departamento/[d]/page.tsx`) nacen en la Tarea 2 y después los cambia un solo agente.

| Agente | Suyos (crea o cambia) | Usa de otro agente (ya existe como hueco) | Otro agente usa de él |
|---|---|---|---|
| A | `components/tareas/*` (incluidos los huecos `ficha`, `nueva`, `menciones`), `(panel)/tareas/` | — | `abrirTarea`, `nuevaTarea`, `mencionados` → B, D, F, G |
| B | `(panel)/inicio/`, `components/cabecera/*` | `abrirTarea` (A) | — |
| C | `components/departamento/*`, `components/documentos/*`, `components/avisos-entrada.tsx`, y **es el único que cambia** `(panel)/departamento/[d]/page.tsx` | `<MetricasDepartamento>`, `<BandaMetricas>` (H) | `<Documentos>` → E |
| D | `(panel)/lanzamientos/`, `components/lanzamientos/*` | `abrirTarea`, `nuevaTarea` (A) | — |
| E | `(panel)/recursos/`, `components/recursos/*`, `lib/claves.ts` | `<Documentos>` (C) | — |
| F | `(panel)/chat/`, `components/chat/*`, `lib/datos/mensajes.ts` | `mencionados`, `nuevaTarea` (A) | — |
| G | `(panel)/dailys/`, `(panel)/sops/`, `components/dailys/*`, `components/sops/*` | `nuevaTarea` (A) | — |
| H | `(panel)/admin/`, `(panel)/perfil/`, `components/admin/*`, `components/metricas/*`, `lib/conexiones/*`, `api/cron/metricas/`, `vercel.json` | — | `<MetricasDepartamento>`, `<BandaMetricas>` → C |

Cada agente, además, sus propios archivos de `tests/`. El contador de mensajes sin leer del menú no lo hace F: `useSinLeer()` viene de la Tarea 1.

**Riesgo que queda:** mientras no se junten, un agente prueba su pantalla con el hueco del otro (por ejemplo, D pulsa una tarea y no se abre la ficha). Eso se comprueba de verdad en la Tarea 11.

### Tarea A: Ficha de tarea, nueva tarea y Mis tareas

**Archivos:**
- Crear: `app/src/components/tareas/{ficha.tsx,nueva.tsx,campos.tsx,menciones.ts}`, `app/src/app/(panel)/tareas/page.tsx`, `app/src/components/tareas/notas.tsx`
- Test: `app/tests/unit/tareas.test.ts`

**Interfaces:**
- Usa: `useTareas`, `useActividad`, `useColeccion<NotaPersonal>("nota_personal", { mio: true })`, `useColeccion<Foco>("foco", { mio: true })`, `notificar`, `<Modal>`.
- Produce: `abrirTarea(id: string): void`, `nuevaTarea(pre?: Partial<Tarea>): void`, `mencionados(texto: string, perfiles): ClavePersona[]`, `siguienteId(d: Departamento, ids: string[]): string`.

- [x] **Paso 1: Test que falla.**

```ts
test("mencionados saca las personas con @", () =>
  expect(mencionados("@José mira esto, y @Thiago también", perfiles)).toEqual(["J", "T"]));
test("no menciona a quien no existe", () => expect(mencionados("@Pedro hola", perfiles)).toEqual([]));
test("siguienteId sigue la numeración del departamento", () => {
  expect(siguienteId("mk", ["M1", "M18", "V9"])).toBe("M19");
  expect(siguienteId("fu", [])).toBe("F1");
});
```

- [x] **Paso 2:** `npm run test:unit` → FALLA con «Cannot find module».
- [x] **Paso 3: Escribir `menciones.ts`** con esas dos funciones. → tests en verde.
- [x] **Paso 4: Ficha** (maqueta 1370-1531): estado, prioridad, responsables, fecha, subárea, bloqueo, repetición, descripción, subtareas, adjuntos (enlace con `urlSegura` o archivo al cajón `archivos`), comentarios y actividad. Cada cambio llama a `cambiarTarea` con solo ese campo y a `registrar`. Un comentario con menciones llama a `notificar`. Cambiar responsables notifica a los nuevos; poner un bloqueo, a los responsables.
- [x] **Paso 5: Nueva tarea** (1533-1566) con `siguienteId`.
- [x] **Paso 6: Mis tareas** (1621-1670): tabla ordenable, foco del día y notas personales.
- [ ] **Paso 7: Comprobar en el navegador** con dos cuentas: crear una tarea, subtarea, comentario «@José revisa» → a José le llega la notificación; la nota personal de Cristian no sale en la cuenta de José; en 375 px se cambia el estado desde la ficha.
- [x] **Paso 8:** `git add app && git commit -m "feat: ficha de tarea, nueva tarea y mis tareas"`

### Tarea B: Inicio, buscador, notificaciones y tema

**Archivos:**
- Crear: `app/src/app/(panel)/inicio/page.tsx`, `app/src/components/cabecera/{buscador.tsx,notificaciones.tsx,tema.tsx,busqueda.ts}`
- Test: `app/tests/unit/busqueda.test.ts`

**Interfaces:**
- Usa: `useTareas`, `useColeccion` (`lanzamiento`, `pieza`, `sop`, `documento`), `usePerfiles`, `ordenFoco`, `<TarjetaTarea>`, `abrirTarea`, tabla `notificaciones`.
- Produce: `buscar(texto: string, fuentes): Resultado[]` y los tres botones de la cabecera.

- [x] **Paso 1: Test que falla.**

```ts
test("busca sin acentos ni mayúsculas", () =>
  expect(buscar("estrategia", { tareas: [{ id: "M10", titulo: "Estrategia del lanzamiento" }] })[0].id).toBe("M10"));
test("busca por código de tarea", () => expect(buscar("m10", { tareas: [{ id: "M10", titulo: "x" }] })).toHaveLength(1));
test("texto vacío no devuelve nada", () => expect(buscar("", { tareas: [{ id: "M1", titulo: "x" }] })).toEqual([]));
```

- [x] **Paso 2:** FALLA con «Cannot find module». **Paso 3:** escribir `busqueda.ts`. → verde.
- [x] **Paso 4: Inicio** (1568-1620): portada con saludo y fecha, «Mi día» con las 3 primeras de `ordenFoco`, «Después», tarjeta del lanzamiento más cercano, departamentos con sus cuentas y bloqueos del equipo.
- [x] **Paso 5: Buscador ⌘K** (2846-2899), **panel de notificaciones** (2900-2917) con «Marcar todo como leído» y en vivo, **tema** con la cookie `eternity_tema` (manual de marca 8.3) y **Escape** cierra la ventana de encima (2921-2933).
- [ ] **Paso 6: Comprobar:** Inicio enseña tus 3 tareas reales; ⌘K encuentra «M10»; al abrir la campana el número baja; el tema se mantiene al recargar.
- [x] **Paso 7:** `git commit -m "feat: inicio, buscador, notificaciones y tema"`

### Tarea C: Departamentos (menos Tablero y Métricas)

**Archivos:**
- Crear: `app/src/components/departamento/{pestanas.tsx,calendario.tsx,lista.tsx,subareas.tsx,herramientas.tsx,marca.tsx,mision.tsx}`, `app/src/components/documentos/{documentos.tsx,carpetas.tsx,orden.ts}`, `app/src/components/avisos-entrada.tsx`
- Modificar: `app/src/app/(panel)/departamento/[d]/page.tsx` (añadir las pestañas; la de Métricas monta `<MetricasDepartamento d />` del agente H, que hasta juntarse es un hueco)
- Test: `app/tests/unit/documentos.test.ts`

**Interfaces:**
- Usa: `useColeccion` (`evento`, `documento`, `carpeta`, `subareas`, `mision`, `aviso`, `aviso_visto`), `useTareas`, `docTipoDe`, `<Tablero>`.
- Produce: `<Documentos d />` (lo reutiliza el agente E en Recursos › Documentos) y `ordenarDocs(xs, modo)`.

- [x] **Paso 1: Test que falla** (de la autocomprobación 2947).

```ts
test("los favoritos van primero y luego por nombre", () => {
  const xs = [{ n: "b" }, { n: "A" }, { n: "z", fav: true }];
  expect(ordenarDocs(xs, "az").map((x) => x.n).join("")).toBe("zAb");
});
```

- [x] **Paso 2:** FALLA. **Paso 3:** escribir `orden.ts`. → verde.
- [x] **Paso 4: Pestañas** Calendario (1671-1780), Lista y subáreas editables (1781-1823), Herramientas (1825-1849), Documentos con carpetas, favoritos, orden, buscador y «Mover a» (2301-2416) y Marca (2754-2764).
- [x] **Paso 5: Misión de hoy** con puntos, nivel y racha (1883, 1916-1952) calculados de las tareas reales hechas; sin puntos de partida inventados (`XP_BASE` = 0).
- [x] **Paso 6: Ventana de mensajes al entrar** (2600-2618): lee `aviso` y marca `aviso_visto`.
- [x] **Paso 7 (queda como lista en el informe del agente C; lo hace el coordinador en la Tarea 11): Comprobar** con dos cuentas: nota en el calendario de Ventas y moverla de día; carpeta nueva y un documento dentro; renombrar una subárea y que las tareas la conserven.
- [x] **Paso 8:** `git commit -m "feat: pestañas de departamento, documentos y misión"`

### Tarea D: Lanzamientos

**Archivos:**
- Crear: `app/src/app/(panel)/lanzamientos/page.tsx`, `app/src/components/lanzamientos/{selector.tsx,resumen.tsx,calendario.tsx,checklist.tsx,fases.ts}`
- Test: `app/tests/unit/fases.test.ts`

**Interfaces:**
- Usa: `useColeccion` (`lanzamiento`, `pieza`, `check_lanzamiento`), `useTareas`, `<Tablero>`, `isoDe`.
- Produce: `fasesDe(ini: string, fin: string): [nombre: string, desde: string | null, hasta: string][]`.

- [x] **Paso 1: Test que falla** (valores de la maqueta con Black Friday, 24-27 nov).

```ts
test("las 4 fases de un lanzamiento del 24 al 27 nov", () =>
  expect(fasesDe("2026-11-24", "2026-11-27")).toEqual([
    ["Preparación", null, "2026-11-16"],
    ["Calentamiento", "2026-11-17", "2026-11-23"],
    ["En directo", "2026-11-24", "2026-11-27"],
    ["Cierre", "2026-11-28", "2026-11-30"],
  ]));
```

- [x] **Paso 2:** FALLA. **Paso 3:** escribir `fases.ts` (maqueta 2058-2062). → verde.
- [x] **Paso 4: Las 7 pestañas** (2045-2229): selector con crear, editar y borrar; Resumen; Calendario con las piezas de los 3 canales y arrastrar de día; Historias, Reels y WhatsApp; Checklist por día; Tareas del lanzamiento.
- [x] **Paso 5: Comprobar:** (sin navegador: queda como lista en el informe del agente D, la hace el coordinador en la Tarea 11) crear «Black Friday» del 24 al 27 nov, añadir una pieza de historias y moverla de día, marcar un punto del checklist; lo ve la otra cuenta.
- [x] **Paso 6:** `git commit -m "feat: lanzamientos"`

### Tarea E: Recursos y contraseñas cifradas

**Archivos:**
- Crear: `app/src/app/(panel)/recursos/page.tsx`, `app/src/components/recursos/{carpetas.tsx,landings.tsx,sistemas.tsx,claves.tsx,formularios.tsx}`, `app/src/lib/claves.ts`
- Tests: `app/tests/unit/claves.test.ts`, `app/tests/integracion/claves.test.ts`

**Interfaces:**
- Usa: `useColeccion` (`landing`, `sistema`, `carpeta_recurso`), `<Documentos>` (hueco de C), `cifrar`, `descifrar`, `sesion`, cliente `admin`.
- Produce: las 4 acciones de `contracts/servidor-y-conexiones.md` y `puedeVer(clave: ClavePersona, quienVe: ClavePersona[]): boolean`.

- [x] **Paso 1: Tests que fallan.**

```ts
test("puedeVer", () => {
  expect(puedeVer("C", ["C", "J"])).toBe(true);
  expect(puedeVer("T", ["C", "J"])).toBe(false);
});
```

Integración:

```ts
test("Thiago no ve en la lista una clave solo de Cristian", async () => {
  const { dato } = await comoCristian(() => guardarClave({ servicio: "Vercel", usuario: "dev@x", secreto: "S3creta!", quien_ve: ["C"] }));
  expect((await comoThiago(listarClaves)).dato).toEqual([]);
  expect(await comoThiago(() => verClave(dato.id))).toEqual({ ok: false, error: "No tienes acceso a esta contraseña" });
});
test("en la base queda cifrada", async () =>
  expect((await admin.from("claves").select("secreto_cifrado").single()).data.secreto_cifrado).toMatch(/^v1:/));
test("Cristian la recupera igual", async () => expect((await comoCristian(() => verClave(id))).dato).toBe("S3creta!"));
```

- [x] **Paso 2:** FALLAN. **Paso 3:** escribir `src/lib/claves.ts`. → verde el unitario.
- [x] **Paso 4: Las 4 pestañas** (2765-2845): carpetas por pestaña con «Mover a»; Landings con vista previa; Sistemas con «Abrir»; Contraseñas con ojo (pide `verClave` al pulsar) y copiar; Documentos monta `<Documentos>`.
- [x] **Paso 5: Formularios nuevos** (no están en la maqueta, RF-016): añadir y editar landing (nombre, etiqueta, enlace, variantes), sistema (nombre, descripción, color, quién tiene acceso, enlace) y contraseña (servicio, usuario, contraseña, quién la ve). Con `<Modal>`, `campo` y `etiqueta-campo`.
- [x] **Paso 6: Comprobar** el punto 4 de `quickstart.md`. (Sin navegador en la tanda: queda como lista en el informe del agente E; lo hace el coordinador en la Tarea 11.)
- [x] **Paso 7:** `git commit -m "feat: recursos y contraseñas cifradas"`

### Tarea F: Chat

**Archivos:**
- Crear: `app/src/app/(panel)/chat/page.tsx`, `app/src/components/chat/{canales.tsx,mensajes.tsx,mensaje.tsx,redactar.tsx,chat.ts}`, `app/src/lib/datos/mensajes.ts`
- Tests: `app/tests/unit/chat.test.ts`

**Interfaces:**
- Usa: tablas `mensajes` y `lecturas`, `usePerfiles`, `useSinLeer` y `marcarLeido` (Tarea 1; marcar leído siempre con `marcarLeido`), `dmId`, `mencionados` y `nuevaTarea` (huecos de A), `notificar`.
- Produce: `useMensajes(canal: string): { mensajes: Mensaje[]; enviar(texto: string, respondeA?: string): Promise<void>; reaccionar(id: string, r: "visto" | "hecho" | "ok"): Promise<void> }`; `canalesDe(yo: ClavePersona): string[]`, `trozos(texto: string): Trozo[]`.

- [x] **Paso 1: Test que falla.**

```ts
test("canalesDe: los 6 canales y mis 2 directos", () =>
  expect(canalesDe("C")).toEqual(["general", "mk", "ve", "de", "fu", "lanz", "dm:C-J", "dm:C-T"]));
test("trozos parte menciones y códigos de tarea, y no interpreta HTML", () =>
  expect(trozos("<b>hola</b> @José mira M10")).toEqual([
    { tipo: "texto", v: "<b>hola</b> " }, { tipo: "mencion", v: "José" },
    { tipo: "texto", v: " mira " }, { tipo: "tarea", v: "M10" },
  ]));
```

- [x] **Paso 2:** FALLA. **Paso 3:** escribir `chat.ts`. → verde.
- [x] **Paso 4: Chat** (2418-2478): lista de canales y directos con contador, mensajes con hora, hilos, reacciones, menciones, «Pasar a tarea», y marcar leído al abrir el canal. En vivo. Cada `Trozo` se pinta como texto de React.
- [ ] **Paso 5: Comprobar** (sin hacer: sin `npm run dev` en los agentes; lo hace el coordinador en la Tarea 11) con tres cuentas: mensaje en #general aparece en la otra sin recargar y sube el contador del menú; el directo Cristian-José no lo ve Thiago; escribir `<img src=x onerror=alert(1)>` se ve como texto.
- [x] **Paso 6:** `git commit -m "feat: chat en vivo"`

### Tarea G: Dailys y SOPs

**Archivos:**
- Crear: `app/src/app/(panel)/dailys/page.tsx`, `app/src/components/dailys/{calendario.tsx,grabaciones.tsx,dailys.ts}`, `app/src/app/(panel)/sops/page.tsx`, `app/src/components/sops/{sops.tsx,skills.tsx}`
- Test: `app/tests/unit/dailys.test.ts`

**Interfaces:**
- Usa: `useColeccion` (`daily`, `config_dailys`, `sop`), `nuevaTarea` (hueco de A), `tipoDe`, `urlSegura`.
- Produce: `tocaDaily(iso: string, cfg: ConfigDailys): boolean`, `horaDaily(iso: string, cfg: ConfigDailys): string`.

- [x] **Paso 1: Test que falla.**

```ts
const cfg = { hora: "09:30", canceladas: ["2026-11-17"], horas: { "2026-11-18": "11:00" }, extras: [] };
test("hay daily de lunes a viernes", () => {
  expect(tocaDaily("2026-11-16", cfg)).toBe(true);   // lunes
  expect(tocaDaily("2026-11-14", cfg)).toBe(false);  // sábado
});
test("un día cancelado no tiene daily", () => expect(tocaDaily("2026-11-17", cfg)).toBe(false));
test("la hora de un día suelto manda sobre la fija", () => {
  expect(horaDaily("2026-11-18", cfg)).toBe("11:00");
  expect(horaDaily("2026-11-19", cfg)).toBe("09:30");
});
```

- [x] **Paso 2:** FALLA. **Paso 3:** escribir `dailys.ts` (maqueta 2481-2483). → verde.
- [x] **Paso 4: Dailys** (2480-2598): calendario con la hora fija, cambiar o cancelar un día, llamadas extra, «Subir daily» (enlace, duración, quién estuvo, resumen, acuerdos) y «Pasar a tarea». El botón «Transcribir con Claude · próximamente» se queda igual, sin función.
- [x] **Paso 5: SOPs** (2242-2300): filtro por departamento, buscador, ficha con pasos, «Subir SOP». **Skills de Claude:** la lista fija de 6 de la maqueta (877-884), que ya está en `constantes` como `SKILLS` (Tarea 1).
- [x] **Paso 6: Comprobar** (queda como lista en el informe del agente G; lo hace el coordinador en la Tarea 11): subir una daily con un enlace de Loom y 2 acuerdos; pasar uno a tarea y verla en su tablero; subir un SOP con 3 pasos.
- [x] **Paso 7:** `git commit -m "feat: dailys y sops"`

### Tarea H: Administración, perfil, conexiones y métricas

**Archivos:**
- Crear: `app/src/app/(panel)/admin/{page.tsx,acciones.ts}`, `app/src/components/admin/{personas.tsx,mensajes.tsx,conexiones.tsx,metricas.tsx}`
- Crear: `app/src/app/(panel)/perfil/{page.tsx,acciones.ts}`
- Crear: `app/src/components/metricas/{departamento.tsx,banda.tsx,grafico.tsx,metricas.ts}`
- Crear: `app/src/lib/conexiones/{tipos.ts,dash.ts,meta-windsor.ts,meta-token.ts,claude.ts,gpt.ts,actualizar.ts}`, `app/src/app/api/cron/metricas/route.ts`, `app/vercel.json`
- Tests: `app/tests/unit/conexiones.test.ts`, `app/tests/unit/metricas.test.ts`

**Interfaces:**
- Usa: `soloAdmin`, `sesion`, `cifrar`, `descifrar`, cliente `admin`, `useMetricas`, `useColeccion` (`aviso`, `cabecera_metricas`, `meta_semana`), `usePerfiles`, `useTareas`.
- Produce: todo `contracts/servidor-y-conexiones.md` menos las contraseñas guardadas; `<MetricasDepartamento d />` y `<BandaMetricas d />` (los monta el agente C); `diferencia(actual: number | null, anterior: number | null, sentido): { pct: number; bueno: boolean | null } | null`; `filasDeFunnel(dia: string, f: Funnel): Fila[]`.

- [x] **Paso 1: Comprobar el MCP desde la terminal, antes de escribir nada.** Con el token real (lo pone Cristian en la variable `T`; no se escribe en el chat):

```bash
curl -s https://dashboard.eternity.llc/api/mcp -H "Authorization: $T" -H "Content-Type: application/json" -H "Accept: application/json, text/event-stream" -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"funnel","arguments":{"proyecto":"Maestria","periodo":"rango","desde":"2026-11-09","hasta":"2026-11-12"}}}'
```

Esperado: un JSON con `"llamadas"`. Si pide iniciar sesión antes (`initialize`) o da 401, **parar y avisar a Cristian**; las métricas de Ventas quedan «a mano» hasta resolverlo.

> **Hecho (agente H, 13 nov 2026):** 401 «No autorizado», también con `Bearer `. El archivo `dash-token.txt` no tiene el token: tiene el comando `pbpaste > … && chmod 600 …`. Ventas queda «a mano» hasta que Cristian guarde el token de verdad.
> **Repetido con el token bueno (13 nov):** HTTP 200, `application/json` (sin eventos); el funnel llega como texto JSON en `result.content[0].text`. `dash.probar` da ok y `dash.leer` del 12 nov da llam 8, agendas 2, cierres 0, fact 0, noshow 3. **Por revisar:** ese noshow 3 de un solo día es mayor que el 2 del rango del 9 al 12.

- [x] **Paso 2: Tests que fallan.**

```ts
test("filasDeFunnel pasa los campos a claves de métrica", () =>
  expect(filasDeFunnel("2026-11-12", { llamadas: 30, agendados: 5, ventas: 1, facturacion: 1997, noShow: 2, citasHechas: 3 })).toEqual([ // citasHechas no se usa
    { clave: "llam", fecha: "2026-11-12", valor: 30 }, { clave: "agendas", fecha: "2026-11-12", valor: 5 },
    { clave: "cierres", fecha: "2026-11-12", valor: 1 }, { clave: "fact", fecha: "2026-11-12", valor: 1997 },
    { clave: "noshow", fecha: "2026-11-12", valor: 2 },
  ]));
test("un 401 se devuelve como error, sin excepción", async () => {
  simularRespuesta(401);
  expect(await dash.probar("malo")).toEqual({ ok: false, error: "El dashboard rechazó el token (401)" });
});
test("conectar con una clave que no pasa la prueba no guarda nada", async () => {
  simularRespuesta(401);
  expect((await conectar("dash", null, "malo")).ok).toBe(false);
  expect(guardado).toBe(false);
});
test("si un conector falla, se guardan los demás y se apunta el error", async () => {
  const r = await actualizar({ dash: conectorRoto, meta: conectorCon([{ clave: "gasto", fecha: "2026-11-12", valor: 150 }]) }, 1);
  expect(r).toEqual({ filas: 1, errores: ["dash: sin respuesta"] });
});
test("diferencia: en una métrica inversa, bajar es bueno", () =>
  expect(diferencia(3, 4, "inv")).toEqual({ pct: -25, bueno: true }));
test("diferencia sin dato anterior es null", () => expect(diferencia(3, null, "")).toBeNull());
test("cambiar la contraseña con la actual mal da error", async () =>
  expect(await cambiarContrasena("mala", "NuevaClave2026")).toEqual({ ok: false, error: "La contraseña actual no es correcta" }));
```

- [x] **Paso 3:** FALLAN. **Paso 4:** escribir `conexiones/`, `metricas.ts` y las acciones con las firmas del contrato. → verde.
- [x] **Paso 5: Meta.** Buscar en la documentación oficial de Windsor.ai y de la API de Marketing de Meta los campos de gasto, leads y ThruPlays por día; escribir los dos conectores; probarlos con la clave real cuando Cristian la pegue. Lo que no se pueda probar con clave real se entrega marcado «sin probar» en el informe. **Hecho sin clave real: los dos conectores de Meta están sin probar.**
- [x] **Paso 6: Administración** (2230-2241, 2619-2695): Personas, Mensajes al entrar (editar y «Ver cómo queda»), Conexiones (4 tarjetas: Dashboard, Meta con sus dos vías, Claude, ChatGPT; sin el texto «simulado»), Métricas (elegir los 4 números y las 3 metas, y **«Apuntar a mano»**: métrica, día y valor) y un botón «Actualizar ahora».
- [x] **Paso 7: Métricas de departamento** (1850-2043): banda de 4 números con su diferencia y su chispa, pestaña Métricas con áreas, gráfico, tabla y metas. Todo desde `useMetricas`. Sin dato: «Sin datos». Los desgloses inventados de la maqueta (1878-1882) **no se hacen**: no hay de dónde sacarlos.
- [x] **Paso 8: Mi perfil** (2697-2752): nombre, foto (al cajón `archivos`) y cambiar contraseña.
- [x] **Paso 9: Tarea diaria** y `vercel.json` según el contrato.
- [ ] **Paso 10 (lo hace el coordinador en la Tarea 11): Comprobar** el punto 5 de `quickstart.md` y que José no ve Administración.
- [x] **Paso 11:** `git commit -m "feat: administración, perfil, conexiones y métricas"`

---

### Tarea 11: Juntar y repasar

**Archivos:**
- Modificar: solo lo necesario para resolver choques y quitar los huecos.

**Interfaces:**
- Usa: las ramas `tarea-a` … `tarea-h`.

- [x] **Paso 1: Unir** en este orden: `tarea-a`, `tarea-c`, `tarea-h`, `tarea-b`, `tarea-d`, `tarea-e`, `tarea-f`, `tarea-g`. Si hay choque en lo compartido, gana `main`.
- [x] **Paso 2: Comprobar que no queda ningún hueco** (cada uno lo rellenó su dueño; al unir las ramas ya están enlazados): `abrirTarea` y `nuevaTarea` (A) en B, D, F y G; `<Documentos>` (C) en E; `<MetricasDepartamento>` y `<BandaMetricas>` (H) en C; `mencionados` (A) en F.

```bash
grep -rn "EnConstruccion\|HUECO" app/src
```

Esperado: ninguna línea.

- [x] **Paso 3: Todo en verde.**

```bash
cd app && npx tsc --noEmit && npm run lint && npm run test:unit && npm run build
```

- [x] **Paso 4: Subir** y ver que GitHub pasa los tests de integración y Vercel publica.
- [x] **Paso 5 (con una cuenta; lo de dos cuentas pasa a la Tarea 12, Cristian 13 nov): Repaso completo** de `quickstart.md` (puntos 1 a 5) en `localhost` con la sesión de Cristian, en ordenador y en 375 px, en claro y en oscuro, con la maqueta al lado. Incluye las listas «Comprobar en el navegador» de los 8 informes. Lo que pide una segunda cuenta (José o Thiago) se prueba con script desde el servidor y con los tests de permisos, y Cristian lo repite con dos cuentas en la app publicada.
- [x] **Paso 6: Lista de diferencias con la maqueta** en este archivo, apartado «Pendiente tras el repaso». Lo pequeño se arregla ahí mismo; lo grande lo decide Cristian.
- [x] **Paso 7:** `git commit -m "chore: integración de las pantallas"`

### Tarea 12: Arranque real

- [ ] **Paso 1:** Cristian pega las claves reales en Administración › Conexiones y pulsa «Probar» en cada una.
- [ ] **Paso 2:** «Actualizar ahora» con 60 días y comparar una semana de Ventas con el dashboard.
- [ ] **Paso 3:** Cristian manda a José y a Thiago su contraseña temporal; entran, la cambian y mueven una tarea.
- [ ] **Paso 4:** Cristian borra `app/scripts/salida/accesos.csv`.
- [ ] **Paso 5: Prueba con dos cuentas a la vez** (Cristian y José en dos navegadores en `os.eternity.llc`): mensaje en #general aparece en el otro sin recargar y sube su contador; Thiago no ve el directo Cristian-José; la nota personal de uno no la ve el otro; mencionar a José en un comentario le llega a su campana; arrastrar una nota del calendario de Ventas a otro día y verla moverse en el otro.
- [ ] **Paso 6:** Cerrar en Supabase el registro de cuentas nuevas (Authentication → Sign In / Providers → «Allow new users to sign up» desactivado).

---

## Prompts para los agentes

Son 10 encargos en total y **como mucho 4 agentes a la vez** (RAM del Mac): las Tareas 0, 1 y 2 seguidas las hace Claude; 8 agentes para las Tareas A a H, en 2 tandas de 4; la Tarea 11 la hace Claude. La Tarea 12 es de Cristian.

`<raíz>` = `/Users/cristianortiz/PROYECTOS/GENERAL/GESTION EQUIPO`.

### Prompt 1 · Agente de arranque (Tareas 0, 1 y 2)

```text
Vas a construir la base de Eternity OS, una app interna para 3 personas. Trabaja en español de España.

Lee antes de tocar nada, enteros y en este orden:
1. <raíz>/PLAN.md
2. <raíz>/specs/001-eternity-os/ (spec.md, research.md, data-model.md, quickstart.md y los dos archivos de contracts/)
3. <raíz>/maqueta.html, las líneas que indica el «Mapa de la maqueta» para tus tareas
4. /Users/cristianortiz/PROYECTOS/GENERAL/VENTAS/app/docs/manual-branding-rojo.md

Tu encargo: ejecutar las Tareas 0, 1 y 2 de PLAN.md, en ese orden, paso a paso, marcando cada casilla al terminarla. Usa la skill superpowers:executing-plans.

Reglas:
- Sigue las «Reglas para todo el plan». La maqueta manda: mismos textos, tamaños y comportamiento.
- Cada paso de test: escribe el test, comprueba que falla, escribe el código, comprueba que pasa. No te saltes la comprobación de que falla.
- Ningún secreto en el chat, en el repositorio ni en un commit. Van a app/scripts/salida/secretos.env y a app/.env.local.
- La Tarea 0 crea un proyecto de Supabase y otro de Vercel con las CLI: Cristian ya lo autorizó. Si un comando pide algo que el plan no prevé (otra cuenta, un pago, borrar algo), para y pregunta.
- La Tarea 2 crea los huecos del paso 5b con su ruta y su firma exactas: de eso depende que 8 agentes trabajen después sin pisarse.
- Si algo del plan no se puede hacer como está escrito, para y dilo. No inventes una alternativa.

Terminas cuando la app está publicada, puedes entrar con la cuenta de Cristian, mover una tarea y verla cambiar en otro navegador con la cuenta de José. Ahí paras: Cristian tiene que dar su visto bueno antes de seguir.

Tu informe final, con lo malo primero: qué no funcionó, qué no pudiste probar con datos reales, qué pasos del plan cambiaste y por qué, la salida de `npm run test:unit` y `npm run build`, y la dirección publicada.
```

### Prompt 2 · Agentes de la tanda paralela (uno por tarea, de la A a la H)

El mismo texto para los 8, cambiando `{LETRA}` según la tabla.

```text
Vas a construir una parte de Eternity OS, una app interna para 3 personas. Otros 7 agentes construyen las demás partes (3 a la vez que tú). Trabaja en español de España.

Tu encargo: la Tarea {LETRA} de <raíz>/PLAN.md. Solo esa.

Prepara tu sitio:
1. cd "<raíz>" && git worktree add ../os-{LETRA} -b tarea-{LETRA}
2. cd ../os-{LETRA}/app && cp "<raíz>/app/.env.local" .env.local && ln -s "<raíz>/app/node_modules" node_modules
A partir de aquí trabajas solo dentro de esa carpeta os-{LETRA}.

Lee antes de tocar nada:
1. PLAN.md: «Reglas para todo el plan», «Mapa de la maqueta», «Tanda paralela» entera (reglas y tabla «Quién toca qué») y tu Tarea {LETRA}
2. specs/001-eternity-os/contracts/ (los dos archivos) y data-model.md
3. maqueta.html: las líneas que tu tarea indica. Es la especificación: copia sus textos, tamaños y comportamiento
4. /Users/cristianortiz/PROYECTOS/GENERAL/VENTAS/app/docs/manual-branding-rojo.md, apartados 2, 6 y 7

Reglas que no se rompen:
- Creas o cambias SOLO los archivos de tu fila en «Quién toca qué», más tus tests. Todo lo demás es de solo lectura.
- Lo que necesitas de otro agente ya existe como hueco (un archivo con el comentario // HUECO). Impórtalo de su ruta y úsalo tal cual; no lo rellenes ni lo copies.
- No tocas package.json, supabase/, src/lib/ (salvo lo que tu fila te da), globals.css ni el layout. Sin dependencias nuevas. Sin migraciones.
- Si necesitas cambiar algo que no es tuyo, PARA y dilo en tu informe. No lo cambies.
- Sigue los pasos de tu tarea en orden: test que falla, código, test que pasa. Usa las firmas exactas de «Interfaces».
- Un solo commit, al final de tu tarea. Sin pull request y sin revisor.
- No arranques npm run dev ni npm run build: el Mac tiene 8 GB de RAM y trabajan 4 agentes a la vez. Tu paso «Comprobar en el navegador» lo dejas escrito como lista en tu informe; lo hace el coordinador después. La base es la de verdad y la comparten los 8 agentes: tus datos de prueba llevan el prefijo PRUEBA-{LETRA} y los borras al acabar. No borres ni cambies las 51 tareas.
- Texto de usuarios siempre como texto de React. Enlaces guardados solo https.
- Solo commits en tu rama tarea-{LETRA}. Nada de git push ni de unir ramas.

Terminas cuando todos los pasos de tu tarea están marcados y esto acaba sin errores:
npx tsc --noEmit && npm run lint && npm run test:unit

Tu informe final, con lo malo primero: qué no funciona, qué no pudiste probar (sobre todo lo que depende del hueco de otro agente), en qué se diferencia tu pantalla de la maqueta, qué archivo ajeno habrías necesitado cambiar, la salida de los tres comandos y el id de tu último commit.
```

| Agente | `{LETRA}` | Tanda | Su tarea |
|---|---|---|---|
| 1 | `A` (rama `tarea-a`) | 1 | Ficha de tarea, nueva tarea y Mis tareas |
| 2 | `B` | 1 | Inicio, buscador, notificaciones y tema |
| 3 | `C` | 1 | Departamentos (menos Tablero y Métricas) |
| 4 | `D` | 2 | Lanzamientos |
| 5 | `E` | 2 | Recursos y contraseñas cifradas |
| 6 | `F` | 2 | Chat |
| 7 | `G` | 2 | Dailys y SOPs |
| 8 | `H` | 1 | Administración, perfil, conexiones y métricas |

Añadido solo para el agente H, al final de su prompt:

```text
Tu paso 1 es comprobar el MCP del dashboard con curl y el token real. El token lo pone Cristian en la variable T de tu terminal: pídeselo antes de empezar y no lo escribas en ningún archivo ni mensaje. Si la llamada no responde como dice el plan, para y avisa.
Los conectores de Meta se entregan sin probar con clave real (Cristian la dará después): dilo así en tu informe.
```

### Prompt 3 · Agente que junta (Tarea 11)

```text
Vas a juntar el trabajo de 8 agentes en Eternity OS y a comprobar que la app entera funciona. Trabaja en español de España.

Lee: <raíz>/PLAN.md entero, <raíz>/specs/001-eternity-os/quickstart.md y los 8 informes de los agentes (te los paso debajo).

Tu encargo: la Tarea 11 de PLAN.md, paso a paso, en la carpeta <raíz>, rama main.

Reglas:
- Une las ramas en el orden que dice el plan. Si hay un choque en un archivo compartido, gana main; si no sabes cuál es la versión buena, para y pregunta.
- No arregles a ciegas: cada fallo que encuentres, mira primero de qué tarea es y qué decía su informe.
- Recorre quickstart.md entero con dos cuentas, en ordenador y en 375 px de ancho, en claro y en oscuro, con la maqueta abierta al lado.
- Lo pequeño lo arreglas. Lo grande, o cualquier cosa que cambie lo que hace la app, lo apuntas en «Pendiente tras el repaso» de PLAN.md y lo decide Cristian.
- Al acabar, borra los datos con prefijo PRUEBA- que hayan quedado en la base.

Terminas cuando `npx tsc --noEmit && npm run lint && npm run test:unit && npm run build` acaba sin errores, GitHub pasa los tests de integración y la app publicada supera los puntos 1 a 5 de quickstart.md, o tienes escrita la lista exacta de lo que no los supera.

Tu informe final, con lo malo primero: qué puntos de quickstart.md no pasan, qué pantallas no coinciden con la maqueta, qué choques hubo al unir y cómo los resolviste, y qué no pudiste probar.

Informes de los 8 agentes:
[pegar aquí]
```

## Decisiones de Cristian (13 nov 2026)

| Tema | Decisión |
|---|---|
| Tecnología | Next.js, como el dashboard de ventas |
| Login | Email + contraseña, 3 cuentas, pantalla de perfiles de la maqueta |
| Conexiones | Dashboard de ventas, Meta Ads (las dos vías), Claude y ChatGPT. GHL descartado |
| Métricas | De su fuente, y a mano las que no la tienen |
| Base de datos | Proyecto nuevo de Supabase (plan de pago), creado por Claude con la CLI |
| Vercel | Proyecto nuevo en «Eternity Group», creado por Claude con la CLI |
| Alcance | Toda la maqueta de una vez, con agentes en paralelo; objetivo 2 horas |
| Tareas iniciales | Las 51 de `tareas.md`, sin fechas |
| Dirección | `os.eternity.llc` |
| Pruebas con sesión | Sin proyecto de test: Cristian entra con su perfil en el navegador integrado y Claude trabaja con esa sesión |
| Firma de commits | Ninguna |
| Node | 25 en el Mac; 24 en Vercel y GitHub |
| Sistemas | Solo los que dice Cristian (13 nov): Dashboard de Ventas y Academy, con enlace y acceso para los 3. Los 12 de la maqueta se borraron |
| Agentes | 2 tandas de 4, `node_modules` compartido, sin `npm run dev` en los agentes (Mac de 8 GB) |

## Mis criterios (puedes cambiarlos)

- El repositorio es la carpeta `GESTION EQUIPO/` entera y la app va en `app/` (así los agentes ven el plan y la maqueta).
- Una tabla `elementos` para todo lo de poco volumen, en vez de una tabla por cosa.
- No se cargan los datos de ejemplo de la maqueta; la Misión empieza con 0 puntos.
- Los desgloses de métricas inventados («Llamadas por persona»…) no se hacen.
- El onboarding no se hace: ninguna pantalla de la maqueta lo enseña.
- Si dos personas cambian el mismo campo a la vez, gana la última.
- Las contraseñas temporales las genera el guion de datos iniciales y cada uno la cambia al entrar.
- Las métricas se traen una vez al día y con el botón «Actualizar ahora».
- El chat no edita ni borra mensajes (la maqueta tampoco).

## Lo que falta saber

| # | Qué | Cuándo |
|---|---|---|
| 1 | Qué cuenta de anuncios y qué clave de Windsor.ai (o token de Meta) usa Eternity. Cristian, 13 nov: «eso va después». Los dos conectores se construyen y se prueban cuando Cristian pegue la clave en la Tarea 12 | Tarea 12 |
| 2 | ¿El MCP del dashboard responde desde un servidor con el mismo token? | Paso 1 de la Tarea H |
| 3 | Si la CLI de Vercel deja poner «Root Directory» y dónde están los DNS de `eternity.llc` | Tarea 0, pasos 6 y 8 |

Cerrado el 13 nov: «Asisten a la llamada» no se saca del dashboard ahora (va a mano). El dashboard de ads de ejemplo (`ads-dashboard-emelyn`) solo sirvió para ver cómo funciona Windsor; no se usa ni se toca.

## Pendiente tras el repaso

Tarea 11, 13 nov 2026. Las 8 ramas se unieron sin choques; 0 huecos; `tsc`, lint, 59 tests y `build` en verde.

**Arreglado en la Tarea 11:** la barra lateral quedaba por encima de las ventanas en ordenador; faltaban 18 iconos en `icono.tsx` (salían como un punto); se quitó `EnConstruccion`.

**Arreglado después:** los contadores dicen «1 proceso», «1 grabación», «1 tarea», «1 landing» (ayuda `cuenta` en `formato.ts`).

**Tercera pasada (13 nov, noche):** documentos (carpeta nueva, documento detectado como Google Docs, favorito, «Mover a» la carpeta); renombrar una subárea cambia sus tareas y se puede devolver (F4); nota en el calendario de Ventas; SOP con 3 pasos (Loom); «Apuntar a mano» Seguidores nuevos y sale en la banda de Marketing (el resto «Sin datos»); Mi perfil con la contraseña actual mal da «La contraseña actual no es correcta»; vista previa de Mensajes al entrar. **Sin probar:** mover la nota del calendario de día (mi arrastre simulado no acertó la casilla; probar con el ratón). Todo lo PRUEBA-11 se borró.

**Segunda pasada (13 nov, tarde):** ⌘K encuentra M10, Enter abre su ficha y Escape la cierra; chat: `<img onerror>` se ve como texto y M10 sale como botón; contraseña guardada solo para Cristian y cifrada (`v1:`, sin el texto); lanzamiento 24-27 nov con sus 4 fases correctas; daily con Loom y 2 acuerdos pasados a tarea (M19, M20). **Arreglado:** «Pasar a tarea» en Dailys hacía caer la pantalla (bucle infinito); en el login ya no sale el rol bajo cada nombre (Cristian). `os.eternity.llc` funciona (registro A en GoDaddy y certificado pedido a mano a Vercel). Todo lo PRUEBA-11 se borró.

**Repaso hecho (localhost, sesión de Cristian):** las 11 pantallas cargan con datos reales y sin errores; ficha de tarea desde Inicio, comentario con @José (le llega el aviso) y Escape la cierra; dos cambios a la vez en campos distintos de M2 se conservan; modo claro y 375 px en Marketing.

**Sin repasar todavía (falta hacerlo con dos cuentas o a mano):** las listas «Comprobar en el navegador» de los 8 informes una a una, con la maqueta al lado; todo lo que pide una segunda cuenta (chat en vivo entre dos, directos que Thiago no ve, notas privadas); Conexiones con claves reales (Meta, Claude, ChatGPT).

**Para decidir (Cristian):**
1. ~~Campana~~ Cristian, 13 nov: se queda como la maqueta. El número baja al pulsar «Marcar todo como leído» (maqueta), no al abrirla (plan).
2. ~~`nuevaTarea(pre, alCrear?)`~~ Resuelto el 13 nov: se queda. Dailys lo usa para enlazar el acuerdo con su tarea (el apaño por título hacía caer la pantalla en un bucle).
3. ~~Colores sueltos en Inicio~~ Cristian, 13 nov: pasados a tokens (`--portada-*` y `--lanz-*` en `globals.css`, iguales en claro y oscuro porque la portada es oscura en los dos). Mismos colores que la maqueta.
4. ~~Datos de prueba sin PRUEBA-~~ Cristian, 13 nov: se dejan (3 notificaciones a José y 1 línea de actividad en M1).
5. ~~Foto de perfil de Cristian~~ La subió Cristian (13 nov): subir foto en Mi perfil funciona con uso real.

**Diferencias con la maqueta conocidas (pequeñas):** la tarjeta no cuenta comentarios; las tareas que se repiten (M3, M5) no crean la siguiente al pasar a «Hecho»; no sale «Hola, Cristian» al entrar; la pestaña activa del departamento se ve con poco contraste en modo claro; las pestañas del departamento ocupan 3 filas a 375 px; en Lanzamientos arriba pone «empieza en 11 días» y en el resumen «10 días y 17 h»; las contraseñas no van en vivo (se recargan al abrir la pestaña); el chat no pone el chip «Tarea M10» en un mensaje pasado a tarea.
