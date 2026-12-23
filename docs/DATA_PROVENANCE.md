# Procedencia de Datos Nutricionales y Precios — KuskaPlan Piloto

## 1. Estado actual (pre-Sprint 2)
Los valores presentes en `packages/nutrition-core/src/catalog.ts` provienen de estimaciones base recopiladas durante el MVP inicial. **Aún no cuentan con ficha estructurada campo por campo por ingrediente ni receta**, por lo que la aplicación debe tratar todos los precios y valores nutricionales como **referenciales**.

## 2. Estándar requerido para `TASK-003` (Sprint 2)
Cada alimento, plato típico o precio deberá incorporar metadatos verificables:
- `source`: institución o canal de referencia (ej. Tablas Peruanas de Composición de Alimentos INS/CENAN, relevamiento referencial de mercado/retail).
- `referenceDate`: fecha `YYYY-MM-DD` de consulta o relevamiento.
- `regionOrCity`: ciudad/ámbito referencial (ej. Lima Metropolitana).
- `unit`: unidad comercial comprable o porción estándar (`100g`, `kg`, `jaba`, `bolsa`).
- `preparationState`: estado (`crudo` | `cocido` | `envasado`).
- `version`: versión del catálogo interno.
- `completeness`: `completo` | `referencial`.

## 3. Reglas de comunicación
- Prohibido mostrar precios como "en vivo" o garantizar ahorro exacto.
- Prohibido afirmar márgenes de precisión numérica sin batería de validación reproducible.
- Los enlaces externos en recetas (YouTube/Blogs) son guías técnicas de preparación y no reemplazan el peso referencial ni el filtro de alergias de la app.
