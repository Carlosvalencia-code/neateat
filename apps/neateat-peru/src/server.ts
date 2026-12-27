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
  createCsrfToken,
  createInviteToken,
  createSessionActor,
  detectIngredientsFromText,
  encodeSessionCookieValue,
  evaluateEffectivePlanTier,
  hashInviteToken,
  hashPassword,
  HTTP_LIMITS,
  INVITE_TTL_SECONDS,
  isProductionRuntime,
  LEGAL_POLICY_VERSION,
  MANUAL_PLAN_CATALOG,
  matchRecipesByPantry,
  MIN_SESSION_SECRET_LENGTH,
  parseCookieHeader,
  parseImportedRecipe,
  PERUVIAN_INGREDIENTS,
  PERUVIAN_RECIPES,
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  StoreConfigError,
  toPublicAccountSummary,
  TYPICAL_PERUVIAN_DISHES_INS,
  validateAcceptInviteRequest,
  validateAnalyticsEventRequest,
  validateBootstrapQuery,
  validateConsentRequest,
  validateCreateSessionRequest,
  validateDeleteHouseholdRequest,
  validateDiaryDeleteRequest,
  validateDiaryLogRequest,
  validateGroceryToggleRequest,
  validateHouseholdOnlyRequest,
  validateImportRecipeRequest,
  validateLoginAccountRequest,
  validateOnboardingRequest,
  validatePantryUpdateRequest,
  validateRegisterAccountRequest,
  validateResetHouseholdRequest,
  validateSwapMealRequest,
  validateToggleMealEatenRequest,
  ValidationError,
  verifyCsrfToken,
  verifyPassword,
  verifySessionCookieValue,
  type AnalyticsEventName,
  type AnalyticsSafeMetadata,
  type HouseholdAction,
  type SessionActor,
} from '../../../packages/nutrition-core/src/index.ts';
import { NeatEatPeruStore, SupabaseStore, type INeatEatStore } from './storage.ts';
import { renderWebAppHtml } from './ui.ts';

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';
const MAX_PAYLOAD_BYTES = HTTP_LIMITS.maxPayloadBytes;

let defaultStoreInstance: INeatEatStore | null = null;
let defaultDbKind: 'supabase' | 'sqlite' = 'sqlite';
let ephemeralDevSecret: string | null = null;
let warnedEphemeralSecret = false;
const authAttemptBuckets = new Map<string, number[]>();
const AUTH_RATE_WINDOW_MS = 15 * 60 * 1000;
const AUTH_RATE_MAX_ATTEMPTS = 20;

function checkAuthRateLimit(req: IncomingMessage, keySuffix: string, nowMs: number): void {
  const forwarded = req.headers['x-forwarded-for'];
  const rawIp = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  const ip = (rawIp || req.socket?.remoteAddress || 'unknown').split(',')[0]?.trim() || 'unknown';
  const bucketKey = `${ip}|${keySuffix}`;
  const cutoff = nowMs - AUTH_RATE_WINDOW_MS;
  const recent = (authAttemptBuckets.get(bucketKey) || []).filter((ts) => ts > cutoff);
  if (recent.length >= AUTH_RATE_MAX_ATTEMPTS) {
    throw new ValidationError(
      'Demasiados intentos. Espera unos minutos e intenta nuevamente.',
      'RATE_LIMITED',
      429
    );
  }
  recent.push(nowMs);
  authAttemptBuckets.set(bucketKey, recent);
  if (authAttemptBuckets.size > 2000) {
    for (const [k, list] of authAttemptBuckets.entries()) {
      if (list.every((ts) => ts <= cutoff)) authAttemptBuckets.delete(k);
    }
  }
}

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

