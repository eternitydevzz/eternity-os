// Variables de la base (solo las usan los tests de integración, que corren en GitHub)
try {
  process.loadEnvFile(".env.local");
} catch {
  // los tests unitarios no necesitan base de datos
}
