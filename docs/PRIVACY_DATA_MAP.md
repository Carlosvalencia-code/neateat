# Mapa de Privacidad y Minimización de Datos — KuskaPlan Piloto

## 1. Principio general
El MVP procesa los datos mínimos indispensables para calcular metas referenciales y generar una lista semanal de compras. No está autorizado todavía para datos clínicos reales ni publicación abierta sin completar seguridad mínima (`Sprint 4`).

## 2. Inventario de datos recogidos
| Categoría | Campos actuales | Finalidad | Minimización / Riesgo | Retención / Eliminación |
| :--- | :--- | :--- | :--- | :--- |
| Identificador de hogar | `householdCode` | Agrupar plan y compras | Seudónimo técnico; migración prevista a sesión firmada en `TASK-005` | Borrable vía reset/eliminación (`TASK-006`) |
| Parámetros corporales | Sexo, edad, peso, talla, nivel de actividad, objetivo | Cálculo referencial TMB/TDEE | No pedir nombre real completo ni DNI/teléfono/correo en piloto | Editable o eliminable bajo demanda del hogar |
| Preferencias y restricciones | Dieta, alergias, rechazos, equipos cocina | Filtrar recetas compatibles | No usar estos campos en logs ni eventos analíticos (`Sprint 5`) | Sobrescrito al actualizar o resetear perfil |
| Operación semanal | Despensa, compras marcadas, recetas propias, diario del día | Lista de compras y seguimiento | Sin rastreo de ubicación ni facturación | Reset limpia registros; borrado total en `TASK-006` |

## 3. Reglas obligatorias
- Prohibido registrar peso, talla, alergias o textos libres de salud en consola o analítica.
- Las claves `SUPABASE_SERVICE_ROLE_KEY` residen únicamente en variables de entorno del servidor.
- Acceso público del piloto restringido hasta completar `TASK-005` (autorización) y `TASK-006` (exportación/borrado).
