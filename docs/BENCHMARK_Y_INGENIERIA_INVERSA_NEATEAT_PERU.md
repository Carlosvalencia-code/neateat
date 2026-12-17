# Benchmark Integral e Ingeniería Inversa: NeatEat (ex-"NeatHeat") en el Contexto Peruano

> **Resumen Ejecutivo:** Tras la investigación integral en web y tiendas de aplicaciones (App Store, Google Play, `neateat.app`), se determinó que **"neatheat"** corresponde fonéticamente a **NeatEat** (`neateat.app`, *NeatEat Recipes & Meal Planner*), ya que *NeatHeat* (`neatheat.com`) es una marca estadounidense de cubiertas para radiadores domésticos. NeatEat alcanzó el Top #9 *Top Grossing* en *Food & Drink* en Google Play (100K+ descargas desde julio 2026) atacando un dolor distinto al de los contadores calóricos tradicionales: **planificación semanal automática ajustada a presupuesto de supermercado, lista de compras consolidada y aprovechamiento de despensa**. Sin embargo, está 100% acoplada al retail estadounidense (Walmart, Aldi, Kroger, Instacart) y presenta fricciones graves reportadas por usuarios (paywall duro tras onboarding, desviaciones calóricas, unidades de compra irreales y fallas en filtros dietéticos). Este documento descompone NeatEat mediante **ingeniería inversa**, la compara frente a los líderes en Perú (**Fitia, Yazio, MyFitnessPal, FatSecret**) y define la arquitectura de **NeatEat Perú (Sazón & Presupuesto)** en versión WebApp MVP y sus etapas evolutivas.

---

## 1. Desambiguación y Hallazgos de Búsqueda Integral

| Término / Marca | Dominio / Store | Naturaleza real | Relevancia para el proyecto |
| :--- | :--- | :--- | :--- |
| **NeatEat** *(objetivo principal)* | `https://www.neateat.app` · App Store `id6783742855` · Google Play `com.forkcast890.app` | Planificador semanal de comidas por presupuesto + lista de compras + escáner de nevera IA + importador de recetas (v4.4, dic 2026). | **Modelo base de ingeniería inversa.** |
| **NeatHeat** | `getneatheat.com` / `neatheat.com` | Cubiertas para calefactores de zócalo en EE. UU. | Homónimo fonético; descartado como app de nutrición. |
| **NEAT30** | `neat30.com` / `app.neat30.com` | App web local-first de densidad nutricional (índice NEAT y NDI) con botones rápidos. | Referente útil para diseño *local-first* y puntaje de calidad nutricional. |
| **EatNeat** | `eatneat.io` | Planificador beta enfocado en índice glucémico bajo / diabetes tipo 2. | Referente para Etapa 3 (filtros clínicos). |
| **N.E.A.T Nutrition and Fitness** | `com.totalhealth.neat` | App menor en Google Play (100+ descargas) de diario básico. | Descartada por baja tracción. |

---

## 2. Benchmark Competitivo Bajo el Contexto Peruano

En el Perú coexisten dos realidades alimentarias que ninguna app extranjera resuelve de forma conjunta:
1. **Alta sensibilidad al presupuesto semanal** (compras repartidas entre **Mercado de Barrio / Mayorista** para frescos y **Supermercados** como Plaza Vea, Metro, Tottus, Mass o Makro para abarrotes).
2. **Gastronomía compleja y mixta** (desayunos criollos, menús ejecutivos de S/ 12–18, platos con alto aporte de carbohidratos combinados como arroz + papa, e insumos nativos como quinua, kiwicha, sangrecita, anchoveta, palta fuerte y menestras).

