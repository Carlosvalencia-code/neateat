# Backlog Técnico — Etapa 1 (MVP Piloto 15–30 Hogares)

| ID | Sprint | Título | Prioridad | Dependencias | Criterio de aceptación | Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TASK-000` | Sprint 0 | Aislamiento de repositorio independiente | Crítica | — | Repo en `D:\kuskaplan-peru`, commit base `e16236d`, cero archivos ajenos/secretos | Completada |
| `TASK-001` | Sprint 0 | Reproducibilidad y contexto canónico | Crítica | `TASK-000` | Lockfile único, Node `>=24`, `typecheck`, `lint`/secretos, `build`, CI y docs canónicos | Completada (`491dec3`) |
| `TASK-002` | Sprint 1 | Validación centralizada de contratos y límites HTTP | Alta | `TASK-001` | Schemas de entrada, límites de texto/tamaño/rango y respuestas `4xx` controladas sin mensajes internos | Completada (`7724442`) |
| `TASK-003/004` | Sprint 2–3 | Fecha local `America/Lima` y reversibilidad del diario | Alta | `TASK-002` | `getLocalDate` en `America/Lima` sin UTC implícito, reloj inyectable y `toggleMealEaten` reversible/idempotente | Completada (en commit) |
| `TASK-003` | Sprint 2 | Procedencia de datos y fixtures demo (pendiente) | Alta | `TASK-003/004` | Metadatos de fuente/fecha/estado por alimento/receta, advertencias referenciales y recalcular/referenciar macros raw de `/api/diary/log` | Pendiente |
| `TASK-004` | Sprint 3 | Comandos pequeños restantes y persistencia de recetas | Alta | `TASK-003/004` | Recetas importadas persistentes al recargar y comandos incrementales restantes | Pendiente |
| `TASK-005` | Sprint 4 | Sesión firmada, autorización por hogar y rate limiting | Crítica | `TASK-004` | Ninguna ruta confía solo en `householdCode` ni acepta derivados alterados; headers, CORS y protección destructiva | Pendiente |
| `TASK-006` | Sprint 5 | Analítica mínima seudónima, exportación y borrado piloto | Media | `TASK-005` | Eventos sin PII clínica, exportación JSON y borrado completo verificados con pruebas HTTP | Pendiente |
| `TASK-LEGAL-001` | Pre-lanzamiento | Definir licencia definitiva del producto | Alta | `TASK-000` | ADR aprobando licencia comercial u open-source compatible antes de colaboradores/publicación | Pendiente |
| `TASK-LEGAL-002` | Pre-lanzamiento | Búsqueda de marca en INDECOPI, dominios y tiendas | Alta | `TASK-000` | Dictamen fonético/denominativo para `KuskaPlan` o reemplazo antes de lanzar públicamente | Pendiente |
