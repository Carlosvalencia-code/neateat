# ADR-0001: Nombre de trabajo provisional y desacoplamiento de marca

- **Fecha:** 2026-12-23
- **Estado:** Provisional (vigente durante piloto cerrado)
- **Propietario:** Fundador / Ingeniería de Producto
- **Fecha de revisión / tarea de salida:** Antes de publicación abierta (`TASK-LEGAL-002`)

## Contexto
El nombre comercial del producto aún no cuenta con validación legal. `NeatEat` corresponde a una referencia de benchmark y `KuskaPlan` es un candidato provisional preferido por el fundador, pero existen usos visibles previos similares (*Kuskaya*, *Kuska Wasi*), por lo que no puede afirmarse disponibilidad de marca, dominio, redes ni tiendas.

## Opciones consideradas
1. Hardcodear `KuskaPlan` en tablas, IDs, rutas de API y contratos internos.
2. Mantener un identificador técnico neutro (`meal-planner-pe`) para rutas, IDs y almacenamiento, y aislar el nombre visible en un único módulo central (`BrandConfig`).

## Decisión
Se adopta la **Opción 2**:
- `packages/nutrition-core/src/brand.ts` expone `BRAND_CONFIG` con `internalAppId: "meal-planner-pe"` y `displayName: "KuskaPlan"`.
- Ninguna tabla SQL, clave primaria, ruta HTTP (`/api/*`) ni esquema de evento debe depender del nombre comercial visible.
- Queda prohibido usar nombres descartados (`Sazón`, `Qhatuya`, `Mikhuna`, `Kuska`, `Ayni`, `Kawsay`, `Mikuy`, `Miskay`, `Comelisto`) sin evaluación formal.

## Consecuencias y riesgo
- **Riesgo:** Si no se ejecuta `TASK-LEGAL-002` (INDECOPI + dominios + tiendas) antes de crecer, habrá costo de migración de imagen/dominio, aunque el código técnico y la base de datos permanecerán intactos.
