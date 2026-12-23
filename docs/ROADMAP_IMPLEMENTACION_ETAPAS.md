# Roadmap de Implementación por Etapas: NeatEat Perú (WebApp Mobile-First)

Este plan traduce el benchmark y la ingeniería inversa en tres etapas ejecutables, priorizando la experiencia en **teléfonos móviles** y un **onboarding real sin datos ficticios forzados**.

---

## Etapa 1: MVP WebApp Mobile-First — "Planificador Peruano por Presupuesto" (IMPLEMENTADO)

**Objetivo:** Permitir que cualquier usuario en Perú entre desde su teléfono o navegador, configure sus datos reales en un asistente guiado de 5 pasos y obtenga al instante su plan semanal en Soles (S/), lista de compras real, aprovechamiento de despensa y diario TPCA/INS.

| Módulo | Alcance Técnico Implementado | Archivo / Paquete |
| :--- | :--- | :--- |
| **Motor Nutricional y TDEE** | Cálculo BMR/TDEE (Mifflin-St Jeor), objetivos (déficit, mantenimiento, superávit), distribución P/C/G adaptable a tiempos activos. | `packages/nutrition-core/src/calculator.ts` |
| **Catálogo Peruano TPCA + Precios PEN** | 25+ recetas peruanas y saludables, 40+ insumos con precios duales (Mercado de Barrio vs. Supermercado) y tabla de platos típicos INS/CENAN. | `packages/nutrition-core/src/catalog.ts` |
| **Filtros Avanzados y Planificador** | Selección de tiempos (`desayuno`, `media_manana`, `almuerzo`, `snack`, `cena`), 16+ alergias/restricciones médicas, alimentos que no gustan (chips + texto libre), 14 elementos de cocina, despensa previa y modo *Meal Prep*. | `packages/nutrition-core/src/planner.ts` |
| **Consolidador de Lista de Compras** | Agregación de ingredientes de los 7 días, descuento de lo que ya tienes en casa, unidades comerciales peruanas, comparativa Mercado vs. Supermercado y copiar para WhatsApp. | `packages/nutrition-core/src/grocery.ts` |
| **API REST + Persistencia SQLite** | Servidor HTTP nativo Node.js 24 (`node:sqlite`), múltiples perfiles/hogares independientes sin persona predeterminada forzada. | `apps/neateat-peru/src/server.ts` |
| **WebApp Mobile-First** | Diseño optimizado para teléfono con barra inferior fija (5 tabs), onboarding wizard profesional de 5 pasos, bottom-sheets, progreso de macros y sin paywalls. | `apps/neateat-peru/src/ui.ts` |

---

## Etapa 2: Inteligencia Multimodal, Precios en Vivo y Monetización Local (Semanas 5–10)
1. **IA Vision & Voz:** Foto del refrigerador o plato servido para detección de insumos peruanos y registro por voz.
2. **Escáner EAN-13 + Octógonos Ley 30021:** Lectura de códigos de barras de marcas peruanas (Gloria, Laive, Alicorp, Costeño, San Fernando).
3. **Precios en Vivo y Pagos Locales:** Referencias MIDAGRI/SISAP + suscripción opcional Pro vía **Yape / Plin / Culqi** (S/ 14.90/mes).

## Etapa 3: Coaching Adaptativo, Salud Clínica y Ecosistema B2B (Meses 4–6)
1. **Coach Adaptativo:** Ajuste automático de calorías según tendencia de peso real y variaciones estacionales de precios.
2. **Protocolos Clínicos Peruanos:** Planes dedicados para anemia ferropénica, gastritis/ERGE, resistencia a la insulina e hipertensión.
3. **Portal para Nutricionistas (CNP):** Generación de planes con presupuesto en Soles y seguimiento de pacientes.
