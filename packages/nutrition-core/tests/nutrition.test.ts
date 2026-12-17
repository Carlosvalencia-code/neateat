import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildConsolidatedGroceryList,
  calculateMacroTargets,
  detectIngredientsFromText,
  generateWeeklyMealPlan,
  INGREDIENT_BY_ID,
  isRecipeCompatible,
  matchRecipesByPantry,
  normalizePurchaseQuantity,
  parseImportedRecipe,
  PERUVIAN_RECIPES,
  swapMealInPlan,
} from '../src/index.ts';
import type { HouseholdConfig } from '../src/types.ts';

function sampleConfig(overrides: Partial<HouseholdConfig> = {}): HouseholdConfig {
  const profile = {
    name: 'Carlos Tester',
    sex: 'M' as const,
    age: 30,
    weightKg: 75,
    heightCm: 175,
    activityLevel: 'moderado' as const,
    goal: 'bajar_peso' as const,
  };
  const dietStyle = overrides.dietStyle ?? 'balanceada';
  return {
    householdCode: 'TEST-01',
    profile,
    targets: calculateMacroTargets(profile, dietStyle),
    weeklyBudgetPen: 200,
    channel: 'mercado',
    adults: 2,
    children: 0,
    dietStyle,
    allergies: [],
    excludedIngredients: [],
    appliances: ['cocina_gas', 'sarten', 'arrocera', 'licuadora'],
    mealPrepMode: false,
    ...overrides,
  };
}

describe('NeatEat Perú Motor Nutricional (@neateat-peru/nutrition-core)', () => {
  it('Test 1: Calcula TMB, TDEE y macros coherentes según objetivo (bajar vs ganar)', () => {
    const baseProfile = {
      name: 'Ana',
      sex: 'F' as const,
      age: 28,
      weightKg: 62,
      heightCm: 163,
      activityLevel: 'moderado' as const,
      goal: 'bajar_peso' as const,
    };
    const cut = calculateMacroTargets(baseProfile, 'alta_proteina');
    const bulk = calculateMacroTargets({ ...baseProfile, goal: 'ganar_musculo' }, 'balanceada');

    assert.ok(cut.tdee > cut.bmr);
    assert.ok(cut.targetKcal < cut.tdee);
    assert.ok(bulk.targetKcal > bulk.tdee);
    assert.ok(cut.proteinG >= 100);
  });

  it('Test 2: Validación estricta vegana y alergias a nivel de cada ingrediente (corrige falla de NeatEat)', () => {
    const vegConfig = sampleConfig({ dietStyle: 'vegana', allergies: ['mani'] });
    const plan = generateWeeklyMealPlan(vegConfig);

    for (const day of plan.days) {
      for (const meal of day.meals) {
        const recipe = PERUVIAN_RECIPES.find((r) => r.id === meal.recipeId)!;
        assert.ok(
          isRecipeCompatible(recipe, 'vegana', ['mani'], [], vegConfig.appliances),
          `Receta ${recipe.name} rompió filtro vegano/maní`
        );
        for (const ing of recipe.ingredients) {
          const item = INGREDIENT_BY_ID.get(ing.ingredientId)!;
          assert.ok(!item.originTags.includes('carne_ave'));
          assert.ok(!item.originTags.includes('huevo'));
          assert.ok(!item.originTags.includes('lacteo'));
          assert.ok(!item.allergens.includes('mani'));
        }
      }
    }
  });

  it('Test 3: Normalización de unidades de compra peruanas (sin "7.94 oz" ni fracciones imposibles)', () => {
    const pollo = INGREDIENT_BY_ID.get('pollo_pechuga')!;
    const normPollo = normalizePurchaseQuantity(420, pollo);
    assert.equal(normPollo.displayQuantity, '1/2 kg');
    assert.equal(normPollo.unitsToBuy, 0.5);

    const huevo = INGREDIENT_BY_ID.get('huevo')!;
    const normHuevo = normalizePurchaseQuantity(310, huevo);
    assert.ok(normHuevo.displayQuantity.includes('unid'));
  });

  it('Test 4: Plan semanal respeta rango calórico, modo Meal Prep y ahorro en Mercado vs Supermercado', () => {
    const cfg = sampleConfig({ mealPrepMode: true, weeklyBudgetPen: 260, channel: 'mercado' });
    const plan = generateWeeklyMealPlan(cfg);

    assert.equal(plan.days.length, 7);
    assert.ok(plan.days[1].meals.some((m) => m.isPrepLeftover), 'Martes debe reutilizar Meal Prep del Lunes');
    assert.ok(plan.totalMercadoCostPen < plan.totalSuperCostPen, 'Mercado debe ser más económico que Super');

    for (const day of plan.days) {
      assert.ok(
        Math.abs(day.kcalDeviationPct) <= 20,
        `Desviación calórica excesiva en ${day.dayLabel}: ${day.kcalDeviationPct}%`
      );
    }

    const grocery = buildConsolidatedGroceryList(plan, 'mercado', ['arroz', 'aceite_vegetal']);
    assert.ok(grocery.pantrySavingsPen > 0);
    assert.ok(grocery.whatsappText.includes('Lista Semanal NeatEat Perú'));
  });

  it('Test 5: Escáner de refri, Swap de plato e Importador de recetas funcionan de punta a punta', () => {
    const detected = detectIngredientsFromText('Tengo pechuga de pollo, papa amarilla, cebolla roja y limón');
    assert.ok(detected.includes('pollo_pechuga'));
    assert.ok(detected.includes('papa_amarilla'));

    const matches = matchRecipesByPantry(detected, 'mercado');
    assert.ok(matches[0].coveragePct >= 50);

    const imported = parseImportedRecipe({
      title: 'Saltado criollo casero',
      rawIngredientsText: '200g pollo\n1 papa amarilla\n1/2 cebolla roja\n1 tomate',
      rawStepsText: '1. Saltear el pollo.\n2. Agregar cebolla y tomate.',
    });
    assert.ok(imported.ingredients.length >= 3);
    assert.equal(imported.steps.length, 2);

    const cfg = sampleConfig();
    const plan = generateWeeklyMealPlan(cfg);
    const swapped = swapMealInPlan(plan, 0, 'almuerzo', imported, cfg, [imported]);
    const mondayLunch = swapped.days[0].meals.find((m) => m.slotType === 'almuerzo')!;
    assert.equal(mondayLunch.recipeId, imported.id);
  });
});
