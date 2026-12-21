import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "VortexDesk · Mesa de Ayuda y Gestión de Tickets",
  description:
    "Sistema profesional de soporte técnico con máquina de estados estricta, motor de SLA, hilo dual y notificaciones locales.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900 font-sans">
        {children}
      </body>
    </html>
  );
}