| Dimensión | NeatEat (EE. UU.) | Fitia (Líder Perú/LATAM) | Yazio | MyFitnessPal | FatSecret | **NeatEat Perú (Nuestra Propuesta)** |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Propuesta Central** | Plan 7 días por presupuesto + lista de compras | Contador calórico + planes con base verificada LATAM | Contador calórico + ayuno intermitente | Diario masivo de macros + seguimiento GLP-1 | Diario calórico gratuito ligero | **Planificador semanal por presupuesto en Soles (S/) + Diario TPCA/INS** |
| **Tiendas / Precios** | Walmart, Aldi, Kroger, Target, Instacart (USD) | Sin optimizador de presupuesto por tienda | No | No | No | **Mercado de Barrio vs. Plaza Vea / Metro / Tottus / Mass (PEN)** |
| **Base de Alimentos** | 1,000+ recetas estilo EE. UU. | 5M+ alimentos (excelente cobertura Perú/marcas) | 3,000+ recetas genéricas | 20.5M (ruido de usuarios) | Buena base comunitaria | **TPCA (INS/CENAN Perú) + platos típicos + medidas caseras criollas** |
| **Unidades de Compra** | Críticas por oz/paquetes absurdos | Porciones de consumo, no optimiza empaque de compra | Porciones | Porciones | Porciones | **Unidades reales de compra en Perú (kg, 1/2 kg, atado, bandeja, unidad)** |
| **Electrodomésticos** | Sí (air fryer, horno, slow cooker, etc.) | No | No | No | No | **Sí adaptado a Perú (cocina a gas, arrocera, licuadora, air fryer, horno)** |
| **Escáner Refri / Despensa** | Sí (OpenAI Vision) | Fitia Coach sugiere con ingredientes | No | No | No | **Sí (selección rápida + análisis visual de ingredientes peruanos)** |
| **Octógonos Ley 30021** | No | Parcial (calidad procesamiento) | No | No | No | **Sí: alerta de octógonos y grado de procesamiento** |
| **Modelo de Cobro** | Paywall duro tras onboarding ($7.99/sem - $39.99/año) | Freemium (S/ 96.90/año indiv., S/ 145.90 familiar) | Freemium agresivo | Freemium | Gratuito amplio | **MVP Web 100% usable sin tarjeta; Pro opcional S/ 14.90/mes (Yape/Plin)** |

---

## 3. Ingeniería Inversa de NeatEat

### 3.1 Stack Tecnológico Inferido (de `neateat.app/privacy`, App Store y Google Play)
* **Frontend Móvil:** React Native / Expo (OTA updates, push notifications).
* **Backend & Datos:** Supabase (PostgreSQL con Row Level Security por `user_id` y `household_id`, Auth por Email OTP / Apple / Google, Storage).
* **Motor IA:** OpenAI API ejecutado exclusivamente del lado servidor para:
  1. Visión de refrigerador (detección de etiquetas de ingredientes sobre fotos temporales).
  2. Parser estructurado de recetas desde URLs, texto o redes sociales (TikTok/Instagram) a JSON tipado (`title`, `ingredients[]`, `steps[]`, `macros`, `prepTimeMin`).
* **Monetización & Analítica:** RevenueCat (StoreKit / Google Play Billing) + PostHog + Resend/Zoho para OTPs.

### 3.2 Modelo de Dominio Reconstruido
```
Household (household_id, invite_code, adults, children, weekly_budget_pen, preferred_channel)
  ├── UserProfile (goal, weight_kg, height_cm, age, sex, activity_level, target_kcal, macro_split)
  ├── DietaryConstraints (diet_style, allergies[], excluded_ingredients[], appliances[])
  ├── WeeklyMealPlan (week_start_iso, total_estimated_pen, avg_daily_kcal, meal_prep_enabled)
  │     └── MealSlot (day_index 0..6, slot_type, recipe_id, servings, is_prep_leftover, logged_eaten)
  ├── Recipe (id, name, category, channel_tags, appliances_required, prep_min, cook_min,
  │           kcal_per_serving, protein_g, carbs_g, fat_g, fiber_g, iron_mg, processing_level,
  │           octogonos[], ingredients[{ ingredient_id, qty_grams, household_measure }])
  ├── IngredientCatalog (id, name, aisle, price_mercado_pen_per_unit, price_super_pen_per_unit,
  │                      unit_label, unit_grams, allergens[], diet_flags[])
  ├── PantryItem (ingredient_id, quantity_available, source: 'manual'|'fridge_scan')
  └── DailyNutritionLog (date_iso, meal_slot, food_name, grams, kcal, protein_g, carbs_g, fat_g)
```

