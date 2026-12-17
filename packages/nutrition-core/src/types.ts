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
  | 'sin_gluten';

export type ShoppingChannel = 'mercado' | 'plaza_vea' | 'metro' | 'tottus' | 'mass';

export type Appliance =
  | 'cocina_gas'
  | 'arrocera'
  | 'licuadora'
  | 'sarten'
  | 'horno'
  | 'air_fryer'
  | 'microondas';

export type Allergen = 'lacteos' | 'huevo' | 'gluten' | 'mani' | 'mariscos' | 'pescado' | 'soya';

export type MealSlotType = 'desayuno' | 'almuerzo' | 'cena' | 'snack';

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
  | 'pescado_marisco'
  | 'lacteo'
  | 'huevo'
  | 'gluten'
  | 'soya';

export interface IngredientItem {
  id: string;
  name: string;
  aisle: AisleCategory;
  /** Etiqueta comercial peruana por unidad comprable (ej. "kg", "atado", "bandeja 15u") */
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
  /** Palabras clave para coincidencia rápida desde refri/texto */
  aliases: string[];
}

export interface RecipeIngredient {
  ingredientId: string;
  /** Gramos netos comestibles para 1 porción */
  grams: number;
  /** Medida casera peruana comprensible (ej. "1/2 taza", "1 filete mediano") */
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
  /** Valores por 1 porción estándar (fuente referencial TPCA INS/CENAN) */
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
}

export interface UserProfileInput {
  name: string;
  sex: Sex;
  age: number;
  weightKg: number;
  heightCm: number;
  activityLevel: ActivityLevel;
  goal: NutritionGoal;
  /** Si el usuario ingresa meta manual, se respeta sobre TDEE calculado */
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
  onboarded?: boolean;
  primaryMotivation?: 'ahorrar' | 'bajar_peso' | 'ganar_musculo' | 'organizar_familia';
  profile: UserProfileInput;
  targets: MacroTargets;
  weeklyBudgetPen: number;
  channel: ShoppingChannel;
  adults: number;
  children: number;
  dietStyle: DietStyle;
  allergies: Allergen[];
  excludedIngredients: string[];
  appliances: Appliance[];
  mealPrepMode: boolean;
}

export interface PlannedMeal {
  id: string;
  dayIndex: number; // 0 = Lunes .. 6 = Domingo
  dayLabel: string;
  slotType: MealSlotType;
  recipeId: string;
  recipeName: string;
  imageEmoji: string;
  accentColor: string;
  servingsMultiplier: number; // ej. 1.0 o 1.25 para ajustar calorías
  householdServings: number; // ej. adultos + 0.6 * niños
  isPrepLeftover: boolean;
  eaten: boolean;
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
  /** Cantidad normalizada a unidades reales de compra en Perú (ej. "1.5 kg", "2 atados") */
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
