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

/**
 * Normaliza gramos netos a unidades reales de compra en Perú (mercado o supermercado).
 * Resuelve el error reportado en reseñas de NeatEat ("7.94 oz de pollo" o "25 paquetes").
 */
export function normalizePurchaseQuantity(
  gramsToBuy: number,
  ingredient: IngredientItem
): { unitsToBuy: number; displayQuantity: string } {
  if (gramsToBuy <= 0) {
    return { unitsToBuy: 0, displayQuantity: 'En despensa (0)' };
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
    const eggsCount = Math.max(3, Math.ceil(gramsToBuy / 55));
    return {
      unitsToBuy: Number((eggsCount / 15).toFixed(2)),
      displayQuantity: eggsCount >= 15 ? `${eggsCount} unid (${(eggsCount / 15).toFixed(1)} jaba)` : `${eggsCount} unid`,
    };
  }

  const integerUnits = Math.ceil(roundedUnits);
  const unitLabel = ingredient.commercialUnitLabel;
  return {
    unitsToBuy: integerUnits,
    displayQuantity: `${integerUnits} × ${unitLabel}`,
  };
}

/**
 * Consolida todos los ingredientes del plan semanal, descuenta lo disponible en la despensa,
 * compara Mercado vs. Supermercado y genera el texto listo para enviar por WhatsApp.
 */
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

    // Si el ingrediente ya está marcado en la despensa/refri, cubre hasta 1 unidad comercial base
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

  const whatsappText = formatGroceryListForWhatsApp(items, channel, totalEstimatedPen);

  return {
    channel,
    weeklyBudgetPen: plan.weeklyBudgetPen,
    totalEstimatedPen: Number(totalEstimatedPen.toFixed(2)),
    totalMercadoPen: Number(totalMercadoPen.toFixed(2)),
    totalSuperPen: Number(totalSuperPen.toFixed(2)),
    savingsVsSuperPen: Number(Math.max(0, totalSuperPen - totalMercadoPen).toFixed(2)),
    pantrySavingsPen: Number(pantrySavingsPen.toFixed(2)),
    items,
    whatsappText,
  };
}

export function formatGroceryListForWhatsApp(
  items: GroceryLineItem[],
  channel: ShoppingChannel,
  totalEstimatedPen: number
): string {
  const channelNames: Record<ShoppingChannel, string> = {
    mercado: 'Mercado de Barrio',
    plaza_vea: 'Plaza Vea',
    metro: 'Metro',
    tottus: 'Tottus',
    mass: 'Tiendas Mass',
  };

  const lines: string[] = [
    `🛒 *Lista Semanal NeatEat Perú* (${channelNames[channel]})`,
    `💰 Estimado: *S/ ${totalEstimatedPen.toFixed(2)}*`,
    '',
  ];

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
