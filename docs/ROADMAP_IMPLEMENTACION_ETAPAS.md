# Roadmap de Implementación por Etapas: NeatEat Perú (WebApp)

Este plan traduce el benchmark y la ingeniería inversa en tres etapas ejecutables, priorizando salir rápido con un **MVP Web funcional y auditable** (Etapa 1) sin bloquear al usuario con paywalls engañosos.

---

## Etapa 1: MVP Webapp — "Planificador Peruano por Presupuesto" (IMPLEMENTADO)

**Objetivo:** Entregar en navegador (desktop y móvil/PWA) el ciclo completo de planificación semanal en Soles (S/), generación de lista de compras real en unidades de mercado/supermercado, aprovechamiento de despensa/nevera, recetario importable y diario nutricional base TPCA/INS.

| Módulo | Alcance Técnico Implementado | Archivo / Paquete |
| :--- | :--- | :--- |
| **Motor Nutricional y TDEE** | Cálculo BMR/TDEE (Mifflin-St Jeor), objetivos (déficit, mantenimiento, superávit), distribución P/C/G. | `packages/nutrition-core/src/calculator.ts` |
| **Catálogo Peruano TPCA + Precios PEN** | 26+ recetas peruanas y saludables (desayuno, almuerzo, cena, snack), 45+ insumos con precios duales (Mercado de Barrio vs. Supermercado) y tabla de platos típicos INS/CENAN. | `packages/nutrition-core/src/catalog.ts` |
| **Generador de Plan Semanal** | Optimización heurística por presupuesto semanal (S/), meta calórica (±8%), filtros estrictos de dieta/alergias, electrodomésticos y modo *Meal Prep* (lotes de 2 días). | `packages/nutrition-core/src/planner.ts` |
| **Consolidador de Lista de Compras** | Agregación de ingredientes de los 7 días, descuento de despensa disponible, conversión a unidades comerciales peruanas, comparación Mercado vs. Supermercado y texto para WhatsApp. | `packages/nutrition-core/src/grocery.ts` |
| **Escáner de Refri / Importador** | Motor de coincidencia despensa-receta + parser estructurado de recetas pegadas desde texto/URL. | `packages/nutrition-core/src/pantryAndImport.ts` |
| **API REST + Persistencia SQLite** | Servidor HTTP nativo Node.js 24 (`node:sqlite`), hogares compartibles por código (`householdCode`), edición/swap de comidas, checklist persistente y diario calórico. | `apps/neateat-peru/src/server.ts` |
| **Frontend WebApp Responsivo** | SPA moderna en español peruano (*light mode* limpio inspirado en NeatEat, 5 vistas: Plan 7d, Compras, Refri IA, Recetario, Diario Fit + Onboarding interactivo). | `apps/neateat-peru/src/ui.ts` |

---

## Etapa 2: Inteligencia Multimodal, Precios en Vivo y Monetización Local (Semanas 5–10)

**Objetivo:** Conectar IA real de visión/texto, escaneo de productos peruanos y pagos locales sin fricción.

1. **IA Vision & Voz (Backend Proxy):**
   * Foto de refrigerador/despensa con reconocimiento automático de ingredientes locales (ej. detectar *papas, cebolla roja, ají amarillo, pecho de pollo*).
   * Foto o nota de voz del plato servido (*"me comí medio plato de lomo saltado con arroz"*) integrado en el Diario Fit.
2. **Escáner de Código de Barras (EAN-13) + Octógonos Ley 30021:**
   * Lectura desde cámara web (`BarcodeDetector` / ZXing) vinculada a productos de marcas peruanas (Gloria, Laive, Alicorp, Costeño, San Fernando, Unión) y cálculo visual de octógonos.
3. **Integración de Precios & Carritos Locales:**
   * Sincronización semanal de precios referenciales de **MIDAGRI / SISAP** (Mercado Mayorista Santa Anita) y catálogos públicos de Plaza Vea / Metro / Tottus.
   * Generación de enlaces de búsqueda o carrito asistido + envío por WhatsApp al casero del mercado.
4. **Cuentas Multi-Dispositivo y NeatEat Perú Pro:**
   * Login sin fricción (Google / Email OTP) + sincronización en tiempo real del hogar.
   * Suscripción transparente con **Yape, Plin y Tarjeta (Culqi / MercadoPago)**:
     * *Gratis:* Planificador básico, diario TPCA, lista de compras manual.
     * *Pro Individual:* **S/ 14.90/mes** o **S/ 99.90/año** (7 días gratis sin cobro oculto).
     * *Plan Hogar (hasta 4 personas):* **S/ 149.90/año**.

---

## Etapa 3: Coaching Adaptativo, Salud Clínica y Ecosistema B2B (Meses 4–6)

**Objetivo:** Igualar y superar a Fitia/Neato en retención a largo plazo mediante personalización clínica y cultural.

1. **Coach Nutricional Adaptativo ("Sazón Coach"):**
   * Revisión semanal automática: ajusta ±100–150 kcal según evolución real de peso semanal y adherencia al presupuesto.
   * Sugerencias inteligentes de reemplazo cuando sube el precio estacional de un insumo (ej. reemplazo de limón/palta/pollo por alternativas de similar perfil nutricional).
2. **Perfiles Clínicos Peruanos:**
   * **Anti-anemia (Alto Hierro + Vitamina C):** Prioriza sangrecita, bazo, hígado, lentejas y anchoveta combinados con cítricos.
   * **Gastritis / ERGE:** Excluye ajíes picantes, frituras, café y condimentos irritantes.
   * **Control Glucémico / Diabetes:** Limita carga glucémica (reemplazo parcial de arroz blanco por quinua, menestras y ensaladas).
   * **Hipertensión:** Control estricto de sodio (< 2,000 mg/día).
3. **Módulo B2B para Nutricionistas (CNP) y Empresas:**
   * Panel web para que nutricionistas peruanos generen planes semanales con presupuesto en Soles y lista de mercado para sus pacientes en 1 clic.
