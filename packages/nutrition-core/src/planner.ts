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

const BASE_SLOT_WEIGHTS: Record<MealSlotType, number> = {
  desayuno: 0.24,
  media_manana: 0.11,
  almuerzo: 0.36,
  snack: 0.12,
  cena: 0.25,
};

function normalizeText(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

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

export function isRecipeCompatible(
  recipe: Recipe,
  dietStyle: DietStyle,
  allergies: Allergen[],
  dislikedOrForbidden: string[],
  availableAppliances: Appliance[],
  slotType?: MealSlotType
): boolean {
  if (slotType && !recipe.slotTypes.includes(slotType)) {
    return false;
  }

  const applianceSet = new Set(availableAppliances);
  for (const req of recipe.appliancesRequired) {
    if (!applianceSet.has(req)) {
      return false;
    }
  }

  const allergySet = new Set(allergies);
  const excludedTerms = dislikedOrForbidden.map(normalizeText).filter((s) => s.length > 0);
  const recipeTitleNorm = normalizeText(recipe.name);

  if (excludedTerms.some((term) => recipeTitleNorm.includes(term))) {
    return false;
  }

  for (const ing of recipe.ingredients) {
    const item = INGREDIENT_BY_ID.get(ing.ingredientId);
    if (!item) continue;

    for (const allergen of item.allergens) {
      if (allergySet.has(allergen)) {
        return false;
      }
    }

    if (excludedTerms.length > 0) {
      const haystack = normalizeText(`${item.id} ${item.name} ${item.aliases.join(' ')}`);
      if (excludedTerms.some((term) => item.id === term || haystack.includes(term))) {
        return false;
      }
    }

    if (dietStyle === 'vegana') {
      if (
        item.originTags.includes('carne_ave') ||
        item.originTags.includes('carne_roja') ||
        item.originTags.includes('cerdo') ||
        item.originTags.includes('pescado_marisco') ||
        item.originTags.includes('lacteo') ||
        item.originTags.includes('huevo')
      ) {
        return false;
      }
    } else if (dietStyle === 'vegetariana') {
      if (
        item.originTags.includes('carne_ave') ||
        item.originTags.includes('carne_roja') ||
        item.originTags.includes('cerdo') ||
        item.originTags.includes('pescado_marisco')
      ) {
        return false;
      }
    } else if (dietStyle === 'sin_gluten') {
      if (item.originTags.includes('gluten') || item.allergens.includes('gluten')) {
        return false;
      }
    } else if (dietStyle === 'suave_gastritis') {
      if (item.originTags.includes('picante') || item.originTags.includes('citrico')) {
        return false;
      }
    }
  }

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
  const excludedAll = [...config.dislikedIngredients, ...config.forbiddenFoodsCustom];

  const strictMatches = allRecipes.filter((r) =>
    isRecipeCompatible(
      r,
      config.dietStyle,
      config.allergies,
      excludedAll,
      config.appliances,
      slotType
    )
  );

  if (strictMatches.length > 0) {
    return strictMatches;
  }

  // Fallback manteniendo SIEMPRE alergias, alimentos no deseados y dieta ética/médica; relaja solo equipo/baja_carbo
  return allRecipes.filter((r) =>
    isRecipeCompatible(
      r,
      config.dietStyle === 'baja_carbo' ? 'balanceada' : config.dietStyle,
      config.allergies,
      excludedAll,
      [
        'cocina_gas',
        'sarten',
        'olla_presion',
        'arrocera',
        'licuadora',
        'procesador',
        'air_fryer',
        'horno',
        'microondas',
        'sandwichera',
        'vaporera',
        'hervidor',
        'batidora',
        'parrilla',
      ],
      slotType
    )
  );
}

function scoreCandidate(
  recipe: Recipe,
  slotTargetKcal: number,
  targetSlotBudgetPen: number,
  config: HouseholdConfig,
  recentIds: Set<string>,
  pantrySet: Set<string>
): number {
  const costPerPerson = estimateRecipeCostPerServing(recipe, config.channel);
  const householdFactor = getHouseholdServingsFactor(config.adults, config.children);
  const slotCost = costPerPerson * householdFactor;

  const kcalDiffRatio = Math.abs(recipe.kcal - slotTargetKcal) / Math.max(150, slotTargetKcal);
  const budgetRatio = slotCost / Math.max(1, targetSlotBudgetPen);

  let score = 100 - kcalDiffRatio * 45;

  if (budgetRatio > 1.0) {
    score -= (budgetRatio - 1.0) * 55;
  } else {
    score += (1.0 - budgetRatio) * 12;
  }

  if (config.dietStyle === 'alta_proteina') {
    score += recipe.proteinG * 0.65;
  } else if (config.dietStyle === 'economica_criolla') {
    score += Math.max(0, 12 - costPerPerson) * 2.5;
  } else if (config.dietStyle === 'antianemia') {
    score += recipe.ironMg * 4.5;
  }

  // Impulso cuando el usuario ya tiene varios ingredientes en su casa
  if (pantrySet.size > 0 && recipe.ingredients.length > 0) {
    const matched = recipe.ingredients.filter((i) => pantrySet.has(i.ingredientId)).length;
    const ratio = matched / recipe.ingredients.length;
    score += ratio * 28;
  }

  if (recentIds.has(recipe.id)) {
    score -= 38;
  }

  return score;
}

function computeServingsMultiplier(recipeKcal: number, slotTargetKcal: number): number {
  if (recipeKcal <= 0) return 1;
  const raw = slotTargetKcal / recipeKcal;
  const clamped = Math.max(0.75, Math.min(1.4, raw));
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

function computeSlotShares(activeSlots: MealSlotType[]): Record<MealSlotType, number> {
  const sum = activeSlots.reduce((acc, s) => acc + (BASE_SLOT_WEIGHTS[s] ?? 0.2), 0) || 1;
  const shares = { ...BASE_SLOT_WEIGHTS };
  for (const s of activeSlots) {
    shares[s] = (BASE_SLOT_WEIGHTS[s] ?? 0.2) / sum;
  }
  return shares;
}

export function generateWeeklyMealPlan(
  config: HouseholdConfig,
  extraRecipes: Recipe[] = [],
  pantryIds: string[] = []
): WeeklyPlan {
  const householdServings = getHouseholdServingsFactor(config.adults, config.children);
  const targetDailyKcal = config.targets.targetKcal;
  const dailyBudgetPen = config.weeklyBudgetPen / 7;
  const pantrySet = new Set(pantryIds);

  const orderedDefaultSlots: MealSlotType[] = ['desayuno', 'media_manana', 'almuerzo', 'snack', 'cena'];
  const activeSet = new Set(
    config.activeMealSlots && config.activeMealSlots.length > 0
      ? config.activeMealSlots
      : ['desayuno', 'almuerzo', 'cena', 'snack']
  );
  const slots = orderedDefaultSlots.filter((s) => activeSet.has(s));
  const slotShares = computeSlotShares(slots);

  const candidatesBySlot = new Map<MealSlotType, Recipe[]>();
  for (const slot of slots) {
    candidatesBySlot.set(slot, getCompatibleRecipesForSlot(config, slot, extraRecipes));
  }

  const days: DayPlan[] = [];
  const lastUsedBySlot = new Map<MealSlotType, string[]>();
  for (const s of slots) lastUsedBySlot.set(s, []);

  const prevDayMealBySlot = new Map<MealSlotType, { recipe: Recipe; multiplier: number }>();

  for (let dayIndex = 0; dayIndex < 7; dayIndex++) {
    const meals: PlannedMeal[] = [];
    let runningDayKcal = 0;

    for (let idx = 0; idx < slots.length; idx++) {
      const slot = slots[idx];
      const baseSlotKcal = targetDailyKcal * slotShares[slot];
      const remainingShare = slots.slice(idx).reduce((acc, s) => acc + slotShares[s], 0);
      const remainingTarget = Math.max(150, targetDailyKcal - runningDayKcal);
      const adaptiveSlotKcal =
        idx === 0 ? baseSlotKcal : (remainingTarget * slotShares[slot]) / remainingShare;

      if (
        config.mealPrepMode &&
        (slot === 'almuerzo' || slot === 'cena') &&
        dayIndex % 2 === 1 &&
        dayIndex < 6 &&
        prevDayMealBySlot.has(slot)
      ) {
        const prev = prevDayMealBySlot.get(slot)!;
        const prepMultiplier = computeServingsMultiplier(prev.recipe.kcal, adaptiveSlotKcal);
        const meal = buildPlannedMeal(
          dayIndex,
          slot,
          prev.recipe,
          prepMultiplier,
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
      const recentSet = new Set(recentList.slice(-3));
      const targetSlotBudgetPen = dailyBudgetPen * slotShares[slot];

      const ranked = [...pool].sort((a, b) => {
        const sb = scoreCandidate(b, adaptiveSlotKcal, targetSlotBudgetPen, config, recentSet, pantrySet);
        const sa = scoreCandidate(a, adaptiveSlotKcal, targetSlotBudgetPen, config, recentSet, pantrySet);
        return sb - sa;
      });

      const windowSize = Math.min(4, Math.max(1, ranked.length));
      const chosen = ranked[(dayIndex + idx) % windowSize] ?? ranked[0];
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

  return recalculateWeeklyTotals(days, config, extraRecipes);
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
        totalMercadoCostPen +=
          estimateRecipeCostPerServing(rec, 'mercado') * m.servingsMultiplier * m.householdServings;
        totalSuperCostPen +=
          estimateRecipeCostPerServing(rec, 'plaza_vea') * m.servingsMultiplier * m.householdServings;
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

export function swapMealInPlan(
  plan: WeeklyPlan,
  dayIndex: number,
  slotType: MealSlotType,
  newRecipe: Recipe,
  config: HouseholdConfig,
  extraRecipes: Recipe[] = []
): WeeklyPlan {
  const householdServings = getHouseholdServingsFactor(config.adults, config.children);
  const slotShares = computeSlotShares(
    config.activeMealSlots?.length ? config.activeMealSlots : ['desayuno', 'almuerzo', 'cena', 'snack']
  );
  const slotTargetKcal = config.targets.targetKcal * (slotShares[slotType] ?? 0.25);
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