export function getDefaultStore(): { store: INeatEatStore; dbKind: 'supabase' | 'sqlite' } {
  if (!defaultStoreInstance) {
    const supabaseUrl = process.env.SUPABASE_URL?.trim();
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

    if (supabaseUrl && supabaseKey) {
      defaultStoreInstance = new SupabaseStore(supabaseUrl, supabaseKey);
      defaultDbKind = 'supabase';
    } else if (process.env.VERCEL || isProductionRuntime()) {
      // V3: Degradación explícita en lugar de fallback silencioso a :memory: compartido en deploy/prod.
      throw new StoreConfigError();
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
  if (isProductionRuntime()) {
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  }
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
  nowMs: number,
  allowBearerHeader = false
): SessionActor | null {
  const cookies = parseCookieHeader(req.headers.cookie);
  const fromCookie = verifySessionCookieValue(cookies[SESSION_COOKIE_NAME], secret, nowMs);
  if (fromCookie) {
    return fromCookie;
  }
  if (allowBearerHeader) {
    const authHeader = req.headers.authorization;
    if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
      return verifySessionCookieValue(authHeader.slice(7).trim(), secret, nowMs);
    }
  }
  return null;
}

function collectAllowedHosts(req: IncomingMessage): Set<string> {
  const allowed = new Set<string>();
  const addHost = (raw: string | string[] | undefined) => {
    if (!raw) return;
    const first = (Array.isArray(raw) ? raw[0] : raw).split(',')[0]?.trim().toLowerCase();
    if (first) allowed.add(first);
  };

  addHost(req.headers.host);
  if (!isProductionRuntime()) {
    addHost(req.headers['x-forwarded-host']);
  }

  for (const envHost of [
    process.env.VERCEL_URL,
    process.env.VERCEL_BRANCH_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
  ]) {
    const trimmed = envHost?.trim().toLowerCase();
    if (trimmed) {
      allowed.add(trimmed.replace(/^https?:\/\//, '').split('/')[0] || trimmed);
    }
  }

  const appUrl = process.env.APP_URL?.trim();
  if (appUrl) {
    try {
      allowed.add(new URL(appUrl).host.toLowerCase());
    } catch {
      // Ignorar APP_URL malformada
    }
  }
  return allowed;
}

function assertSameOriginIfPresent(req: IncomingMessage): void {
  const origin = req.headers.origin;
  const allowedHosts = collectAllowedHosts(req);
  if (!origin || allowedHosts.size === 0) return;
  try {
    const parsedOrigin = new URL(origin);
    if (!allowedHosts.has(parsedOrigin.host.toLowerCase())) {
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
  requireCsrf: boolean,
  allowBearerHeader = false
): SessionActor {
  const actor = getAuthenticatedActor(req, secret, nowMs, allowBearerHeader);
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

  const nowMs = options?.nowMs ? options.nowMs() : Date.now();
  const isProd = options?.isProduction ?? isProductionRuntime();
  const forwardedProto = Array.isArray(req.headers['x-forwarded-proto'])
    ? req.headers['x-forwarded-proto'][0]
    : req.headers['x-forwarded-proto'];
  const originHeader = typeof req.headers.origin === 'string' ? req.headers.origin : '';
  const appUrlHeader = process.env.APP_URL?.trim() || '';
  const isHttpsProxyPreview =
    !isProd &&
    ((typeof forwardedProto === 'string' &&
      forwardedProto.split(',')[0]?.trim().toLowerCase() === 'https') ||
      originHeader.startsWith('https://') ||
      appUrlHeader.startsWith('https://'));
  const allowBearerHeader = !isProd;
  const secureCookies = options?.secureCookies ?? (isProd || isHttpsProxyPreview);
  const cookieSameSite: 'Lax' | 'None' = isHttpsProxyPreview ? 'None' : 'Lax';

  try {
    let url: URL;
    try {
      url = new URL(req.url || '/', `http://${req.headers.host || HOST}`);
    } catch {
      throw new ValidationError('URL de solicitud inválida', 'INVALID_URL', 400);
    }
    const queryHousehold = url.searchParams.get('household') ?? '';

    if (req.method === 'GET' && url.pathname === '/api/health') {
      const resolved = injectedStore
        ? { store: injectedStore, dbKind: injectedStore instanceof SupabaseStore ? 'supabase' : 'sqlite' }
        : getDefaultStore();
      sendJson(res, 200, {
        status: 'ok',
        appId: BRAND_CONFIG.internalAppId,
        brand: BRAND_CONFIG.displayName,
        db: resolved.dbKind,
      });
      return;
    }

    if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html')) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(renderWebAppHtml());
      return;
    }

    // Catálogo público de solo lectura para modo visitante efímero en sessionStorage (sin PII ni escritura).
    if (req.method === 'GET' && url.pathname === '/api/public/catalog') {
      sendJson(res, 200, {
        catalog: {
          ingredients: PERUVIAN_INGREDIENTS,
          recipes: PERUVIAN_RECIPES,
          typicalDishesIns: TYPICAL_PERUVIAN_DISHES_INS,
        },
        plans: MANUAL_PLAN_CATALOG,
        policyVersion: LEGAL_POLICY_VERSION,
      });
      return;
    }

    const resolved = injectedStore
      ? { store: injectedStore, dbKind: injectedStore instanceof SupabaseStore ? 'supabase' : 'sqlite' }
      : getDefaultStore();
    const appStore = resolved.store;

    // Rutas de sesión: requieren SESSION_SECRET válido (fail-closed en producción).
    if (req.method === 'POST' && url.pathname === '/api/auth/session') {
      assertSameOriginIfPresent(req);
      const secret = resolveSessionSecret(options);
      const rawBody = await readJsonBody(req);
      const input = validateCreateSessionRequest(rawBody);

      let actor = getAuthenticatedActor(req, secret, nowMs, allowBearerHeader);
      let sessionCookieVal: string | null = null;
      if (!actor) {
        actor = createSessionActor(nowMs);
        sessionCookieVal = encodeSessionCookieValue(actor, secret);
        res.setHeader(
          'Set-Cookie',
          buildSessionCookieHeader(sessionCookieVal, {
            secure: secureCookies,
            sameSite: cookieSameSite,
          })
        );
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

      res.setHeader('Cache-Control', 'no-store');
      sendJson(res, 200, {
        actorId: actor.actorId,
        csrfToken: actor.csrfToken,
        householdCode: activeHouseholdCode,
        role: activeRole,
        expiresAt: new Date(actor.expiresAt * 1000).toISOString(),
        ...(isHttpsProxyPreview
          ? { previewSessionToken: sessionCookieVal ?? encodeSessionCookieValue(actor, secret) }
          : {}),
      });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/auth/logout') {
      assertSameOriginIfPresent(req);
      res.setHeader(
        'Set-Cookie',
        buildClearSessionCookieHeader({ secure: secureCookies, sameSite: cookieSameSite })
      );
      sendJson(res, 200, { status: 'signed_out' });
      return;
    }

    const secret = resolveSessionSecret(options);

    if (req.method === 'POST' && url.pathname === '/api/households/invites') {
      const actor = requireSession(req, secret, nowMs, true, allowBearerHeader);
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
      const actor = requireSession(req, secret, nowMs, true, allowBearerHeader);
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
      const actor = requireSession(req, secret, nowMs, false, allowBearerHeader);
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
      const actor = requireSession(req, secret, nowMs, true, allowBearerHeader);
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
      const actor = requireSession(req, secret, nowMs, true, allowBearerHeader);
      const rawBody = await readJsonBody(req);
      const input = validateResetHouseholdRequest(rawBody, queryHousehold);
      await requireHouseholdAccess(appStore, actor, input.householdCode, 'reset_household');

      const state = await appStore.resetHousehold(input.householdCode);
      sendJson(res, 200, { state });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/households/delete') {
      const actor = requireSession(req, secret, nowMs, true, allowBearerHeader);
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
      const actor = requireSession(req, secret, nowMs, false, allowBearerHeader);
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
      const actor = requireSession(req, secret, nowMs, true, allowBearerHeader);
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

    // V3: Consentimiento separado de analytics_events (PII/email en tabla dedicada).
    if (req.method === 'POST' && url.pathname === '/api/account/consent') {
      const actor = requireSession(req, secret, nowMs, true, allowBearerHeader);
      const rawBody = await readJsonBody(req);
      const input = validateConsentRequest(rawBody, queryHousehold);
      await requireHouseholdAccess(appStore, actor, input.householdCode, 'read');

      const nowIso = new Date(nowMs).toISOString();
      const saved = await appStore.saveHouseholdConsent({
        householdCode: input.householdCode,
        actorId: actor.actorId,
        email: input.email,
        termsPrivacyAccepted: true,
        termsPrivacyVersion: LEGAL_POLICY_VERSION,
        termsPrivacyAcceptedAt: nowIso,
        marketingOptIn: input.marketingOptIn,
        marketingOptInAt: input.marketingOptIn ? nowIso : null,
        marketingOptInSource: input.marketingOptIn ? 'signup_checkbox_v3' : null,
      });

      sendJson(res, 200, {
        saved: true,
        termsPrivacyVersion: saved.termsPrivacyVersion,
        termsPrivacyAcceptedAt: saved.termsPrivacyAcceptedAt,
        marketingOptIn: saved.marketingOptIn,
      });
      return;
    }

    // V3: Registro rápido e ingreso con correo + contraseña (hash scrypt), preservando el plan del hogar actual.
    if (req.method === 'POST' && url.pathname === '/api/account/register') {
      assertSameOriginIfPresent(req);
      const rawBody = await readJsonBody(req);
      const input = validateRegisterAccountRequest(rawBody);
      checkAuthRateLimit(req, `reg:${input.email}`, nowMs);

      const existingByEmail = await appStore.getUserAccountByEmail(input.email);
      if (existingByEmail) {
        throw new ValidationError(
          'Ya existe una cuenta con ese correo. Usa Ingresar.',
          'EMAIL_ALREADY_EXISTS',
          409,
          'email'
        );
      }

      let actor = getAuthenticatedActor(req, secret, nowMs, allowBearerHeader);
      const existingAccountForActor = actor
        ? await appStore.getUserAccountByActorId(actor.actorId)
        : null;
      if (!actor || existingAccountForActor) {
        actor = createSessionActor(nowMs);
      }

      const existingHouseholds = await appStore.listHouseholdsForActor(actor.actorId);
      const householdCode =
        existingHouseholds.length > 0
          ? existingHouseholds[0].householdCode
          : (await appStore.ensureHouseholdWithOwner(generateNewHouseholdCode(), actor.actorId))
              .householdCode;

      await appStore.ensureHousehold(householdCode);
      const nowIso = new Date(nowMs).toISOString();
      const passwordHash = await hashPassword(input.password);
      const savedAccount = await appStore.createUserAccount({
        email: input.email,
        actorId: actor.actorId,
        passwordHash,
        householdCode,
        createdAt: nowIso,
        updatedAt: nowIso,
      });

      await appStore.saveHouseholdConsent({
        householdCode,
        actorId: actor.actorId,
        email: input.email,
        termsPrivacyAccepted: true,
        termsPrivacyVersion: LEGAL_POLICY_VERSION,
        termsPrivacyAcceptedAt: nowIso,
        marketingOptIn: false,
        marketingOptInAt: null,
        marketingOptInSource: null,
      });

      const issuedAt = Math.floor(nowMs / 1000);
      const rotatedActor: SessionActor = {
        actorId: actor.actorId,
        csrfToken: createCsrfToken(),
        issuedAt,
        expiresAt: issuedAt + SESSION_TTL_SECONDS,
      };
      const sessionVal = encodeSessionCookieValue(rotatedActor, secret);
      res.setHeader(
        'Set-Cookie',
        buildSessionCookieHeader(sessionVal, {
          secure: secureCookies,
          sameSite: cookieSameSite,
        })
      );
      res.setHeader('Cache-Control', 'no-store');
      sendJson(res, 201, {
        account: toPublicAccountSummary(savedAccount),
        actorId: rotatedActor.actorId,
        csrfToken: rotatedActor.csrfToken,
        householdCode,
        role: 'owner',
        expiresAt: new Date(rotatedActor.expiresAt * 1000).toISOString(),
        ...(isHttpsProxyPreview ? { previewSessionToken: sessionVal } : {}),
      });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/account/login') {
      assertSameOriginIfPresent(req);
      const rawBody = await readJsonBody(req);
      const input = validateLoginAccountRequest(rawBody);
      checkAuthRateLimit(req, `login:${input.email}`, nowMs);

      const account = await appStore.getUserAccountByEmail(input.email);
      const passwordOk = account ? await verifyPassword(input.password, account.passwordHash) : false;
      if (!account || !passwordOk) {
        throw new AuthHttpError(401, 'INVALID_CREDENTIALS', 'Correo o contraseña incorrectos');
      }

      const issuedAt = Math.floor(nowMs / 1000);
      const sessionActor: SessionActor = {
        actorId: account.actorId,
        csrfToken: createCsrfToken(),
        issuedAt,
        expiresAt: issuedAt + SESSION_TTL_SECONDS,
      };
      const sessionVal = encodeSessionCookieValue(sessionActor, secret);
      res.setHeader(
        'Set-Cookie',
        buildSessionCookieHeader(sessionVal, {
          secure: secureCookies,
          sameSite: cookieSameSite,
        })
      );
      res.setHeader('Cache-Control', 'no-store');
      sendJson(res, 200, {
        account: toPublicAccountSummary(account),
        actorId: sessionActor.actorId,
        csrfToken: sessionActor.csrfToken,
        householdCode: account.householdCode,
        role: 'owner',
        expiresAt: new Date(sessionActor.expiresAt * 1000).toISOString(),
        ...(isHttpsProxyPreview ? { previewSessionToken: sessionVal } : {}),
      });
      return;
    }

    if (req.method === 'GET' && url.pathname === '/api/account/me') {
      const actor = getAuthenticatedActor(req, secret, nowMs, allowBearerHeader);
      if (!actor) {
        sendJson(res, 200, { authenticated: false, account: null });
        return;
      }
      const account = await appStore.getUserAccountByActorId(actor.actorId);
      sendJson(res, 200, {
        authenticated: Boolean(account),
        account: account ? toPublicAccountSummary(account) : null,
      });
      return;
    }

    // V3: Lectura de suscripción manual Yape/Plin (sin endpoint de escritura para clientes).
    if (req.method === 'GET' && url.pathname === '/api/account/subscription') {
      const actor = requireSession(req, secret, nowMs, false, allowBearerHeader);
      const householdCode = validateBootstrapQuery(url.searchParams.get('household'));
      await requireHouseholdAccess(appStore, actor, householdCode, 'read');

      const subscription = await appStore.getHouseholdSubscription(householdCode);
      const consent = await appStore.getHouseholdConsent(householdCode, actor.actorId);
      const account = await appStore.getUserAccountByActorId(actor.actorId);
      sendJson(res, 200, {
        subscription,
        effectivePlanTier: evaluateEffectivePlanTier(subscription, nowMs),
        plans: MANUAL_PLAN_CATALOG,
        consentRegistered: Boolean(consent),
        marketingOptIn: consent?.marketingOptIn ?? false,
        accountEmail: account?.email ?? null,
      });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/plan/regenerate') {
      const actor = requireSession(req, secret, nowMs, true, allowBearerHeader);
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
      const actor = requireSession(req, secret, nowMs, true, allowBearerHeader);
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
      const actor = requireSession(req, secret, nowMs, true, allowBearerHeader);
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
      const actor = requireSession(req, secret, nowMs, true, allowBearerHeader);
      const rawBody = await readJsonBody(req);
      const input = validateGroceryToggleRequest(rawBody, queryHousehold);
      await requireHouseholdAccess(appStore, actor, input.householdCode, 'mutate_grocery');

      const state = await appStore.toggleGroceryChecked(input.householdCode, input.ingredientId);
      sendJson(res, 200, { state });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/pantry') {
      const actor = requireSession(req, secret, nowMs, true, allowBearerHeader);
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
      const actor = requireSession(req, secret, nowMs, true, allowBearerHeader);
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
      const actor = requireSession(req, secret, nowMs, true, allowBearerHeader);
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
      const actor = requireSession(req, secret, nowMs, true, allowBearerHeader);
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
    if (err instanceof StoreConfigError) {
      sendJson(res, err.statusCode, { error: err.message, code: err.code });
      return;
    }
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
