# AGENT_HANDOFF.md — Estado Actual y Continuación

- **Repositorio:** `D:\kuskaplan-peru` (`https://github.com/Carlosvalencia-code/neateat.git`, público)
- **Rama / Commit base:** `main` @ `c568821` (PR #3 fusionado — incluye `TASK-000`..`TASK-006`, Bloque 1 y `TASK-004B`)
- **Producción activa:** `https://neateat-peru.vercel.app` (Vercel `valanze-s-projects/neateat-peru`, Supabase `kfehujavqqcygredkiwk`)
- **Estado de calidad en `c568821`:** `npm test` 18/18 OK, `typecheck` 0 errores, `lint` 48 archivos / 0 hallazgos, `build` OK, `npm audit --audit-level=high` 0 vulnerabilidades.

## Pendientes P0 / Pre-piloto
1. **Supabase (`kfehujavqqcygredkiwk`) — Purga manual de 5 eventos sintéticos** generados durante smoke tests de Preview (ver SQL abajo).
2. **`OPS-001` (GitHub Settings):** activar protección de rama `main` (sin force push, sin eliminación, PR obligatorio y CI obligatorio) antes de colaboradores o piloto abierto.
3. **`TASK-LEGAL-001`:** definir licencia definitiva del repo público (hoy `package.json` conserva `"private": true` / `"license": "UNLICENSED"` temporalmente).
4. **`TASK-LEGAL-002`:** búsqueda fonética y denominativa de `KuskaPlan` en INDECOPI, dominios, redes y tiendas.
5. **`TASK-003` (diferida a v1.1/v1.2):** procedencia nutricional completa por ingrediente/receta y reemplazo de macros raw en `/api/diary/log`.
6. **Seguridad operativa:** activar 2FA en la cuenta de Vercel (`https://vercel.com/account/settings/authentication?setup=authenticator`) y evaluar revocación individual de sesiones antes de Etapa 2.

## SQL pendiente para purgar los 5 eventos sintéticos (Supabase `kfehujavqqcygredkiwk`)
Ejecutar **manualmente** en SQL Editor cuando haya acceso (primero el `SELECT`, confirmar IDs y luego descomentar el `DELETE`):

```sql
-- 1) Inspeccionar antes de borrar (verificar que sean únicamente eventos sintéticos de smoke test)
select id, pseudonymous_id, event_name, local_date_iso, metadata_json, created_at
from public.analytics_events
order by created_at desc
limit 20;

-- 2) Borrar únicamente los IDs confirmados (reemplazar los placeholders por los IDs reales devueltos arriba)
-- delete from public.analytics_events
-- where id in (
--   'evt_ID_1',
--   'evt_ID_2',
--   'evt_ID_3',
--   'evt_ID_4',
--   'evt_ID_5'
-- );

-- 3) Verificar residuos en tablas de hogar antes del piloto
select 'households' as tbl, count(*) from public.households
union all select 'household_members', count(*) from public.household_members
union all select 'daily_food_logs', count(*) from public.daily_food_logs;
```

## Próximo comando sugerido en cuenta nueva
```powershell
Set-Location "D:\kuskaplan-peru"
git status --short; git log -1 --oneline --decorate; npm.cmd test
```
