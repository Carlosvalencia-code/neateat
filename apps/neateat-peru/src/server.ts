import { randomBytes } from 'node:crypto';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  assertJsonStructureSafe,
  AuthConfigError,
  authorizeHouseholdAction,
  BRAND_CONFIG,
  buildAnalyticsEvent,
  buildClearSessionCookieHeader,
  buildSessionCookieHeader,
  createInviteToken,
  createSessionActor,
  detectIngredientsFromText,
  encodeSessionCookieValue,
  hashInviteToken,
  HTTP_LIMITS,
  INVITE_TTL_SECONDS,
  isProductionRuntime,
  matchRecipesByPantry,
  MIN_SESSION_SECRET_LENGTH,
  parseCookieHeader,
  parseImportedRecipe,
  PERUVIAN_INGREDIENTS,
  PERUVIAN_RECIPES,
  SESSION_COOKIE_NAME,
  TYPICAL_PERUVIAN_DISHES_INS,
  validateAcceptInviteRequest,
  validateAnalyticsEventRequest,
  validateBootstrapQuery,
  validateCreateSessionRequest,
  validateDeleteHouseholdRequest,
  validateDiaryDeleteRequest,
  validateDiaryLogRequest,
  validateGroceryToggleRequest,
  validateHouseholdOnlyRequest,
  validateImportRecipeRequest,
  validateOnboardingRequest,
  validatePantryUpdateRequest,
  validateResetHouseholdRequest,
  validateSwapMealRequest,
  validateToggleMealEatenRequest,
  ValidationError,
  verifyCsrfToken,
  verifySessionCookieValue,
  type AnalyticsEventName,
  type AnalyticsSafeMetadata,
  type HouseholdAction,
  type SessionActor,
} from '../../../packages/nutrition-core/src/index.ts';
import { NeatEatPeruStore, SupabaseStore, type INeatEatStore } from './storage.ts';
import { renderWebAppHtml } from './ui.ts';

const PORT = Number(process.env.PORT || 3010);
const HOST = process.env.HOST || '127.0.0.1';
const MAX_PAYLOAD_BYTES = HTTP_LIMITS.maxPayloadBytes;

let defaultStoreInstance: INeatEatStore | null = null;
let defaultDbKind: 'supabase' | 'sqlite' = 'sqlite';
let defaultDbFallbackReason: string | null = null;
let warnedMemoryFallback = false;
let ephemeralDevSecret: string | null = null;
let warnedEphemeralSecret = false;

export interface ServerRuntimeOptions {
  sessionSecret?: string;
  nowMs?: () => number;
  secureCookies?: boolean;
  isProduction?: boolean;
}

function resolveSessionSecret(options?: ServerRuntimeOptions): string {
  const isProd = options?.isProduction ?? isProductionRuntime();
  const raw = options?.sessionSecret ?? process.env.SESSION_SECRET ?? '';
  const trimmed = raw.trim();

  if (trimmed.length >= MIN_SESSION_SECRET_LENGTH) {
    return trimmed;
  }

  if (isProd) {
    throw new AuthConfigError();
  }

  if (!ephemeralDevSecret) {
    ephemeralDevSecret = randomBytes(32).toString('base64url');
    if (!warnedEphemeralSecret) {
      warnedEphemeralSecret = true;
      console.warn(
        '[AVISO DEV] SESSION_SECRET no configurado; usando clave efímera en memoria solo para desarrollo local.'
      );
    }
  }
  return ephemeralDevSecret;
}

export function getDefaultStore(): {
  store: INeatEatStore;
  dbKind: 'supabase' | 'sqlite';
  fallbackReason?: string | null;
} {
  if (!defaultStoreInstance) {
    const supabaseUrl = process.env.SUPABASE_URL?.trim();
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

    if (supabaseUrl && supabaseKey) {
      defaultStoreInstance = new SupabaseStore(supabaseUrl, supabaseKey);
      defaultDbKind = 'supabase';
      defaultDbFallbackReason = null;
    } else if (process.env.VERCEL) {
      const missing: string[] = [];
      if (!supabaseUrl) missing.push('SUPABASE_URL');
      if (!supabaseKey) missing.push('SUPABASE_SERVICE_ROLE_KEY');
      defaultDbFallbackReason = `missing_${missing.join('_and_').toLowerCase()}`;
      if (!warnedMemoryFallback) {
        warnedMemoryFallback = true;
        console.warn(
          `[AVISO DEPLOY] Persistencia degradada a SQLite en memoria (faltan variables de entorno: ${missing.join(', ')}).`
        );
      }
      defaultStoreInstance = new NeatEatPeruStore(':memory:');
      defaultDbKind = 'sqlite';
    } else {
      const __dirname = dirname(fileURLToPath(import.meta.url));
      const DATA_DIR = join(__dirname, '..', 'data');
      mkdirSync(DATA_DIR, { recursive: true });
      const dbPath = process.env.NEATEAT_DB_PATH || join(DATA_DIR, 'neateat_peru.sqlite');
      defaultStoreInstance = new NeatEatPeruStore(dbPath);
      defaultDbKind = 'sqlite';
      defaultDbFallbackReason = null;
    }
  }
  return {
    store: defaultStoreInstance,
    dbKind: defaultDbKind,
    fallbackReason: defaultDbFallbackReason,
  };
}

