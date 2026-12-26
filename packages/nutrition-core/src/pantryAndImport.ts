import { getChannelPriceFactor } from './calculator.ts';
import { INGREDIENT_BY_ID, PERUVIAN_INGREDIENTS, PERUVIAN_RECIPES } from './catalog.ts';
import type { MealSlotType, PantryMatch, Recipe, RecipeIngredient, ShoppingChannel } from './types.ts';

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizeForMatch(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function detectIngredientsFromText(rawText: string): string[] {
  const normalized = normalizeForMatch(rawText);
  const found = new Set<string>();

  for (const item of PERUVIAN_INGREDIENTS) {
    const terms = [item.name, ...item.aliases].map(normalizeForMatch);

    if (
      terms.some((term) => {
        if (term.length < 3) return false;
        const pattern = new RegExp(`(^|[^a-z0-9])${escapeRegex(term)}([^a-z0-9]|$)`);
        return pattern.test(normalized);
      })
    ) {
      found.add(item.id);
    }
  }

  return [...found];
}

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

function sanitizeHttpUrl(raw?: string): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return undefined;
}

export function parseImportedRecipe(input: {
  title: string;
  rawIngredientsText: string;
  rawStepsText: string;
  slotTypes?: MealSlotType[];
  sourceUrl?: string;
  videoUrl?: string;
  blogUrl?: string;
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

  const steps = input.rawStepsText
    .split(/\r?\n/)
    .map((s) => s.replace(/^\d+[\).\-\s]+/, '').trim())
    .filter(Boolean);

  const ingredientCountForEstimate = Math.max(1, ingredients.length);
  const estimatedKcal = Math.max(240, Math.min(720, 140 + ingredientCountForEstimate * 95));
  const estimatedProtein = Math.round((estimatedKcal * 0.26) / 4);
  const estimatedCarbs = Math.round((estimatedKcal * 0.44) / 4);
  const estimatedFat = Math.round((estimatedKcal * 0.3) / 9);

  return {
    id: `custom_${Date.now()}`,
    name: input.title.trim() || 'Receta importada casera',
    slotTypes: input.slotTypes && input.slotTypes.length > 0 ? input.slotTypes : ['almuerzo'],
    cuisineTag: 'Receta Propia',
    description: input.sourceUrl
      ? `Importada desde ${input.sourceUrl} (macros estimados referenciales).`
      : ingredients.length === 0
        ? 'Receta agregada al recetario personal sin ingredientes reconocidos (macros referenciales).'
        : 'Receta agregada al recetario personal (macros estimados referenciales).',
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
    sourceUrl: sanitizeHttpUrl(input.sourceUrl),
    videoUrl: sanitizeHttpUrl(input.videoUrl),
    blogUrl: sanitizeHttpUrl(input.blogUrl),
  };
}
