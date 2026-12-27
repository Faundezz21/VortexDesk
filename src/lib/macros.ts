export interface ResponseMacro {
  id: string;
  label: string;
  content: string;
}

export const AGENT_RESPONSE_MACROS: ResponseMacro[] = [
  {
    id: "investigating",
    label: "En revisión",
    content:
      "Hola, hemos recibido tu caso y ya lo estamos analizando con el equipo técnico. Te actualizamos en cuanto tengamos novedades.",
  },
  {
    id: "need-info",
    label: "Pedir captura / logs",
    content:
      "Para avanzar más rápido, ¿podrías adjuntar una captura de pantalla del error y la hora aproximada en que ocurrió?",
  },
  {
    id: "vpn-steps",
    label: "Guía VPN",
    content:
      "Puedes revisar la guía de configuración VPN en nuestra Base de Conocimiento (/kb). Si el problema persiste, confírmanos tu sistema operativo.",
  },
  {
    id: "resolved",
    label: "Solución aplicada",
    content:
      "Aplicamos la corrección correspondiente y validamos que el servicio opera con normalidad. Por favor confírmanos si de tu lado ya funciona correctamente.",
  },
];
