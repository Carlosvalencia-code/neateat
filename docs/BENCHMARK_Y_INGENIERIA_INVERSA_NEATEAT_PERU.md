# Benchmark Integral e Ingeniería Inversa: NeatEat en el Contexto Peruano

> **Resumen Ejecutivo:** Tras la investigación integral en web y tiendas de aplicaciones (`neateat.app`, Apple App Store `id6783742855`, Google Play `com.forkcast890.app`), se determinó que **"neatheat"** corresponde fonéticamente a **NeatEat** (*NeatEat Recipes & Meal Planner*), ya que *NeatHeat* (`neatheat.com`) es una marca estadounidense de cubiertas para radiadores domésticos. NeatEat alcanzó el Top #9 *Top Grossing* en *Food & Drink* en Google Play (100K+ descargas desde julio 2026) atacando un dolor distinto al de los contadores calóricos tradicionales: **planificación semanal automática ajustada a presupuesto de supermercado, lista de compras consolidada y aprovechamiento de despensa**. Sin embargo, está 100% acoplada al retail estadounidense (Walmart, Aldi, Kroger, Instacart) y presenta fricciones graves reportadas por usuarios (paywall duro tras onboarding, desviaciones calóricas, unidades de compra irreales y fallas en filtros dietéticos). Este documento descompone NeatEat mediante **ingeniería inversa**, la compara frente a los líderes en Perú (**Fitia, Yazio, MyFitnessPal, FatSecret**) y define la arquitectura *mobile-first* de **NeatEat Perú** en versión WebApp MVP y sus etapas evolutivas.

---

## 1. Desambiguación y Hallazgos de Búsqueda Integral

| Término / Marca | Dominio / Store | Naturaleza real | Relevancia para el proyecto |
| :--- | :--- | :--- | :--- |
| **NeatEat** *(objetivo principal)* | `https://www.neateat.app` · App Store `id6783742855` · Google Play `com.forkcast890.app` | Planificador semanal de comidas por presupuesto + lista de compras + escáner de nevera IA + importador de recetas (v4.4, dic 2026). | **Modelo base de ingeniería inversa.** |
| **NeatHeat** | `getneatheat.com` / `neatheat.com` | Cubiertas para calefactores de zócalo en EE. UU. | Homónimo fonético; descartado como app de nutrición. |
| **NEAT30** | `neat30.com` / `app.neat30.com` | App web local-first de densidad nutricional (índice NEAT y NDI) con botones rápidos. | Referente útil para diseño *local-first* y puntaje de calidad nutricional. |
| **EatNeat** | `eatneat.io` | Planificador beta enfocado en índice glucémico bajo / diabetes tipo 2. | Referente para Etapa 3 (filtros clínicos). |

---

## 2. Benchmark Competitivo Bajo el Contexto Peruano

En el Perú coexisten dos realidades alimentarias que ninguna app extranjera resuelve de forma conjunta:
1. **Alta sensibilidad al presupuesto semanal** (compras repartidas entre **Mercado de Barrio / Mayorista** para frescos y **Supermercados** como Plaza Vea, Metro, Tottus o Mass para abarrotes).
2. **Gastronomía compleja y mixta** (desayunos criollos, menús ejecutivos, platos con doble carbohidrato como arroz + papa, e insumos nativos como quinua, sangrecita, bonito/jurel, palta fuerte y menestras).

| Dimensión | NeatEat (EE. UU.) | Fitia (Líder Perú/LATAM) | Yazio | MyFitnessPal | FatSecret | **NeatEat Perú (WebApp MVP)** |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Propuesta Central** | Plan 7 días por presupuesto + lista de compras | Contador calórico + planes con base verificada LATAM | Contador calórico + ayuno intermitente | Diario masivo de macros + seguimiento GLP-1 | Diario calórico gratuito ligero | **Planificador semanal por presupuesto en Soles (S/) + Diario TPCA/INS** |
| **Tiendas / Precios** | Walmart, Aldi, Kroger, Instacart (USD) | Sin optimizador de presupuesto por tienda | No | No | No | **Mercado de Barrio vs. Plaza Vea / Metro / Tottus / Mass (PEN)** |
| **Base de Alimentos** | 1,000+ recetas estilo EE. UU. | 5M+ alimentos (excelente cobertura Perú/marcas) | 3,000+ recetas genéricas | 20.5M (ruido de usuarios) | Buena base comunitaria | **TPCA (INS/CENAN Perú) + platos típicos + medidas caseras criollas** |
| **Unidades de Compra** | Críticas por oz/paquetes absurdos | Porciones de consumo | Porciones | Porciones | Porciones | **Unidades reales en Perú (kg, 1/2 kg, 1/4 kg, atado, bandeja, unid)** |
| **Restricciones y Gustos** | Filtros básicos con bugs en vegano/alergias | Preferencias de dieta | Preferencias básicas | Limitado | Limitado | **Alergias/médicas + exclusión de alimentos no deseados + despensa previa** |
| **Equipos de Cocina** | 6 electrodomésticos EE. UU. | No | No | No | No | **14 elementos de cocina peruanos (gas, arrocera, olla a presión, air fryer, etc.)** |
| **Tiempos de Comida** | Fijo (4 tiempos) | Personalizable | Personalizable | Personalizable | Personalizable | **Configurable: Desayuno, Media Mañana, Almuerzo, Lonche/Snack, Cena** |
| **Modelo de Cobro** | Paywall duro tras onboarding ($7.99/sem) | Freemium (S/ 96.90/año) | Freemium agresivo | Freemium | Gratuito amplio | **WebApp Mobile-First lista para usar gratis sin tarjeta** |

---

## 3. Ingeniería Inversa de NeatEat

### 3.1 Stack Tecnológico Inferido (de `neateat.app/privacy`, App Store y Google Play)
* **Frontend Móvil:** React Native / Expo (OTA updates, push notifications).
* **Backend & Datos:** Supabase (PostgreSQL con Row Level Security por `user_id` y `household_id`, Auth por Email OTP / Apple / Google, Storage).
* **Motor IA:** OpenAI API en backend para visión de refrigerador y parsing estructurado de recetas desde URLs/redes sociales a JSON tipado.
* **Monetización & Analítica:** RevenueCat + PostHog + Resend/Zoho.

### 3.2 Fallas Detectadas en Ingeniería Inversa y Soluciones Implementadas
| Falla reportada en NeatEat | Solución técnica en `@neateat-peru/nutrition-core` y WebApp |
| :--- | :--- |
| **Paywall bloqueante al terminar onboarding** | Wizard guiado directo al usuario real sin bloqueo; genera el plan personalizado inmediatamente al completar los pasos. |
| **Desvío de +300 kcal sobre la meta diaria** | Distribución proporcional solo entre los tiempos activos (`desayuno`, `media_manana`, `almuerzo`, `snack`, `cena`) con multiplicador dinámico de porciones. |
| **Cantidades absurdas en lista de compras ("7.94 oz")** | `normalizePurchaseQuantity()` agrupa gramos totales y convierte a unidades comerciales peruanas reales (`1/4 kg`, `1/2 kg`, `unid`, `atado`). |
| **Filtros rotos (ej. "Vegano" sugiere huevos)** | Validación estricta a nivel de **cada ingrediente** para alergias, restricciones médicas (ej. gastritis/picante, hipertensión, diabetes), dieta y alimentos que no le gustan al usuario. |
| **Recetas requieren equipos que no tiene** | Pre-filtrado duro `recipe.appliancesRequired ⊆ user.appliances` con 14 elementos de cocina. |
