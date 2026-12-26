# Mapa de Privacidad y Minimización de Datos — KuskaPlan Piloto

## 1. Principio general
El MVP procesa los datos mínimos indispensables para calcular metas referenciales y generar una lista semanal de compras. No está autorizado todavía para datos clínicos reales ni publicación abierta sin completar seguridad mínima (`Sprint 4`).

## 2. Inventario de datos recogidos
| Categoría | Campos actuales | Finalidad | Minimización / Riesgo | Retención / Eliminación |
| :--- | :--- | :--- | :--- | :--- |
| Identificador de hogar y sesión | `householdCode`, `actor_id` (cookie `HttpOnly` firmada HMAC-SHA256), `token_hash` (SHA-256 de invitaciones) | Control de acceso y ownership por hogar | Seudónimos; ningún token en claro se guarda en BD ni en logs | Sesión expira en 7 días (logout limpia cookie); invitaciones expiran en 24h o uso único; rotación de `SESSION_SECRET` invalida sesiones |
| Parámetros corporales | Sexo, edad, peso, talla, nivel de actividad, objetivo | Cálculo referencial TMB/TDEE | No pedir nombre real completo ni DNI/teléfono/correo en piloto | Editable o eliminable bajo demanda del hogar |
| Preferencias y restricciones | Dieta, alergias, rechazos, equipos cocina | Filtrar recetas compatibles | No usar estos campos en logs ni eventos analíticos (`Sprint 5`) | Sobrescrito al actualizar o resetear perfil |
| Operación semanal | Despensa, compras marcadas, recetas propias, diario del día | Lista de compras y seguimiento | Sin rastreo de ubicación ni facturación; exportación WhatsApp manual sin conexión a API externa | `POST /api/households/delete` (`owner` + `confirmDelete: true`) elimina hogar, recetas, diario, invitaciones y membresías |
| Analítica mínima (`analytics_events`) | `pseudonymous_id` (SHA-256 truncado con salt), `event_name`, `local_date_iso`, `metadata_json` acotada | Métricas de activación y retorno del piloto | Prohibidos peso, talla, edad, alergias, macros, texto libre de alimentos, nombres, teléfonos, correos, `householdCode` y `actorId` | Se conservan agregados seudónimos desvinculados del hogar eliminado (sin PII ni datos clínicos) |

## 3. Reglas obligatorias y comportamiento de borrado
- Prohibido registrar peso, talla, alergias o textos libres de salud en consola o analítica.
- Las claves `SUPABASE_SERVICE_ROLE_KEY` y `SESSION_SECRET` residen únicamente en variables de entorno del servidor.
- **Borrado de hogar (`POST /api/households/delete`):** elimina `daily_food_logs`, `custom_recipes`, `household_invites`, `household_members` y `households`. El método de repositorio `deleteHousehold` es idempotente; por HTTP, tras el primer borrado la membresía deja de existir y los reintentos devuelven `403 FORBIDDEN` para no filtrar existencia de hogares.
- **Pendiente en Supabase remoto:** las tablas aditivas `household_members`, `household_invites` y `analytics_events` aún deben aplicarse en el proyecto remoto antes de desplegar `TASK-005`/`TASK-006` a producción.
