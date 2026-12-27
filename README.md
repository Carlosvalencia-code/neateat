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
