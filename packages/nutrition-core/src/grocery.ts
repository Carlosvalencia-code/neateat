import { BRAND_CONFIG } from './brand.ts';
import { getChannelPriceFactor } from './calculator.ts';
import { INGREDIENT_BY_ID, RECIPE_BY_ID } from './catalog.ts';
import type {
  GroceryLineItem,
  GrocerySummary,
  IngredientItem,
  Recipe,
  ShoppingChannel,
  WeeklyPlan,
} from './types.ts';

export function normalizePurchaseQuantity(
  gramsToBuy: number,
  ingredient: IngredientItem
): { unitsToBuy: number; displayQuantity: string } {
  if (gramsToBuy <= 0) {
    return { unitsToBuy: 0, displayQuantity: 'En casa (0)' };
  }

  const rawUnits = gramsToBuy / ingredient.commercialUnitGrams;
  const step = ingredient.minStepFraction || 1;
  const unitsToBuy = Math.max(step, Math.ceil(rawUnits / step) * step);
  const roundedUnits = Number(unitsToBuy.toFixed(2));

  if (ingredient.commercialUnitLabel === 'kg') {
    if (roundedUnits === 0.25) return { unitsToBuy: 0.25, displayQuantity: '1/4 kg' };
    if (roundedUnits === 0.5) return { unitsToBuy: 0.5, displayQuantity: '1/2 kg' };
    if (roundedUnits === 0.75) return { unitsToBuy: 0.75, displayQuantity: '3/4 kg' };
    return { unitsToBuy: roundedUnits, displayQuantity: `${roundedUnits} kg` };
  }

  if (ingredient.commercialUnitLabel.startsWith('jaba')) {
    const rawEggs = Math.max(3, Math.ceil(gramsToBuy / 55));
    const eggsCount = Math.ceil(rawEggs / 3) * 3;
    const jabaFraction = Number((eggsCount / 15).toFixed(2));
    return {
      unitsToBuy: jabaFraction,
      displayQuantity:
        eggsCount >= 15
          ? `${eggsCount} unid (${jabaFraction} jaba)`
          : `${eggsCount} unid`,
    };
  }

  const integerUnits = Math.ceil(roundedUnits);
  return {
    unitsToBuy: integerUnits,
    displayQuantity: `${integerUnits} × ${ingredient.commercialUnitLabel}`,
  };
}

