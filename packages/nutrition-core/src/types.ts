export type Sex = 'M' | 'F';

export type ActivityLevel = 'sedentario' | 'ligero' | 'moderado' | 'intenso' | 'atleta';

export type NutritionGoal = 'bajar_peso' | 'mantener' | 'ganar_musculo';

export type DietStyle =
  | 'balanceada'
  | 'alta_proteina'
  | 'economica_criolla'
  | 'vegetariana'
  | 'vegana'
  | 'baja_carbo'
  | 'sin_gluten'
  | 'antianemia'
  | 'suave_gastritis';

export type ShoppingChannel = 'mercado' | 'plaza_vea' | 'metro' | 'tottus' | 'mass';

export type Appliance =
  | 'cocina_gas'
  | 'sarten'
  | 'olla_presion'
  | 'arrocera'
  | 'licuadora'
  | 'procesador'
  | 'air_fryer'
  | 'horno'
  | 'microondas'
  | 'sandwichera'
  | 'vaporera'
  | 'hervidor'
  | 'batidora'
  | 'parrilla';

export type Allergen =
  | 'lacteos'
  | 'huevo'
  | 'gluten'
  | 'pescado'
  | 'mariscos'
  | 'mani'
  | 'frutos_secos'
  | 'soya'
  | 'picante'
  | 'citricos'
  | 'carnes_rojas'
  | 'cerdo'
  | 'menestras'
  | 'azucar_anadida'
  | 'alto_sodio'
  | 'cafeina';

export type MealSlotType = 'desayuno' | 'media_manana' | 'almuerzo' | 'snack' | 'cena';

export type AisleCategory =
  | 'Verduras y Tubérculos'
  | 'Frutas'
  | 'Carnes, Aves y Pescados'
  | 'Huevos y Lácteos'
  | 'Abarrotes y Menestras'
  | 'Panadería y Especias';

export type IngredientOriginTag =
  | 'vegetal'
  | 'carne_ave'
  | 'carne_roja'
  | 'cerdo'
  | 'pescado_marisco'
  | 'lacteo'
  | 'huevo'
  | 'gluten'
  | 'soya'
  | 'menestra'
  | 'picante'
  | 'citrico';

export interface IngredientItem {
  id: string;
  name: string;
  aisle: AisleCategory;
  /** Etiqueta comercial peruana por unidad comprable (ej. "kg", "atado", "bandeja 250g") */
  commercialUnitLabel: string;
  /** Gramos equivalentes a 1 unidad comercial */
  commercialUnitGrams: number;
  /** Fracción mínima comprable en Perú (ej. 0.25 kg = 1/4 kg en mercado, 1 para paquete) */
  minStepFraction: number;
  /** Precio por 1 unidad comercial en Mercado de Barrio (PEN) */
  priceMercadoPen: number;
  /** Precio por 1 unidad comercial en Supermercado (PEN) */
  priceSuperPen: number;
  allergens: Allergen[];
  originTags: IngredientOriginTag[];
  /** Palabras clave para coincidencia desde despensa, texto libre o exclusiones */
  aliases: string[];
}

export interface RecipeIngredient {
  ingredientId: string;
  grams: number;
  householdMeasure: string;
}

export type ProcessingLevel = 'natural' | 'minimamente_procesado' | 'procesado';

export interface Recipe {
  id: string;
  name: string;
  slotTypes: MealSlotType[];
  cuisineTag: string;
  description: string;
  prepMin: number;
  cookMin: number;
  appliancesRequired: Appliance[];
  dietTags: DietStyle[];
  processingLevel: ProcessingLevel;
  octogonos: string[];
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  ironMg: number;
  steps: string[];
  ingredients: RecipeIngredient[];
  imageEmoji: string;
  accentColor: string;
  sourceUrl?: string;
  videoUrl?: string;
  blogUrl?: string;
}

