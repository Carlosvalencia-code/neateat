# Release Checklist — KuskaPlan (Etapa 1 Piloto)

## Antes de cada despliegue a piloto
- [ ] Rama limpia (`main` o `task/TASK-XXX-*`) sin archivos `.env*`, `.vercel/`, `*.sqlite*` ni datos reales de usuarios.
- [ ] `npm ci` exitoso con `package-lock.json` único y actualizado.
- [ ] `npm test` en verde (positivas, negativas y regresión).
- [ ] `npm run typecheck` y `npm run lint` (incluyendo escaneo de secretos) sin errores.
- [ ] `npm run build` exitoso y verificación HTTP de `/api/health` y rutas críticas.
- [ ] `npm audit --audit-level=high` revisado y documentado.
- [ ] Variables de entorno en proveedor configuradas únicamente en servidor (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`).
- [ ] Si hubo cambios de esquema SQL (`apps/neateat-peru/supabase/schema.sql`), migración probada con plan de rollback documentado.
- [ ] Avisos visibles en UI confirmando que precios y datos nutricionales son referenciales y educativos.

## Procedimiento de rollback
1. En Vercel, promover inmediatamente el deployment `READY` inmediatamente anterior desde el historial de producción.
2. En Supabase, revertir únicamente DDL aditivo/seguro documentado en la migración correspondiente antes de reintentar tráfico.
