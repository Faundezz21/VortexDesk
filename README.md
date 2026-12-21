<p align="left">
  <img src="assets/logo.svg" alt="vortexdesk logo" width="56" height="56" />
</p>

# vortexdesk

mesa de ayuda y gestion de tickets 100% local y portable.

## stack

- next.js (app router) + react + typescript (strict)
- tailwind css + tanstack table
- postgresql + prisma orm
- auth.js con credenciales locales y sesiones persistidas en base de datos
- server-sent events (sse) en `/api/events`
- adjuntos locales en `./uploads` via `/api/uploads/[id]`
- nodemailer + mailpit en `localhost:8025`
- vitest para pruebas de `sla.ts` y `state-machine.ts`

## instalacion y uso local

1. levantar postgres y mailpit:

```bash
docker compose up -d
```

2. instalar dependencias y preparar la base de datos:

```bash
npm install
npx prisma generate
npx prisma db push
npm run db:seed
```

3. iniciar en desarrollo:

```bash
npm run dev
```

- app: `http://localhost:3000`
- mailpit: `http://localhost:8025`

## usuarios demo (seed)

clave para todos: `Vortex123!`

- admin: `admin@vortexdesk.local`
- agente: `agente@vortexdesk.local`
- cliente: `cliente@vortexdesk.local`

## pruebas

```bash
npm test
```
