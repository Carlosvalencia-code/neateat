import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { createNeatEatAppServer, getDefaultStore, handleNeatEatRequest, type ServerRuntimeOptions } from '../src/server.ts';
import { NeatEatPeruStore } from '../src/storage.ts';
import { renderWebAppHtml } from '../src/ui.ts';
import {
  authorizeHouseholdAction,
  buildSessionCookieHeader,
  createSessionActor,
  encodeSessionCookieValue,
  evaluateEffectivePlanTier,
  hashInviteToken,
  HTTP_LIMITS,
  isInviteUsable,
  StoreConfigError,
  verifySessionCookieValue,
} from '../../../packages/nutrition-core/src/index.ts';

const TEST_SESSION_SECRET = 'test-only-hmac-secret-at-least-32-characters-long';

interface TestSession {
  cookie: string;
  csrfToken: string;
  actorId: string;
  householdCode: string;
  role: string;
}

async function createTestSession(baseUrl: string, householdCode?: string): Promise<TestSession> {
  const res = await fetch(`${baseUrl}/api/auth/session`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(householdCode ? { householdCode } : {}),
  });
  assert.equal(res.status, 200);
  const setCookie = res.headers.get('set-cookie') || '';
  const cookie = setCookie.split(';')[0];
  assert.ok(cookie.startsWith('kp_session='));
  const json = (await res.json()) as {
    actorId: string;
    csrfToken: string;
    householdCode: string;
    role: string;
  };
  return { cookie, ...json };
}

function authHeaders(session: TestSession, extra: Record<string, string> = {}): Record<string, string> {
  return {
    Cookie: session.cookie,
    'X-CSRF-Token': session.csrfToken,
    'Content-Type': 'application/json',
    ...extra,
  };
}

async function invokeHandlerWithPreParsedBody(
  method: string,
  url: string,
  body: unknown,
  headers: Record<string, string> = { host: 'localhost', 'content-type': 'application/json' },
  store?: NeatEatPeruStore,
  options: ServerRuntimeOptions = { sessionSecret: TEST_SESSION_SECRET, secureCookies: false }
): Promise<{ statusCode: number; json: Record<string, unknown>; setCookie?: string }> {
  const req = Object.assign(new EventEmitter(), { method, url, headers, body }) as unknown as IncomingMessage;
  let statusCode = 0;
  let rawBody = '';
  let setCookie: string | undefined;
  const res = {
    setHeader(name: string, val: string) {
      if (name.toLowerCase() === 'set-cookie') setCookie = val;
    },
    writeHead(code: number) {
      statusCode = code;
    },
    end(chunk?: string) {
      rawBody = chunk ?? '';
    },
  } as unknown as ServerResponse;

  await handleNeatEatRequest(req, res, store, options);
  return { statusCode, json: JSON.parse(rawBody) as Record<string, unknown>, setCookie };
}

