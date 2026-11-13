import { redirect } from "next/navigation";
import { Cabecera } from "@/components/ui";
import { EnConstruccion } from "@/components/vacio";
import { sesion } from "@/lib/sesion";

export default async function Pagina() {
  const yo = await sesion();
  if (!yo.es_admin) redirect("/inicio");
  return (
    <>
      <Cabecera titulo="Administración" subtitulo={`Solo lo ve ${yo.nombre} · personas, mensajes, conexiones y métricas`} />
      <EnConstruccion />
    </>
  );
}
