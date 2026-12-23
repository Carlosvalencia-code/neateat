import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { createNeatEatAppServer, handleNeatEatRequest } from '../src/server.ts';
import { NeatEatPeruStore } from '../src/storage.ts';
import { HTTP_LIMITS } from '../../../packages/nutrition-core/src/index.ts';

async function invokeHandlerWithPreParsedBody(
  method: string,
  url: string,
  body: unknown,
  headers: Record<string, string> = { host: 'localhost', 'content-type': 'application/json' },
  store?: NeatEatPeruStore
): Promise<{ statusCode: number; json: Record<string, unknown> }> {
  const req = Object.assign(new EventEmitter(), { method, url, headers, body }) as unknown as IncomingMessage;
  let statusCode = 0;
  let rawBody = '';
  const res = {
    setHeader() {},
    writeHead(code: number) {
      statusCode = code;
    },
    end(chunk?: string) {
      rawBody = chunk ?? '';
    },
  } as unknown as ServerResponse;

  await handleNeatEatRequest(req, res, store);
  return { statusCode, json: JSON.parse(rawBody) as Record<string, unknown> };
}

describe('NeatEat Perú MVP WebApp API + SQLite (@neateat-peru/web)', () => {
  const testStore = new NeatEatPeruStore(':memory:');
  const server = createNeatEatAppServer(testStore);
  let baseUrl = '';

  before(async () => {
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => {
        const addr = server.address() as AddressInfo;
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('Test 1: Usuario nuevo inicia sin datos falsos predeterminados (onboardingCompleted=false)', async () => {
    const bootRes = await fetch(`${baseUrl}/api/bootstrap?household=USR-NUEVO1`);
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
      headers: { 'Content-Type': 'application/json' },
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
      headers: { 'Content-Type': 'application/json' },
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
    const badQuery = await fetch(`${baseUrl}/api/bootstrap?household=a$`);
    assert.equal(badQuery.status, 400);
    assert.equal(((await badQuery.json()) as { code: string }).code, 'INVALID_HOUSEHOLD');

    const badAge = await fetch(`${baseUrl}/api/onboarding`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        householdCode: 'USR-VAL01',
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
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        householdCode: 'USR-VAL01',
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
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        householdCode: 'USR-VAL01',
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

  it('Test 5: Valida swap, toggle-eaten, grocery, despensa y diario (positivos, 4xx y 404)', async () => {
    const okRegen = await fetch(`${baseUrl}/api/plan/regenerate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ householdCode: 'USR-NUEVO1' }),
    });
    assert.equal(okRegen.status, 200);

    const badReset = await fetch(`${baseUrl}/api/profile/reset`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ householdCode: 'USR-NUEVO1', extra: true }),
    });
    assert.equal(badReset.status, 400);

    const badDay = await fetch(`${baseUrl}/api/plan/toggle-eaten`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ householdCode: 'USR-NUEVO1', dayIndex: 9, slotType: 'almuerzo' }),
    });
    assert.equal(badDay.status, 400);

    const missingRecipe = await fetch(`${baseUrl}/api/plan/swap`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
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
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        householdCode: 'USR-NUEVO1',
        scanText: 'x'.repeat(HTTP_LIMITS.scanTextMaxLen + 5),
      }),
    });
    assert.equal(badPantry.status, 400);
    assert.equal(((await badPantry.json()) as { code: string }).code, 'TEXT_TOO_LONG');

    const okGrocery = await fetch(`${baseUrl}/api/grocery/toggle`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ householdCode: 'USR-NUEVO1', ingredientId: 'arroz' }),
    });
    assert.equal(okGrocery.status, 200);

    const badDiary = await fetch(`${baseUrl}/api/diary/log`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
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
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ householdCode: 'USR-NUEVO1', logId: '../etc/passwd' }),
    });
    assert.equal(badDelete.status, 400);
    assert.equal(((await badDelete.json()) as { code: string }).code, 'INVALID_ID');
  });

  it('Test 6: Valida límites de recetas (URL, ingredientes y máximo por hogar)', async () => {
    const badUrl = await fetch(`${baseUrl}/api/recipes/import`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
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
      headers: { 'Content-Type': 'application/json' },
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
      undefined,
      limitStore
    );
    assert.equal(overLimit.statusCode, 422);
    assert.equal(overLimit.json.code, 'RECIPE_LIMIT_EXCEEDED');
  });

  it('Test 7: Aplica límites de payload (413), Media Type (415), profundidad y paridad con req.body de Vercel', async () => {
    const oversized = JSON.stringify({ householdCode: 'USR-BIG', scanText: 'a'.repeat(HTTP_LIMITS.maxPayloadBytes + 200) });
    const bigStreamRes = await fetch(`${baseUrl}/api/pantry`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: oversized,
    });
    assert.equal(bigStreamRes.status, 413);

    const bigPreParsed = await invokeHandlerWithPreParsedBody(
      'POST',
      '/api/pantry',
      { householdCode: 'USR-BIG', scanText: 'a'.repeat(HTTP_LIMITS.maxPayloadBytes + 200) },
      undefined,
      testStore
    );
    assert.equal(bigPreParsed.statusCode, 413);
    assert.equal(bigPreParsed.json.code, 'PAYLOAD_TOO_LARGE');

    const badMediaType = await fetch(`${baseUrl}/api/pantry`, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: 'pollo',
    });
    assert.equal(badMediaType.status, 415);

    const deepObj = { householdCode: 'USR-DEEP', a: { b: { c: { d: { e: { f: { g: 1 } } } } } } };
    const deepRes = await invokeHandlerWithPreParsedBody('POST', '/api/onboarding', deepObj, undefined, testStore);
    assert.equal(deepRes.statusCode, 400);
    assert.equal(deepRes.json.code, 'JSON_MAX_DEPTH_EXCEEDED');

    const protoBody = JSON.parse('{"householdCode":"USR-PROTO","__proto__":{"polluted":true}}');
    const protoRes = await invokeHandlerWithPreParsedBody('POST', '/api/plan/regenerate', protoBody, undefined, testStore);
    assert.equal(protoRes.statusCode, 400);
    assert.equal(protoRes.json.code, 'FORBIDDEN_KEY');

    const brokenStore = new NeatEatPeruStore(':memory:');
    brokenStore.ensureHousehold = async () => {
      throw new Error('SECRET_INTERNAL_DB_URL=postgres://private');
    };
    const safe500 = await invokeHandlerWithPreParsedBody('GET', '/api/bootstrap?household=USR-ERR01', undefined, { host: 'localhost' }, brokenStore);
    assert.equal(safe500.statusCode, 500);
    assert.equal(safe500.json.code, 'INTERNAL_ERROR');
    assert.ok(!JSON.stringify(safe500.json).includes('SECRET_INTERNAL_DB_URL'));
  });

  it('Test 8: Registro diario reversible, idempotente y con fecha local America/Lima inyectable', async () => {
    let fakeNow = new Date('2026-12-24T04:50:00Z'); // 2026-12-23 23:50 en Lima (día distinto a UTC)
    const clockStore = new NeatEatPeruStore(':memory:', () => fakeNow);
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

    // Registro manual independiente no debe ser afectado por desmarcar comidas del plan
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

    // Marcar desayuno y almuerzo explícitamente; repetir marcar NO duplica registros
    await clockStore.toggleMealEaten('USR-DIA01', 0, 'desayuno', true);
    await clockStore.toggleMealEaten('USR-DIA01', 0, 'almuerzo', true);
    const afterDupMark = await clockStore.toggleMealEaten('USR-DIA01', 0, 'almuerzo', true);
    const lunchLogs = afterDupMark.todayLogs.filter((l) => l.slotType === 'almuerzo' && l.source === 'plan');
    assert.equal(lunchLogs.length, 1);
    assert.equal(lunchLogs[0].id, 'plan_USR-DIA01_d0_almuerzo');
    assert.equal(lunchLogs[0].dateIso, '2026-12-23');
    assert.equal(afterDupMark.todayLogs.length, 3); // desayuno + almuerzo + manual

    // Comprobar que el endpoint HTTP también acepta `eaten` booleano e idempotencia
    const httpUnmark = await invokeHandlerWithPreParsedBody(
      'POST',
      '/api/plan/toggle-eaten',
      { householdCode: 'USR-DIA01', dayIndex: 0, slotType: 'almuerzo', eaten: false },
      undefined,
      clockStore
    );
    assert.equal(httpUnmark.statusCode, 200);

    // Repetir desmarcar debe ser idempotente y NO afectar desayuno ni registro manual
    const afterDupUnmark = await clockStore.toggleMealEaten('USR-DIA01', 0, 'almuerzo', false);
    assert.equal(afterDupUnmark.todayLogs.filter((l) => l.slotType === 'almuerzo').length, 0);
    assert.equal(afterDupUnmark.todayLogs.filter((l) => l.slotType === 'desayuno').length, 1);
    assert.equal(afterDupUnmark.todayLogs.filter((l) => l.source === 'manual').length, 1);
    const mealAfterUnmark = afterDupUnmark.plan.days[0].meals.find((m) => m.slotType === 'almuerzo');
    assert.equal(mealAfterUnmark?.eaten, false);
    assert.equal(mealAfterUnmark?.eatenLogId, undefined);

    // Cruce de medianoche en Lima: 2026-12-24T05:05:00Z -> 2026-12-24 00:05 en Lima
    fakeNow = new Date('2026-12-24T05:05:00Z');
    assert.equal(clockStore.getTodayIso(), '2026-12-24');
    const nextDayState = await clockStore.getHouseholdState('USR-DIA01');
    assert.equal(nextDayState.todayLogs.length, 0);

    // Desmarcar desayuno marcado ayer (23/12) al cruzar medianoche (24/12) también revierte su ID estable
    await clockStore.toggleMealEaten('USR-DIA01', 0, 'desayuno', false);
    fakeNow = new Date('2026-12-24T04:55:00Z');
    const prevDayAfterRevert = await clockStore.getHouseholdState('USR-DIA01');
    assert.equal(prevDayAfterRevert.todayLogs.filter((l) => l.slotType === 'desayuno').length, 0);
    assert.equal(prevDayAfterRevert.todayLogs.filter((l) => l.source === 'manual').length, 1);

    // Validar rechazo de `eaten` no booleano
    const badEaten = await invokeHandlerWithPreParsedBody(
      'POST',
      '/api/plan/toggle-eaten',
      { householdCode: 'USR-DIA01', dayIndex: 0, slotType: 'almuerzo', eaten: 'si' },
      undefined,
      clockStore
    );
    assert.equal(badEaten.statusCode, 400);
    assert.equal(badEaten.json.code, 'INVALID_BOOLEAN');
  });
});
