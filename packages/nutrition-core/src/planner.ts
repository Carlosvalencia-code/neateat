import { getChannelPriceFactor, getHouseholdServingsFactor } from './calculator.ts';
import { INGREDIENT_BY_ID, PERUVIAN_RECIPES, RECIPE_BY_ID } from './catalog.ts';
import type {
  Allergen,
  Appliance,
  DayPlan,
  DietStyle,
  HouseholdConfig,
  MealSlotType,
  PlannedMeal,
  Recipe,
  ShoppingChannel,
  WeeklyPlan,
} from './types.ts';

const DAY_LABELS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

const SLOT_KCAL_SHARE: Record<MealSlotType, number> = {
  desayuno: 0.24,
  almuerzo: 0.38,
  cena: 0.25,
  snack: 0.13,
};

/**
 * Estima el costo de 1 porción de receta según el canal peruano elegido (Mercado vs Supermercado).
 */
export function estimateRecipeCostPerServing(
  recipe: Recipe,
  channel: ShoppingChannel = 'mercado'
): number {
  const mode = getChannelPriceFactor(channel);
  let total = 0;

  for (const ing of recipe.ingredients) {
    const item = INGREDIENT_BY_ID.get(ing.ingredientId);
    if (!item) continue;
    const unitPrice = mode === 'mercado' ? item.priceMercadoPen : item.priceSuperPen;
    total += (ing.grams / item.commercialUnitGrams) * unitPrice;
  }

  return Number(total.toFixed(2));
}

/**
 * Validación estricta a nivel de cada ingrediente (resuelve el bug reportado en NeatEat
 * donde filtros como "vegano" o alergias fallaban por depender solo de etiquetas manuales).
 */
export function isRecipeCompatible(
  recipe: Recipe,
  dietStyle: DietStyle,
  allergies: Allergen[],
  excludedIngredients: string[],
  availableAppliances: Appliance[],
  slotType?: MealSlotType
): boolean {
  if (slotType && !recipe.slotTypes.includes(slotType)) {
    return false;
  }

  // 1. Electrodomésticos requeridos deben estar disponibles en el hogar
  const applianceSet = new Set(availableAppliances);
  for (const req of recipe.appliancesRequired) {
    if (!applianceSet.has(req)) {
      return false;
    }
  }

  // 2. Revisar cada ingrediente contra alergias, exclusiones y dieta estricta
  const allergySet = new Set(allergies);
  const excludedNormalized = excludedIngredients
    .map((s) => s.trim().toLowerCase())
    .filter((s) => s.length > 0);

  for (const ing of recipe.ingredients) {
    const item = INGREDIENT_BY_ID.get(ing.ingredientId);
    if (!item) continue;

    for (const allergen of item.allergens) {
      if (allergySet.has(allergen)) {
        return false;
      }
    }

    if (excludedNormalized.length > 0) {
      const haystack = `${item.name} ${item.aliases.join(' ')}`.toLowerCase();
      if (excludedNormalized.some((term) => haystack.includes(term))) {
        return false;
      }
    }

    if (dietStyle === 'vegana') {
      if (
        item.originTags.includes('carne_ave') ||
        item.originTags.includes('pescado_marisco') ||
        item.originTags.includes('lacteo') ||
        item.originTags.includes('huevo')
      ) {
        return false;
      }
    } else if (dietStyle === 'vegetariana') {
      if (
        item.originTags.includes('carne_ave') ||
        item.originTags.includes('pescado_marisco')
      ) {
        return false;
      }
    } else if (dietStyle === 'sin_gluten') {
      if (item.originTags.includes('gluten') || item.allergens.includes('gluten')) {
        return false;
      }
    }
  }

  // 3. Reglas de perfil nutricional de dieta (con fallback elegante para baja_carbo/alta_proteina)
  if (dietStyle === 'baja_carbo' && !recipe.dietTags.includes('baja_carbo') && recipe.carbsG > 38) {
    return false;
  }

  return true;
}

