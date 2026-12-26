import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  BRAND_CONFIG,
  buildConsolidatedGroceryList,
  buildPlanMealLogId,
  calculateMacroTargets,
  DEFAULT_TIME_ZONE,
  derivePseudonymousId,
  detectIngredientsFromText,
  generateWeeklyMealPlan,
  getLocalDate,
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
    name: 'Usuario Test',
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
    onboardingCompleted: true,
    profile,
    targets: calculateMacroTargets(profile, dietStyle),
    weeklyBudgetPen: 220,
    channel: 'mercado',
    adults: 2,
    children: 0,
    dietStyle,
    activeMealSlots: ['desayuno', 'almuerzo', 'snack', 'cena'],
    allergies: [],
    dislikedIngredients: [],
    forbiddenFoodsCustom: [],
    appliances: ['cocina_gas', 'sarten', 'arrocera', 'licuadora'],
    mealPrepMode: false,
    ...overrides,
  };
}

describe('NeatEat Perú Motor Nutricional (@neateat-peru/nutrition-core)', () => {
  it('Test 1: Calcula TMB, TDEE y macros coherentes según objetivo', () => {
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
  });

  it('Test 2: Validación estricta de alergias, dieta vegana, alimentos no deseados y equipos de cocina', () => {
    const cfg = sampleConfig({
      dietStyle: 'vegana',
      allergies: ['mani', 'soya'],
      dislikedIngredients: ['palta'],
      forbiddenFoodsCustom: ['lentejas'],
    });
    const plan = generateWeeklyMealPlan(cfg);

    for (const day of plan.days) {
      for (const meal of day.meals) {
        const recipe = PERUVIAN_RECIPES.find((r) => r.id === meal.recipeId)!;
        assert.ok(
          isRecipeCompatible(recipe, 'vegana', ['mani', 'soya'], ['palta', 'lentejas'], cfg.appliances),
          `Receta ${recipe.name} violó filtros estrictos`
        );
        for (const ing of recipe.ingredients) {
          const item = INGREDIENT_BY_ID.get(ing.ingredientId)!;
          assert.ok(!item.allergens.includes('mani'));
          assert.ok(!item.allergens.includes('soya'));
          assert.notEqual(item.id, 'palta_fuerte');
          assert.notEqual(item.id, 'lentejas');
        }
      }
    }
  });

  it('Test 3: Respeta tiempos de comida elegidos (ej. solo Almuerzo y Cena o con Media Mañana)', () => {
    const twoMealsCfg = sampleConfig({ activeMealSlots: ['almuerzo', 'cena'] });
    const twoPlan = generateWeeklyMealPlan(twoMealsCfg);
    for (const day of twoPlan.days) {
      assert.equal(day.meals.length, 2);
      assert.deepEqual(
        day.meals.map((m) => m.slotType),
        ['almuerzo', 'cena']
      );
    }

    const fiveMealsCfg = sampleConfig({
      activeMealSlots: ['desayuno', 'media_manana', 'almuerzo', 'snack', 'cena'],
    });
    const fivePlan = generateWeeklyMealPlan(fiveMealsCfg);
    assert.equal(fivePlan.days[0].meals.length, 5);
  });

  it('Test 4: Normalización de unidades peruanas, Meal Prep y descuento de despensa', () => {
    const pollo = INGREDIENT_BY_ID.get('pollo_pechuga')!;
    const normPollo = normalizePurchaseQuantity(420, pollo);
    assert.equal(normPollo.displayQuantity, '1/2 kg');

    const cfg = sampleConfig({ mealPrepMode: true, weeklyBudgetPen: 260, channel: 'mercado' });
    const plan = generateWeeklyMealPlan(cfg, [], ['arroz', 'aceite_vegetal']);
    assert.equal(plan.days.length, 7);
    assert.ok(plan.days[1].meals.some((m) => m.isPrepLeftover));
    assert.ok(plan.totalMercadoCostPen < plan.totalSuperCostPen);

    const grocery = buildConsolidatedGroceryList(plan, 'mercado', ['arroz', 'aceite_vegetal']);
    assert.ok(grocery.pantrySavingsPen > 0);
    assert.ok(grocery.whatsappText.includes(`Lista Semanal ${BRAND_CONFIG.displayName}`));
  });

  it('Test 5: Escáner de refri, Swap e Importador con tiempos de comida múltiples', () => {
    const detected = detectIngredientsFromText('Tengo pechuga de pollo, papa amarilla, cebolla roja y limón');
    assert.ok(detected.includes('pollo_pechuga'));
    assert.ok(detected.includes('papa_amarilla'));

    const matches = matchRecipesByPantry(detected, 'mercado');
    assert.ok(matches[0].coveragePct >= 50);

    const imported = parseImportedRecipe({
      title: 'Saltado criollo casero',
      rawIngredientsText: '200g pollo\n1 papa amarilla\n1/2 cebolla roja\n1 tomate',
      rawStepsText: '1. Saltear el pollo.\n2. Agregar cebolla y tomate.',
      slotTypes: ['almuerzo', 'cena'],
    });
    assert.ok(imported.ingredients.length >= 3);
    assert.deepEqual(imported.slotTypes, ['almuerzo', 'cena']);

    const cfg = sampleConfig();
    const plan = generateWeeklyMealPlan(cfg);
    const swapped = swapMealInPlan(plan, 0, 'almuerzo', imported, cfg, [imported]);
    const mondayLunch = swapped.days[0].meals.find((m) => m.slotType === 'almuerzo')!;
    assert.equal(mondayLunch.recipeId, imported.id);
  });

  it('Test 6: Fecha local America/Lima en fronteras de medianoche, cruce UTC/Lima e ID estable', () => {
    assert.equal(DEFAULT_TIME_ZONE, 'America/Lima');
    // 23:59:59 del 23/12 en Lima es 04:59:59Z del 24/12 en UTC
    assert.equal(getLocalDate(new Date('2026-12-24T04:59:59Z')), '2026-12-23');
    // 00:00:00 del 24/12 en Lima es 05:00:00Z del 24/12 en UTC
    assert.equal(getLocalDate(new Date('2026-12-24T05:00:00Z')), '2026-12-24');
    // Cruce de año: 2026-01-01T02:30:00Z sigue siendo 2025-12-31 21:30 en Lima
    assert.equal(getLocalDate(new Date('2026-01-01T02:30:00Z')), '2025-12-31');
    assert.equal(getLocalDate(new Date('2026-01-01T05:00:01Z')), '2026-01-01');
    // Zona explícita distinta para comprobar no-dependencia de UTC implícito
    assert.equal(getLocalDate(new Date('2026-12-24T04:59:59Z'), 'UTC'), '2026-12-24');
    // Identidad estable de registro planificado
    assert.equal(buildPlanMealLogId(' usr-01 ', 0, 'almuerzo'), 'plan_USR-01_d0_almuerzo');
    assert.throws(() => getLocalDate(new Date('invalid')));
  });

  it('Test 7: Bloque 1 — Detección sin falsos positivos, sin fallback pollo, conciliación grocery y salt inyectable', () => {
    // Frontera de palabra evita que "res" coincida dentro de "fresa" o "tres"
    const noFalsePos = detectIngredientsFromText('Comí tres fresa y ensalada verde');
    assert.ok(!noFalsePos.includes('res_lomo'));
    assert.ok(noFalsePos.includes('papaya_arandanos'));

    // Importación sin ingredientes reconocidos no inventa pollo_pechuga
    const emptyImp = parseImportedRecipe({
      title: 'Infusión casera',
      rawIngredientsText: 'agua caliente y hierbaluisa',
      rawStepsText: 'Hervir y servir.',
    });
    assert.equal(emptyImp.ingredients.length, 0);
    assert.ok(emptyImp.description.includes('referenciales'));

    // Conciliación de costo y ahorro de despensa visible en WhatsApp
    const huevo = INGREDIENT_BY_ID.get('huevo')!;
    const normHuevos = normalizePurchaseQuantity(55 * 7, huevo); // 7 huevos -> redondea a 9 unid (0.6 jaba)
    assert.equal(normHuevos.displayQuantity, '9 unid');
    assert.equal(normHuevos.unitsToBuy, 0.6);

    const cfg = sampleConfig({ weeklyBudgetPen: 250, channel: 'mercado' });
    const plan = generateWeeklyMealPlan(cfg, [], ['arroz']);
    const grocery = buildConsolidatedGroceryList(plan, 'mercado', ['arroz']);
    assert.equal(grocery.plannedCostPen, plan.totalEstimatedCostPen);
    assert.equal(
      grocery.roundingDeltaPen,
      Number((grocery.totalEstimatedPen - (grocery.plannedCostPen ?? 0)).toFixed(2))
    );
    if (grocery.pantrySavingsPen > 0) {
      assert.ok(grocery.whatsappText.includes('Ahorro por despensa'));
    }

    // Salt inyectable en seudonimización
    const idA = derivePseudonymousId('USR-01', 'salt-alpha');
    const idB = derivePseudonymousId('USR-01', 'salt-beta');
    assert.notEqual(idA, idB);
    assert.ok(idA.startsWith('ps_'));
  });
});
