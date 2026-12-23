# CLAUDE.md

Lee y cumple íntegramente `AGENTS.md` como fuente única de reglas operativas, de seguridad, arquitectura y flujo de trabajo para este repositorio.

Resumen operativo rápido:
- Trabaja siempre en ramas `task/TASK-XXX-descripcion` y mantén cambios pequeños dentro del alcance de `docs/BACKLOG.md`.
- Conserva el desacoplamiento de marca en `packages/nutrition-core/src/brand.ts` y la licencia temporal `private: true` / `UNLICENSED`.
- Ejecuta y reporta `npm test`, `npm run typecheck`, `npm run lint`, `npm run build` antes de cerrar cualquier tarea.
- Registra el cierre en `docs/AI_WORK_LOG.md` sin secretos ni datos reales.