export function getCompatibleRecipesForSlot(
  config: HouseholdConfig,
  slotType: MealSlotType,
  extraRecipes: Recipe[] = []
): Recipe[] {
  const allRecipes = [...PERUVIAN_RECIPES, ...extraRecipes];
  const strictMatches = allRecipes.filter((r) =>
    isRecipeCompatible(
      r,
      config.dietStyle,
      config.allergies,
      config.excludedIngredients,
      config.appliances,
      slotType
    )
  );

  if (strictMatches.length > 0) {
    return strictMatches;
  }

  // Fallback suave: mantener siempre alergias, dieta animal y exclusiones, relajando solo electrodomésticos/carbo estricto
  return allRecipes.filter((r) =>
    isRecipeCompatible(
      r,
      config.dietStyle === 'baja_carbo' ? 'balanceada' : config.dietStyle,
      config.allergies,
      config.excludedIngredients,
      ['cocina_gas', 'arrocera', 'licuadora', 'sarten', 'horno', 'air_fryer', 'microondas'],
      slotType
    )
  );
}

function scoreCandidate(
  recipe: Recipe,
  slotTargetKcal: number,
  targetSlotBudgetPen: number,
  config: HouseholdConfig,
  recentIds: Set<string>
): number {
  const costPerPerson = estimateRecipeCostPerServing(recipe, config.channel);
  const householdFactor = getHouseholdServingsFactor(config.adults, config.children);
  const slotCost = costPerPerson * householdFactor;

  const kcalDiffRatio = Math.abs(recipe.kcal - slotTargetKcal) / Math.max(150, slotTargetKcal);
  const budgetRatio = slotCost / Math.max(1, targetSlotBudgetPen);

  let score = 100 - kcalDiffRatio * 45;

  // Penalizar exceso sobre el presupuesto por comida
  if (budgetRatio > 1.0) {
    score -= (budgetRatio - 1.0) * 55;
  } else {
    score += (1.0 - budgetRatio) * 12;
  }

  if (config.dietStyle === 'alta_proteina') {
    score += recipe.proteinG * 0.65;
  } else if (config.dietStyle === 'economica_criolla') {
    score += Math.max(0, 12 - costPerPerson) * 2.5;
  }

  // Variedad semanal (sin repetir días consecutivos)
  if (recentIds.has(recipe.id)) {
    score -= 38;
  }

  return score;
}

function computeServingsMultiplier(recipeKcal: number, slotTargetKcal: number): number {
  if (recipeKcal <= 0) return 1;
  const raw = slotTargetKcal / recipeKcal;
  // Acotar multiplicador a porciones realistas en hogar peruano (0.75x a 1.35x)
  const clamped = Math.max(0.75, Math.min(1.35, raw));
  return Number((Math.round(clamped * 4) / 4).toFixed(2));
}

function buildPlannedMeal(
  dayIndex: number,
  slotType: MealSlotType,
  recipe: Recipe,
  multiplier: number,
  householdServings: number,
  channel: ShoppingChannel,
  isPrepLeftover: boolean
): PlannedMeal {
  const costPerServing = estimateRecipeCostPerServing(recipe, channel);
  const totalCost = Number((costPerServing * multiplier * householdServings).toFixed(2));

  return {
    id: `meal_${dayIndex}_${slotType}`,
    dayIndex,
    dayLabel: DAY_LABELS[dayIndex],
    slotType,
    recipeId: recipe.id,
    recipeName: recipe.name,
    imageEmoji: recipe.imageEmoji,
    accentColor: recipe.accentColor,
    servingsMultiplier: multiplier,
    householdServings,
    isPrepLeftover,
    eaten: false,
    kcalPerPerson: Math.round(recipe.kcal * multiplier),
    proteinG: Number((recipe.proteinG * multiplier).toFixed(1)),
    carbsG: Number((recipe.carbsG * multiplier).toFixed(1)),
    fatG: Number((recipe.fatG * multiplier).toFixed(1)),
    estimatedCostPen: totalCost,
  };
}

/**
 * Genera el plan semanal completo (7 días × 4 tiempos de comida) ajustado a presupuesto en Soles,
 * meta calórica diaria (±8% objetivo) y modo Meal Prep opcional.
 */
