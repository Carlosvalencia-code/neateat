# AGENTS.md — Reglas de Ingeniería (KuskaPlan Piloto Perú)

## 1. Identidad y alcance del repositorio
- Repositorio independiente del MVP piloto para planificación semanal de comidas, despensa y compras en soles (`internalAppId: "meal-planner-pe"`).
- **Nombre provisional:** `KuskaPlan` está desacoplado en `packages/nutrition-core/src/brand.ts`. Nunca acoplar nombres comerciales a tablas, IDs, rutas técnicas ni eventos analíticos.
- **No-promesas:** MVP educativo/validación. No promete diagnóstico clínico, exactitud nutricional médica ni precios en tiempo real.
- **Licencia temporal:** `"private": true` y `"license": "UNLICENSED"` hasta decisión formal antes de lanzamiento público.

## 2. Flujo obligatorio por sesión
1. Leer `AGENTS.md`, `docs/BACKLOG.md` y los ADRs relevantes de `docs/DECISIONS/` antes de editar.
2. Trabajar en rama `task/TASK-XXX-descripcion` desde `main`.
3. Ejecutar cambios verticales pequeños y reversibles dentro del alcance de la tarea.
4. No modificar API pública, esquemas de BD, autenticación, licencias o dependencias mayores sin aprobación previa.
5. Verificar localmente: `npm test`, `npm run typecheck`, `npm run lint`, `npm run build` y `npm audit --audit-level=high`.
6. Registrar avances en `docs/AI_WORK_LOG.md` sin secretos ni datos personales.

## 3. Reglas de seguridad, privacidad y eficiencia
- Nunca versionar `.env*` (salvo `.env.example`), `.vercel/`, `*.sqlite*` ni `apps/neateat-peru/data/`.
- Nunca leer ni imprimir valores de `.env.local`, tokens, cookies o credenciales.
- Validar en servidor toda entrada; no confiar en derivados enviados por el navegador.
- Usar zona horaria `America/Lima` para fechas operativas cuando se implemente el diario horario.
- Priorizar lectura por rangos y scripts deterministas locales para verificaciones repetitivas.
