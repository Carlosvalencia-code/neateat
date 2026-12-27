# KuskaPlan (Nombre de Trabajo Provisional) — MVP Piloto Perú

Aplicación web *mobile-first* para hogares peruanos orientada a planificar comidas semanales, aprovechar la despensa/táper y consolidar una lista de compras dentro de un presupuesto en soles (`S/`).

> **Aviso de alcance:** Este proyecto es un **MVP de validación**, no un sistema clínico ni una fuente oficial de precios en tiempo real. Los precios de mercado/supermercado y los datos nutricionales son **referenciales**.

## Estado legal y tareas bloqueantes previas a publicación abierta

1. **Licencia (`TASK-LEGAL-001` — Pendiente):**
   - El repositorio público (`Carlosvalencia-code/neateat`) se mantiene temporalmente con `"private": true` y `"license": "UNLICENSED"` en sus `package.json` (verificado por `npm run lint`).
   - *Nota de coherencia:* al ser un repositorio público en GitHub sin archivo `LICENSE` definitivo, `"UNLICENSED"` significa **todos los derechos reservados temporalmente** mientras se decide vía ADR la licencia comercial u open-source definitiva antes de aceptar colaboradores externos o lanzamiento público.
2. **Marca comercial (`TASK-LEGAL-002` — Pendiente):**
   - `KuskaPlan` es un candidato provisional (no aprobado legalmente).
   - Queda pendiente la búsqueda fonética y denominativa en **INDECOPI**, verificación de dominios, redes sociales y App Store / Google Play antes de publicar marca definitiva.
   - La marca visible está desacoplada del código interno mediante `packages/nutrition-core/src/brand.ts`.

## Estructura del repositorio

- `packages/nutrition-core`: lógica de dominio (cálculo referencial TMB/TDEE/macros, catálogo, planificador semanal, lista de compras en soles, despensa e importación).
- `apps/neateat-peru`: servidor HTTP/API, adaptador de persistencia (`node:sqlite` local / Supabase REST) y SPA embebida.
- `api/index.ts` y `vercel.json`: punto de entrada serverless para despliegue.
- `docs/`: documentación técnica, benchmark y hojas de ruta.

## Consolidación v3 (estado actual)

- **Persistencia explícita:** `getDefaultStore()` lanza error explícito (`503 STORE_NOT_CONFIGURED`) si faltan credenciales de Supabase en producción/`VERCEL`, evitando fallback silencioso a `:memory:` compartido.
- **Modo visitante efímero (`sessionStorage`):** el progreso del onboarding se guarda en la pestaña actual (`kuskaplan:v3:guest_draft`) y se borra al cerrarla; el botón «Guardar en cuenta Free» recoge correo y consentimientos separados.
- **Privacidad y consentimiento (Ley N° 29733):** checkboxes separados para Términos/Privacidad (obligatorio) y novedades por correo (opcional opt-in) guardados en `household_consents`, sin contaminar `analytics_events` (estrictamente seudónimo).
- **Suscripciones piloto manuales (`manual_yape_plin`):** modelo `household_subscriptions` (`plan_tier`, `billing_mode`, `status`, `period_end`) de solo lectura para el cliente y sin dashboard admin interno ni cobros automáticos.
- **Footer legal post-hidratación:** aviso no clínico, referencia a Ley N° 29733 y precios referenciales en soles (`S/`).
- **Siguientes etapas:** v3.1 (migración automática completa, Plus Hogar y Coaches v1 ligero sin white-label) y v4 (ficha nutricional completa `TASK-003`, pasarela y panel soporte).