describe('KuskaPlan Piloto WebApp API + Auth + SQLite (@neateat-peru/web)', () => {
  const testStore = new NeatEatPeruStore(':memory:');
  const server = createNeatEatAppServer(testStore, {
    sessionSecret: TEST_SESSION_SECRET,
    secureCookies: false,
  });
  let baseUrl = '';
  let primarySession: TestSession;

  before(async () => {
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => {
        const addr = server.address() as AddressInfo;
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
    primarySession = await createTestSession(baseUrl, 'USR-NUEVO1');
  });

  after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('Test 1: Usuario nuevo autenticado inicia sin datos falsos predeterminados (onboardingCompleted=false)', async () => {
    const bootRes = await fetch(`${baseUrl}/api/bootstrap?household=USR-NUEVO1`, {
      headers: { Cookie: primarySession.cookie },
    });
    assert.equal(bootRes.status, 200);
    const bootJson = (await bootRes.json()) as {
      state: {
        config: { onboardingCompleted: boolean; profile: { name: string } };
        plan: { days: unknown[] };
      };
    };
    assert.equal(bootJson.state.config.onboardingCompleted, false);
    assert.equal(bootJson.state.config.profile.name, '');
    assert.equal(bootJson.state.plan.days.length, 0);
  });

  it('Test 2: Onboarding completo con alergias, gustos, equipos, despensa previa y tiempos de comida', async () => {
    const onbRes = await fetch(`${baseUrl}/api/onboarding`, {
      method: 'POST',
      headers: authHeaders(primarySession),
      body: JSON.stringify({
        householdCode: 'USR-NUEVO1',
        weeklyBudgetPen: 210,
        channel: 'mercado',
        adults: 2,
        children: 0,
        dietStyle: 'balanceada',
        activeMealSlots: ['desayuno', 'almuerzo', 'cena'],
        allergies: ['mani', 'picante'],
        dislikedIngredients: ['palta'],
        forbiddenFoodsCustom: ['atun'],
        appliances: ['cocina_gas', 'sarten', 'air_fryer'],
        pantryIds: ['arroz'],
        pantryScanText: 'tengo pollo y papa amarilla',
        mealPrepMode: true,
        profile: {
          name: 'Mateo',
          sex: 'M',
          age: 31,
          weightKg: 76,
          heightCm: 175,
          activityLevel: 'moderado',
          goal: 'bajar_peso',
        },
      }),
    });
    assert.equal(onbRes.status, 200);
    const onbJson = (await onbRes.json()) as {
      state: {
        config: {
          onboardingCompleted: boolean;
          activeMealSlots: string[];
          dislikedIngredients: string[];
        };
        pantryIds: string[];
        plan: { days: Array<{ meals: Array<{ slotType: string }> }> };
      };
    };
    assert.equal(onbJson.state.config.onboardingCompleted, true);
    assert.equal(onbJson.state.plan.days.length, 7);
    assert.equal(onbJson.state.plan.days[0].meals.length, 3);
    assert.ok(onbJson.state.pantryIds.includes('arroz'));
    assert.ok(onbJson.state.pantryIds.includes('pollo_pechuga'));
  });

  it('Test 3: Importar receta propia guarda videoUrl y sourceUrl y /api/health responde ok', async () => {
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = (await healthRes.json()) as { status: string; db: string };
    assert.equal(healthJson.status, 'ok');
    assert.equal(healthJson.db, 'sqlite');

    const impRes = await fetch(`${baseUrl}/api/recipes/import`, {
      method: 'POST',
      headers: authHeaders(primarySession),
      body: JSON.stringify({
        householdCode: 'USR-NUEVO1',
        title: 'Saltado de vainitas fitness',
        slotTypes: ['almuerzo'],
        sourceUrl: 'https://recetasperuanas.pe/saltado-vainitas',
        videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        rawIngredientsText: '200g pollo, 1 papa amarilla, 1/2 cebolla roja',
        rawStepsText: '1. Saltear el pollo.\n2. Servir caliente.',
      }),
    });
    assert.equal(impRes.status, 200);
    const impJson = (await impRes.json()) as {
      importedRecipe: { videoUrl?: string; sourceUrl?: string };
    };
    assert.equal(impJson.importedRecipe.videoUrl, 'https://www.youtube.com/watch?v=dQw4w9WgXcQ');
    assert.equal(impJson.importedRecipe.sourceUrl, 'https://recetasperuanas.pe/saltado-vainitas');
  });

  it('Test 4: Rechaza householdCode inválido, perfil fuera de rango, enums inválidos y campos derivados', async () => {
    const badQuery = await fetch(`${baseUrl}/api/bootstrap?household=a$`, {
      headers: { Cookie: primarySession.cookie },
    });
    assert.equal(badQuery.status, 400);
    assert.equal(((await badQuery.json()) as { code: string }).code, 'INVALID_HOUSEHOLD');

    const badAge = await fetch(`${baseUrl}/api/onboarding`, {
      method: 'POST',
      headers: authHeaders(primarySession),
      body: JSON.stringify({
        householdCode: 'USR-NUEVO1',
        profile: {
          name: 'Test',
          sex: 'M',
          age: 10,
          weightKg: 70,
          heightCm: 170,
          activityLevel: 'moderado',
          goal: 'mantener',
        },
      }),
    });
    assert.equal(badAge.status, 400);
    assert.equal(((await badAge.json()) as { code: string }).code, 'NUMBER_OUT_OF_RANGE');

    const badEnum = await fetch(`${baseUrl}/api/onboarding`, {
      method: 'POST',
      headers: authHeaders(primarySession),
      body: JSON.stringify({
        householdCode: 'USR-NUEVO1',
        dietStyle: 'dieta_inventada',
        profile: {
          name: 'Test',
          sex: 'M',
          age: 28,
          weightKg: 70,
          heightCm: 170,
          activityLevel: 'moderado',
          goal: 'mantener',
        },
      }),
    });
    assert.equal(badEnum.status, 400);
    assert.equal(((await badEnum.json()) as { code: string }).code, 'INVALID_ENUM');

    const derivedInjection = await fetch(`${baseUrl}/api/onboarding`, {
      method: 'POST',
      headers: authHeaders(primarySession),
      body: JSON.stringify({
        householdCode: 'USR-NUEVO1',
        targets: { targetKcal: 9999 },
        clientState: { fake: true },
        profile: {
          name: 'Test',
          sex: 'F',
          age: 28,
          weightKg: 60,
          heightCm: 165,
          activityLevel: 'ligero',
          goal: 'mantener',
        },
      }),
    });
    assert.equal(derivedInjection.status, 400);
    assert.equal(((await derivedInjection.json()) as { code: string }).code, 'DERIVED_FIELD_NOT_ALLOWED');
  });

  it('Test 5: Valida swap, toggle-eaten, grocery, despensa, reset y diario (positivos, 4xx y 404)', async () => {
    const okRegen = await fetch(`${baseUrl}/api/plan/regenerate`, {
      method: 'POST',
      headers: authHeaders(primarySession),
      body: JSON.stringify({ householdCode: 'USR-NUEVO1' }),
    });
    assert.equal(okRegen.status, 200);

    const badReset = await fetch(`${baseUrl}/api/profile/reset`, {
      method: 'POST',
      headers: authHeaders(primarySession),
      body: JSON.stringify({ householdCode: 'USR-NUEVO1', extra: true }),
    });
    assert.equal(badReset.status, 400);

    const resetNoConfirm = await fetch(`${baseUrl}/api/profile/reset`, {
      method: 'POST',
      headers: authHeaders(primarySession),
      body: JSON.stringify({ householdCode: 'USR-NUEVO1' }),
    });
    assert.equal(resetNoConfirm.status, 400);
    assert.equal(((await resetNoConfirm.json()) as { code: string }).code, 'RESET_CONFIRMATION_REQUIRED');

    const badDay = await fetch(`${baseUrl}/api/plan/toggle-eaten`, {
      method: 'POST',
      headers: authHeaders(primarySession),
      body: JSON.stringify({ householdCode: 'USR-NUEVO1', dayIndex: 9, slotType: 'almuerzo' }),
    });
    assert.equal(badDay.status, 400);

    const missingRecipe = await fetch(`${baseUrl}/api/plan/swap`, {
      method: 'POST',
      headers: authHeaders(primarySession),
      body: JSON.stringify({
        householdCode: 'USR-NUEVO1',
        dayIndex: 0,
        slotType: 'almuerzo',
        recipeId: 'rec_inexistente_99',
      }),
    });
    assert.equal(missingRecipe.status, 404);

    const badPantry = await fetch(`${baseUrl}/api/pantry`, {
      method: 'POST',
      headers: authHeaders(primarySession),
      body: JSON.stringify({
        householdCode: 'USR-NUEVO1',
        scanText: 'x'.repeat(HTTP_LIMITS.scanTextMaxLen + 5),
      }),
    });
    assert.equal(badPantry.status, 400);
    assert.equal(((await badPantry.json()) as { code: string }).code, 'TEXT_TOO_LONG');

    const okGrocery = await fetch(`${baseUrl}/api/grocery/toggle`, {
      method: 'POST',
      headers: authHeaders(primarySession),
      body: JSON.stringify({ householdCode: 'USR-NUEVO1', ingredientId: 'arroz' }),
    });
    assert.equal(okGrocery.status, 200);

    const badDiary = await fetch(`${baseUrl}/api/diary/log`, {
      method: 'POST',
      headers: authHeaders(primarySession),
      body: JSON.stringify({
        householdCode: 'USR-NUEVO1',
        slotType: 'almuerzo',
        foodName: 'Ceviche',
        grams: 5000,
        kcal: 450,
      }),
    });
    assert.equal(badDiary.status, 400);
    assert.equal(((await badDiary.json()) as { code: string }).code, 'NUMBER_OUT_OF_RANGE');

    const badDelete = await fetch(`${baseUrl}/api/diary/delete`, {
      method: 'POST',
      headers: authHeaders(primarySession),
      body: JSON.stringify({ householdCode: 'USR-NUEVO1', logId: '../etc/passwd' }),
    });
    assert.equal(badDelete.status, 400);
    assert.equal(((await badDelete.json()) as { code: string }).code, 'INVALID_ID');
  });

  it('Test 6: Valida límites de recetas (URL, ingredientes y máximo por hogar)', async () => {
    const recSession = await createTestSession(baseUrl, 'USR-REC01');
    const badUrl = await fetch(`${baseUrl}/api/recipes/import`, {
      method: 'POST',
      headers: authHeaders(recSession),
      body: JSON.stringify({
        householdCode: 'USR-REC01',
        title: 'Receta insegura',
        slotTypes: ['cena'],
        videoUrl: 'javascript:alert(1)',
        rawIngredientsText: 'pollo',
      }),
    });
    assert.equal(badUrl.status, 400);
    assert.equal(((await badUrl.json()) as { code: string }).code, 'INVALID_URL_PROTOCOL');

    const tooManyIngs = await fetch(`${baseUrl}/api/recipes/import`, {
      method: 'POST',
      headers: authHeaders(recSession),
      body: JSON.stringify({
        householdCode: 'USR-REC01',
        title: 'Demasiados ingredientes',
        slotTypes: ['almuerzo'],
        rawIngredientsText: Array.from({ length: HTTP_LIMITS.recipeMaxIngredientLines + 1 }, (_, i) => `ing${i}`).join('\n'),
      }),
    });
    assert.equal(tooManyIngs.status, 400);
    assert.equal(((await tooManyIngs.json()) as { code: string }).code, 'TOO_MANY_INGREDIENTS');

    const limitStore = new NeatEatPeruStore(':memory:');
    const actor = createSessionActor();
    const limitCookie = `kp_session=${encodeSessionCookieValue(actor, TEST_SESSION_SECRET)}`;
    await limitStore.ensureHouseholdWithOwner('USR-LIM01', actor.actorId);
    for (let i = 0; i < HTTP_LIMITS.maxCustomRecipesPerHousehold; i += 1) {
      await limitStore.addCustomRecipe('USR-LIM01', {
        id: `custom_limit_${i}`,
        name: `Receta ${i}`,
        slotTypes: ['almuerzo'],
        cuisineTag: 'Receta Propia',
        description: 'Prueba',
        prepMin: 5,
        cookMin: 5,
        appliancesRequired: ['cocina_gas'],
        dietTags: ['balanceada'],
        processingLevel: 'natural',
        octogonos: [],
        kcal: 400,
        proteinG: 20,
        carbsG: 40,
        fatG: 15,
        fiberG: 4,
        ironMg: 1,
        steps: ['Paso 1'],
        ingredients: [{ ingredientId: 'pollo_pechuga', grams: 120, householdMeasure: '120g' }],
        imageEmoji: '📖',
        accentColor: '#65A30D',
      });
    }
    const overLimit = await invokeHandlerWithPreParsedBody(
      'POST',
      '/api/recipes/import',
      { householdCode: 'USR-LIM01', title: 'Receta 51', slotTypes: ['almuerzo'], rawIngredientsText: 'pollo' },
      { host: 'localhost', 'content-type': 'application/json', cookie: limitCookie, 'x-csrf-token': actor.csrfToken },
      limitStore
    );
    assert.equal(overLimit.statusCode, 422);
    assert.equal(overLimit.json.code, 'RECIPE_LIMIT_EXCEEDED');
  });

  it('Test 7: Aplica límites de payload (413), Media Type (415), profundidad y paridad con req.body de Vercel', async () => {
    const oversized = JSON.stringify({ householdCode: 'USR-NUEVO1', scanText: 'a'.repeat(HTTP_LIMITS.maxPayloadBytes + 200) });
    const bigStreamRes = await fetch(`${baseUrl}/api/pantry`, {
      method: 'POST',
      headers: authHeaders(primarySession),
      body: oversized,
    });
    assert.equal(bigStreamRes.status, 413);

    const bigPreParsed = await invokeHandlerWithPreParsedBody(
      'POST',
      '/api/pantry',
      { householdCode: 'USR-NUEVO1', scanText: 'a'.repeat(HTTP_LIMITS.maxPayloadBytes + 200) },
      { host: 'localhost', 'content-type': 'application/json', cookie: primarySession.cookie, 'x-csrf-token': primarySession.csrfToken },
      testStore
    );
    assert.equal(bigPreParsed.statusCode, 413);
    assert.equal(bigPreParsed.json.code, 'PAYLOAD_TOO_LARGE');

    const badMediaType = await fetch(`${baseUrl}/api/pantry`, {
      method: 'POST',
      headers: authHeaders(primarySession, { 'Content-Type': 'text/plain' }),
      body: 'pollo',
    });
    assert.equal(badMediaType.status, 415);

    const deepObj = { householdCode: 'USR-NUEVO1', a: { b: { c: { d: { e: { f: { g: 1 } } } } } } };
    const deepRes = await invokeHandlerWithPreParsedBody(
      'POST',
      '/api/onboarding',
      deepObj,
      { host: 'localhost', 'content-type': 'application/json', cookie: primarySession.cookie, 'x-csrf-token': primarySession.csrfToken },
      testStore
    );
    assert.equal(deepRes.statusCode, 400);
    assert.equal(deepRes.json.code, 'JSON_MAX_DEPTH_EXCEEDED');

    const protoBody = JSON.parse('{"householdCode":"USR-NUEVO1","__proto__":{"polluted":true}}');
    const protoRes = await invokeHandlerWithPreParsedBody(
      'POST',
      '/api/plan/regenerate',
      protoBody,
      { host: 'localhost', 'content-type': 'application/json', cookie: primarySession.cookie, 'x-csrf-token': primarySession.csrfToken },
      testStore
    );
    assert.equal(protoRes.statusCode, 400);
    assert.equal(protoRes.json.code, 'FORBIDDEN_KEY');

    const brokenStore = new NeatEatPeruStore(':memory:');
    const brokenActor = createSessionActor();
    await brokenStore.ensureHouseholdWithOwner('USR-ERR01', brokenActor.actorId);
    brokenStore.ensureHousehold = async () => {
      throw new Error('SECRET_INTERNAL_DB_URL=postgres://private');
    };
    const safe500 = await invokeHandlerWithPreParsedBody(
      'GET',
      '/api/bootstrap?household=USR-ERR01',
      undefined,
      { host: 'localhost', cookie: `kp_session=${encodeSessionCookieValue(brokenActor, TEST_SESSION_SECRET)}` },
      brokenStore
    );
    assert.equal(safe500.statusCode, 500);
    assert.equal(safe500.json.code, 'INTERNAL_ERROR');
    assert.ok(!JSON.stringify(safe500.json).includes('SECRET_INTERNAL_DB_URL'));
  });

  it('Test 8: Registro diario reversible, idempotente y con fecha local America/Lima inyectable', async () => {
    let fakeNow = new Date('2026-12-24T04:50:00Z'); // 2026-12-23 23:50 en Lima (día distinto a UTC)
    const clockStore = new NeatEatPeruStore(':memory:', () => fakeNow);
    const clockActor = createSessionActor(fakeNow.getTime());
    await clockStore.ensureHouseholdWithOwner('USR-DIA01', clockActor.actorId);
    const clockCookie = `kp_session=${encodeSessionCookieValue(clockActor, TEST_SESSION_SECRET, )}`;
    assert.equal(clockStore.getTodayIso(), '2026-12-23');

    await clockStore.updateConfigAndRegenerate('USR-DIA01', {
      profile: {
        name: 'Test',
        sex: 'F',
        age: 29,
        weightKg: 60,
        heightCm: 164,
        activityLevel: 'moderado',
        goal: 'mantener',
      },
      activeMealSlots: ['desayuno', 'almuerzo', 'cena'],
    });

    await clockStore.addFoodLog('USR-DIA01', {
      dateIso: '2026-12-23',
      slotType: 'snack',
      foodName: 'Manzana manual',
      grams: 150,
      kcal: 80,
      proteinG: 0.4,
      carbsG: 21,
      fatG: 0.2,
      source: 'manual',
    });

    await clockStore.toggleMealEaten('USR-DIA01', 0, 'desayuno', true);
    await clockStore.toggleMealEaten('USR-DIA01', 0, 'almuerzo', true);
    const afterDupMark = await clockStore.toggleMealEaten('USR-DIA01', 0, 'almuerzo', true);
    const lunchLogs = afterDupMark.todayLogs.filter((l) => l.slotType === 'almuerzo' && l.source === 'plan');
    assert.equal(lunchLogs.length, 1);
    assert.equal(lunchLogs[0].id, 'plan_USR-DIA01_d0_almuerzo');
    assert.equal(lunchLogs[0].dateIso, '2026-12-23');
    assert.equal(afterDupMark.todayLogs.length, 3);

    const httpUnmark = await invokeHandlerWithPreParsedBody(
      'POST',
      '/api/plan/toggle-eaten',
      { householdCode: 'USR-DIA01', dayIndex: 0, slotType: 'almuerzo', eaten: false },
      { host: 'localhost', 'content-type': 'application/json', cookie: clockCookie, 'x-csrf-token': clockActor.csrfToken },
      clockStore,
      { sessionSecret: TEST_SESSION_SECRET, secureCookies: false, nowMs: () => fakeNow.getTime() }
    );
    assert.equal(httpUnmark.statusCode, 200);

    const afterDupUnmark = await clockStore.toggleMealEaten('USR-DIA01', 0, 'almuerzo', false);
    assert.equal(afterDupUnmark.todayLogs.filter((l) => l.slotType === 'almuerzo').length, 0);
    assert.equal(afterDupUnmark.todayLogs.filter((l) => l.slotType === 'desayuno').length, 1);
    assert.equal(afterDupUnmark.todayLogs.filter((l) => l.source === 'manual').length, 1);
    const mealAfterUnmark = afterDupUnmark.plan.days[0].meals.find((m) => m.slotType === 'almuerzo');
    assert.equal(mealAfterUnmark?.eaten, false);
    assert.equal(mealAfterUnmark?.eatenLogId, undefined);

    fakeNow = new Date('2026-12-24T05:05:00Z');
    assert.equal(clockStore.getTodayIso(), '2026-12-24');
    const nextDayState = await clockStore.getHouseholdState('USR-DIA01');
    assert.equal(nextDayState.todayLogs.length, 0);

    await clockStore.toggleMealEaten('USR-DIA01', 0, 'desayuno', false);
    fakeNow = new Date('2026-12-24T04:55:00Z');
    const prevDayAfterRevert = await clockStore.getHouseholdState('USR-DIA01');
    assert.equal(prevDayAfterRevert.todayLogs.filter((l) => l.slotType === 'desayuno').length, 0);
    assert.equal(prevDayAfterRevert.todayLogs.filter((l) => l.source === 'manual').length, 1);

    const badEaten = await invokeHandlerWithPreParsedBody(
      'POST',
      '/api/plan/toggle-eaten',
      { householdCode: 'USR-DIA01', dayIndex: 0, slotType: 'almuerzo', eaten: 'si' },
      { host: 'localhost', 'content-type': 'application/json', cookie: clockCookie, 'x-csrf-token': clockActor.csrfToken },
      clockStore,
      { sessionSecret: TEST_SESSION_SECRET, secureCookies: false, nowMs: () => fakeNow.getTime() }
    );
    assert.equal(badEaten.statusCode, 400);
    assert.equal(badEaten.json.code, 'INVALID_BOOLEAN');
  });

  it('Test 9: TASK-005 — Sesión obligatoria (401), CSRF (403), aislamiento de hogares y sin fuga de existencia', async () => {
    // Sin sesión -> 401
    const noAuthRead = await fetch(`${baseUrl}/api/bootstrap?household=USR-NUEVO1`);
    assert.equal(noAuthRead.status, 401);
    const noAuthMut = await fetch(`${baseUrl}/api/plan/regenerate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ householdCode: 'USR-NUEVO1' }),
    });
    assert.equal(noAuthMut.status, 401);

    // Cookie manipulada -> 401
    const tamperedCookie = `${primarySession.cookie}tampered`;
    const tamperedRes = await fetch(`${baseUrl}/api/bootstrap?household=USR-NUEVO1`, {
      headers: { Cookie: tamperedCookie },
    });
    assert.equal(tamperedRes.status, 401);

    // CSRF faltante o inválido -> 403
    const missingCsrf = await fetch(`${baseUrl}/api/plan/regenerate`, {
      method: 'POST',
      headers: { Cookie: primarySession.cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ householdCode: 'USR-NUEVO1' }),
    });
    assert.equal(missingCsrf.status, 403);
    assert.equal(((await missingCsrf.json()) as { code: string }).code, 'CSRF_INVALID');

    // Segundo usuario no puede leer, editar, resetear ni apropiarse de hogar ajeno
    const attacker = await createTestSession(baseUrl);
    const readOther = await fetch(`${baseUrl}/api/bootstrap?household=USR-NUEVO1`, {
      headers: { Cookie: attacker.cookie },
    });
    assert.equal(readOther.status, 403);
    const readOtherBody = (await readOther.json()) as { error: string; code: string };

    // Hogar inexistente devuelve EXACTAMENTE el mismo error genérico (sin fuga de existencia)
    const readNonExistent = await fetch(`${baseUrl}/api/bootstrap?household=USR-NOEXIST99`, {
      headers: { Cookie: attacker.cookie },
    });
    assert.equal(readNonExistent.status, 403);
    const readNonExistentBody = (await readNonExistent.json()) as { error: string; code: string };
    assert.deepEqual(readOtherBody, readNonExistentBody);

    const mutateOther = await fetch(`${baseUrl}/api/pantry`, {
      method: 'POST',
      headers: authHeaders(attacker),
      body: JSON.stringify({ householdCode: 'USR-NUEVO1', pantryIds: ['pollo_pechuga'] }),
    });
    assert.equal(mutateOther.status, 403);

    const resetOther = await fetch(`${baseUrl}/api/profile/reset`, {
      method: 'POST',
      headers: authHeaders(attacker),
      body: JSON.stringify({ householdCode: 'USR-NUEVO1', confirmReset: true }),
    });
    assert.equal(resetOther.status, 403);

    // Intento de reclamar hogar ya existente vía /api/auth/session -> 403
    const stealSession = await fetch(`${baseUrl}/api/auth/session`, {
      method: 'POST',
      headers: { Cookie: attacker.cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ householdCode: 'USR-NUEVO1' }),
    });
    assert.equal(stealSession.status, 403);

    // clientState manipulado no altera ownership ni permisos
    const clientStateAttack = await fetch(`${baseUrl}/api/onboarding`, {
      method: 'POST',
      headers: authHeaders(attacker),
      body: JSON.stringify({
        householdCode: attacker.householdCode,
        clientState: { role: 'owner', householdCode: 'USR-NUEVO1' },
        profile: {
          name: 'Attacker',
          sex: 'M',
          age: 25,
          weightKg: 70,
          heightCm: 175,
          activityLevel: 'ligero',
          goal: 'mantener',
        },
      }),
    });
    assert.equal(clientStateAttack.status, 400);
    assert.equal(((await clientStateAttack.json()) as { code: string }).code, 'DERIVED_FIELD_NOT_ALLOWED');
  });

  it('Test 10: TASK-005 — Invitaciones con hash SHA-256 (válida, expirada, reutilizada, revocada y rol member)', async () => {
    let fakeNowMs = Date.parse('2026-12-23T18:00:00Z');
    const invStore = new NeatEatPeruStore(':memory:', () => new Date(fakeNowMs));
    const owner = createSessionActor(fakeNowMs);
    const member = createSessionActor(fakeNowMs);
    await invStore.ensureHouseholdWithOwner('USR-INV01', owner.actorId);
    const opts: ServerRuntimeOptions = {
      sessionSecret: TEST_SESSION_SECRET,
      secureCookies: false,
      nowMs: () => fakeNowMs,
    };
    const ownerHeaders = {
      host: 'localhost',
      'content-type': 'application/json',
      cookie: `kp_session=${encodeSessionCookieValue(owner, TEST_SESSION_SECRET)}`,
      'x-csrf-token': owner.csrfToken,
    };
    const memberHeaders = {
      host: 'localhost',
      'content-type': 'application/json',
      cookie: `kp_session=${encodeSessionCookieValue(member, TEST_SESSION_SECRET)}`,
      'x-csrf-token': member.csrfToken,
    };

    // Owner crea invitación válida
    const createRes = await invokeHandlerWithPreParsedBody(
      'POST',
      '/api/households/invites',
      { householdCode: 'USR-INV01' },
      ownerHeaders,
      invStore,
      opts
    );
    assert.equal(createRes.statusCode, 201);
    const rawToken = String(createRes.json.inviteToken);
    assert.ok(rawToken.length >= 32);

    // Invitación manipulada -> 400
    const badTokenRes = await invokeHandlerWithPreParsedBody(
      'POST',
      '/api/households/invites/accept',
      { token: `${rawToken.slice(0, -1)}Z` },
      memberHeaders,
      invStore,
      opts
    );
    assert.equal(badTokenRes.statusCode, 400);
    assert.equal(badTokenRes.json.code, 'INVITE_INVALID_OR_EXPIRED');

    // Member acepta invitación válida
    const acceptRes = await invokeHandlerWithPreParsedBody(
      'POST',
      '/api/households/invites/accept',
      { token: rawToken },
      memberHeaders,
      invStore,
      opts
    );
    assert.equal(acceptRes.statusCode, 200);
    assert.equal(acceptRes.json.householdCode, 'USR-INV01');
    assert.equal(acceptRes.json.role, 'member');

    // Reutilizar el mismo token -> rechazado
    const reuseRes = await invokeHandlerWithPreParsedBody(
      'POST',
      '/api/households/invites/accept',
      { token: rawToken },
      memberHeaders,
      invStore,
      opts
    );
    assert.equal(reuseRes.statusCode, 400);

    // Member puede leer el hogar pero NO resetear ni crear nuevas invitaciones
    const memberRead = await invokeHandlerWithPreParsedBody(
      'GET',
      '/api/bootstrap?household=USR-INV01',
      undefined,
      { host: 'localhost', cookie: memberHeaders.cookie },
      invStore,
      opts
    );
    assert.equal(memberRead.statusCode, 200);

    const memberReset = await invokeHandlerWithPreParsedBody(
      'POST',
      '/api/profile/reset',
      { householdCode: 'USR-INV01', confirmReset: true },
      memberHeaders,
      invStore,
      opts
    );
    assert.equal(memberReset.statusCode, 403);

    const memberInvite = await invokeHandlerWithPreParsedBody(
      'POST',
      '/api/households/invites',
      { householdCode: 'USR-INV01' },
      memberHeaders,
      invStore,
      opts
    );
    assert.equal(memberInvite.statusCode, 403);

    // Expiración de token (avanzar 25h)
    const expRes = await invokeHandlerWithPreParsedBody(
      'POST',
      '/api/households/invites',
      { householdCode: 'USR-INV01' },
      ownerHeaders,
      invStore,
      opts
    );
    const expToken = String(expRes.json.inviteToken);
    fakeNowMs += 25 * 60 * 60 * 1000;
    const expiredAccept = await invokeHandlerWithPreParsedBody(
      'POST',
      '/api/households/invites/accept',
      { token: expToken },
      memberHeaders,
      invStore,
      opts
    );
    assert.equal(expiredAccept.statusCode, 400);

    // Fail-closed en producción si falta SESSION_SECRET
    const prodNoSecret = await invokeHandlerWithPreParsedBody(
      'POST',
      '/api/auth/session',
      {},
      { host: 'localhost', 'content-type': 'application/json' },
      invStore,
      { isProduction: true, sessionSecret: '' }
    );
    assert.equal(prodNoSecret.statusCode, 503);
    assert.equal(prodNoSecret.json.code, 'AUTH_NOT_CONFIGURED');

    // Pruebas unitarias puras de auth.ts
    assert.equal(verifySessionCookieValue('bad.sig', TEST_SESSION_SECRET), null);
    assert.equal(authorizeHouseholdAction(null, null, 'read').allowed, false);
    const revokedHash = hashInviteToken('sample-token-value-1234567890');
    assert.equal(
      isInviteUsable({
        tokenHash: revokedHash,
        householdCode: 'USR-INV01',
        createdByActorId: owner.actorId,
        expiresAt: new Date(fakeNowMs + 60_000).toISOString(),
        usedAt: null,
        revokedAt: new Date(fakeNowMs).toISOString(),
        createdAt: new Date(fakeNowMs).toISOString(),
      }),
      false
    );
  });

  it('Test 11: TASK-006 — Analítica mínima seudónima, exportación WhatsApp y borrado idempotente', async () => {
    const t6Store = new NeatEatPeruStore(':memory:');
    const owner = createSessionActor();
    const member = createSessionActor();
    const outsider = createSessionActor();
    await t6Store.ensureHouseholdWithOwner('USR-T6H01', owner.actorId);
    await t6Store.addHouseholdMember('USR-T6H01', member.actorId, 'member');
    await t6Store.ensureHouseholdWithOwner('USR-T6H02', outsider.actorId);

    const opts: ServerRuntimeOptions = { sessionSecret: TEST_SESSION_SECRET, secureCookies: false };
    const mkHeaders = (a: typeof owner) => ({
      host: 'localhost',
      'content-type': 'application/json',
      cookie: `kp_session=${encodeSessionCookieValue(a, TEST_SESSION_SECRET)}`,
      'x-csrf-token': a.csrfToken,
    });

    // 1. Exportación con lista vacía (sin plan generado aún)
    const emptyExport = await invokeHandlerWithPreParsedBody(
      'GET',
      '/api/groceries/export?household=USR-T6H01',
      undefined,
      { host: 'localhost', cookie: mkHeaders(owner).cookie },
      t6Store,
      opts
    );
    assert.equal(emptyExport.statusCode, 200);
    assert.equal(emptyExport.json.format, 'whatsapp_text');
    assert.equal(emptyExport.json.isEmpty, true);
    assert.equal(emptyExport.json.itemCount, 0);
    assert.ok(String(emptyExport.json.whatsappText).includes('No hay compras pendientes'));

    // 2. Evento válido seudónimo (sin householdCode ni PII en BD)
    const validEvt = await invokeHandlerWithPreParsedBody(
      'POST',
      '/api/analytics/event',
      {
        householdCode: 'USR-T6H01',
        eventName: 'onboarding_started',
        metadata: { channel: 'mercado', mealPrepMode: true },
      },
      mkHeaders(owner),
      t6Store,
      opts
    );
    assert.equal(validEvt.statusCode, 201);
    assert.equal(validEvt.json.eventName, 'onboarding_started');

    const storedEvents = await t6Store.listAnalyticsEvents();
    assert.ok(storedEvents.length >= 2); // grocery_list_exported + onboarding_started
    const serializedEvents = JSON.stringify(storedEvents);
    assert.ok(!serializedEvents.includes('USR-T6H01'));
    assert.ok(!serializedEvents.includes(owner.actorId));
    assert.ok(storedEvents.every((e) => e.pseudonymousId.startsWith('ps_')));

    // 3. Eventos con datos sensibles rechazados explícitamente
    for (const badMeta of [
      { peso: 72 },
      { weightKg: 72 },
      { talla: 170 },
      { edad: 30 },
      { alergias: 'mani' },
      { macros: '2000' },
      { foodName: 'pollo' },
      { email: 'x@example.com' },
    ]) {
      const res = await invokeHandlerWithPreParsedBody(
        'POST',
        '/api/analytics/event',
        { householdCode: 'USR-T6H01', eventName: 'grocery_list_opened', metadata: badMeta },
        mkHeaders(owner),
        t6Store,
        opts
      );
      assert.equal(res.statusCode, 400);
      assert.equal(res.json.code, 'SENSITIVE_FIELD_FORBIDDEN');
    }

    // 4. Evento con metadata excesiva rechazado
    const tooManyMeta = await invokeHandlerWithPreParsedBody(
      'POST',
      '/api/analytics/event',
      {
        householdCode: 'USR-T6H01',
        eventName: 'grocery_list_opened',
        metadata: { a: 1, b: 2, c: 3, d: 4, e: 5 },
      },
      mkHeaders(owner),
      t6Store,
      opts
    );
    assert.equal(tooManyMeta.statusCode, 400);
    assert.equal(tooManyMeta.json.code, 'METADATA_TOO_LARGE');

    // 5. Payload excesivo en analítica -> 413
    const hugeEvt = await invokeHandlerWithPreParsedBody(
      'POST',
      '/api/analytics/event',
      {
        householdCode: 'USR-T6H01',
        eventName: 'grocery_list_opened',
        metadata: { channel: 'x'.repeat(HTTP_LIMITS.maxPayloadBytes + 50) },
      },
      mkHeaders(owner),
      t6Store,
      opts
    );
    assert.equal(hugeEvt.statusCode, 413);

    // 6. Usuario no autorizado intentando exportar o borrar hogar ajeno -> 403
    const unauthExport = await invokeHandlerWithPreParsedBody(
      'GET',
      '/api/groceries/export?household=USR-T6H01',
      undefined,
      { host: 'localhost', cookie: mkHeaders(outsider).cookie },
      t6Store,
      opts
    );
    assert.equal(unauthExport.statusCode, 403);

    const unauthDelete = await invokeHandlerWithPreParsedBody(
      'POST',
      '/api/households/delete',
      { householdCode: 'USR-T6H01', confirmDelete: true },
      mkHeaders(outsider),
      t6Store,
      opts
    );
    assert.equal(unauthDelete.statusCode, 403);

    // Member tampoco puede borrar el hogar -> 403
    const memberDelete = await invokeHandlerWithPreParsedBody(
      'POST',
      '/api/households/delete',
      { householdCode: 'USR-T6H01', confirmDelete: true },
      mkHeaders(member),
      t6Store,
      opts
    );
    assert.equal(memberDelete.statusCode, 403);

    // 7. Confirmación ausente -> 400 DELETE_CONFIRMATION_REQUIRED
    const noConfirmDelete = await invokeHandlerWithPreParsedBody(
      'POST',
      '/api/households/delete',
      { householdCode: 'USR-T6H01' },
      mkHeaders(owner),
      t6Store,
      opts
    );
    assert.equal(noConfirmDelete.statusCode, 400);
    assert.equal(noConfirmDelete.json.code, 'DELETE_CONFIRMATION_REQUIRED');

    // 8. Owner borra su hogar -> 200; datos y membresías eliminados
    const ownerDelete = await invokeHandlerWithPreParsedBody(
      'POST',
      '/api/households/delete',
      { householdCode: 'USR-T6H01', confirmDelete: true },
      mkHeaders(owner),
      t6Store,
      opts
    );
    assert.equal(ownerDelete.statusCode, 200);
    assert.equal(ownerDelete.json.deleted, true);
    assert.equal(ownerDelete.json.alreadyDeleted, false);
    assert.equal(await t6Store.getHouseholdMembership('USR-T6H01', owner.actorId), null);
    assert.equal(await t6Store.getHouseholdMembership('USR-T6H01', member.actorId), null);

    // 9. Doble borrado: store es idempotente y HTTP responde 403 (propiedad ya eliminada, sin fuga)
    const httpSecondDelete = await invokeHandlerWithPreParsedBody(
      'POST',
      '/api/households/delete',
      { householdCode: 'USR-T6H01', confirmDelete: true },
      mkHeaders(owner),
      t6Store,
      opts
    );
    assert.equal(httpSecondDelete.statusCode, 403);

    const storeSecondDelete = await t6Store.deleteHousehold('USR-T6H01');
    assert.equal(storeSecondDelete.deleted, false);
    assert.equal(storeSecondDelete.alreadyDeleted, true);

    // 10. TASK-004B — swapMeal sobre una comida ya consumida revierte exactamente su log previo
    const swapStore = new NeatEatPeruStore(':memory:');
    await swapStore.updateConfigAndRegenerate('USR-SWP01', {
      profile: {
        name: 'Test',
        sex: 'M',
        age: 30,
        weightKg: 74,
        heightCm: 174,
        activityLevel: 'moderado',
        goal: 'mantener',
      },
      activeMealSlots: ['desayuno', 'almuerzo', 'cena'],
    });
    const marked = await swapStore.toggleMealEaten('USR-SWP01', 0, 'almuerzo', true);
    assert.equal(marked.todayLogs.filter((l) => l.slotType === 'almuerzo').length, 1);

    const afterSwap = await swapStore.swapMeal('USR-SWP01', 0, 'almuerzo', 'rec_pollo_plancha_quinua_palta');
    assert.equal(afterSwap.todayLogs.filter((l) => l.slotType === 'almuerzo').length, 0);
    const swappedMeal = afterSwap.plan.days[0].meals.find((m) => m.slotType === 'almuerzo');
    assert.equal(swappedMeal?.eaten, false);
    assert.equal(swappedMeal?.eatenLogId, undefined);
  });

  it('Test 12: v3 — StoreConfigError explícito, modo visitante sessionStorage, consentimiento separado y suscripción manual Yape/Plin', async () => {
    // 1. getDefaultStore falla explícitamente sin credenciales en VERCEL (sin fallback :memory: silencioso)
    const prevVercel = process.env.VERCEL;
    const prevSupaUrl = process.env.SUPABASE_URL;
    const prevSupaKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    try {
      process.env.VERCEL = '1';
      delete process.env.SUPABASE_URL;
      delete process.env.SUPABASE_SERVICE_ROLE_KEY;
      assert.throws(() => getDefaultStore(), StoreConfigError);
    } finally {
      if (prevVercel === undefined) delete process.env.VERCEL;
      else process.env.VERCEL = prevVercel;
      if (prevSupaUrl === undefined) delete process.env.SUPABASE_URL;
      else process.env.SUPABASE_URL = prevSupaUrl;
      if (prevSupaKey === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
      else process.env.SUPABASE_SERVICE_ROLE_KEY = prevSupaKey;
    }

    // 2. Catálogo público de solo lectura disponible para modo visitante efímero
    const v3Store = new NeatEatPeruStore(':memory:');
    const pubCat = await invokeHandlerWithPreParsedBody('GET', '/api/public/catalog', undefined, { host: 'localhost' }, v3Store);
    assert.equal(pubCat.statusCode, 200);
    assert.ok(Array.isArray((pubCat.json.catalog as { ingredients: unknown[] }).ingredients));
    assert.ok(Array.isArray(pubCat.json.plans));

    // 3. Consentimiento separado de analytics_events (requiere sesión + CSRF + términos)
    const owner = createSessionActor();
    await v3Store.ensureHouseholdWithOwner('USR-V3H01', owner.actorId);
    const other = createSessionActor();
    await v3Store.ensureHouseholdWithOwner('USR-V3H02', other.actorId);
    const opts: ServerRuntimeOptions = { sessionSecret: TEST_SESSION_SECRET, secureCookies: false };
    const mkHeaders = (actor: ReturnType<typeof createSessionActor>) => ({
      host: 'localhost',
      'content-type': 'application/json',
      cookie: `kp_session=${encodeSessionCookieValue(actor, TEST_SESSION_SECRET)}`,
      'x-csrf-token': actor.csrfToken,
    });

    const rejectNoTerms = await invokeHandlerWithPreParsedBody(
      'POST',
      '/api/account/consent',
      { householdCode: 'USR-V3H01', termsPrivacyAccepted: false },
      mkHeaders(owner),
      v3Store,
      opts
    );
    assert.equal(rejectNoTerms.statusCode, 400);
    assert.equal(rejectNoTerms.json.code, 'TERMS_CONSENT_REQUIRED');

    const okConsent = await invokeHandlerWithPreParsedBody(
      'POST',
      '/api/account/consent',
      { householdCode: 'USR-V3H01', termsPrivacyAccepted: true },
      mkHeaders(owner),
      v3Store,
      opts
    );
    assert.equal(okConsent.statusCode, 200);
    assert.equal(okConsent.json.saved, true);
    assert.equal(okConsent.json.marketingOptIn, false);

    // Ningún correo debe aparecer en analytics_events
    const analytics = await v3Store.listAnalyticsEvents();
    assert.ok(!JSON.stringify(analytics).includes('@'));

    // 4. Suscripción manual Yape/Plin: solo lectura con ownership y degradación automática a free
    const otherSub = await invokeHandlerWithPreParsedBody(
      'GET',
      '/api/account/subscription?household=USR-V3H01',
      undefined,
      mkHeaders(other),
      v3Store,
      opts
    );
    assert.equal(otherSub.statusCode, 403);

    const defaultSub = await invokeHandlerWithPreParsedBody(
      'GET',
      '/api/account/subscription?household=USR-V3H01',
      undefined,
      mkHeaders(owner),
      v3Store,
      opts
    );
    assert.equal(defaultSub.statusCode, 200);
    assert.equal(defaultSub.json.effectivePlanTier, 'free');
    assert.equal((defaultSub.json.subscription as { billingMode: string }).billingMode, 'manual_yape_plin');

    await v3Store.upsertHouseholdSubscription({
      householdCode: 'USR-V3H01',
      planTier: 'plus_hogar',
      billingMode: 'manual_yape_plin',
      status: 'active',
      periodEnd: '2026-01-01T00:00:00Z',
      updatedAt: '2025-12-01T00:00:00Z',
    });
    const expiredSub = await v3Store.getHouseholdSubscription('USR-V3H01');
    assert.equal(evaluateEffectivePlanTier(expiredSub, Date.parse('2026-12-27T00:00:00Z')), 'free');
    assert.equal(
      evaluateEffectivePlanTier({ ...expiredSub, status: 'grace' }, Date.parse('2026-12-27T00:00:00Z')),
      'plus_hogar'
    );

    // 5. Borrado del hogar limpia también consentimientos y suscripción
    const delResult = await v3Store.deleteHousehold('USR-V3H01');
    assert.equal(delResult.deleted, true);
    assert.equal(await v3Store.getHouseholdConsent('USR-V3H01', owner.actorId), null);

    // 6. UI embebida conserva onboarding móvil e incluye footer legal, sessionStorage y solo caja de términos
    const html = renderWebAppHtml();
    assert.ok(html.includes('kuskaplan:v3:guest_draft'));
    assert.ok(html.includes('consentTermsCheckbox'));
    assert.ok(!html.includes('consentEmailInput'));
    assert.ok(!html.includes('consentMarketingCheckbox'));
    assert.ok(html.includes('Ley N° 29733'));
    assert.ok(html.includes('Aviso no clínico'));
    assert.ok(html.includes('wWeight') && html.includes('wHeight') && html.includes('wAllergiesWrap'));
    assert.ok(html.includes('res.status === 401 && !retried'));

    // 7. Cookie Partitioned en SameSite=None para iframe HTTPS preview; producción sigue estrictamente SameSite=Lax + solo cookie
    const laxCookie = buildSessionCookieHeader('abc', { secure: true });
    assert.ok(laxCookie.includes('SameSite=Lax') && laxCookie.includes('Secure') && !laxCookie.includes('Partitioned'));
    const noneCookie = buildSessionCookieHeader('abc', { secure: true, sameSite: 'None' });
    assert.ok(noneCookie.includes('SameSite=None') && noneCookie.includes('Secure') && noneCookie.includes('Partitioned'));

    const proxyStore = new NeatEatPeruStore(':memory:');
    const proxyHeaders = {
      host: '127.0.0.1:3000',
      'x-forwarded-host': 'preview.example.run.app',
      'x-forwarded-proto': 'https',
      origin: 'https://preview.example.run.app',
      'content-type': 'application/json',
    };
    const proxySession = await invokeHandlerWithPreParsedBody(
      'POST',
      '/api/auth/session',
      {},
      proxyHeaders,
      proxyStore,
      { sessionSecret: TEST_SESSION_SECRET, isProduction: false }
    );
    assert.equal(proxySession.statusCode, 200);
    assert.ok(proxySession.setCookie?.includes('SameSite=None'));
    assert.ok(proxySession.setCookie?.includes('Secure'));
    assert.ok(proxySession.setCookie?.includes('Partitioned'));
    const previewToken = String(proxySession.json.previewSessionToken || '');
    assert.ok(previewToken.length > 20);

    // En non-prod preview, Authorization: Bearer + CSRF funciona aunque el navegador bloquee cookies de terceros
    const bearerConsent = await invokeHandlerWithPreParsedBody(
      'POST',
      '/api/account/consent',
      { householdCode: proxySession.json.householdCode, termsPrivacyAccepted: true },
      {
        ...proxyHeaders,
        authorization: `Bearer ${previewToken}`,
        'x-csrf-token': String(proxySession.json.csrfToken),
      },
      proxyStore,
      { sessionSecret: TEST_SESSION_SECRET, isProduction: false }
    );
    assert.equal(bearerConsent.statusCode, 200);

    // En producción, NO expone previewSessionToken y NO acepta Authorization: Bearer en lugar de cookie HttpOnly
    const prodSession = await invokeHandlerWithPreParsedBody(
      'POST',
      '/api/auth/session',
      {},
      proxyHeaders,
      proxyStore,
      { sessionSecret: TEST_SESSION_SECRET, isProduction: true }
    );
    assert.equal(prodSession.statusCode, 200);
    assert.ok(prodSession.setCookie?.includes('SameSite=Lax'));
    assert.ok(!prodSession.setCookie?.includes('Partitioned'));
    assert.equal(prodSession.json.previewSessionToken, undefined);

    const prodBearerRejected = await invokeHandlerWithPreParsedBody(
      'POST',
      '/api/account/consent',
      { householdCode: proxySession.json.householdCode, termsPrivacyAccepted: true },
      {
        ...proxyHeaders,
        authorization: `Bearer ${previewToken}`,
        'x-csrf-token': String(proxySession.json.csrfToken),
      },
      proxyStore,
      { sessionSecret: TEST_SESSION_SECRET, isProduction: true }
    );
    assert.equal(prodBearerRejected.statusCode, 401);

    // Origen cruzado no autorizado sigue bloqueado
    const evilOriginRes = await invokeHandlerWithPreParsedBody(
      'POST',
      '/api/auth/session',
      {},
      { ...proxyHeaders, origin: 'https://evil.example' },
      proxyStore,
      { sessionSecret: TEST_SESSION_SECRET, isProduction: false }
    );
    assert.equal(evilOriginRes.statusCode, 400);
    assert.equal(evilOriginRes.json.code, 'ORIGIN_FORBIDDEN');
  });

  it('Test 13: v3 — Registro rápido e ingreso con correo + scrypt preservando el plan del hogar', async () => {
    const accStore = new NeatEatPeruStore(':memory:');
    const opts: ServerRuntimeOptions = { sessionSecret: TEST_SESSION_SECRET, secureCookies: false };

    // 1. Sesión visitante que crea su plan primero
    const guestSession = await invokeHandlerWithPreParsedBody(
      'POST',
      '/api/auth/session',
      {},
      { host: 'localhost', 'content-type': 'application/json' },
      accStore,
      opts
    );
    assert.equal(guestSession.statusCode, 200);
    const guestCookie = String(guestSession.setCookie || '').split(';')[0];
    const guestHousehold = String(guestSession.json.householdCode);
    const guestCsrf = String(guestSession.json.csrfToken);

    const onboardRes = await invokeHandlerWithPreParsedBody(
      'POST',
      '/api/onboarding',
      {
        householdCode: guestHousehold,
        profile: {
          name: 'Ana',
          sex: 'F',
          age: 29,
          weightKg: 62,
          heightCm: 164,
          activityLevel: 'moderado',
          goal: 'mantener',
        },
        activeMealSlots: ['desayuno', 'almuerzo', 'cena'],
        dietStyle: 'balanceada',
        mealPrepMode: false,
        allergies: [],
        forbiddenFoodsCustom: [],
        dislikedIngredients: [],
        appliances: ['cocina_gas', 'sarten'],
        pantryIds: [],
        pantryScanText: '',
        channel: 'mercado',
        weeklyBudgetPen: 180,
        adults: 1,
        children: 0,
      },
      {
        host: 'localhost',
        'content-type': 'application/json',
        cookie: guestCookie,
        'x-csrf-token': guestCsrf,
      },
      accStore,
      opts
    );
    assert.equal(onboardRes.statusCode, 200);

    // 2. Validaciones: términos obligatorios y contraseña >= 8
    const noTerms = await invokeHandlerWithPreParsedBody(
      'POST',
      '/api/account/register',
      { email: 'ana@ejemplo.pe', password: 'password123', termsPrivacyAccepted: false },
      { host: 'localhost', 'content-type': 'application/json', cookie: guestCookie },
      accStore,
      opts
    );
    assert.equal(noTerms.statusCode, 400);
    assert.equal(noTerms.json.code, 'TERMS_CONSENT_REQUIRED');

    const shortPw = await invokeHandlerWithPreParsedBody(
      'POST',
      '/api/account/register',
      { email: 'ana@ejemplo.pe', password: '123', termsPrivacyAccepted: true },
      { host: 'localhost', 'content-type': 'application/json', cookie: guestCookie },
      accStore,
      opts
    );
    assert.equal(shortPw.statusCode, 400);
    assert.equal(shortPw.json.code, 'INVALID_PASSWORD');

    // 3. Registro exitoso preserva el hogar y plan del visitante sin exponer passwordHash
    const regRes = await invokeHandlerWithPreParsedBody(
      'POST',
      '/api/account/register',
      { email: 'Ana@Ejemplo.pe', password: 'miPasswordSegura9', termsPrivacyAccepted: true },
      { host: 'localhost', 'content-type': 'application/json', cookie: guestCookie },
      accStore,
      opts
    );
    assert.equal(regRes.statusCode, 201);
    assert.equal(regRes.json.householdCode, guestHousehold);
    assert.ok(!JSON.stringify(regRes.json).includes('passwordHash'));
    assert.ok(!JSON.stringify(regRes.json).includes('scrypt$'));
    assert.equal((regRes.json.account as { email: string }).email, 'ana@ejemplo.pe');

    // Nunca filtrar correo ni clave en analytics_events
    const eventsJson = JSON.stringify(await accStore.listAnalyticsEvents());
    assert.ok(!eventsJson.includes('ana@ejemplo.pe'));
    assert.ok(!eventsJson.includes('miPasswordSegura9'));

    // 4. Correo duplicado rechazado con 409
    const dupRes = await invokeHandlerWithPreParsedBody(
      'POST',
      '/api/account/register',
      { email: 'ana@ejemplo.pe', password: 'otraPassword99', termsPrivacyAccepted: true },
      { host: 'localhost', 'content-type': 'application/json' },
      accStore,
      opts
    );
    assert.equal(dupRes.statusCode, 409);
    assert.equal(dupRes.json.code, 'EMAIL_ALREADY_EXISTS');

    // 5. Login con clave incorrecta -> 401 genérico
    const badLogin = await invokeHandlerWithPreParsedBody(
      'POST',
      '/api/account/login',
      { email: 'ana@ejemplo.pe', password: 'claveIncorrecta' },
      { host: 'localhost', 'content-type': 'application/json' },
      accStore,
      opts
    );
    assert.equal(badLogin.statusCode, 401);
    assert.equal(badLogin.json.code, 'INVALID_CREDENTIALS');

    // 6. Login correcto recupera el hogar y rota el csrfToken
    const okLogin = await invokeHandlerWithPreParsedBody(
      'POST',
      '/api/account/login',
      { email: 'ana@ejemplo.pe', password: 'miPasswordSegura9' },
      { host: 'localhost', 'content-type': 'application/json' },
      accStore,
      opts
    );
    assert.equal(okLogin.statusCode, 200);
    assert.equal(okLogin.json.householdCode, guestHousehold);
    assert.notEqual(okLogin.json.csrfToken, guestCsrf);
    const loginCookie = String(okLogin.setCookie || '').split(';')[0];

    const meRes = await invokeHandlerWithPreParsedBody(
      'GET',
      '/api/account/me',
      undefined,
      { host: 'localhost', cookie: loginCookie },
      accStore,
      opts
    );
    assert.equal(meRes.statusCode, 200);
    assert.equal(meRes.json.authenticated, true);
    assert.equal((meRes.json.account as { email: string }).email, 'ana@ejemplo.pe');

    // 7. Borrar el hogar elimina también la cuenta asociada
    await accStore.deleteHousehold(guestHousehold);
    assert.equal(await accStore.getUserAccountByEmail('ana@ejemplo.pe'), null);

    // 8. UI incluye acceso rápido a cuenta (Ingresar / Crear cuenta)
    const html = renderWebAppHtml();
    assert.ok(html.includes('btnOpenAccountModal'));
    assert.ok(html.includes('authEmailInput'));
    assert.ok(html.includes('authPasswordInput'));
    assert.ok(html.includes('authTermsCheckbox'));
    assert.ok(!html.includes('consentEmailInput'));
    assert.ok(!html.includes('consentMarketingCheckbox'));
  });

  it('Test 14: Regresión P0 — Aviso legal post-hidratación, cero PII/macros/texto libre en analytics_events y X-Forwarded-Host hardening en producción', async () => {
    const html = renderWebAppHtml();
    assert.ok(html.includes('id="legalFooterHost"'));
    assert.ok(html.includes('mountLegalFooter()'));
    assert.ok(html.includes('Aviso no clínico'));
    assert.ok(html.includes('Ley N° 29733'));
    assert.ok(html.includes('/api/households/delete'));
    assert.ok(html.includes('referenciales'));

    const regStore = new NeatEatPeruStore(':memory:');
    const owner = createSessionActor();
    await regStore.ensureHouseholdWithOwner('USR-REG01', owner.actorId);
    const hdr = {
      host: 'localhost',
      'content-type': 'application/json',
      cookie: `kp_session=${encodeSessionCookieValue(owner, TEST_SESSION_SECRET)}`,
      'x-csrf-token': owner.csrfToken,
    };
    const opts: ServerRuntimeOptions = { sessionSecret: TEST_SESSION_SECRET, secureCookies: false };

    await invokeHandlerWithPreParsedBody(
      'POST',
      '/api/onboarding',
      {
        householdCode: 'USR-REG01',
        weeklyBudgetPen: 210,
        channel: 'mercado',
        adults: 2,
        children: 1,
        dietStyle: 'balanceada',
        activeMealSlots: ['desayuno', 'almuerzo', 'cena'],
        allergies: ['mani'],
        dislikedIngredients: ['palta'],
        pantryScanText: 'tengo pollo y papa amarilla',
        profile: {
          name: 'Persona Sintetica',
          sex: 'F',
          age: 34,
          weightKg: 68,
          heightCm: 162,
          activityLevel: 'moderado',
          goal: 'mantener',
        },
      },
      hdr,
      regStore,
      opts
    );

    const events = await regStore.listAnalyticsEvents();
    assert.ok(events.length > 0);
    const metaDump = JSON.stringify(events.map((e) => e.metadata));
    for (const forbidden of ['Persona Sintetica', 'mani', 'palta', 'papa amarilla', '68', '162', 'USR-REG01', owner.actorId]) {
      assert.ok(!metaDump.includes(forbidden), `Dato sensible filtrado en metadata de analytics_events: ${forbidden}`);
    }
    for (const ev of events) {
      assert.ok(ev.pseudonymousId.startsWith('ps_'));
      assert.ok(!ev.pseudonymousId.includes('USR-REG01'));
      const keys = Object.keys(ev.metadata);
      assert.ok(keys.every((k) => ['channel', 'slotType', 'itemCount', 'format', 'source', 'mealPrepMode'].includes(k)));
    }

    // En producción: X-Frame-Options: SAMEORIGIN activo y X-Forwarded-Host arbitrario no habilita Origin ajeno.
    const prevNodeEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      const spoofRes = await invokeHandlerWithPreParsedBody(
        'POST',
        '/api/auth/session',
        {},
        {
          host: 'neateat-peru.vercel.app',
          'x-forwarded-host': 'evil.example',
          origin: 'https://evil.example',
          'content-type': 'application/json',
        },
        regStore,
        { sessionSecret: TEST_SESSION_SECRET, secureCookies: true }
      );
      assert.equal(spoofRes.statusCode, 400);
      assert.equal(spoofRes.json.code, 'ORIGIN_FORBIDDEN');
    } finally {
      if (prevNodeEnv === undefined) {
        delete process.env.NODE_ENV;
      } else {
        process.env.NODE_ENV = prevNodeEnv;
      }
    }
  });
});
