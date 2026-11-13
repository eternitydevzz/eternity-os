import { Cabecera } from "@/components/ui";
import { EnConstruccion } from "@/components/vacio";

export default function Pagina() {
  return (
    <>
      <Cabecera titulo="Mi perfil" subtitulo="Tu foto, tu nombre y tu contraseña" />
      <EnConstruccion />
    </>
  );
}
