# AGENT_RULES.md — Reglas Portátiles de Ejecución (KuskaPlan Piloto Perú)

Reglas compactas para trabajar con cualquier cuenta o agente sin perder calidad ni gastar tokens innecesarios.

## 1. Ahorro de tokens y alcance (Pareto 80/20)
- **Leer por rangos:** no releer el repositorio completo ni tareas ya fusionadas (`TASK-001`..`TASK-006`).
- **Un cambio vertical por sesión:** parches localizados antes que reescrituras completas.
- **Verificación local:** correr comandos en shell y reportar solo resultados relevantes.
- **Cero relleno:** respuestas cortas con archivos tocados, riesgos y salidas reales.

## 2. Prohibiciones duras
- **NO** ejecutar `--prod`, migraciones remotas en Supabase, `git push --force`, `reset --hard` ni merge a `main` sin aprobación explícita.
- **NO** añadir dependencias nuevas sin justificar necesidad, tamaño, licencia y alternativa nativa.
- **NO** leer, imprimir, loguear ni versionar `.env*` reales (salvo `.env.example`), `.vercel/`, `*.sqlite*`, cookies, tokens ni `SESSION_SECRET` / `SUPABASE_SERVICE_ROLE_KEY`.
- **NO** incluir PII ni datos clínicos (peso, talla, edad, alergias, macros, texto libre de alimentos, nombres, correos, teléfonos, DNI) en `analytics_events` ni en logs.
- **NO** tocar ni referenciar repositorios externos ajenos a `Carlosvalencia-code/neateat`.
- **NO** afirmar disponibilidad legal de marca (`KuskaPlan` sigue provisional; `TASK-LEGAL-002` pendiente) ni prometer diagnóstico clínico o precios en tiempo real.

## 3. Gates obligatorios antes de commit / PR
1. `npm test` (en Windows PS 5.1: `npm.cmd test`)
2. `npm run typecheck`
3. `npm run lint` (incluye escaneo de secretos y política `private: true` / `UNLICENSED`)
4. `npm run build` *(advertencia conocida no bloqueante: `MODULE_TYPELESS_PACKAGE_JSON` en `api/index.ts`)*
5. `npm audit --audit-level=high` (`0` vulnerabilidades)
6. `git status --short` limpio de archivos no deseados.
