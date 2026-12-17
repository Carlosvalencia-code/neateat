# Evaluación de Alojamiento y Despliegue (Vercel vs. Alternativas) — NeatEat Perú MVP

## 1. Diagnóstico Técnico del Proyecto frente a Vercel

El MVP consta de dos capas:
1. **Motor puro de cálculo (`@neateat-peru/nutrition-core`):** TypeScript sin dependencias externas. Corre en cualquier runtime Node.js (Vercel, Render, Railway, Fly.io, Cloudflare).
2. **Servidor + Persistencia (`apps/neateat-peru`):**
   * En local/VPS usa `node:sqlite` (`DatabaseSync`, nativo de **Node.js 24**) grabando un archivo `neateat_peru.sqlite`.
   * **¿Por qué SQLite en archivo local NO funciona en Vercel?** Vercel ejecuta funciones *Serverless* efímeras con sistema de archivos de solo lectura (salvo `/tmp`, que se borra al reciclar la instancia) y por defecto usa Node 20/22.

## 2. Solución Implementada (Despliegue Híbrido sin Fricción)

Para que puedas **subir el proyecto a Vercel hoy mismo en plan Gratis (Hobby)** sin romper el funcionamiento en local/VPS:
* Se creó **`api/index.ts`** + **`vercel.json`** + **`apps/neateat-peru/src/vercelHandler.ts`** (100% libre de `node:sqlite`, basado solo en `@neateat-peru/nutrition-core`).
* El frontend sincroniza automáticamente el estado del usuario en **`localStorage`** y lo envía en cada acción `POST` (`clientState`), de modo que en Vercel el plan semanal, lista de compras, despensa y diario persisten en el navegador del usuario aunque la función serverless sea efímera.
* En **Render / Railway / Fly.io / VPS**, el mismo código corre con **`apps/neateat-peru/src/server.ts`** o **`apps/neateat-peru/Dockerfile`** usando SQLite persistente para compartir códigos de hogar entre dispositivos.

---

## 3. Comparativa de Plataformas de Alojamiento para este MVP

| Plataforma | Costo Inicial | ¿Corre el MVP actual? | Persistencia entre dispositivos (Hogar compartido) | Recomendación |
| :--- | :--- | :--- | :--- | :--- |
| **Vercel (Hobby)** | **S/ 0** (Gratis) | **Sí** (vía `api/index.ts` + `vercel.json`) | En el navegador (`localStorage`); para multi-dispositivo en Vercel añadir **Turso (LibSQL)** o **Supabase Postgres** (Etapa 2). | **Ideal para validar MVP web rápido con dominio `.vercel.app` en 2 minutos.** |
| **Render / Railway** | Gratis / ~\$5 mes | **Sí** (`apps/neateat-peru/Dockerfile` con Node 24) | **Sí**, si montas un volumen persistente para `neateat_peru.sqlite` (en Railway/Render disco). | **Mejor si quieres compartir código de hogar entre celulares sin configurar Postgres aún.** |
| **Fly.io** | Gratis (bajo uso) / ~\$3 mes | **Sí** (Docker Node 24 + Fly Volume) | **Sí**, SQLite persistente nativo con latencia baja desde Sudamérica (`gru`/São Paulo). | **Excelente opción técnica para SQLite en producción ligera.** |
| **Vercel + Turso / Supabase** | **S/ 0** (Free Tier) | **Sí** (Etapa 2) | **Sí**, multi-dispositivo y multi-usuario real con Auth. | **Arquitectura definitiva para producción pública en Perú.** |

---

## 4. Pasos para Desplegar en Vercel desde GitHub (2 minutos)

1. Sube este repositorio/rama a **GitHub**.
2. Entra a [vercel.com/new](https://vercel.com/new) e importa el repositorio `vamos-payroll-standard` (o tu repo de NeatEat Perú).
3. En configuración del proyecto en Vercel:
   * **Framework Preset:** `Other`
   * **Root Directory:** `./` (raíz del repositorio, para que `api/index.ts` acceda a `packages/nutrition-core` y `apps/neateat-peru`)
   * **Build Command:** dejar vacío (no requiere compilación previa; Vercel empaqueta `api/index.ts`)
   * **Output Directory:** dejar vacío
4. Haz clic en **Deploy**. Tu WebApp quedará publicada en `https://<tu-proyecto>.vercel.app`.
