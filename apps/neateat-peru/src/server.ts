import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  assertJsonStructureSafe,
  BRAND_CONFIG,
  detectIngredientsFromText,
  HTTP_LIMITS,
  matchRecipesByPantry,
  parseImportedRecipe,
  PERUVIAN_INGREDIENTS,
  PERUVIAN_RECIPES,
  TYPICAL_PERUVIAN_DISHES_INS,
  validateBootstrapQuery,
  validateDiaryDeleteRequest,
  validateDiaryLogRequest,
  validateGroceryToggleRequest,
  validateHouseholdOnlyRequest,
  validateImportRecipeRequest,
  validateOnboardingRequest,
  validatePantryUpdateRequest,
  validateSwapMealRequest,
  validateToggleMealEatenRequest,
  ValidationError,
} from '../../../packages/nutrition-core/src/index.ts';
import { NeatEatPeruStore, SupabaseStore, type INeatEatStore } from './storage.ts';
import { renderWebAppHtml } from './ui.ts';

const PORT = Number(process.env.PORT || 3010);
const HOST = process.env.HOST || '127.0.0.1';
const MAX_PAYLOAD_BYTES = HTTP_LIMITS.maxPayloadBytes;

let defaultStoreInstance: INeatEatStore | null = null;
let defaultDbKind: 'supabase' | 'sqlite' = 'sqlite';

export function getDefaultStore(): { store: INeatEatStore; dbKind: 'supabase' | 'sqlite' } {
  if (!defaultStoreInstance) {
    const supabaseUrl = process.env.SUPABASE_URL?.trim();
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

    if (supabaseUrl && supabaseKey) {
      defaultStoreInstance = new SupabaseStore(supabaseUrl, supabaseKey);
      defaultDbKind = 'supabase';
    } else if (process.env.VERCEL) {
      defaultStoreInstance = new NeatEatPeruStore(':memory:');
      defaultDbKind = 'sqlite';
    } else {
      const __dirname = dirname(fileURLToPath(import.meta.url));
      const DATA_DIR = join(__dirname, '..', 'data');
      mkdirSync(DATA_DIR, { recursive: true });
      const dbPath = process.env.NEATEAT_DB_PATH || join(DATA_DIR, 'neateat_peru.sqlite');
      defaultStoreInstance = new NeatEatPeruStore(dbPath);
      defaultDbKind = 'sqlite';
    }
  }
  return { store: defaultStoreInstance, dbKind: defaultDbKind };
}

function applySecurityHeaders(res: ServerResponse): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
}

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

function parseJsonText(rawText: string): unknown {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return {};
  }
  if (Buffer.byteLength(trimmed, 'utf8') > MAX_PAYLOAD_BYTES) {
    throw new ValidationError('Payload demasiado grande', 'PAYLOAD_TOO_LARGE', 413);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    throw new ValidationError('JSON inválido', 'INVALID_JSON', 400);
  }
  assertJsonStructureSafe(parsed);
  return parsed;
}

async function readJsonBody(req: IncomingMessage): Promise<unknown> {
  const contentType = req.headers['content-type'];
  if (typeof contentType === 'string' && contentType.trim().length > 0) {
    if (!contentType.toLowerCase().includes('application/json')) {
      throw new ValidationError(
        'Content-Type debe ser application/json',
        'UNSUPPORTED_MEDIA_TYPE',
        415
      );
    }
  }

  const contentLengthHeader = req.headers['content-length'];
  if (typeof contentLengthHeader === 'string' && contentLengthHeader.trim().length > 0) {
    const declaredLength = Number(contentLengthHeader);
    if (Number.isFinite(declaredLength) && declaredLength > MAX_PAYLOAD_BYTES) {
      throw new ValidationError('Payload demasiado grande', 'PAYLOAD_TOO_LARGE', 413);
    }
  }

  // En Vercel Serverless req.body puede venir pre-parseado; aplicar exactamente los mismos límites.
  const preParsed = (req as IncomingMessage & { body?: unknown }).body;
  if (preParsed !== undefined) {
    if (Buffer.isBuffer(preParsed)) {
      if (preParsed.length > MAX_PAYLOAD_BYTES) {
        throw new ValidationError('Payload demasiado grande', 'PAYLOAD_TOO_LARGE', 413);
      }
      return parseJsonText(preParsed.toString('utf8'));
    }
    if (typeof preParsed === 'string') {
      return parseJsonText(preParsed);
    }
    let serialized: string;
    try {
      serialized = JSON.stringify(preParsed);
    } catch {
      throw new ValidationError('JSON inválido', 'INVALID_JSON', 400);
    }
    if (typeof serialized !== 'string' || Buffer.byteLength(serialized, 'utf8') > MAX_PAYLOAD_BYTES) {
      throw new ValidationError('Payload demasiado grande', 'PAYLOAD_TOO_LARGE', 413);
    }
    assertJsonStructureSafe(preParsed);
    return preParsed;
  }

  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;
    let settled = false;

    req.on('data', (chunk: Buffer) => {
      if (settled) return;
      totalBytes += chunk.length;
      if (totalBytes > MAX_PAYLOAD_BYTES) {
        settled = true;
        reject(new ValidationError('Payload demasiado grande', 'PAYLOAD_TOO_LARGE', 413));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      if (settled) return;
      settled = true;
      try {
        resolve(parseJsonText(Buffer.concat(chunks).toString('utf8')));
      } catch (err) {
        reject(err);
      }
    });

    req.on('error', (err) => {
      if (settled) return;
      settled = true;
      reject(err);
    });
  });
}

