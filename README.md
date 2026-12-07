# MrSeed — Full-Stack Platform (Go API + Web Storefront + Admin Panel)

Sistema completo para **MrSeed Argentina** basado en la paleta **Agro-Tech & Modern Botanical** y el esquema relacional de 5 tablas (`banks`, `products`, `product_variants`, `seeds_tech_sheets`, `supplies_tech_sheets`) + gestión de pedidos (`orders`, `order_items`).

## Estructura del Monorepo

- `api/` — API REST en **Golang** (`net/http` + **PostgreSQL / Supabase** con `pgx/v5`, migración automática y seed con 12 bancos, 16 genéticas INASE, 10 insumos y pedidos). Puerto por defecto: `http://localhost:8080`.
- `web/` — Tienda pública en **React + TypeScript + Vite + Tailwind CSS** (Home + Mega-Menú de Bancos Nacionales/Importados, Catálogo de Banco con filtros, Catálogo por Categorías, Ficha Técnica completa con barra Sativa/Índica, doble precio ARS con 20% OFF Transferencia y carrito/checkout). Puerto: `http://localhost:5173`.
- `admin/` — Panel de Administración en **React + TypeScript + Vite + Tailwind CSS** (Dashboard KPIs, CRUD de Bancos, CRUD de Productos + Variantes + Fichas Técnicas, Editor rápido de Stock/Precios y Gestión de Pedidos). Puerto: `http://localhost:5174`.

## Cómo ejecutar en desarrollo

### 1. API Golang (`:8080`)
```powershell
cd api
go run ./cmd/server
```
Credenciales Admin por defecto (configurables via env `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_TOKEN`):
- **Email:** `admin@mrseed.com.ar`
- **Password:** `mrseed2026`

### 2. Tienda Web (`:5173`)
```powershell
cd web
npm run dev
```

### 3. Panel Admin (`:5174`)
```powershell
cd admin
npm run dev
```

## Deploy en Render + Supabase PostgreSQL

El repositorio incluye un Blueprint listo en `render.yaml` y `api/Dockerfile` para desplegar los 3 servicios juntos en **Render** conectados a **Supabase**:

1. Creá un proyecto en [Supabase](https://supabase.com) y copiá la **Connection String (URI)** desde **Connect → Transaction Pooler (puerto 6543)** o **Session Pooler (puerto 5432)**.
2. Subí este proyecto a un repositorio de **GitHub**.
3. En [Render Dashboard](https://dashboard.render.com), hacé clic en **New + → Blueprint** y seleccioná el repositorio.
4. Cuando Render te pida `DATABASE_URL` para `mrseed-api`, pegá tu URI de Supabase (reemplazando `[YOUR-PASSWORD]`).
5. Al iniciar por primera vez, `mrseed-api` crea automáticamente las 7 tablas en Supabase (`banks`, `products`, `product_variants`, `seeds_tech_sheets`, `supplies_tech_sheets`, `orders`, `order_items`) y carga el catálogo inicial completo (12 bancos, 16 genéticas INASE, 10 sustratos/fertilizantes/accesorios y 3 pedidos de muestra).
6. *(Opcional)* Cambiá `ADMIN_PASSWORD` en **Environment** de `mrseed-api` antes de pasar a producción.

## Endpoints Principales

### Públicos (Storefront)
- `GET /api/health`
- `GET /api/banks?origin_type=nacional|importado`
- `GET /api/banks/{slug}`
- `GET /api/products?category=&bank=&origin_type=&seed_type=&thc=&flower=&featured=&q=`
- `GET /api/products/{slug}`
- `POST /api/orders`

### Administrador (Header `X-Admin-Token`)
- `POST /api/admin/login`
- `GET /api/admin/stats`
- `GET/POST /api/admin/banks` · `PUT/DELETE /api/admin/banks/{id}`
- `GET/POST /api/admin/products` · `GET/PUT/DELETE /api/admin/products/{id}`
- `GET /api/admin/variants` · `PATCH /api/admin/variants/{id}`
- `GET /api/admin/orders` · `PATCH /api/admin/orders/{id}/status`