export interface UserProfileInput {
  name: string;
  sex: Sex;
  age: number;
  weightKg: number;
  heightCm: number;
  activityLevel: ActivityLevel;
  goal: NutritionGoal;
  customKcalTarget?: number;
}

export interface MacroTargets {
  bmr: number;
  tdee: number;
  targetKcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
}

export interface HouseholdConfig {
  householdCode: string;
  onboardingCompleted: boolean;
  profile: UserProfileInput;
  targets: MacroTargets;
  weeklyBudgetPen: number;
  channel: ShoppingChannel;
  adults: number;
  children: number;
  dietStyle: DietStyle;
  /** Tiempos de comida que el usuario eligió planificar (desayuno, media_manana, almuerzo, snack, cena) */
  activeMealSlots: MealSlotType[];
  /** Alergias, intolerancias o restricciones médicas que NO debe comer */
  allergies: Allergen[];
  /** Alimentos que no le gustan o prefiere evitar (nombres, IDs o palabras clave) */
  dislikedIngredients: string[];
  /** Restricciones personalizadas adicionales escritas por el usuario */
  forbiddenFoodsCustom: string[];
  appliances: Appliance[];
  mealPrepMode: boolean;
}

export interface PlannedMeal {
  id: string;
  dayIndex: number;
  dayLabel: string;
  slotType: MealSlotType;
  recipeId: string;
  recipeName: string;
  imageEmoji: string;
  accentColor: string;
  servingsMultiplier: number;
  householdServings: number;
  isPrepLeftover: boolean;
  eaten: boolean;
  /** Identificador estable del registro en daily_food_logs asociado a esta comida planificada */
  eatenLogId?: string;
  kcalPerPerson: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  estimatedCostPen: number;
}

export interface DayPlan {
  dayIndex: number;
  dayLabel: string;
  meals: PlannedMeal[];
  totalKcalPerPerson: number;
  totalProteinG: number;
  totalCarbsG: number;
  totalFatG: number;
  totalCostPen: number;
  kcalDeviationPct: number;
}

export interface WeeklyPlan {
  weekId: string;
  generatedAtIso: string;
  channel: ShoppingChannel;
  weeklyBudgetPen: number;
  totalEstimatedCostPen: number;
  totalMercadoCostPen: number;
  totalSuperCostPen: number;
  withinBudget: boolean;
  avgDailyKcal: number;
  days: DayPlan[];
}

export interface GroceryLineItem {
  ingredientId: string;
  name: string;
  aisle: AisleCategory;
  totalGramsNeeded: number;
  pantryGramsCovered: number;
  gramsToBuy: number;
  displayQuantity: string;
  unitsToBuy: number;
  estimatedCostPen: number;
  mercadoCostPen: number;
  superCostPen: number;
  checked: boolean;
}

export interface GrocerySummary {
  channel: ShoppingChannel;
  weeklyBudgetPen: number;
  totalEstimatedPen: number;
  totalMercadoPen: number;
  totalSuperPen: number;
  savingsVsSuperPen: number;
  pantrySavingsPen: number;
  /** Costo teórico proporcional del plan antes de redondeo a unidades comerciales */
  plannedCostPen?: number;
  /** Diferencia (compra redondeada - costo planificado) para conciliación transparente */
  roundingDeltaPen?: number;
  items: GroceryLineItem[];
  whatsappText: string;
}

export interface PantryMatch {
  recipe: Recipe;
  matchedCount: number;
  totalIngredients: number;
  coveragePct: number;
  missingIngredients: string[];
  estimatedMissingCostPen: number;
}

export interface TypicalPeruvianDish {
  id: string;
  name: string;
  category: 'Plato Típico / Menú' | 'Desayuno Criollo' | 'Snack / Bebida';
  kcalPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  defaultPortionGrams: number;
  portionLabel: string;
  source: string;
}

export interface DailyFoodLogEntry {
  id: string;
  dateIso: string;
  slotType: MealSlotType;
  foodName: string;
  grams: number;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  source: 'plan' | 'tpca_plato' | 'manual';
}