function applySecurityHeaders(res: ServerResponse): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Vary', 'Origin, Cookie');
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

function getAuthenticatedActor(
  req: IncomingMessage,
  secret: string,
  nowMs: number
): SessionActor | null {
  const cookies = parseCookieHeader(req.headers.cookie);
  return verifySessionCookieValue(cookies[SESSION_COOKIE_NAME], secret, nowMs);
}

function assertSameOriginIfPresent(req: IncomingMessage): void {
  const origin = req.headers.origin;
  const host = req.headers.host;
  if (!origin || !host) return;
  try {
    const parsedOrigin = new URL(origin);
    if (parsedOrigin.host !== host) {
      throw new ValidationError('Origen no permitido', 'ORIGIN_FORBIDDEN', 400);
    }
  } catch (err) {
    if (err instanceof ValidationError) throw err;
    throw new ValidationError('Origen inválido', 'ORIGIN_FORBIDDEN', 400);
  }
}

function requireSession(
  req: IncomingMessage,
  secret: string,
  nowMs: number,
  requireCsrf: boolean
): SessionActor {
  const actor = getAuthenticatedActor(req, secret, nowMs);
  if (!actor) {
    throw new AuthHttpError(401, 'UNAUTHENTICATED', 'Sesión requerida o expirada');
  }
  if (requireCsrf) {
    assertSameOriginIfPresent(req);
    const csrfHeader = req.headers['x-csrf-token'];
    const token = Array.isArray(csrfHeader) ? csrfHeader[0] : csrfHeader;
    if (!verifyCsrfToken(actor, token)) {
      throw new AuthHttpError(403, 'CSRF_INVALID', 'No autorizado');
    }
  }
  return actor;
}

class AuthHttpError extends Error {
  public readonly statusCode: 401 | 403;
  public readonly code: string;

