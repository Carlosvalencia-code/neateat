import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  buildConsolidatedGroceryList,
  calculateMacroTargets,
  detectIngredientsFromText,
  generateWeeklyMealPlan,
  matchRecipesByPantry,
  parseImportedRecipe,
  PERUVIAN_INGREDIENTS,
  PERUVIAN_RECIPES,
  recalculateWeeklyTotals,
  swapMealInPlan,
  TYPICAL_PERUVIAN_DISHES_INS,
  type DailyFoodLogEntry,
  type HouseholdConfig,
  type MealSlotType,
  type Recipe,
  type WeeklyPlan,
} from '../../../packages/nutrition-core/src/index.ts';
import { renderWebAppHtml } from './ui.ts';

export interface StatelessHouseholdState {
  onboarded: boolean;
  config: HouseholdConfig;
  plan: WeeklyPlan | null;
  pantryIds: string[];
  checkedGroceryIds: string[];
  customRecipes: Recipe[];
  grocery: ReturnType<typeof buildConsolidatedGroceryList> | null;
  todayLogs: DailyFoodLogEntry[];
}

function createEmptyStatelessState(householdCode = 'MI-HOGAR'): StatelessHouseholdState {
  const profile = {
    name: '',
    sex: 'F' as const,
    age: 28,
    weightKg: 65,
    heightCm: 165,
    activityLevel: 'moderado' as const,
    goal: 'bajar_peso' as const,
  };
  const config: HouseholdConfig = {
    householdCode,
    onboarded: false,
    profile,
    targets: calculateMacroTargets(profile, 'balanceada'),
    weeklyBudgetPen: 160,
    channel: 'mercado',
    adults: 1,
    children: 0,
    dietStyle: 'balanceada',
    allergies: [],
    excludedIngredients: [],
    appliances: ['cocina_gas', 'sarten', 'licuadora'],
    mealPrepMode: false,
  };
  return {
    onboarded: false,
    config,
    plan: null,
    pantryIds: [],
    checkedGroceryIds: [],
    customRecipes: [],
    grocery: null,
    todayLogs: [],
  };
}

function refreshComputedFields(state: StatelessHouseholdState): StatelessHouseholdState {
  const grocery = state.plan
    ? buildConsolidatedGroceryList(
        state.plan,
        state.config.channel,
        state.pantryIds,
        state.checkedGroceryIds,
        state.customRecipes
      )
    : null;
  return {
    ...state,
    onboarded: Boolean(state.config.onboarded && state.plan),
    grocery,
  };
}

