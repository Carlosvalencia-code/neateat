import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { createNeatEatAppServer } from '../src/server.ts';
import { NeatEatPeruStore } from '../src/storage.ts';
import { handleVercelRequest } from '../src/vercelHandler.ts';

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

  it('Test 1: Sirve HTML principal, /api/health OK y nuevo hogar arranca en esquema vacío (onboarded: false)', async () => {
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = (await healthRes.json()) as { status: string };
    assert.equal(healthJson.status, 'ok');

    const htmlRes = await fetch(`${baseUrl}/`);
    assert.equal(htmlRes.status, 200);
    const html = await htmlRes.text();
    assert.ok(html.includes('NeatEat Perú'));
    assert.ok(html.includes('onboardingShell'));

    const bootRes = await fetch(`${baseUrl}/api/bootstrap?household=NUEVO-HOGAR`);
    assert.equal(bootRes.status, 200);
    const bootJson = (await bootRes.json()) as {
      state: { onboarded: boolean; plan: unknown; pantryIds: string[]; todayLogs: unknown[] };
      catalog: { typicalDishesIns: unknown[] };
    };
    assert.equal(bootJson.state.onboarded, false);
    assert.equal(bootJson.state.plan, null);
    assert.equal(bootJson.state.pantryIds.length, 0);
    assert.equal(bootJson.state.todayLogs.length, 0);
    assert.ok(bootJson.catalog.typicalDishesIns.length >= 8);
  });

  it('Test 2: Flujo completo desde esquema vacío -> Onboarding -> Despensa -> Diario TPCA -> Reset vacío', async () => {
    const onbRes = await fetch(`${baseUrl}/api/onboarding`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        householdCode: 'FAM-TEST',
        primaryMotivation: 'ahorrar',
        weeklyBudgetPen: 240,
        channel: 'plaza_vea',
        adults: 2,
        children: 1,
        dietStyle: 'alta_proteina',
        mealPrepMode: true,
        appliances: ['cocina_gas', 'sarten', 'licuadora'],
        profile: {
          name: 'Diego Quispe',
          sex: 'M',
          age: 32,
          weightKg: 78,
          heightCm: 174,
          activityLevel: 'moderado',
          goal: 'bajar_peso',
        },
      }),
    });
    assert.equal(onbRes.status, 200);
    const onbJson = (await onbRes.json()) as {
      state: { onboarded: boolean; config: { channel: string; weeklyBudgetPen: number }; plan: { days: unknown[] } };
    };
    assert.equal(onbJson.state.onboarded, true);
    assert.equal(onbJson.state.config.channel, 'plaza_vea');
    assert.equal(onbJson.state.config.weeklyBudgetPen, 240);
    assert.equal(onbJson.state.plan.days.length, 7);

    const pantryRes = await fetch(`${baseUrl}/api/pantry`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        householdCode: 'FAM-TEST',
        pantryIds: [],
        scanText: 'tengo pollo, papa amarilla y limon',
      }),
    });
    assert.equal(pantryRes.status, 200);
    const pantryJson = (await pantryRes.json()) as { state: { pantryIds: string[] } };
    assert.ok(pantryJson.state.pantryIds.includes('pollo_pechuga'));

    const logRes = await fetch(`${baseUrl}/api/diary/log`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        householdCode: 'FAM-TEST',
        slotType: 'almuerzo',
        foodName: 'Lomo saltado con arroz (TPCA)',
        grams: 400,
        kcal: 644,
        proteinG: 36.8,
        carbsG: 73.6,
        fatG: 22.4,
        source: 'tpca_plato',
      }),
    });
    assert.equal(logRes.status, 200);
    const logJson = (await logRes.json()) as { state: { todayLogs: Array<{ foodName: string }> } };
    assert.equal(logJson.state.todayLogs.length, 1);

    const resetRes = await fetch(`${baseUrl}/api/household/reset`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ householdCode: 'FAM-TEST' }),
    });
    assert.equal(resetRes.status, 200);
    const resetJson = (await resetRes.json()) as { state: { onboarded: boolean; plan: unknown } };
    assert.equal(resetJson.state.onboarded, false);
    assert.equal(resetJson.state.plan, null);
  });

  it('Test 3: Adaptador Stateless para Vercel (handleVercelRequest) funciona sin node:sqlite', async () => {
    const vercelSimServer = createServer((req, res) => {
      void handleVercelRequest(req, res);
    });

    await new Promise<void>((resolve) => vercelSimServer.listen(0, '127.0.0.1', () => resolve()));
    const addr = vercelSimServer.address() as AddressInfo;
    const vUrl = `http://127.0.0.1:${addr.port}`;

    try {
      const hRes = await fetch(`${vUrl}/api/health`);
      assert.equal(hRes.status, 200);
      const hJson = (await hRes.json()) as { storage: string };
      assert.equal(hJson.storage, 'vercel-stateless');

      const bootRes = await fetch(`${vUrl}/api/bootstrap`);
      const bootJson = (await bootRes.json()) as { state: { onboarded: boolean; plan: unknown } };
      assert.equal(bootJson.state.onboarded, false);
      assert.equal(bootJson.state.plan, null);

      const onbRes = await fetch(`${vUrl}/api/onboarding`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          householdCode: 'VERCEL-01',
          channel: 'mercado',
          weeklyBudgetPen: 150,
          adults: 1,
          children: 0,
          dietStyle: 'economica_criolla',
          profile: { name: 'Lucia', sex: 'F', age: 26, weightKg: 58, heightCm: 160, activityLevel: 'ligero', goal: 'mantener' },
        }),
      });
      assert.equal(onbRes.status, 200);
      const onbJson = (await onbRes.json()) as { state: { onboarded: boolean; plan: { days: unknown[] } } };
      assert.equal(onbJson.state.onboarded, true);
      assert.equal(onbJson.state.plan.days.length, 7);
    } finally {
      await new Promise<void>((resolve) => vercelSimServer.close(() => resolve()));
    }
  });
});
