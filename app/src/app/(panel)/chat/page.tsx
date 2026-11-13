import { Chat } from "@/components/chat/mensajes";
import { Cabecera } from "@/components/ui";

// /chat?canal=dm:C-J abre ese canal (lo usan las notificaciones de menciones)
export default async function Pagina({ searchParams }: PageProps<"/chat">) {
  const { canal } = await searchParams;
  const inicial = typeof canal === "string" ? canal : undefined;
  return (
    <>
      <Cabecera titulo="Chat" subtitulo="Todo lo importante del trabajo, en un solo sitio" />
      <Chat key={inicial ?? ""} canalInicial={inicial} />
    </>
  );
}