  constructor(statusCode: 401 | 403, code: string, message: string) {
    super(message);
    this.name = 'AuthHttpError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

async function requireHouseholdAccess(
  appStore: INeatEatStore,
  actor: SessionActor,
  householdCode: string,
  action: HouseholdAction
): Promise<void> {
  const membership = await appStore.getHouseholdMembership(householdCode, actor.actorId);
  const decision = authorizeHouseholdAction(actor, membership, action);
  if (!decision.allowed) {
    throw new AuthHttpError(
      decision.statusCode,
      decision.code,
      decision.statusCode === 401 ? 'Sesión requerida o expirada' : 'No autorizado'
    );
  }
}

function generateNewHouseholdCode(): string {
  return `H-${randomBytes(4).toString('hex').toUpperCase()}`;
}

async function safeEmitAnalyticsEvent(
  appStore: INeatEatStore,
  householdCode: string,
  eventName: AnalyticsEventName,
  metadata: AnalyticsSafeMetadata,
  nowMs: number
): Promise<void> {
  try {
    const event = buildAnalyticsEvent({
      householdCode,
      eventName,
      localDateIso: appStore.getTodayIso(),
      metadata,
      nowIso: new Date(nowMs).toISOString(),
    });
    await appStore.recordAnalyticsEvent(event);
  } catch {
    // La analítica mínima nunca debe bloquear la operación principal del hogar.
  }
}

export async function handleNeatEatRequest(
  req: IncomingMessage,
  res: ServerResponse,
  injectedStore?: INeatEatStore,
  options?: ServerRuntimeOptions
): Promise<void> {
  applySecurityHeaders(res);

  const resolved = injectedStore
    ? {
        store: injectedStore,
        dbKind: injectedStore instanceof SupabaseStore ? 'supabase' : 'sqlite',
        fallbackReason: null,
      }
    : getDefaultStore();
  const appStore = resolved.store;
  const nowMs = options?.nowMs ? options.nowMs() : Date.now();
  const secureCookies = options?.secureCookies ?? (options?.isProduction ?? isProductionRuntime());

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
        status: resolved.fallbackReason ? 'degraded' : 'ok',
        appId: BRAND_CONFIG.internalAppId,
        brand: BRAND_CONFIG.displayName,
        db: resolved.dbKind,
        ...(resolved.fallbackReason ? { warning: resolved.fallbackReason } : {}),
      });
      return;
    }

    if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html')) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(renderWebAppHtml());
      return;
    }

    // Rutas de sesión: requieren SESSION_SECRET válido (fail-closed en producción).
    if (req.method === 'POST' && url.pathname === '/api/auth/session') {
      assertSameOriginIfPresent(req);
      const secret = resolveSessionSecret(options);
      const rawBody = await readJsonBody(req);
      const input = validateCreateSessionRequest(rawBody);

      let actor = getAuthenticatedActor(req, secret, nowMs);
      if (!actor) {
        actor = createSessionActor(nowMs);
        const cookieVal = encodeSessionCookieValue(actor, secret);
        res.setHeader('Set-Cookie', buildSessionCookieHeader(cookieVal, { secure: secureCookies }));
      }

      const existingHouseholds = await appStore.listHouseholdsForActor(actor.actorId);
      let activeHouseholdCode: string;
      let activeRole: 'owner' | 'member';

      if (input.householdCode) {
        const existingMembership = existingHouseholds.find(
          (m) => m.householdCode === input.householdCode
        );
        if (existingMembership) {
          activeHouseholdCode = existingMembership.householdCode;
          activeRole = existingMembership.role;
        } else {
          try {
            const created = await appStore.ensureHouseholdWithOwner(
              input.householdCode,
              actor.actorId
            );
            activeHouseholdCode = created.householdCode;
            activeRole = created.role;
          } catch (err) {
            if (err instanceof Error && err.message === 'HOUSEHOLD_ALREADY_OWNED') {
              throw new AuthHttpError(403, 'FORBIDDEN', 'No autorizado');
            }
            throw err;
          }
        }
      } else if (existingHouseholds.length > 0) {
        activeHouseholdCode = existingHouseholds[0].householdCode;
        activeRole = existingHouseholds[0].role;
      } else {
        const created = await appStore.ensureHouseholdWithOwner(
          generateNewHouseholdCode(),
          actor.actorId
        );
        activeHouseholdCode = created.householdCode;
        activeRole = created.role;
      }

      sendJson(res, 200, {
        actorId: actor.actorId,
        csrfToken: actor.csrfToken,
        householdCode: activeHouseholdCode,
        role: activeRole,
        expiresAt: new Date(actor.expiresAt * 1000).toISOString(),
      });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/auth/logout') {
      assertSameOriginIfPresent(req);
      res.setHeader('Set-Cookie', buildClearSessionCookieHeader({ secure: secureCookies }));
      sendJson(res, 200, { status: 'signed_out' });
      return;
    }

    const secret = resolveSessionSecret(options);

    if (req.method === 'POST' && url.pathname === '/api/households/invites') {
      const actor = requireSession(req, secret, nowMs, true);
      const rawBody = await readJsonBody(req);
      const input = validateHouseholdOnlyRequest(rawBody, queryHousehold);
      await requireHouseholdAccess(appStore, actor, input.householdCode, 'create_invite');

      const rawToken = createInviteToken();
      const tokenHash = hashInviteToken(rawToken);
      const createdAt = new Date(nowMs).toISOString();
      const expiresAt = new Date(nowMs + INVITE_TTL_SECONDS * 1000).toISOString();

      await appStore.createInviteRecord({
        tokenHash,
        householdCode: input.householdCode,
        createdByActorId: actor.actorId,
        expiresAt,
        usedAt: null,
        revokedAt: null,
        createdAt,
      });

      sendJson(res, 201, {
        householdCode: input.householdCode,
        inviteToken: rawToken,
        expiresAt,
      });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/households/invites/accept') {
      const actor = requireSession(req, secret, nowMs, true);
      const rawBody = await readJsonBody(req);
      const input = validateAcceptInviteRequest(rawBody);
      const tokenHash = hashInviteToken(input.token);
      const membership = await appStore.consumeInviteAtomically(
        tokenHash,
        actor.actorId,
        new Date(nowMs).toISOString()
      );
      if (!membership) {
        throw new ValidationError(
          'Invitación inválida, expirada o ya utilizada',
          'INVITE_INVALID_OR_EXPIRED',
          400
        );
      }
      sendJson(res, 200, {
        householdCode: membership.householdCode,
        role: membership.role,
      });
      return;
    }

    if (req.method === 'GET' && url.pathname === '/api/bootstrap') {
      const actor = requireSession(req, secret, nowMs, false);
      const householdCode = validateBootstrapQuery(url.searchParams.get('household'));
      await requireHouseholdAccess(appStore, actor, householdCode, 'read');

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
      const actor = requireSession(req, secret, nowMs, true);
      const rawBody = await readJsonBody(req);
      const input = validateOnboardingRequest(rawBody, queryHousehold);
      await requireHouseholdAccess(appStore, actor, input.householdCode, 'onboarding');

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
      await safeEmitAnalyticsEvent(
        appStore,
        input.householdCode,
        'onboarding_completed',
        { channel: input.channel, mealPrepMode: input.mealPrepMode },
        nowMs
      );
      await safeEmitAnalyticsEvent(
        appStore,
        input.householdCode,
        'plan_generated',
        { channel: input.channel, mealPrepMode: input.mealPrepMode },
        nowMs
      );
      sendJson(res, 200, { state, pantryMatches });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/profile/reset') {
      const actor = requireSession(req, secret, nowMs, true);
      const rawBody = await readJsonBody(req);
      const input = validateResetHouseholdRequest(rawBody, queryHousehold);
      await requireHouseholdAccess(appStore, actor, input.householdCode, 'reset_household');

      const state = await appStore.resetHousehold(input.householdCode);
      sendJson(res, 200, { state });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/households/delete') {
      const actor = requireSession(req, secret, nowMs, true);
      const rawBody = await readJsonBody(req);
      const input = validateDeleteHouseholdRequest(rawBody, queryHousehold);
      await requireHouseholdAccess(appStore, actor, input.householdCode, 'delete_household');

      const result = await appStore.deleteHousehold(input.householdCode);
      sendJson(res, 200, {
        householdCode: input.householdCode,
        deleted: result.deleted,
        alreadyDeleted: result.alreadyDeleted,
      });
      return;
    }

    if (req.method === 'GET' && url.pathname === '/api/groceries/export') {
      const actor = requireSession(req, secret, nowMs, false);
      const householdCode = validateBootstrapQuery(url.searchParams.get('household'));
      await requireHouseholdAccess(appStore, actor, householdCode, 'export_grocery');

      const state = await appStore.ensureHousehold(householdCode);
      const buyableItems = state.grocery.items.filter((it) => it.gramsToBuy > 0);
      const whatsappText =
        buyableItems.length > 0
          ? state.grocery.whatsappText
          : `🛒 *Lista Semanal ${BRAND_CONFIG.displayName}*\n\nNo hay compras pendientes en tu lista actual.`;

      await safeEmitAnalyticsEvent(
        appStore,
        householdCode,
        'grocery_list_exported',
        { format: 'whatsapp_text', itemCount: buyableItems.length, channel: state.config.channel },
        nowMs
      );

      sendJson(res, 200, {
        format: 'whatsapp_text',
        channel: state.config.channel,
        itemCount: buyableItems.length,
        isEmpty: buyableItems.length === 0,
        whatsappText,
      });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/analytics/event') {
      const actor = requireSession(req, secret, nowMs, true);
      const rawBody = await readJsonBody(req);
      const input = validateAnalyticsEventRequest(rawBody, queryHousehold);
      await requireHouseholdAccess(appStore, actor, input.householdCode, 'read');

      const event = buildAnalyticsEvent({
        householdCode: input.householdCode,
        eventName: input.eventName,
        localDateIso: appStore.getTodayIso(),
        metadata: input.metadata,
        nowIso: new Date(nowMs).toISOString(),
      });
      await appStore.recordAnalyticsEvent(event);
      sendJson(res, 201, {
        id: event.id,
        eventName: event.eventName,
        localDateIso: event.localDateIso,
      });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/plan/regenerate') {
      const actor = requireSession(req, secret, nowMs, true);
      const rawBody = await readJsonBody(req);
      const input = validateHouseholdOnlyRequest(rawBody, queryHousehold);
      await requireHouseholdAccess(appStore, actor, input.householdCode, 'mutate_plan');

      const state = await appStore.regeneratePlan(input.householdCode);
      await safeEmitAnalyticsEvent(
        appStore,
        input.householdCode,
        'plan_generated',
        { channel: state.config.channel, mealPrepMode: state.config.mealPrepMode },
        nowMs
      );
      sendJson(res, 200, { state });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/plan/swap') {
      const actor = requireSession(req, secret, nowMs, true);
      const rawBody = await readJsonBody(req);
      const input = validateSwapMealRequest(rawBody, queryHousehold);
      await requireHouseholdAccess(appStore, actor, input.householdCode, 'mutate_plan');

      const state = await appStore.swapMeal(
        input.householdCode,
        input.dayIndex,
        input.slotType,
        input.recipeId
      );
      await safeEmitAnalyticsEvent(
        appStore,
        input.householdCode,
        'meal_swapped',
        { slotType: input.slotType },
        nowMs
      );
      sendJson(res, 200, { state });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/plan/toggle-eaten') {
      const actor = requireSession(req, secret, nowMs, true);
      const rawBody = await readJsonBody(req);
      const input = validateToggleMealEatenRequest(rawBody, queryHousehold);
      await requireHouseholdAccess(appStore, actor, input.householdCode, 'mutate_plan');

      const beforeState = await appStore.getHouseholdState(input.householdCode);
      const beforeMeal = beforeState.plan.days
        .find((d) => d.dayIndex === input.dayIndex)
        ?.meals.find((m) => m.slotType === input.slotType);

      const state = await appStore.toggleMealEaten(
        input.householdCode,
        input.dayIndex,
        input.slotType,
        input.eaten
      );
      const afterMeal = state.plan.days
        .find((d) => d.dayIndex === input.dayIndex)
        ?.meals.find((m) => m.slotType === input.slotType);

      if (beforeMeal && afterMeal && beforeMeal.eaten !== afterMeal.eaten) {
        await safeEmitAnalyticsEvent(
          appStore,
          input.householdCode,
          afterMeal.eaten ? 'diary_log_created' : 'diary_log_reverted',
          { slotType: input.slotType, source: 'plan' },
          nowMs
        );
      }
      sendJson(res, 200, { state });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/grocery/toggle') {
      const actor = requireSession(req, secret, nowMs, true);
      const rawBody = await readJsonBody(req);
      const input = validateGroceryToggleRequest(rawBody, queryHousehold);
      await requireHouseholdAccess(appStore, actor, input.householdCode, 'mutate_grocery');

      const state = await appStore.toggleGroceryChecked(input.householdCode, input.ingredientId);
      sendJson(res, 200, { state });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/pantry') {
      const actor = requireSession(req, secret, nowMs, true);
      const rawBody = await readJsonBody(req);
      const input = validatePantryUpdateRequest(rawBody, queryHousehold);
      await requireHouseholdAccess(appStore, actor, input.householdCode, 'mutate_pantry');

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
      await safeEmitAnalyticsEvent(
        appStore,
        input.householdCode,
        'pantry_updated',
        { itemCount: state.pantryIds.length },
        nowMs
      );
      sendJson(res, 200, { state, pantryMatches });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/recipes/import') {
      const actor = requireSession(req, secret, nowMs, true);
      const rawBody = await readJsonBody(req);
      const input = validateImportRecipeRequest(rawBody, queryHousehold);
      await requireHouseholdAccess(appStore, actor, input.householdCode, 'import_recipe');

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
      const actor = requireSession(req, secret, nowMs, true);
      const rawBody = await readJsonBody(req);
      const input = validateDiaryLogRequest(rawBody, queryHousehold);
      await requireHouseholdAccess(appStore, actor, input.householdCode, 'mutate_diary');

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
      await safeEmitAnalyticsEvent(
        appStore,
        input.householdCode,
        'diary_log_created',
        { slotType: input.slotType, source: input.source },
        nowMs
      );
      sendJson(res, 200, { state });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/diary/delete') {
      const actor = requireSession(req, secret, nowMs, true);
      const rawBody = await readJsonBody(req);
      const input = validateDiaryDeleteRequest(rawBody, queryHousehold);
      await requireHouseholdAccess(appStore, actor, input.householdCode, 'mutate_diary');

      const state = await appStore.deleteFoodLog(input.householdCode, input.logId);
      await safeEmitAnalyticsEvent(
        appStore,
        input.householdCode,
        'diary_log_reverted',
        {},
        nowMs
      );
      sendJson(res, 200, { state });
      return;
    }

    sendJson(res, 404, { error: 'Ruta no encontrada', code: 'NOT_FOUND' });
  } catch (err) {
    if (err instanceof AuthConfigError) {
      sendJson(res, err.statusCode, { error: err.message, code: err.code });
      return;
    }
    if (err instanceof AuthHttpError) {
      sendJson(res, err.statusCode, { error: err.message, code: err.code });
      return;
    }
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

export function createNeatEatAppServer(appStore?: INeatEatStore, options?: ServerRuntimeOptions) {
  return createServer((req: IncomingMessage, res: ServerResponse) => {
    void handleNeatEatRequest(req, res, appStore, options);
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
