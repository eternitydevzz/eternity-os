import { Cabecera } from "@/components/ui";
import { EnConstruccion } from "@/components/vacio";

export default function Pagina() {
  return (
    <>
      <Cabecera titulo="Mis tareas" subtitulo="Tus tareas en una tabla que se ordena, y tus notas" />
      <EnConstruccion />
    </>
  );
}
