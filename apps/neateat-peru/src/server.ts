import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  detectIngredientsFromText,
  matchRecipesByPantry,
  parseImportedRecipe,
  PERUVIAN_INGREDIENTS,
  PERUVIAN_RECIPES,
  TYPICAL_PERUVIAN_DISHES_INS,
  type MealSlotType,
} from '../../../packages/nutrition-core/src/index.ts';
import { NeatEatPeruStore } from './storage.ts';
import { renderWebAppHtml } from './ui.ts';

const PORT = Number(process.env.PORT || 3010);
const HOST = process.env.HOST || '127.0.0.1';
const MAX_PAYLOAD_BYTES = 64 * 1024;

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, '..', 'data');
mkdirSync(DATA_DIR, { recursive: true });
const DB_PATH = process.env.NEATEAT_DB_PATH || join(DATA_DIR, 'neateat_peru.sqlite');

export const store = new NeatEatPeruStore(DB_PATH);

function applySecurityHeaders(res: ServerResponse): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
}

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

async function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;

    req.on('data', (chunk: Buffer) => {
      totalBytes += chunk.length;
      if (totalBytes > MAX_PAYLOAD_BYTES) {
        reject(new Error('Payload demasiado grande'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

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

export function createNeatEatAppServer(appStore: NeatEatPeruStore = store) {
  return createServer(async (req: IncomingMessage, res: ServerResponse) => {
    applySecurityHeaders(res);

    const url = new URL(req.url || '/', `http://${req.headers.host || HOST}`);
    const householdCode = url.searchParams.get('household') || 'MI-HOGAR';

    try {
      if (req.method === 'GET' && url.pathname === '/api/health') {
        sendJson(res, 200, { status: 'ok', app: 'NeatEat Peru MVP', storage: 'sqlite' });
        return;
      }

      if (req.method === 'GET' && url.pathname === '/api/bootstrap') {
        const state = appStore.ensureHousehold(householdCode);
        const pantryMatches = matchRecipesByPantry(
          state.pantryIds,
          state.config.channel,
          state.customRecipes
        );
        sendJson(res, 200, {
          state,
          catalog: {
            ingredients: PERUVIAN_INGREDIENTS,
            recipes: [...PERUVIAN_RECIPES, ...state.customRecipes],
            typicalDishesIns: TYPICAL_PERUVIAN_DISHES_INS,
          },
          pantryMatches,
        });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/household/reset') {
        const body = await readJsonBody(req);
        const code = String(body.householdCode || householdCode);
        const state = appStore.resetHousehold(code);
        const pantryMatches = matchRecipesByPantry(
          state.pantryIds,
          state.config.channel,
          state.customRecipes
        );
        sendJson(res, 200, { state, pantryMatches });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/household/demo') {
        const body = await readJsonBody(req);
        const code = String(body.householdCode || householdCode);
        const state = appStore.loadDemoHousehold(code);
        const pantryMatches = matchRecipesByPantry(
          state.pantryIds,
          state.config.channel,
          state.customRecipes
        );
        sendJson(res, 200, { state, pantryMatches });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/onboarding') {
        const body = await readJsonBody(req);
        const code = String(body.householdCode || householdCode);
        const state = appStore.updateConfigAndRegenerate(code, {
          primaryMotivation: body.primaryMotivation as never,
          profile: body.profile as never,
          weeklyBudgetPen: Number(body.weeklyBudgetPen) || 160,
          channel: (body.channel as never) || 'mercado',
          adults: Number(body.adults) || 1,
          children: Number(body.children) || 0,
          dietStyle: (body.dietStyle as never) || 'balanceada',
          allergies: Array.isArray(body.allergies) ? (body.allergies as never) : [],
          excludedIngredients: Array.isArray(body.excludedIngredients)
            ? (body.excludedIngredients as string[])
            : [],
          appliances: Array.isArray(body.appliances) ? (body.appliances as never) : ['cocina_gas'],
          mealPrepMode: Boolean(body.mealPrepMode),
        });
        const pantryMatches = matchRecipesByPantry(
          state.pantryIds,
          state.config.channel,
          state.customRecipes
        );
        sendJson(res, 200, { state, pantryMatches });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/plan/regenerate') {
        const body = await readJsonBody(req);
        const code = String(body.householdCode || householdCode);
        const state = appStore.regeneratePlan(code);
        sendJson(res, 200, { state });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/plan/swap') {
        const body = await readJsonBody(req);
        const code = String(body.householdCode || householdCode);
        const state = appStore.swapMeal(
          code,
          Number(body.dayIndex),
          body.slotType as MealSlotType,
          String(body.recipeId)
        );
        sendJson(res, 200, { state });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/plan/toggle-eaten') {
        const body = await readJsonBody(req);
        const code = String(body.householdCode || householdCode);
        const state = appStore.toggleMealEaten(
          code,
          Number(body.dayIndex),
          body.slotType as MealSlotType
        );
        sendJson(res, 200, { state });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/grocery/toggle') {
        const body = await readJsonBody(req);
        const code = String(body.householdCode || householdCode);
        const state = appStore.toggleGroceryChecked(code, String(body.ingredientId));
        sendJson(res, 200, { state });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/pantry') {
        const body = await readJsonBody(req);
        const code = String(body.householdCode || householdCode);
        let pantryIds: string[] = Array.isArray(body.pantryIds) ? (body.pantryIds as string[]) : [];
        if (typeof body.scanText === 'string' && body.scanText.trim().length > 0) {
          const detected = detectIngredientsFromText(body.scanText);
          pantryIds = [...new Set([...pantryIds, ...detected])];
        }
        const state = appStore.setPantry(code, pantryIds);
        const pantryMatches = matchRecipesByPantry(
          state.pantryIds,
          state.config.channel,
          state.customRecipes
        );
        sendJson(res, 200, { state, pantryMatches });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/recipes/import') {
        const body = await readJsonBody(req);
        const code = String(body.householdCode || householdCode);
        const recipe = parseImportedRecipe({
          title: String(body.title || ''),
          rawIngredientsText: String(body.rawIngredientsText || ''),
          rawStepsText: String(body.rawStepsText || ''),
          slotType: (body.slotType as MealSlotType) || 'almuerzo',
          sourceUrl: body.sourceUrl ? String(body.sourceUrl) : undefined,
        });
        const state = appStore.addCustomRecipe(code, recipe);
        sendJson(res, 200, { state, importedRecipe: recipe });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/diary/log') {
        const body = await readJsonBody(req);
        const code = String(body.householdCode || householdCode);
        const state = appStore.addFoodLog(code, {
          dateIso: appStore.getTodayIso(),
          slotType: (body.slotType as MealSlotType) || 'almuerzo',
          foodName: String(body.foodName || 'Comida registrada'),
          grams: Number(body.grams) || 250,
          kcal: Number(body.kcal) || 0,
          proteinG: Number(body.proteinG) || 0,
          carbsG: Number(body.carbsG) || 0,
          fatG: Number(body.fatG) || 0,
          source: (body.source as 'plan' | 'tpca_plato' | 'manual') || 'manual',
        });
        sendJson(res, 200, { state });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/diary/delete') {
        const body = await readJsonBody(req);
        const code = String(body.householdCode || householdCode);
        const state = appStore.deleteFoodLog(code, String(body.logId));
        sendJson(res, 200, { state });
        return;
      }

      if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html')) {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(renderWebAppHtml());
        return;
      }

      sendJson(res, 404, { error: 'Ruta no encontrada' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error interno';
      sendJson(res, 400, { error: message });
    }
  });
}

const isMainModule = process.argv[1] === fileURLToPath(import.meta.url);
if (isMainModule) {
  const server = createNeatEatAppServer(store);
  server.listen(PORT, HOST, () => {
    console.log(`NeatEat Perú MVP WebApp corriendo en http://${HOST}:${PORT}`);
  });
}