async function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (c: Buffer) => chunks.push(c));
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw) as Record<string, unknown>);
      } catch {
        reject(new Error('JSON inválido'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res: ServerResponse, status: number, data: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(data));
}

/**
 * Handler 100% Stateless compatible con Vercel Serverless Functions (sin node:sqlite).
 * Recibe `clientState` opcional en POST para conservar modificaciones entre invocaciones en la nube
 * junto con `localStorage` del navegador.
 */
export async function handleVercelRequest(req: IncomingMessage, res: ServerResponse): Promise<void> {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');

  const url = new URL(req.url || '/', `https://${req.headers.host || 'localhost'}`);
  const householdCode = (url.searchParams.get('household') || 'MI-HOGAR').toUpperCase();

  try {
    if (req.method === 'GET' && url.pathname === '/api/health') {
      sendJson(res, 200, { status: 'ok', app: 'NeatEat Peru MVP', storage: 'vercel-stateless' });
      return;
    }

    if (req.method === 'GET' && url.pathname === '/api/bootstrap') {
      const state = createEmptyStatelessState(householdCode);
      sendJson(res, 200, {
        state,
        catalog: {
          ingredients: PERUVIAN_INGREDIENTS,
          recipes: PERUVIAN_RECIPES,
          typicalDishesIns: TYPICAL_PERUVIAN_DISHES_INS,
        },
        pantryMatches: matchRecipesByPantry([], state.config.channel, []),
      });
      return;
    }

    if (req.method === 'POST') {
      const body = await readJsonBody(req);
      const clientState = (body.clientState as StatelessHouseholdState | undefined) ?? createEmptyStatelessState(householdCode);

      if (url.pathname === '/api/household/reset') {
        const empty = createEmptyStatelessState(String(body.householdCode || householdCode));
        sendJson(res, 200, {
          state: empty,
          pantryMatches: matchRecipesByPantry([], empty.config.channel, []),
        });
        return;
      }

      if (url.pathname === '/api/household/demo') {
        const profile = {
          name: 'Valeria Paredes',
          sex: 'F' as const,
          age: 29,
          weightKg: 64,
          heightCm: 162,
          activityLevel: 'moderado' as const,
          goal: 'bajar_peso' as const,
        };
        const config: HouseholdConfig = {
          householdCode: String(body.householdCode || householdCode),
          onboarded: true,
          primaryMotivation: 'ahorrar',
          profile,
          targets: calculateMacroTargets(profile, 'balanceada'),
          weeklyBudgetPen: 185,
          channel: 'mercado',
          adults: 2,
          children: 0,
          dietStyle: 'balanceada',
          allergies: [],
          excludedIngredients: [],
          appliances: ['cocina_gas', 'sarten', 'arrocera', 'licuadora'],
          mealPrepMode: true,
        };
        const plan = generateWeeklyMealPlan(config);
        const state = refreshComputedFields({
          onboarded: true,
          config,
          plan,
          pantryIds: ['arroz', 'aceite_vegetal', 'cebolla_roja', 'limon'],
          checkedGroceryIds: [],
          customRecipes: [],
          grocery: null,
          todayLogs: [],
        });
        sendJson(res, 200, {
          state,
          pantryMatches: matchRecipesByPantry(state.pantryIds, state.config.channel, []),
        });
        return;
      }

      if (url.pathname === '/api/onboarding') {
        const mergedProfile = { ...clientState.config.profile, ...(body.profile as Record<string, unknown>) };
        const dietStyle = (body.dietStyle as HouseholdConfig['dietStyle']) || clientState.config.dietStyle;
        const config: HouseholdConfig = {
          ...clientState.config,
          householdCode: String(body.householdCode || clientState.config.householdCode),
          onboarded: true,
          primaryMotivation: (body.primaryMotivation as HouseholdConfig['primaryMotivation']) || clientState.config.primaryMotivation,
          profile: mergedProfile,
          dietStyle,
          targets: calculateMacroTargets(mergedProfile, dietStyle),
          weeklyBudgetPen: Number(body.weeklyBudgetPen) || 160,
          channel: (body.channel as HouseholdConfig['channel']) || 'mercado',
          adults: Number(body.adults) || 1,
          children: Number(body.children) || 0,
          allergies: Array.isArray(body.allergies) ? (body.allergies as HouseholdConfig['allergies']) : [],
          appliances: Array.isArray(body.appliances) ? (body.appliances as HouseholdConfig['appliances']) : ['cocina_gas'],
          mealPrepMode: Boolean(body.mealPrepMode),
        };
        const plan = generateWeeklyMealPlan(config, clientState.customRecipes);
        const state = refreshComputedFields({ ...clientState, config, plan, checkedGroceryIds: [] });
        sendJson(res, 200, {
          state,
          pantryMatches: matchRecipesByPantry(state.pantryIds, state.config.channel, state.customRecipes),
        });
        return;
      }

      if (url.pathname === '/api/plan/regenerate') {
        const config = { ...clientState.config, onboarded: true };
        const plan = generateWeeklyMealPlan(config, clientState.customRecipes);
        const state = refreshComputedFields({ ...clientState, config, plan, checkedGroceryIds: [] });
        sendJson(res, 200, { state });
        return;
      }

      if (url.pathname === '/api/plan/swap' && clientState.plan) {
        const allRecipes = [...PERUVIAN_RECIPES, ...clientState.customRecipes];
        const target = allRecipes.find((r) => r.id === String(body.recipeId));
        if (!target) throw new Error('Receta no encontrada');
        const plan = swapMealInPlan(
          clientState.plan,
          Number(body.dayIndex),
          body.slotType as MealSlotType,
          target,
          clientState.config,
          clientState.customRecipes
        );
        sendJson(res, 200, { state: refreshComputedFields({ ...clientState, plan }) });
        return;
      }

      if (url.pathname === '/api/plan/toggle-eaten' && clientState.plan) {
        const dayIdx = Number(body.dayIndex);
        const slot = body.slotType as MealSlotType;
        let newLog: DailyFoodLogEntry | null = null;
        const days = clientState.plan.days.map((d) => {
          if (d.dayIndex !== dayIdx) return d;
          return {
            ...d,
            meals: d.meals.map((m) => {
              if (m.slotType !== slot) return m;
              const eaten = !m.eaten;
              if (eaten) {
                newLog = {
                  id: `log_${Date.now()}`,
                  dateIso: new Date().toISOString().slice(0, 10),
                  slotType: slot,
                  foodName: m.recipeName,
                  grams: 350,
                  kcal: m.kcalPerPerson,
                  proteinG: m.proteinG,
                  carbsG: m.carbsG,
                  fatG: m.fatG,
                  source: 'plan',
                };
              }
              return { ...m, eaten };
            }),
          };
        });
        const plan = recalculateWeeklyTotals(days, clientState.config, clientState.customRecipes);
        const todayLogs = newLog ? [...clientState.todayLogs, newLog] : clientState.todayLogs;
        sendJson(res, 200, { state: refreshComputedFields({ ...clientState, plan, todayLogs }) });
        return;
      }

      if (url.pathname === '/api/grocery/toggle') {
        const set = new Set(clientState.checkedGroceryIds);
        const id = String(body.ingredientId);
        if (set.has(id)) set.delete(id);
        else set.add(id);
        sendJson(res, 200, {
          state: refreshComputedFields({ ...clientState, checkedGroceryIds: [...set] }),
        });
        return;
      }

      if (url.pathname === '/api/pantry') {
        let pantryIds = Array.isArray(body.pantryIds) ? (body.pantryIds as string[]) : [];
        if (typeof body.scanText === 'string' && body.scanText.trim()) {
          pantryIds = [...new Set([...pantryIds, ...detectIngredientsFromText(body.scanText)])];
        }
        const state = refreshComputedFields({ ...clientState, pantryIds });
        sendJson(res, 200, {
          state,
          pantryMatches: matchRecipesByPantry(state.pantryIds, state.config.channel, state.customRecipes),
        });
        return;
      }

      if (url.pathname === '/api/recipes/import') {
        const importedRecipe = parseImportedRecipe({
          title: String(body.title || ''),
          rawIngredientsText: String(body.rawIngredientsText || ''),
          rawStepsText: String(body.rawStepsText || ''),
          slotType: (body.slotType as MealSlotType) || 'almuerzo',
          sourceUrl: body.sourceUrl ? String(body.sourceUrl) : undefined,
        });
        const state = refreshComputedFields({
          ...clientState,
          customRecipes: [importedRecipe, ...clientState.customRecipes],
        });
        sendJson(res, 200, { state, importedRecipe });
        return;
      }

      if (url.pathname === '/api/diary/log') {
        const entry: DailyFoodLogEntry = {
          id: `log_${Date.now()}`,
          dateIso: new Date().toISOString().slice(0, 10),
          slotType: (body.slotType as MealSlotType) || 'almuerzo',
          foodName: String(body.foodName || 'Comida'),
          grams: Number(body.grams) || 250,
          kcal: Number(body.kcal) || 0,
          proteinG: Number(body.proteinG) || 0,
          carbsG: Number(body.carbsG) || 0,
          fatG: Number(body.fatG) || 0,
          source: (body.source as DailyFoodLogEntry['source']) || 'manual',
        };
        sendJson(res, 200, {
          state: refreshComputedFields({ ...clientState, todayLogs: [...clientState.todayLogs, entry] }),
        });
        return;
      }

      if (url.pathname === '/api/diary/delete') {
        const id = String(body.logId);
        sendJson(res, 200, {
          state: refreshComputedFields({
            ...clientState,
            todayLogs: clientState.todayLogs.filter((l) => l.id !== id),
          }),
        });
        return;
      }
    }

    if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html')) {
      res.statusCode = 200;
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.end(renderWebAppHtml());
      return;
    }

    sendJson(res, 404, { error: 'Ruta no encontrada' });
  } catch (err) {
    sendJson(res, 400, { error: err instanceof Error ? err.message : 'Error interno' });
  }
}