export function generateWeeklyMealPlan(
  config: HouseholdConfig,
  extraRecipes: Recipe[] = []
): WeeklyPlan {
  const householdServings = getHouseholdServingsFactor(config.adults, config.children);
  const targetDailyKcal = config.targets.targetKcal;
  const dailyBudgetPen = config.weeklyBudgetPen / 7;

  const slots: MealSlotType[] = ['desayuno', 'almuerzo', 'cena', 'snack'];
  const candidatesBySlot = new Map<MealSlotType, Recipe[]>();
  for (const slot of slots) {
    candidatesBySlot.set(slot, getCompatibleRecipesForSlot(config, slot, extraRecipes));
  }

  const days: DayPlan[] = [];
  const lastUsedBySlot = new Map<MealSlotType, string[]>();
  for (const s of slots) lastUsedBySlot.set(s, []);

  // Para Meal Prep en almuerzo/cena: cocinar cada 2 días (Lunes->Martes, Miércoles->Jueves, Viernes->Sábado)
  const prevDayMealBySlot = new Map<MealSlotType, { recipe: Recipe; multiplier: number }>();

  for (let dayIndex = 0; dayIndex < 7; dayIndex++) {
    const meals: PlannedMeal[] = [];
    let runningDayKcal = 0;

    for (let idx = 0; idx < slots.length; idx++) {
      const slot = slots[idx];
      const baseSlotKcal = targetDailyKcal * SLOT_KCAL_SHARE[slot];
      // Compensar pequeñas desviaciones acumuladas en el último slot fuerte del día
      const remainingShare = slots
        .slice(idx)
        .reduce((acc, s) => acc + SLOT_KCAL_SHARE[s], 0);
      const remainingTarget = Math.max(150, targetDailyKcal - runningDayKcal);
      const adaptiveSlotKcal =
        idx === 0
          ? baseSlotKcal
          : (remainingTarget * SLOT_KCAL_SHARE[slot]) / remainingShare;

      // En Meal Prep, días impares (Mar, Jue, Sáb) reutilizan almuerzo/cena del día anterior
      if (
        config.mealPrepMode &&
        (slot === 'almuerzo' || slot === 'cena') &&
        dayIndex % 2 === 1 &&
        dayIndex < 6 &&
        prevDayMealBySlot.has(slot)
      ) {
        const prev = prevDayMealBySlot.get(slot)!;
        const meal = buildPlannedMeal(
          dayIndex,
          slot,
          prev.recipe,
          prev.multiplier,
          householdServings,
          config.channel,
          true
        );
        meals.push(meal);
        runningDayKcal += meal.kcalPerPerson;
        continue;
      }

      const pool = candidatesBySlot.get(slot) || [];
      const recentList = lastUsedBySlot.get(slot) || [];
      const recentSet = new Set(recentList.slice(-2));
      const targetSlotBudgetPen = dailyBudgetPen * SLOT_KCAL_SHARE[slot];

      const ranked = [...pool].sort((a, b) => {
        const sb = scoreCandidate(b, adaptiveSlotKcal, targetSlotBudgetPen, config, recentSet);
        const sa = scoreCandidate(a, adaptiveSlotKcal, targetSlotBudgetPen, config, recentSet);
        return sb - sa;
      });

      const chosen = ranked[(dayIndex + idx) % Math.min(2, Math.max(1, ranked.length))] ?? ranked[0];
      if (!chosen) continue;

      const multiplier = computeServingsMultiplier(chosen.kcal, adaptiveSlotKcal);
      const meal = buildPlannedMeal(
        dayIndex,
        slot,
        chosen,
        multiplier,
        householdServings,
        config.channel,
        false
      );

      meals.push(meal);
      runningDayKcal += meal.kcalPerPerson;
      recentList.push(chosen.id);
      prevDayMealBySlot.set(slot, { recipe: chosen, multiplier });
    }

    const totalKcalPerPerson = meals.reduce((s, m) => s + m.kcalPerPerson, 0);
    const totalProteinG = Number(meals.reduce((s, m) => s + m.proteinG, 0).toFixed(1));
    const totalCarbsG = Number(meals.reduce((s, m) => s + m.carbsG, 0).toFixed(1));
    const totalFatG = Number(meals.reduce((s, m) => s + m.fatG, 0).toFixed(1));
    const totalCostPen = Number(meals.reduce((s, m) => s + m.estimatedCostPen, 0).toFixed(2));
    const kcalDeviationPct = Number(
      (((totalKcalPerPerson - targetDailyKcal) / targetDailyKcal) * 100).toFixed(1)
    );

    days.push({
      dayIndex,
      dayLabel: DAY_LABELS[dayIndex],
      meals,
      totalKcalPerPerson,
      totalProteinG,
      totalCarbsG,
      totalFatG,
      totalCostPen,
      kcalDeviationPct,
    });
  }

  return recalculateWeeklyTotals(days, config);
}

