import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Eternity OS",
  description: "Tareas y equipo de Eternity",
  icons: { icon: "/marca/eternity.png" },
};

// Manual de marca 8.2: el tema se lee de la cookie en el servidor (sin parpadeo). Sin cookie, oscuro.
export default async function RootLayout({ children }: LayoutProps<"/">) {
  const tema = (await cookies()).get("eternity_tema")?.value === "claro" ? "" : "dark";
  return (
    <html lang="es" className={`${geistSans.variable} ${geistMono.variable} ${tema} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
