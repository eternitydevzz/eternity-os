# Contrato · Código compartido

Lo construye la Fase 1 y después **no se cambia** sin pasar por el coordinador. Todas las rutas son dentro de `app/`. Los agentes de la Fase 2 solo conocen estos nombres.

## Tipos (`src/lib/tipos.ts`)

```ts
export type ClavePersona = "C" | "J" | "T";
export type Departamento = "mk" | "ve" | "de" | "fu";
export type Estado = "pendiente" | "curso" | "hecho";
export type Perfil = { id: string; clave: ClavePersona; nombre: string; rol: string; foto_url: string | null; es_admin: boolean };
export type Subtarea = { n: string; hecha: boolean };
export type Adjunto = { nombre: string; url: string };
export type Tarea = {
  id: string; titulo: string; departamento: Departamento; subarea: string; responsables: ClavePersona[];
  prioridad: 1 | 2 | 3; fecha: string | null; estado: Estado; descripcion: string; bloqueo: string; repeticion: string;
  lanzamiento_id: string | null; subtareas: Subtarea[]; adjuntos: Adjunto[]; actualizado_en: string;
};
export type Actividad = { id: string; tarea_id: string; autor: ClavePersona; tipo: "comentario" | "registro"; texto: string; creado_en: string };
export type Mensaje = { id: string; canal: string; autor: ClavePersona; texto: string; responde_a: string | null; reacciones: Record<string, ClavePersona[]>; creado_en: string };
export type Elemento<T> = { id: string; tipo: TipoElemento; datos: T; propietario: string | null; actualizado_en: string };
export type TipoElemento = "subareas" | "sop" | "documento" | "carpeta" | "evento" | "lanzamiento" | "pieza" | "check_lanzamiento"
  | "daily" | "config_dailys" | "nota_personal" | "foco" | "mision" | "aviso" | "aviso_visto" | "landing" | "sistema"
  | "carpeta_recurso" | "cabecera_metricas" | "meta_semana";
```

Además, un tipo de `datos` por cada `TipoElemento` (`Sop`, `Documento`, `Pieza`…), con los campos de `data-model.md`.

## Datos en el navegador

| Archivo | Firma |
|---|---|
| `src/lib/datos/perfiles.ts` | `usePerfiles(): { perfiles: Record<ClavePersona, Perfil>; yo: Perfil }` |
| `src/lib/datos/tareas.ts` | `useTareas(): { tareas: Tarea[]; cargando: boolean; crearTarea(t: Omit<Tarea, "id" \| "actualizado_en">): Promise<Tarea>; cambiarTarea(id: string, cambios: Partial<Tarea>): Promise<void>; borrarTarea(id: string): Promise<void> }` |
| `src/lib/datos/actividad.ts` | `useActividad(tareaId: string): { actividad: Actividad[]; comentar(texto: string): Promise<void>; registrar(texto: string): Promise<void> }` |
| `src/lib/datos/coleccion.ts` | `useColeccion<T>(tipo: TipoElemento, opciones?: { mio?: boolean }): { items: Elemento<T>[]; cargando: boolean; crear(datos: T): Promise<Elemento<T>>; cambiar(id: string, cambios: Partial<T>): Promise<void>; borrar(id: string): Promise<void> }` |
| `src/lib/datos/metricas.ts` | `useMetricas(desde: string, hasta: string): { serie(clave: string): (number \| null)[]; valor(clave: string, desde: string, hasta: string): number \| null }` |
| `src/lib/datos/sin-leer.ts` | `useSinLeer(): Record<string, number>` (por canal; lo usan la barra lateral y el chat) |
| `src/lib/notificar.ts` | `notificar(para: ClavePersona[], aviso: { icono: string; tono: string; titulo: string; detalle: string; enlace: string }): Promise<void>` |

Reglas de estos ganchos:
- `cambiarTarea` y `cambiar` mandan **solo** los campos que llegan en `cambios`.
- Todos se suscriben a los cambios en vivo de su tabla y cambian solo la fila afectada.
- Al reconectar o al volver a la pestaña (`visibilitychange`), vuelven a pedir los datos.
- `mio: true` filtra por `propietario` = el usuario y lo pone al crear.
- `valor` de una métrica cociente (`cpl`, `cpr`, `tagenda`, `tcierre`, `tresuelta`) = suma del numerador ÷ suma del denominador. Sin filas en el rango devuelve `null`.

## Servidor

| Archivo | Firma |
|---|---|
| `src/lib/sesion.ts` | `sesion(): Promise<Perfil>` (redirige a `/login` sin sesión) · `soloAdmin(): Promise<Perfil>` (lanza `ErrorUsuario` si no es admin) |
| `src/lib/cifrado.ts` | `cifrar(texto: string): string` · `descifrar(valor: string, que: string): string` |
| `src/lib/resultado.ts` | `ErrorUsuario` y `type Resultado<T> = { ok: true; dato: T } \| { ok: false; error: string }` (copiados de ventas) |
| `src/lib/supabase/navegador.ts`, `servidor.ts`, `admin.ts` | Los tres clientes |

## Puro (sin red; con tests)

| Archivo | Qué |
|---|---|
| `src/lib/constantes.ts` | `DEPARTAMENTOS`, `ESTADOS`, `PRIORIDADES`, `CANALES`, `SECCIONES`, `METRICAS` (definición, unidad y sentido de las 48), `AREAS`, `COCIENTES`, `SKILLS` (maqueta 756-761, 877-884, 1075-1076, 1153-1167, 1863-1873, 2418) |
| `src/lib/formato.ts` | `corto(fecha)`, `diaLargo(iso)`, `entero(n)`, `dinero(n)`, `isoDe(fecha)`, `dmId(a, b)`, `tipoDe(url)`, `docTipoDe(url)` (maqueta 1067-1091, 2051, 2422) |

## Piezas de pantalla (`src/components/`)

`portal.tsx`, `modal.tsx`, `ui.tsx` (Cabecera, Contenido, Seccion, Insignia), `toasts.tsx`, `avatar.tsx` (`<Avatar clave tamano />`, `<Pila claves />`), `chips.tsx` (`<ChipDepartamento />`, `<ChipPrioridad />`), `vacio.tsx`, `barra-lateral.tsx`, `tarjeta-tarea.tsx`, `tablero.tsx` (`<Tablero tareas alAbrir />`).

`<Tablero>` y `<TarjetaTarea>` los reutilizan Departamentos, Lanzamientos e Inicio. Lo que un agente necesita de otro existe desde la Tarea 2 como **hueco** (archivo en su ruta final, con su firma final y el comentario `// HUECO`); la lista está en `PLAN.md`, Tarea 2, paso 5b. Cada hueco lo rellena un solo agente.

## Rutas (todas existen desde la Fase 1; las no hechas dicen «En construcción»)

`/login` · `/inicio` · `/tareas` · `/departamento/[d]` · `/lanzamientos` · `/recursos` · `/chat` · `/dailys` · `/sops` · `/admin` · `/perfil`
