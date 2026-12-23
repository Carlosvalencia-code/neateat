# ADR-0002: Reproducibilidad, versión de Node, lockfile único y typecheck/lint sin dependencias pesadas

- **Fecha:** 2026-12-23
- **Estado:** Aceptada para Etapa 1
- **Propietario:** Ingeniería de Producto
- **Fecha de revisión:** Al evaluar migración de bundler o framework en Etapa 2

## Contexto
El repositorio aislado ejecuta TypeScript nativamente con `node --experimental-strip-types` en Node `v24.15.0` y `node:sqlite`, pero carecía de `package-lock.json`, restricción `engines`, `typecheck` estricto, `lint`, chequeo de secretos y pipeline de CI.

## Opciones consideradas
1. Instalar una pila completa de ESLint + Prettier + plugins + bundler adicional.
2. Fijar `node >=24.0.0`, generar un único `package-lock.json`, añadir únicamente `typescript` y `@types/node` como `devDependencies` para `tsc --noEmit` estricto, y cubrir `lint`/secretos y `build` con scripts deterministas en Node estándar.

## Decisión
Se adopta la **Opción 2**:
- **`typescript` (`devDependency`):** estrictamente necesario porque Node `--experimental-strip-types` elimina tipos en tiempo de ejecución pero no verifica errores de tipos en compilación ni contratos entre módulos.
- **`@types/node` (`^24`, `devDependency`):** estrictamente necesario para proveer definiciones oficiales de módulos `node:http`, `node:sqlite`, `node:crypto` y `node:test` bajo `tsc --strict`.
- **Sin ESLint/Prettier en Etapa 1:** se reemplazan temporalmente por `scripts/lint-and-secrets.mjs` (0 dependencias externas) para evitar sobrecarga de mantenimiento y vulnerabilidades transitivas mientras madura el MVP.
- **Licenciamiento del repositorio:** se mantiene `"private": true` y `"license": "UNLICENSED"` en todos los `package.json` hasta resolver `TASK-LEGAL-001`.

## Consecuencias
- `npm ci` instala únicamente herramientas de desarrollo auditables y reproducibles sin alterar el runtime sin dependencias externas de producción.
- En Windows con ExecutionPolicy restringido en PowerShell puede usarse `npm.cmd`, mientras los scripts internos y `.github/workflows/ci.yml` usan `npm` estándar.
