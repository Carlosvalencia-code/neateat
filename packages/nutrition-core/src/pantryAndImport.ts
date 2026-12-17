import { getChannelPriceFactor } from './calculator.ts';
import { INGREDIENT_BY_ID, PERUVIAN_INGREDIENTS, PERUVIAN_RECIPES } from './catalog.ts';
import type { PantryMatch, Recipe, RecipeIngredient, ShoppingChannel } from './types.ts';

/**
 * Extrae ingredientes reconocidos desde texto libre (simula escáner de nevera o nota rápida).
 */
export function detectIngredientsFromText(rawText: string): string[] {
  const normalized = rawText
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  const found = new Set<string>();

  for (const item of PERUVIAN_INGREDIENTS) {
    const terms = [item.name, ...item.aliases].map((t) =>
      t
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
    );

    if (terms.some((term) => term.length >= 3 && normalized.includes(term))) {
      found.add(item.id);
    }
  }

  return [...found];
}

/**
 * Ranquea recetas según los ingredientes disponibles en refrigerador o despensa,
 * calculando el porcentaje de cobertura y el ahorro real en Soles.
 */
export function matchRecipesByPantry(
  pantryIngredientIds: string[],
  channel: ShoppingChannel = 'mercado',
  extraRecipes: Recipe[] = []
): PantryMatch[] {
  const pantrySet = new Set(pantryIngredientIds);
  const mode = getChannelPriceFactor(channel);
  const allRecipes = [...PERUVIAN_RECIPES, ...extraRecipes];

  const matches: PantryMatch[] = allRecipes.map((recipe) => {
    let matchedCount = 0;
    const missingIngredients: string[] = [];
    let estimatedMissingCostPen = 0;

    for (const ing of recipe.ingredients) {
      const item = INGREDIENT_BY_ID.get(ing.ingredientId);
      if (pantrySet.has(ing.ingredientId)) {
        matchedCount += 1;
      } else {
        missingIngredients.push(item ? item.name : ing.ingredientId);
        if (item) {
          const price = mode === 'mercado' ? item.priceMercadoPen : item.priceSuperPen;
          estimatedMissingCostPen += (ing.grams / item.commercialUnitGrams) * price;
        }
      }
    }

    const totalIngredients = Math.max(1, recipe.ingredients.length);
    const coveragePct = Math.round((matchedCount / totalIngredients) * 100);

    return {
      recipe,
      matchedCount,
      totalIngredients,
      coveragePct,
      missingIngredients,
      estimatedMissingCostPen: Number(estimatedMissingCostPen.toFixed(2)),
    };
  });

  return matches.sort(
    (a, b) => b.coveragePct - a.coveragePct || a.estimatedMissingCostPen - b.estimatedMissingCostPen
  );
}

/**
 * Importador estructurado de recetas desde texto pegado o URL (ingeniería inversa del Cookbook Importer de NeatEat).
 */
export function parseImportedRecipe(input: {
  title: string;
  rawIngredientsText: string;
  rawStepsText: string;
  slotType?: 'desayuno' | 'almuerzo' | 'cena' | 'snack';
  sourceUrl?: string;
}): Recipe {
  const detectedIds = detectIngredientsFromText(input.rawIngredientsText);
  const lines = input.rawIngredientsText
    .split(/\r?\n|,/)
    .map((l) => l.trim())
    .filter(Boolean);

  const ingredients: RecipeIngredient[] = [];
  for (const id of detectedIds) {
    const item = INGREDIENT_BY_ID.get(id);
    if (!item) continue;
    const matchingLine = lines.find((l) =>
      item.aliases.some((alias) => l.toLowerCase().includes(alias.toLowerCase()))
    );
    const defaultGrams = Math.min(180, Math.round(item.commercialUnitGrams * 0.2));
    ingredients.push({
      ingredientId: id,
      grams: Math.max(25, defaultGrams),
      householdMeasure: matchingLine || `${Math.max(25, defaultGrams)}g`,
    });
  }

  if (ingredients.length === 0) {
    ingredients.push({
      ingredientId: 'pollo_pechuga',
      grams: 130,
      householdMeasure: '1 porción principal',
    });
  }

  const steps = input.rawStepsText
    .split(/\r?\n/)
    .map((s) => s.replace(/^\d+[\).\-\s]+/, '').trim())
    .filter(Boolean);

  // Estimación calórica proporcional a los insumos detectados
  const estimatedKcal = Math.max(240, Math.min(720, 140 + ingredients.length * 95));
  const estimatedProtein = Math.round((estimatedKcal * 0.26) / 4);
  const estimatedCarbs = Math.round((estimatedKcal * 0.44) / 4);
  const estimatedFat = Math.round((estimatedKcal * 0.3) / 9);

  return {
    id: `custom_${Date.now()}`,
    name: input.title.trim() || 'Receta importada casera',
    slotTypes: [input.slotType || 'almuerzo'],
    cuisineTag: 'Importada al Recetario',
    description: input.sourceUrl
      ? `Importada desde ${input.sourceUrl}`
      : 'Receta estructurada automáticamente desde texto.',
    prepMin: 10,
    cookMin: 15,
    appliancesRequired: ['cocina_gas'],
    dietTags: ['balanceada'],
    processingLevel: 'natural',
    octogonos: [],
    kcal: estimatedKcal,
    proteinG: estimatedProtein,
    carbsG: estimatedCarbs,
    fatG: estimatedFat,
    fiberG: 5,
    ironMg: 2.2,
    steps: steps.length > 0 ? steps : ['Preparar los ingredientes y cocinar al gusto.'],
    ingredients,
    imageEmoji: '📖',
    accentColor: '#65A30D',
    sourceUrl: input.sourceUrl,
  };
}
