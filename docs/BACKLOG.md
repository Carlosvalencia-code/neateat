# Backlog Técnico — Etapa 1 (MVP Piloto 15–30 Hogares)

| ID | Sprint | Título | Prioridad | Dependencias | Criterio de aceptación | Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TASK-000` | Sprint 0 | Aislamiento de repositorio independiente | Crítica | — | Repo en `D:\kuskaplan-peru`, commit base `e16236d`, cero archivos ajenos/secretos | Completada |
| `TASK-001` | Sprint 0 | Reproducibilidad y contexto canónico | Crítica | `TASK-000` | Lockfile único, Node `>=24`, `typecheck`, `lint`/secretos, `build`, CI y docs canónicos | Completada (`491dec3`) |
| `TASK-002` | Sprint 1 | Validación centralizada de contratos y límites HTTP | Alta | `TASK-001` | Schemas de entrada, límites de texto/tamaño/rango y respuestas `4xx` controladas sin mensajes internos | Completada (`7724442`) |
| `TASK-003/004` | Sprint 2–3 | Fecha local `America/Lima` y reversibilidad del diario | Alta | `TASK-002` | `getLocalDate` en `America/Lima` sin UTC implícito, reloj inyectable y `toggleMealEaten` reversible/idempotente | Completada (`220287e` / `f29a599`) |
| `TASK-003` | Sprint 2 | Procedencia nutricional completa y fixtures demo | Alta | `TASK-003/004` | Metadatos de fuente/fecha/estado por alimento/receta, advertencias referenciales y recalcular/referenciar macros raw de `/api/diary/log` | Pendiente |
| `TASK-004` | Sprint 3 | Comandos pequeños restantes y persistencia de recetas | Alta | `TASK-003/004` | Recetas importadas persistentes al recargar y comandos incrementales restantes | Pendiente |
| `TASK-004B` | Sprint 3 | Integridad de `swapMeal` sobre comidas ya consumidas | Media | `TASK-003/004` | Al reemplazar una comida marcada `eaten: true`, revertir exactamente su log previo sin dejar huérfanos | Completada (`9e24461` / `c568821`) |
| `TASK-005` | Sprint 4 | Sesión firmada, ownership y autorización por hogar | Crítica | `TASK-003/004` | Sesión HMAC-SHA256 (`HttpOnly`+CSRF), fail-closed `SESSION_SECRET`, `household_members`/`household_invites`, `401`/`403` sin fuga | Completada (`f9ea839` / `d9167ef`) |
| `TASK-006` | Sprint 5 | Analítica mínima seudónima, exportación y borrado piloto | Media | `TASK-005` | Eventos sin PII clínica, exportación WhatsApp y borrado completo idempotente verificados con pruebas HTTP | Completada (`c568821`) |
| `TASK-007` | v3 | Consolidación v3: store explícito, modo visitante `sessionStorage`, consentimiento separado, footer legal y suscripción manual Yape/Plin | Alta | `TASK-006` | `getDefaultStore` falla explícito sin credenciales en deploy/prod (cero `:memory:` silencioso), footer post-hidratación (no clínico / Ley N° 29733 / S/), checkboxes separados, `household_subscriptions` solo lectura sin dashboard admin | Completada (local) |
| `OPS-001` | Pre-piloto | Protección de rama `main` | Alta (antes de colaboradores, staging público o piloto) | — | Bloqueo de force push, bloqueo de eliminación, Pull Request obligatorio y CI obligatorio | Pendiente (Pre-piloto) |
| `TASK-LEGAL-001` | Pre-lanzamiento | Definir licencia definitiva del producto | Alta | `TASK-000` | ADR aprobando licencia comercial u open-source compatible antes de colaboradores/publicación | Pendiente |
| `TASK-LEGAL-002` | Pre-lanzamiento | Búsqueda de marca en INDECOPI, dominios y tiendas | Alta | `TASK-000` | Dictamen fonético/denominativo para `KuskaPlan` o reemplazo antes de lanzar públicamente | Pendiente |