### 3.3 Flujo UX/UI Original vs. Mejoras Aplicadas en Nuestra WebApp
1. **Onboarding (NeatEat):** 7 pantallas (tienda → presupuesto → comensales → dieta/alergias → electrodomésticos → calorías → login + **paywall bloqueante**).
   * *Corrección en NeatEat Perú:* Se mantiene la fluidez en 4 pasos claros pero **se elimina el paywall bloqueante**, calculando automáticamente el **TDEE con Mifflin-St Jeor** si el usuario no conoce su meta calórica y entregando el plan de 7 días de inmediato.
2. **Navegación Principal (4 Tabs + Acción Rápida):**
   * **Plan Semanal (`Plan`):** Tira de días + grilla semanal con costo en `S/`, calorías y botón **Intercambiar (Swap)** + **Modo Meal Prep** (cocinar 1 vez para 2–3 días, muy valorado por oficinistas peruanos que llevan táper).
   * **Lista de Compras (`Compras`):** Comparador en tiempo real **Mercado de Barrio vs. Supermercado (Plaza Vea/Metro/Tottus)**, barra de progreso respecto al presupuesto semanal en `S/`, agrupación por puestos/pasillos, descuento automático de lo que ya está en despensa, y **botón "Copiar lista para WhatsApp"** (flujo real en Perú).
   * **Refri & Despensa (`Refri IA`):** Escáner por foto/texto/selección de ingredientes disponibles (ej. pollo, papa amarilla, cebolla, ají amarillo, huevos) que ranquea recetas por % de cobertura de ingredientes y ahorro inmediato en Soles.
   * **Recetario (`Recetas`):** Catálogo TPCA/criollo + importador inteligente de recetas por texto/URL en JSON estructurado + vista paso a paso con ajuste dinámico de porciones.
   * **Registro Diario (`Diario Fit` — cierre de brecha frente a Fitia):** Permite marcar comidas del plan como consumidas o añadir platos típicos de menú/calle con valores del **INS/CENAN** (Lomo Saltado, Pollo a la Brasa, Arroz Chaufa, Ceviche, Carapulcra, Tacu Tacu) y visualizar cumplimiento de kcal, proteína, carbohidratos, grasas y fibra.

### 3.4 Fallas Detectadas en Ingeniería Inversa y Cómo se Resuelven en el Código
| Falla reportada en NeatEat (Reseñas oct–dic 2026) | Solución técnica implementada en `@neateat-peru/nutrition-core` |
| :--- | :--- |
| **Desvío de +300 kcal sobre la meta diaria** | Algoritmo de selección diaria que balancea Desayuno (22%), Almuerzo (38%), Cena (27%) y Snack (13%) y ajusta multiplicadores de porción para mantener desviación < ±8%. |
| **Cantidades absurdas en lista de compras ("7.94 oz" o "25 paquetes")** | Normalizador peruano `normalizePurchaseQuantity()` que agrupa gramos totales por ingrediente y los convierte a unidades comerciales reales (`0.5 kg`, `1 kg`, `1 atado`, `6 unid`, `1 bandeja 500g`). |
| **Filtros rotos (ej. "Vegano" sugiere huevos)** | Validación estricta por `excludedTags` y `allergens` a nivel de **cada ingrediente** de la receta, no solo por etiqueta manual del título. |
| **Recetas requieren horno/air fryer que el usuario no tiene** | Pre-filtrado duro `recipe.appliancesRequired ⊆ user.appliances` antes de puntuar candidatos. |
| **Estimación irreal de precios** | Tablas duales en PEN (`priceMercadoPen` vs `priceSuperPen`) parametrizadas por unidad comercial real en Lima Metropolitana (2026). |

---

## 4. Referencias Verificadas
* Sitio oficial NeatEat: `https://www.neateat.app/` y Política de Privacidad (`neateat.app/privacy`).
* Apple App Store (*NeatEat Recipes & Meal Planner*, `id6783742855`) y Google Play (`com.forkcast890.app`).
* Tablas Peruanas de Composición de Alimentos (TPCA), Instituto Nacional de Salud (INS / CENAN Perú), 10.ª edición y grupo de preparaciones típicas.
* Fitia (`fitia.app`), Yazio (`yazio.com/es`), MyFitnessPal (`myfitnesspal.com`), FatSecret, NEAT30 (`neat30.com`).
