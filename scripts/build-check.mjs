import assert from 'node:assert/strict';

// Validación de compilación/carga en frío sin escribir archivos, instalar paquetes ni abrir BD.
const core = await import('../packages/nutrition-core/src/index.ts');
assert.equal(core.BRAND_CONFIG.internalAppId, 'meal-planner-pe');
assert.equal(typeof core.calculateMacroTargets, 'function');
assert.equal(typeof core.generateWeeklyMealPlan, 'function');
assert.equal(typeof core.buildConsolidatedGroceryList, 'function');

const ui = await import('../apps/neateat-peru/src/ui.ts');
const html = ui.renderWebAppHtml();
assert.ok(html.startsWith('<!DOCTYPE html>'), 'HTML debe iniciar con DOCTYPE');
assert.ok(html.includes('</html>'), 'HTML debe cerrar correctamente');

const scriptMatch = html.match(/<script>([\s\S]*)<\/script>/);
assert.ok(scriptMatch && scriptMatch[1], 'UI embebida debe contener bloque script');
new Function(scriptMatch[1]);

const serverMod = await import('../apps/neateat-peru/src/server.ts');
assert.equal(typeof serverMod.handleNeatEatRequest, 'function');
assert.equal(typeof serverMod.createNeatEatAppServer, 'function');

const apiEntry = await import('../api/index.ts');
assert.equal(typeof apiEntry.default, 'function');

console.log(
  `Build check OK (core + server + api/index cargados; UI HTML ${html.length} bytes, script cliente válido).`
);
