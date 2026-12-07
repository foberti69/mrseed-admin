# MrSeed — Full-Stack Platform (Go API + Web Storefront + Admin Panel)

Sistema completo para **MrSeed Argentina** basado en la paleta **Agro-Tech & Modern Botanical** y el esquema relacional de 5 tablas (`banks`, `products`, `product_variants`, `seeds_tech_sheets`, `supplies_tech_sheets`) + gestión de pedidos (`orders`, `order_items`).

## Estructura del Monorepo

- `api/` — API REST en **Golang** (`net/http` + SQLite puro Go con `modernc.org/sqlite`, seed automático con bancos nacionales/importados, genéticas INASE, insumos y pedidos). Puerto por defecto: `http://localhost:8080`.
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

## Deploy en Render (API + Web + Admin)

El repositorio incluye un Blueprint listo en `render.yaml` y `api/Dockerfile` para desplegar los 3 servicios juntos en **Render**:

1. Subí este proyecto a un repositorio de **GitHub** (el `.gitignore` ya excluye `node_modules/`, `dist/`, `api/bin/` y archivos `.db`).
2. En [Render Dashboard](https://dashboard.render.com), hacé clic en **New + → Blueprint** y seleccioná el repositorio.
3. Render detectará `render.yaml` y creará automáticamente:
   - **`mrseed-api`** (Web Service Docker, health check `/api/health`, `ADMIN_TOKEN` autogenerado).
   - **`mrseed-web`** (Static Site, conectado automáticamente a `mrseed-api` vía `VITE_API_URL`, con rewrite SPA `/* → /index.html`).
   - **`mrseed-admin`** (Static Site, conectado automáticamente a `mrseed-api` vía `VITE_API_URL`).
4. *(Opcional)* Cambiá `ADMIN_EMAIL` y `ADMIN_PASSWORD` en **Environment** de `mrseed-api` antes de pasar a producción. Si pasás a plan **Starter**, descomentá el bloque `disk:` en `render.yaml` para persistir SQLite entre deploys.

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
