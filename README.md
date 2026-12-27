<p align="left">
  <img src="assets/logo.svg" alt="VortexDesk logo" width="56" height="56" />
</p>

# VortexDesk

Desarrollado por [Faundezz21](https://github.com/Faundezz21) · [Portafolio](https://cfdevelopment.cl)

<p align="left">
  <a href="https://desk.cfdevelopment.cl"><img src="https://img.shields.io/badge/Demo_en_vivo-desk.cfdevelopment.cl-E5243B?style=for-the-badge&logo=vercel&logoColor=white" alt="Demo en vivo" /></a>
</p>

Mesa de ayuda y gestión de tickets Full Stack con eventos en tiempo real (SSE), control automático de SLA por prioridad, base de conocimiento y roles.

<p align="center">
  <img src="https://cfdevelopment.cl/assets/projects/vortexdesk.png" alt="Vista general de VortexDesk con tickets, SLA y métricas" width="100%" />
</p>

## Stack

- **Frontend:** Next.js 16 (App Router) + React 19 + TypeScript (strict) + Tailwind CSS + TanStack Table
- **Backend & DB:** PostgreSQL + Prisma ORM + Auth.js (sesiones persistidas en base de datos)
- **Tiempo real y archivos:** Server-Sent Events (SSE) en `/api/events` y adjuntos vía `/api/uploads/[id]`
- **Despliegue y pruebas:** Vercel, Nodemailer + Mailpit (`localhost:8025`) y Vitest (`sla.ts` y `state-machine.ts`)

## Instalación y uso local

1. Levantar PostgreSQL y Mailpit:

```bash
docker compose up -d
```

2. Instalar dependencias y preparar la base de datos:

```bash
npm install
npx prisma generate
npx prisma db push
npm run db:seed
```

3. Iniciar en desarrollo:

```bash
npm run dev
```

- App: `http://localhost:3000`
- Mailpit: `http://localhost:8025`

## Usuarios demo (seed)

Clave para todos: `Vortex123!`

- Admin: `admin@vortexdesk.local`
- Agente: `agente@vortexdesk.local`
- Cliente: `cliente@vortexdesk.local`

## Pruebas

```bash
npm test
```