export function buildConsolidatedGroceryList(
  plan: WeeklyPlan,
  channel: ShoppingChannel,
  pantryIngredientIds: string[] = [],
  checkedIngredientIds: string[] = [],
  extraRecipes: Recipe[] = []
): GrocerySummary {
  const recipeMap = new Map(RECIPE_BY_ID);
  for (const r of extraRecipes) recipeMap.set(r.id, r);

  const pantrySet = new Set(pantryIngredientIds);
  const checkedSet = new Set(checkedIngredientIds);
  const gramsByIngredient = new Map<string, number>();

  for (const day of plan.days) {
    for (const meal of day.meals) {
      const recipe = recipeMap.get(meal.recipeId);
      if (!recipe) continue;
      const factor = meal.servingsMultiplier * meal.householdServings;
      for (const ing of recipe.ingredients) {
        const current = gramsByIngredient.get(ing.ingredientId) ?? 0;
        gramsByIngredient.set(ing.ingredientId, current + ing.grams * factor);
      }
    }
  }

  const mode = getChannelPriceFactor(channel);
  const items: GroceryLineItem[] = [];
  let totalEstimatedPen = 0;
  let totalMercadoPen = 0;
  let totalSuperPen = 0;
  let pantrySavingsPen = 0;

  for (const [ingredientId, totalGrams] of gramsByIngredient.entries()) {
    const ingredient = INGREDIENT_BY_ID.get(ingredientId);
    if (!ingredient) continue;

    const pantryGramsCovered = pantrySet.has(ingredientId)
      ? Math.min(totalGrams, ingredient.commercialUnitGrams)
      : 0;
    const gramsToBuy = Math.max(0, totalGrams - pantryGramsCovered);

    const { unitsToBuy, displayQuantity } = normalizePurchaseQuantity(gramsToBuy, ingredient);
    const fullNeedsNorm = normalizePurchaseQuantity(totalGrams, ingredient);

    const mercadoCost = Number((unitsToBuy * ingredient.priceMercadoPen).toFixed(2));
    const superCost = Number((unitsToBuy * ingredient.priceSuperPen).toFixed(2));
    const chosenCost = mode === 'mercado' ? mercadoCost : superCost;

    if (pantryGramsCovered > 0) {
      const fullCost =
        fullNeedsNorm.unitsToBuy *
        (mode === 'mercado' ? ingredient.priceMercadoPen : ingredient.priceSuperPen);
      pantrySavingsPen += Math.max(0, fullCost - chosenCost);
    }

    totalEstimatedPen += chosenCost;
    totalMercadoPen += mercadoCost;
    totalSuperPen += superCost;

    items.push({
      ingredientId,
      name: ingredient.name,
      aisle: ingredient.aisle,
      totalGramsNeeded: Math.round(totalGrams),
      pantryGramsCovered: Math.round(pantryGramsCovered),
      gramsToBuy: Math.round(gramsToBuy),
      displayQuantity,
      unitsToBuy,
      estimatedCostPen: chosenCost,
      mercadoCostPen: mercadoCost,
      superCostPen: superCost,
      checked: checkedSet.has(ingredientId) || gramsToBuy === 0,
    });
  }

  items.sort((a, b) => a.aisle.localeCompare(b.aisle) || a.name.localeCompare(b.name));

  const roundedTotal = Number(totalEstimatedPen.toFixed(2));
  const roundedPantrySavings = Number(pantrySavingsPen.toFixed(2));
  const plannedCostPen = Number((plan.totalEstimatedCostPen ?? 0).toFixed(2));
  const roundingDeltaPen = Number((roundedTotal - plannedCostPen).toFixed(2));

  const whatsappText = formatGroceryListForWhatsApp(
    items,
    channel,
    roundedTotal,
    roundedPantrySavings
  );

  return {
    channel,
    weeklyBudgetPen: plan.weeklyBudgetPen,
    totalEstimatedPen: roundedTotal,
    totalMercadoPen: Number(totalMercadoPen.toFixed(2)),
    totalSuperPen: Number(totalSuperPen.toFixed(2)),
    savingsVsSuperPen: Number(Math.max(0, totalSuperPen - totalMercadoPen).toFixed(2)),
    pantrySavingsPen: roundedPantrySavings,
    plannedCostPen,
    roundingDeltaPen,
    items,
    whatsappText,
  };
}

export function formatGroceryListForWhatsApp(
  items: GroceryLineItem[],
  channel: ShoppingChannel,
  totalEstimatedPen: number,
  pantrySavingsPen = 0
): string {
  const channelNames: Record<ShoppingChannel, string> = {
    mercado: 'Mercado de Barrio',
    plaza_vea: 'Plaza Vea',
    metro: 'Metro',
    tottus: 'Tottus',
    mass: 'Tiendas Mass',
  };

  const lines: string[] = [
    `🛒 *Lista Semanal ${BRAND_CONFIG.displayName}* (${channelNames[channel]})`,
    `💰 Estimado referencial: *S/ ${totalEstimatedPen.toFixed(2)}*`,
  ];
  if (pantrySavingsPen > 0) {
    lines.push(`🧊 Ahorro por despensa: *-S/ ${pantrySavingsPen.toFixed(2)}*`);
  }
  lines.push('');

  let currentAisle = '';
  for (const item of items) {
    if (item.gramsToBuy <= 0) continue;
    if (item.aisle !== currentAisle) {
      currentAisle = item.aisle;
      lines.push(`*${currentAisle}*`);
    }
    const mark = item.checked ? '✅' : '⬜';
    lines.push(`${mark} ${item.name}: *${item.displayQuantity}* (~S/ ${item.estimatedCostPen.toFixed(2)})`);
  }

  return lines.join('\n');
}