export async function handleNeatEatRequest(
  req: IncomingMessage,
  res: ServerResponse,
  injectedStore?: INeatEatStore
): Promise<void> {
  applySecurityHeaders(res);

  const resolved = injectedStore
    ? { store: injectedStore, dbKind: injectedStore instanceof SupabaseStore ? 'supabase' : 'sqlite' }
    : getDefaultStore();
  const appStore = resolved.store;

  try {
    let url: URL;
    try {
      url = new URL(req.url || '/', `http://${req.headers.host || HOST}`);
    } catch {
      throw new ValidationError('URL de solicitud inválida', 'INVALID_URL', 400);
    }
    const queryHousehold = url.searchParams.get('household') ?? '';

    if (req.method === 'GET' && url.pathname === '/api/health') {
      sendJson(res, 200, {
        status: 'ok',
        appId: BRAND_CONFIG.internalAppId,
        brand: BRAND_CONFIG.displayName,
        db: resolved.dbKind,
      });
      return;
    }

    if (req.method === 'GET' && url.pathname === '/api/bootstrap') {
      const householdCode = validateBootstrapQuery(url.searchParams.get('household'));
      const state = await appStore.ensureHousehold(householdCode);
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

    if (req.method === 'POST' && url.pathname === '/api/onboarding') {
      const rawBody = await readJsonBody(req);
      const input = validateOnboardingRequest(rawBody, queryHousehold);
      const detectedPantry = input.pantryScanText
        ? detectIngredientsFromText(input.pantryScanText)
        : [];
      const mergedPantry = [...new Set([...input.pantryIds, ...detectedPantry])].slice(
        0,
        HTTP_LIMITS.maxPantryIds
      );

      const state = await appStore.updateConfigAndRegenerate(input.householdCode, {
        profile: input.profile,
        weeklyBudgetPen: input.weeklyBudgetPen,
        channel: input.channel,
        adults: input.adults,
        children: input.children,
        dietStyle: input.dietStyle,
        activeMealSlots: input.activeMealSlots,
        allergies: input.allergies,
        dislikedIngredients: input.dislikedIngredients,
        forbiddenFoodsCustom: input.forbiddenFoodsCustom,
        appliances: input.appliances,
        mealPrepMode: input.mealPrepMode,
        pantryIds: mergedPantry,
      });
      const pantryMatches = matchRecipesByPantry(
        state.pantryIds,
        state.config.channel,
        state.customRecipes
      );
      sendJson(res, 200, { state, pantryMatches });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/profile/reset') {
      const rawBody = await readJsonBody(req);
      const input = validateHouseholdOnlyRequest(rawBody, queryHousehold);
      const state = await appStore.resetHousehold(input.householdCode);
      sendJson(res, 200, { state });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/plan/regenerate') {
      const rawBody = await readJsonBody(req);
      const input = validateHouseholdOnlyRequest(rawBody, queryHousehold);
      const state = await appStore.regeneratePlan(input.householdCode);
      sendJson(res, 200, { state });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/plan/swap') {
      const rawBody = await readJsonBody(req);
      const input = validateSwapMealRequest(rawBody, queryHousehold);
      const state = await appStore.swapMeal(
        input.householdCode,
        input.dayIndex,
        input.slotType,
        input.recipeId
      );
      sendJson(res, 200, { state });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/plan/toggle-eaten') {
      const rawBody = await readJsonBody(req);
      const input = validateToggleMealEatenRequest(rawBody, queryHousehold);
      const state = await appStore.toggleMealEaten(
        input.householdCode,
        input.dayIndex,
        input.slotType,
        input.eaten
      );
      sendJson(res, 200, { state });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/grocery/toggle') {
      const rawBody = await readJsonBody(req);
      const input = validateGroceryToggleRequest(rawBody, queryHousehold);
      const state = await appStore.toggleGroceryChecked(input.householdCode, input.ingredientId);
      sendJson(res, 200, { state });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/pantry') {
      const rawBody = await readJsonBody(req);
      const input = validatePantryUpdateRequest(rawBody, queryHousehold);
      let pantryIds = input.pantryIds;
      if (input.scanText.length > 0) {
        const detected = detectIngredientsFromText(input.scanText);
        pantryIds = [...new Set([...pantryIds, ...detected])].slice(0, HTTP_LIMITS.maxPantryIds);
      }
      const state = await appStore.setPantry(input.householdCode, pantryIds);
      const pantryMatches = matchRecipesByPantry(
        state.pantryIds,
        state.config.channel,
        state.customRecipes
      );
      sendJson(res, 200, { state, pantryMatches });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/recipes/import') {
      const rawBody = await readJsonBody(req);
      const input = validateImportRecipeRequest(rawBody, queryHousehold);
      const existing = await appStore.ensureHousehold(input.householdCode);
      if (existing.customRecipes.length >= HTTP_LIMITS.maxCustomRecipesPerHousehold) {
        throw new ValidationError(
          `Se alcanzó el máximo de ${HTTP_LIMITS.maxCustomRecipesPerHousehold} recetas propias por hogar`,
          'RECIPE_LIMIT_EXCEEDED',
          422,
          'recipes'
        );
      }

      const recipe = parseImportedRecipe({
        title: input.title,
        rawIngredientsText: input.rawIngredientsText,
        rawStepsText: input.rawStepsText,
        slotTypes: input.slotTypes,
        sourceUrl: input.sourceUrl,
        videoUrl: input.videoUrl,
        blogUrl: input.blogUrl,
      });
      const state = await appStore.addCustomRecipe(input.householdCode, recipe);
      sendJson(res, 200, { state, importedRecipe: recipe });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/diary/log') {
      const rawBody = await readJsonBody(req);
      const input = validateDiaryLogRequest(rawBody, queryHousehold);
      const state = await appStore.addFoodLog(input.householdCode, {
        dateIso: appStore.getTodayIso(),
        slotType: input.slotType,
        foodName: input.foodName,
        grams: input.grams,
        kcal: input.kcal,
        proteinG: input.proteinG,
        carbsG: input.carbsG,
        fatG: input.fatG,
        source: input.source,
      });
      sendJson(res, 200, { state });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/diary/delete') {
      const rawBody = await readJsonBody(req);
      const input = validateDiaryDeleteRequest(rawBody, queryHousehold);
      const state = await appStore.deleteFoodLog(input.householdCode, input.logId);
      sendJson(res, 200, { state });
      return;
    }

    if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html')) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(renderWebAppHtml());
      return;
    }

    sendJson(res, 404, { error: 'Ruta no encontrada', code: 'NOT_FOUND' });
  } catch (err) {
    if (err instanceof ValidationError) {
      sendJson(res, err.statusCode, {
        error: err.message,
        code: err.code,
        ...(err.field ? { field: err.field } : {}),
      });
      return;
    }
    if (err instanceof Error && err.message === 'Receta no encontrada en el catálogo') {
      sendJson(res, 404, { error: 'Receta no encontrada', code: 'RECIPE_NOT_FOUND' });
      return;
    }
    sendJson(res, 500, { error: 'Error interno del servidor', code: 'INTERNAL_ERROR' });
  }
}

export function createNeatEatAppServer(appStore?: INeatEatStore) {
  return createServer((req: IncomingMessage, res: ServerResponse) => {
    void handleNeatEatRequest(req, res, appStore);
  });
}

const isMainModule = process.argv[1] === fileURLToPath(import.meta.url);
if (isMainModule) {
  const { store } = getDefaultStore();
  const server = createNeatEatAppServer(store);
  server.listen(PORT, HOST, () => {
    console.log(`${BRAND_CONFIG.displayName} (${BRAND_CONFIG.stageBadge}) corriendo en http://${HOST}:${PORT}`);
  });
}
