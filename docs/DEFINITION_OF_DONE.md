# Definition of Done (DoD) — Etapa 1

Toda tarea `TASK-XXX` se considera terminada únicamente cuando cumple:

1. **Alcance y rama:** implementada en rama `task/TASK-XXX-descripcion` sin mezclar cambios fuera de alcance.
2. **Calidad y verificaciones:** pasan en verde `npm ci` (si aplica lockfile), `npm test`, `npm run typecheck`, `npm run lint`, `npm run build` y revisión de `npm audit --audit-level=high`.
3. **Pruebas:** incluye pruebas positivas, negativas y de regresión acordes al cambio (sin eliminar tests para forzar verde).
4. **Seguridad y privacidad:** cero secretos, tokens, `.env*` o `*.sqlite*` en diff; validación server-side cuando haya entrada externa.
5. **Documentación y trazabilidad:** ADR creado si hubo decisión arquitectónica; `docs/BACKLOG.md` y `docs/AI_WORK_LOG.md` actualizados; salida final con el formato obligatorio de sesión.