export function recalculateWeeklyTotals(
  days: DayPlan[],
  config: HouseholdConfig,
  extraRecipes: Recipe[] = []
): WeeklyPlan {
  const recipeMap = new Map(RECIPE_BY_ID);
  for (const r of extraRecipes) recipeMap.set(r.id, r);

  let totalEstimatedCostPen = 0;
  let totalMercadoCostPen = 0;
  let totalSuperCostPen = 0;

  const updatedDays = days.map((day) => {
    const totalKcalPerPerson = day.meals.reduce((s, m) => s + m.kcalPerPerson, 0);
    const totalProteinG = Number(day.meals.reduce((s, m) => s + m.proteinG, 0).toFixed(1));
    const totalCarbsG = Number(day.meals.reduce((s, m) => s + m.carbsG, 0).toFixed(1));
    const totalFatG = Number(day.meals.reduce((s, m) => s + m.fatG, 0).toFixed(1));
    const totalCostPen = Number(day.meals.reduce((s, m) => s + m.estimatedCostPen, 0).toFixed(2));

    for (const m of day.meals) {
      const rec = recipeMap.get(m.recipeId);
      if (rec) {
        const mCost =
          estimateRecipeCostPerServing(rec, 'mercado') * m.servingsMultiplier * m.householdServings;
        const sCost =
          estimateRecipeCostPerServing(rec, 'plaza_vea') * m.servingsMultiplier * m.householdServings;
        totalMercadoCostPen += mCost;
        totalSuperCostPen += sCost;
      }
    }

    totalEstimatedCostPen += totalCostPen;
    const kcalDeviationPct = Number(
      (((totalKcalPerPerson - config.targets.targetKcal) / Math.max(1, config.targets.targetKcal)) * 100).toFixed(1)
    );

    return {
      ...day,
      totalKcalPerPerson,
      totalProteinG,
      totalCarbsG,
      totalFatG,
      totalCostPen,
      kcalDeviationPct,
    };
  });

  const avgDailyKcal = Math.round(
    updatedDays.reduce((s, d) => s + d.totalKcalPerPerson, 0) / Math.max(1, updatedDays.length)
  );

  return {
    weekId: `week_${config.householdCode}`,
    generatedAtIso: new Date().toISOString(),
    channel: config.channel,
    weeklyBudgetPen: config.weeklyBudgetPen,
    totalEstimatedCostPen: Number(totalEstimatedCostPen.toFixed(2)),
    totalMercadoCostPen: Number(totalMercadoCostPen.toFixed(2)),
    totalSuperCostPen: Number(totalSuperCostPen.toFixed(2)),
    withinBudget: totalEstimatedCostPen <= config.weeklyBudgetPen * 1.03,
    avgDailyKcal,
    days: updatedDays,
  };
}

/**
 * Permite intercambiar (Swap) un plato específico del plan semanal por otra receta elegida.
 */
export function swapMealInPlan(
  plan: WeeklyPlan,
  dayIndex: number,
  slotType: MealSlotType,
  newRecipe: Recipe,
  config: HouseholdConfig,
  extraRecipes: Recipe[] = []
): WeeklyPlan {
  const householdServings = getHouseholdServingsFactor(config.adults, config.children);
  const slotTargetKcal = config.targets.targetKcal * SLOT_KCAL_SHARE[slotType];
  const multiplier = computeServingsMultiplier(newRecipe.kcal, slotTargetKcal);

  const newDays = plan.days.map((day) => {
    if (day.dayIndex !== dayIndex) return day;
    const newMeals = day.meals.map((meal) => {
      if (meal.slotType !== slotType) return meal;
      return buildPlannedMeal(
        dayIndex,
        slotType,
        newRecipe,
        multiplier,
        householdServings,
        config.channel,
        false
      );
    });
    return { ...day, meals: newMeals };
  });

  return recalculateWeeklyTotals(newDays, config, extraRecipes);
}
