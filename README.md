# MunchyKronos

Aplicación web interna para el departamento de **Nómina de Alimentos Munchy, C.A.** orientada a:

1. Gestión y auditoría de **días compensatorios** por trabajo en fines de semana y feriados.
2. Control y trazabilidad del **ausentismo laboral** (permisos personales, ausencias justificadas/injustificadas).
3. **Dashboard Ejecutivo** con KPIs en tiempo real (tasa de ausentismo, pasivo de compensatorios, SLA de aprobación).

## Stack

- **Monorepo**: `pnpm` workspaces (`apps/api`, `apps/web`).
- **Backend**: NestJS 11, TypeScript, Prisma ORM, Zod, JWT + RBAC (ADMIN / AREA_MANAGER / EMPLOYEE).
- **Frontend**: Next.js (App Router), Tailwind CSS, shadcn/ui, TanStack Query.
- **DB**: PostgreSQL en [Neon](https://neon.tech) con connection pooling (`pgbouncer`).
- **Hosting**: Render (plan Free) — backend como servicio único.

## Estructura

```
apps/
├── api/   # Backend NestJS (arquitectura hexagonal por funcionalidades)
│   ├── prisma/          # schema.prisma, migraciones y seed
│   └── src/
│       ├── shared/      # guards RBAC, filtros, PrismaService
│       ├── auth/        # JWT + refresh tokens
│       ├── users/       # usuarios, empleados, departamentos, cargos
│       ├── compensatory-days/
│       ├── leaves-absences/
│       └── dashboard-kpis/
└── web/   # Frontend Next.js (en construcción)
```

## Requisitos

- Node.js >= 20 (se usa 22 en Render)
- pnpm 9+ (ver `packageManager` en `package.json`)

## Variables de entorno

Copia `apps/api/.env.example` a `apps/api/.env` y completa:

| Variable | Descripción |
|---|---|
| `DATABASE_URL` | URL **pooled** de Neon (`...-pooler...neon.tech?sslmode=require&pgbouncer=true`) |
| `DIRECT_URL` | URL **directa** de Neon (sin `-pooler`), para `prisma migrate` |
| `JWT_SECRET` / `JWT_REFRESH_SECRET` | Claves de 32+ caracteres |
| `CORS_ORIGIN` | Origen permitido para CORS |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` | Credenciales del admin inicial |

> ⚠️ **Nunca** comitees estos valores. En Render se configuran como *Environment Variables* (secrets).

## Desarrollo local

```bash
pnpm install
pnpm --filter @munchykronos/api prisma:migrate   # aplica migraciones
pnpm --filter @munchykronos/api prisma:seed      # datos iniciales (admin, deptos, feriados)
pnpm dev:api                                     # levanta API en :3001
pnpm --filter @munchykronos/api test             # tests
```

- Health check: `GET /health`
- API base: `http://localhost:3001/api/v1`

## Despliegue en Render (un solo servicio)

El backend se despliega como **un único web service** en el plan Free. Ver `render.yaml`.

1. Subir el repo a GitHub.
2. Crear el servicio en Render (o usar Blueprint con `render.yaml`).
3. Configurar las *Environment Variables* (`DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, `SEED_ADMIN_PASSWORD`).
4. Render ejecuta `prisma migrate deploy` + `seed` en `preDeployCommand`.

> Nota Free: el servicio entra en suspensión tras ~15 min de inactividad; el endpoint `/health` y los `loading.tsx` del frontend mitigan el cold start.

## Roles y permisos

| Rol | Alcance |
|---|---|
| `ADMIN` | Control total, auditoría, exportación de reportes |
| `AREA_MANAGER` | Solo trabajadores de su(s) departamento(s) |
| `EMPLOYEE` | Solo su propio perfil y registros |
