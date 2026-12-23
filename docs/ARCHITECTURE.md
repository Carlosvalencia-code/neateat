# Arquitectura del Sistema — KuskaPlan (Piloto Perú)

## 1. Visión general de módulos
- `packages/nutrition-core`: dominio puro sin dependencias HTTP ni DOM.
  - `brand.ts`: configuración centralizada de marca provisional (`internalAppId: "meal-planner-pe"`).
  - `types.ts`: tipos del hogar, recetas, planes, lista de compras y diario.
  - `dateUtils.ts`: resolución de fecha local (`America/Lima`) vía `Intl.DateTimeFormat(...).formatToParts` e ID estable para registros diarios de comidas planificadas.
  - `contracts.ts`: validación centralizada y límites HTTP compartidos (servidor local y Vercel).
  - `calculator.ts`: cálculo referencial de TMB/TDEE (Mifflin-St Jeor) y reparto de macros.
  - `catalog.ts`: catálogo semilla de ingredientes peruanos, recetas y platos típicos referenciales.
  - `planner.ts`: compatibilidad (dieta, alergias, rechazos, equipos) y generación/intercambio semanal.
  - `grocery.ts`: consolidación en unidades locales peruanas y formato WhatsApp.
  - `pantryAndImport.ts`: detección de texto libre para despensa e importación de recetas.
- `apps/neateat-peru`: capa de aplicación y entrega web.
  - `src/server.ts`: servidor HTTP (`node:http`) y manejador `handleNeatEatRequest`.
  - `src/storage.ts`: contrato `INeatEatStore` con `NeatEatPeruStore` (`node:sqlite` local) y `SupabaseStore` (REST servidor).
  - `src/ui.ts`: SPA *mobile-first* embebida (wizard de 5 pasos + 5 pestañas operativas).
  - `supabase/schema.sql`: tablas `households`, `custom_recipes` y `daily_food_logs` con RLS habilitado.
- `api/index.ts` y `vercel.json`: adaptador serverless en Node 24+ con importación dinámica compatible con Vercel.

## 2. Límites de confianza y deuda técnica conocida (para Sprints 1–5)
- **Identidad y autorización:** hoy `householdCode` identifica el estado sin firma ni sesión; está planificado reemplazarlo por sesión firmada y autorización server-side (`Sprint 4`).
- **Validación de entradas:** centralizada en `packages/nutrition-core/src/contracts.ts` con paridad local/Vercel (`TASK-002`).
- **Integridad de diario y fecha local:** `getTodayIso()` usa `America/Lima` (con reloj inyectable para pruebas) y `toggleMealEaten` asocia/revierte cada comida mediante `buildPlanMealLogId` (`plan_<code>_d<day>_<slot>`) de forma idempotente sin alterar logs ajenos (`TASK-003/004`). Deuda pendiente: procedencia nutricional completa por alimento y eliminación de macros raw en `/api/diary/log`.
- **Estado del despliegue:** `api/index.ts` importa `server.ts` dinámicamente para evitar conflictos CJS/ESM; el archivo local `apps/neateat-peru/data/neateat_peru.sqlite` no se versiona nunca.
