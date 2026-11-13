# Constitución de Eternity OS

Escrita el 13 nov 2026 a partir de las reglas de trabajo de Cristian y de lo decidido en la sesión de planificación. Es un borrador: la aprueba Cristian.

## Principios

### I. La maqueta manda
`maqueta.html` es la especificación visual y funcional. Se copian sus textos, tamaños y comportamiento. Si algo no se puede hacer igual, se para y se pregunta a Cristian; no se inventa otra cosa.

### II. Solo datos reales
La app nunca enseña un número, una contraseña o un dato inventado. Lo que no tiene dato dice «Sin datos». Los datos de ejemplo de la maqueta no se cargan.

### III. Los secretos viven en el servidor
Contraseñas guardadas y claves de conexiones se cifran con AES-256-GCM (`CLAVE_CIFRADO`) y nunca viajan al navegador salvo la contraseña que una persona con permiso pide ver. Nada secreto en el repositorio ni en los mensajes.

### IV. Lo mínimo para 3 personas
Son 3 usuarios. No se añaden opciones, capas ni dependencias que la maqueta no pida. Entre dos formas, la más corta que funcione entera.

### V. Cada fase se comprueba con datos reales
La Fase 1 va de punta a punta y Cristian la ve funcionando antes de construir lo demás. Cada tarea termina con una comprobación de sí o no, y lo que no se probó se dice.

## Límites técnicos

- Next.js 16.4.3, React 19.3.0, Tailwind 4, Supabase, Vercel. Sin Docker en el Mac: los tests de integración corren en GitHub.
- Español de España en textos, archivos, tablas y funciones.
- Marca: `VENTAS/app/docs/manual-branding-rojo.md`. Ningún color suelto en un componente.

## Forma de trabajar

- Agentes en paralelo permitidos solo para construir esta app (Cristian, 13 nov 2026).
- Cada agente toca solo sus carpetas. Lo compartido se congela al acabar la Fase 1.
- Una sola migración de base de datos; después de la Fase 1 nadie crea otra sin permiso.
- Claude no pega claves ajenas ni borra datos sin el OK de Cristian.

## Gobierno

Esta constitución manda sobre el plan y las tareas. Solo la cambia Cristian. Si un agente ve que una regla impide terminar, para y lo dice.

**Versión**: 1.0.0 | **Ratificada**: pendiente de Cristian | **Última revisión**: 2026-11-13
