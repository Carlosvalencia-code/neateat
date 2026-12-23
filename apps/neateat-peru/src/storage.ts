import { DatabaseSync } from 'node:sqlite';
import { randomUUID } from 'node:crypto';
import {
  buildConsolidatedGroceryList,
  buildPlanMealLogId,
  calculateMacroTargets,
  DEFAULT_TIME_ZONE,
  generateWeeklyMealPlan,
  getLocalDate,
  PERUVIAN_RECIPES,
  recalculateWeeklyTotals,
  swapMealInPlan,
  type DailyFoodLogEntry,
  type GrocerySummary,
  type HouseholdConfig,
  type MealSlotType,
  type Recipe,
  type WeeklyPlan,
} from '../../../packages/nutrition-core/src/index.ts';

export interface HouseholdState {
  config: HouseholdConfig;
  plan: WeeklyPlan;
  pantryIds: string[];
  checkedGroceryIds: string[];
  customRecipes: Recipe[];
  grocery: GrocerySummary;
  todayLogs: DailyFoodLogEntry[];
}

export interface INeatEatStore {
  getTodayIso(): string;
  ensureHousehold(rawCode: string): Promise<HouseholdState>;
  getHouseholdState(rawCode: string): Promise<HouseholdState>;
  updateConfigAndRegenerate(
    rawCode: string,
    patch: Partial<HouseholdConfig> & { pantryIds?: string[] }
  ): Promise<HouseholdState>;
  resetHousehold(rawCode: string): Promise<HouseholdState>;
  regeneratePlan(rawCode: string): Promise<HouseholdState>;
  swapMeal(
    rawCode: string,
    dayIndex: number,
    slotType: MealSlotType,
    recipeId: string
  ): Promise<HouseholdState>;
  toggleMealEaten(
    rawCode: string,
    dayIndex: number,
    slotType: MealSlotType,
    desiredEaten?: boolean
  ): Promise<HouseholdState>;
  setPantry(rawCode: string, pantryIds: string[]): Promise<HouseholdState>;
  toggleGroceryChecked(rawCode: string, ingredientId: string): Promise<HouseholdState>;
  addCustomRecipe(rawCode: string, recipe: Recipe): Promise<HouseholdState>;
  addFoodLog(rawCode: string, entry: Omit<DailyFoodLogEntry, 'id'>): Promise<HouseholdState>;
  deleteFoodLog(rawCode: string, logId: string): Promise<HouseholdState>;
}

/**
 * Crea un perfil inicial en blanco listo para el Onboarding guiado del usuario real
 * (sin imponer una persona ficticia predeterminada).
 */
export function createBlankConfig(householdCode: string): HouseholdConfig {
  const profile = {
    name: '',
    sex: 'F' as const,
    age: 28,
    weightKg: 65,
    heightCm: 165,
    activityLevel: 'moderado' as const,
    goal: 'mantener' as const,
  };
  const dietStyle = 'balanceada' as const;
  return {
    householdCode,
    onboardingCompleted: false,
    profile,
    targets: calculateMacroTargets(profile, dietStyle),
    weeklyBudgetPen: 180,
    channel: 'mercado',
    adults: 1,
    children: 0,
    dietStyle,
    activeMealSlots: ['desayuno', 'almuerzo', 'cena', 'snack'],
    allergies: [],
    dislikedIngredients: [],
    forbiddenFoodsCustom: [],
    appliances: ['cocina_gas', 'sarten', 'licuadora', 'arrocera'],
    mealPrepMode: false,
  };
}

export function createEmptyPlan(config: HouseholdConfig): WeeklyPlan {
  return {
    weekId: `week_${config.householdCode}`,
    generatedAtIso: new Date().toISOString(),
    channel: config.channel,
    weeklyBudgetPen: config.weeklyBudgetPen,
    totalEstimatedCostPen: 0,
    totalMercadoCostPen: 0,
    totalSuperCostPen: 0,
    withinBudget: true,
    avgDailyKcal: 0,
    days: [],
  };
}

function normalizeCode(rawCode: string): string {
  return rawCode.trim().toUpperCase() || `USR-${randomUUID().slice(0, 6).toUpperCase()}`;
}

function assembleState(
  config: HouseholdConfig,
  plan: WeeklyPlan,
  pantryIds: string[],
  checkedGroceryIds: string[],
  customRecipes: Recipe[],
  todayLogs: DailyFoodLogEntry[]
): HouseholdState {
  const grocery = buildConsolidatedGroceryList(
    plan,
    config.channel,
    pantryIds,
    checkedGroceryIds,
    customRecipes
  );
  return {
    config,
    plan,
    pantryIds,
    checkedGroceryIds,
    customRecipes,
    grocery,
    todayLogs,
  };
}

export class NeatEatPeruStore implements INeatEatStore {
  private readonly db: DatabaseSync;
  private readonly now: () => Date;

  constructor(dbPath: string = ':memory:', now: () => Date = () => new Date()) {
    this.db = new DatabaseSync(dbPath);
    this.now = now;
    this.initSchema();
  }

  private initSchema(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS households (
        household_code TEXT PRIMARY KEY,
        config_json TEXT NOT NULL,
        plan_json TEXT NOT NULL,
        pantry_json TEXT NOT NULL,
        checked_grocery_json TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS custom_recipes (
        id TEXT PRIMARY KEY,
        household_code TEXT NOT NULL,
        recipe_json TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS daily_food_logs (
        id TEXT PRIMARY KEY,
        household_code TEXT NOT NULL,
        date_iso TEXT NOT NULL,
        slot_type TEXT NOT NULL,
        food_name TEXT NOT NULL,
        grams REAL NOT NULL,
        kcal REAL NOT NULL,
        protein_g REAL NOT NULL,
        carbs_g REAL NOT NULL,
        fat_g REAL NOT NULL,
        source TEXT NOT NULL
      );
    `);
  }

  public getTodayIso(): string {
    return getLocalDate(this.now(), DEFAULT_TIME_ZONE);
  }

  public async ensureHousehold(rawCode: string): Promise<HouseholdState> {
    const code = normalizeCode(rawCode);
    const row = this.db
      .prepare('SELECT household_code FROM households WHERE household_code = ?')
      .get(code) as { household_code: string } | undefined;

    if (!row) {
      const config = createBlankConfig(code);
      const emptyPlan = createEmptyPlan(config);
      this.saveHouseholdRaw(code, config, emptyPlan, [], []);
    }

    return this.getHouseholdState(code);
  }

  private saveHouseholdRaw(
    code: string,
    config: HouseholdConfig,
    plan: WeeklyPlan,
    pantryIds: string[],
    checkedGroceryIds: string[]
  ): void {
    this.db
      .prepare(
        `INSERT OR REPLACE INTO households
        (household_code, config_json, plan_json, pantry_json, checked_grocery_json, updated_at)
        VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(
        code,
        JSON.stringify(config),
        JSON.stringify(plan),
        JSON.stringify(pantryIds),
        JSON.stringify(checkedGroceryIds),
        new Date().toISOString()
      );
  }

  private getCustomRecipesSync(code: string): Recipe[] {
    const rows = this.db
      .prepare('SELECT recipe_json FROM custom_recipes WHERE household_code = ? ORDER BY created_at DESC')
      .all(code) as Array<{ recipe_json: string }>;
    return rows.map((r) => JSON.parse(r.recipe_json) as Recipe);
  }

  private getTodayLogsSync(code: string, dateIso: string = this.getTodayIso()): DailyFoodLogEntry[] {
    const rows = this.db
      .prepare('SELECT * FROM daily_food_logs WHERE household_code = ? AND date_iso = ?')
      .all(code, dateIso) as Array<{
      id: string;
      date_iso: string;
      slot_type: MealSlotType;
      food_name: string;
      grams: number;
      kcal: number;
      protein_g: number;
      carbs_g: number;
      fat_g: number;
      source: 'plan' | 'tpca_plato' | 'manual';
    }>;

    return rows.map((r) => ({
      id: r.id,
      dateIso: r.date_iso,
      slotType: r.slot_type,
      foodName: r.food_name,
      grams: r.grams,
      kcal: r.kcal,
      proteinG: r.protein_g,
      carbsG: r.carbs_g,
      fatG: r.fat_g,
      source: r.source,
    }));
  }

  public async getHouseholdState(rawCode: string): Promise<HouseholdState> {
    const code = rawCode.trim().toUpperCase();
    const row = this.db
      .prepare('SELECT * FROM households WHERE household_code = ?')
      .get(code) as
      | {
          config_json: string;
          plan_json: string;
          pantry_json: string;
          checked_grocery_json: string;
        }
      | undefined;

    if (!row) {
      return this.ensureHousehold(code);
    }

    return assembleState(
      JSON.parse(row.config_json) as HouseholdConfig,
      JSON.parse(row.plan_json) as WeeklyPlan,
      JSON.parse(row.pantry_json) as string[],
      JSON.parse(row.checked_grocery_json) as string[],
      this.getCustomRecipesSync(code),
      this.getTodayLogsSync(code)
    );
  }

  public async updateConfigAndRegenerate(
    rawCode: string,
    patch: Partial<HouseholdConfig> & { pantryIds?: string[] }
  ): Promise<HouseholdState> {
    const current = await this.ensureHousehold(rawCode);
    const mergedProfile = {
      ...current.config.profile,
      ...(patch.profile ?? {}),
    };
    const dietStyle = patch.dietStyle ?? current.config.dietStyle;
    const nextPantry = Array.isArray(patch.pantryIds)
      ? [...new Set(patch.pantryIds)]
      : current.pantryIds;

    const updatedConfig: HouseholdConfig = {
      ...current.config,
      ...patch,
      householdCode: current.config.householdCode,
      onboardingCompleted: true,
      profile: mergedProfile,
      dietStyle,
      targets: calculateMacroTargets(mergedProfile, dietStyle),
    };

    const newPlan = generateWeeklyMealPlan(updatedConfig, current.customRecipes, nextPantry);
    this.saveHouseholdRaw(updatedConfig.householdCode, updatedConfig, newPlan, nextPantry, []);
    return this.getHouseholdState(updatedConfig.householdCode);
  }

  public async resetHousehold(rawCode: string): Promise<HouseholdState> {
    const code = normalizeCode(rawCode);
    const config = createBlankConfig(code);
    const emptyPlan = createEmptyPlan(config);
    this.db.prepare('DELETE FROM daily_food_logs WHERE household_code = ?').run(code);
    this.saveHouseholdRaw(code, config, emptyPlan, [], []);
    return this.getHouseholdState(code);
  }

  public async regeneratePlan(rawCode: string): Promise<HouseholdState> {
    const current = await this.ensureHousehold(rawCode);
    const newPlan = generateWeeklyMealPlan(current.config, current.customRecipes, current.pantryIds);
    this.saveHouseholdRaw(
      current.config.householdCode,
      current.config,
      newPlan,
      current.pantryIds,
      []
    );
    return this.getHouseholdState(current.config.householdCode);
  }

  public async swapMeal(
    rawCode: string,
    dayIndex: number,
    slotType: MealSlotType,
    recipeId: string
  ): Promise<HouseholdState> {
    const current = await this.ensureHousehold(rawCode);
    const allRecipes = [...PERUVIAN_RECIPES, ...current.customRecipes];
    const targetRecipe = allRecipes.find((r) => r.id === recipeId);
    if (!targetRecipe) {
      throw new Error('Receta no encontrada en el catálogo');
    }

    const updatedPlan = swapMealInPlan(
      current.plan,
      dayIndex,
      slotType,
      targetRecipe,
      current.config,
      current.customRecipes
    );

    this.saveHouseholdRaw(
      current.config.householdCode,
      current.config,
      updatedPlan,
      current.pantryIds,
      current.checkedGroceryIds
    );
    return this.getHouseholdState(current.config.householdCode);
  }

  public async toggleMealEaten(
    rawCode: string,
    dayIndex: number,
    slotType: MealSlotType,
    desiredEaten?: boolean
  ): Promise<HouseholdState> {
    const current = await this.ensureHousehold(rawCode);
    const code = current.config.householdCode;
    const todayIso = this.getTodayIso();
    const deterministicLogId = buildPlanMealLogId(code, dayIndex, slotType);

    let mealFound = false;
    let nextEaten = false;
    let targetLogId = deterministicLogId;
    let toggledMealName = '';
    let toggledMealData = null as { kcal: number; proteinG: number; carbsG: number; fatG: number } | null;

    const newDays = current.plan.days.map((d) => {
      if (d.dayIndex !== dayIndex) return d;
      const meals = d.meals.map((m) => {
        if (m.slotType !== slotType) return m;
        mealFound = true;
        targetLogId = m.eatenLogId || deterministicLogId;
        nextEaten = desiredEaten !== undefined ? desiredEaten : !m.eaten;
        toggledMealName = m.recipeName;
        toggledMealData = {
          kcal: m.kcalPerPerson,
          proteinG: m.proteinG,
          carbsG: m.carbsG,
          fatG: m.fatG,
        };
        if (nextEaten) {
          return { ...m, eaten: true, eatenLogId: targetLogId };
        }
        const { eatenLogId: _removed, ...rest } = m;
        return { ...rest, eaten: false };
      });
      return { ...d, meals };
    });

    if (!mealFound) {
      return current;
    }

    const updatedPlan = recalculateWeeklyTotals(newDays, current.config, current.customRecipes);
    this.saveHouseholdRaw(
      code,
      current.config,
      updatedPlan,
      current.pantryIds,
      current.checkedGroceryIds
    );

    if (nextEaten && toggledMealData) {
      this.db
        .prepare(
          `INSERT OR REPLACE INTO daily_food_logs
          (id, household_code, date_iso, slot_type, food_name, grams, kcal, protein_g, carbs_g, fat_g, source)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          targetLogId,
          code,
          todayIso,
          slotType,
          toggledMealName,
          350,
          toggledMealData.kcal,
          toggledMealData.proteinG,
          toggledMealData.carbsG,
          toggledMealData.fatG,
          'plan'
        );
    } else {
      this.db
        .prepare('DELETE FROM daily_food_logs WHERE id = ? AND household_code = ?')
        .run(targetLogId, code);
    }

    return this.getHouseholdState(code);
  }

  public async setPantry(rawCode: string, pantryIds: string[]): Promise<HouseholdState> {
    const current = await this.ensureHousehold(rawCode);
    const unique = [...new Set(pantryIds)];
    this.saveHouseholdRaw(
      current.config.householdCode,
      current.config,
      current.plan,
      unique,
      current.checkedGroceryIds
    );
    return this.getHouseholdState(current.config.householdCode);
  }

  public async toggleGroceryChecked(rawCode: string, ingredientId: string): Promise<HouseholdState> {
    const current = await this.ensureHousehold(rawCode);
    const set = new Set(current.checkedGroceryIds);
    if (set.has(ingredientId)) {
      set.delete(ingredientId);
    } else {
      set.add(ingredientId);
    }
    this.saveHouseholdRaw(
      current.config.householdCode,
      current.config,
      current.plan,
      current.pantryIds,
      [...set]
    );
    return this.getHouseholdState(current.config.householdCode);
  }

  public async addCustomRecipe(rawCode: string, recipe: Recipe): Promise<HouseholdState> {
    const current = await this.ensureHousehold(rawCode);
    this.db
      .prepare(
        'INSERT INTO custom_recipes (id, household_code, recipe_json, created_at) VALUES (?, ?, ?, ?)'
      )
      .run(recipe.id, current.config.householdCode, JSON.stringify(recipe), new Date().toISOString());
    return this.getHouseholdState(current.config.householdCode);
  }

  public async addFoodLog(
    rawCode: string,
    entry: Omit<DailyFoodLogEntry, 'id'>
  ): Promise<HouseholdState> {
    const current = await this.ensureHousehold(rawCode);
    const id = `log_${randomUUID().slice(0, 8)}`;
    this.db
      .prepare(
        `INSERT INTO daily_food_logs
        (id, household_code, date_iso, slot_type, food_name, grams, kcal, protein_g, carbs_g, fat_g, source)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        current.config.householdCode,
        entry.dateIso,
        entry.slotType,
        entry.foodName,
        entry.grams,
        entry.kcal,
        entry.proteinG,
        entry.carbsG,
        entry.fatG,
        entry.source
      );
    return this.getHouseholdState(current.config.householdCode);
  }

  public async deleteFoodLog(rawCode: string, logId: string): Promise<HouseholdState> {
    const current = await this.ensureHousehold(rawCode);
    this.db
      .prepare('DELETE FROM daily_food_logs WHERE id = ? AND household_code = ?')
      .run(logId, current.config.householdCode);
    return this.getHouseholdState(current.config.householdCode);
  }
}

interface SupabaseHouseholdRow {
  household_code: string;
  config_json: HouseholdConfig;
  plan_json: WeeklyPlan;
  pantry_json: string[];
  checked_grocery_json: string[];
  updated_at: string;
}

interface SupabaseCustomRecipeRow {
  id: string;
  household_code: string;
  recipe_json: Recipe;
  created_at: string;
}

interface SupabaseFoodLogRow {
  id: string;
  household_code: string;
  date_iso: string;
  slot_type: MealSlotType;
  food_name: string;
  grams: number;
  kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  source: 'plan' | 'tpca_plato' | 'manual';
}

export class SupabaseStore implements INeatEatStore {
  private readonly baseUrl: string;
  private readonly serviceRoleKey: string;
  private readonly now: () => Date;

  constructor(
    supabaseUrl: string,
    serviceRoleKey: string,
    now: () => Date = () => new Date()
  ) {
    this.baseUrl = supabaseUrl.replace(/\/+$/, '');
    this.serviceRoleKey = serviceRoleKey;
    this.now = now;
  }

  public getTodayIso(): string {
    return getLocalDate(this.now(), DEFAULT_TIME_ZONE);
  }

  private async rest<T>(
    pathWithQuery: string,
    init: { method?: string; body?: unknown; prefer?: string } = {}
  ): Promise<T> {
    const headers: Record<string, string> = {
      apikey: this.serviceRoleKey,
      Authorization: `Bearer ${this.serviceRoleKey}`,
      'Content-Type': 'application/json',
    };
    if (init.prefer) {
      headers['Prefer'] = init.prefer;
    }

    const res = await fetch(`${this.baseUrl}/rest/v1/${pathWithQuery}`, {
      method: init.method ?? 'GET',
      headers,
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    });

    const text = await res.text();
    if (!res.ok) {
      throw new Error(`Supabase error (${res.status}): ${text.slice(0, 200)}`);
    }
    return (text ? JSON.parse(text) : null) as T;
  }

  private async saveHouseholdRaw(
    code: string,
    config: HouseholdConfig,
    plan: WeeklyPlan,
    pantryIds: string[],
    checkedGroceryIds: string[]
  ): Promise<void> {
    await this.rest('households?on_conflict=household_code', {
      method: 'POST',
      prefer: 'resolution=merge-duplicates,return=minimal',
      body: {
        household_code: code,
        config_json: config,
        plan_json: plan,
        pantry_json: pantryIds,
        checked_grocery_json: checkedGroceryIds,
        updated_at: new Date().toISOString(),
      },
    });
  }

  public async ensureHousehold(rawCode: string): Promise<HouseholdState> {
    const code = normalizeCode(rawCode);
    const rows = await this.rest<SupabaseHouseholdRow[]>(
      `households?household_code=eq.${encodeURIComponent(code)}&select=*&limit=1`
    );

    if (!rows || rows.length === 0) {
      const config = createBlankConfig(code);
      const emptyPlan = createEmptyPlan(config);
      await this.saveHouseholdRaw(code, config, emptyPlan, [], []);
    }

    return this.getHouseholdState(code);
  }

  public async getHouseholdState(rawCode: string): Promise<HouseholdState> {
    const code = normalizeCode(rawCode);
    const rows = await this.rest<SupabaseHouseholdRow[]>(
      `households?household_code=eq.${encodeURIComponent(code)}&select=*&limit=1`
    );
    if (!rows || rows.length === 0) {
      return this.ensureHousehold(code);
    }

    const row = rows[0];
    const todayIso = this.getTodayIso();

    const [recipeRows, logRows] = await Promise.all([
      this.rest<SupabaseCustomRecipeRow[]>(
        `custom_recipes?household_code=eq.${encodeURIComponent(code)}&select=recipe_json&order=created_at.desc`
      ),
      this.rest<SupabaseFoodLogRow[]>(
        `daily_food_logs?household_code=eq.${encodeURIComponent(code)}&date_iso=eq.${encodeURIComponent(todayIso)}&select=*`
      ),
    ]);

    const customRecipes = (recipeRows ?? []).map((r) => r.recipe_json);
    const todayLogs: DailyFoodLogEntry[] = (logRows ?? []).map((r) => ({
      id: r.id,
      dateIso: r.date_iso,
      slotType: r.slot_type,
      foodName: r.food_name,
      grams: r.grams,
      kcal: r.kcal,
      proteinG: r.protein_g,
      carbsG: r.carbs_g,
      fatG: r.fat_g,
      source: r.source,
    }));

    return assembleState(
      row.config_json,
      row.plan_json,
      row.pantry_json ?? [],
      row.checked_grocery_json ?? [],
      customRecipes,
      todayLogs
    );
  }

  public async updateConfigAndRegenerate(
    rawCode: string,
    patch: Partial<HouseholdConfig> & { pantryIds?: string[] }
  ): Promise<HouseholdState> {
    const current = await this.ensureHousehold(rawCode);
    const mergedProfile = {
      ...current.config.profile,
      ...(patch.profile ?? {}),
    };
    const dietStyle = patch.dietStyle ?? current.config.dietStyle;
    const nextPantry = Array.isArray(patch.pantryIds)
      ? [...new Set(patch.pantryIds)]
      : current.pantryIds;

    const updatedConfig: HouseholdConfig = {
      ...current.config,
      ...patch,
      householdCode: current.config.householdCode,
      onboardingCompleted: true,
      profile: mergedProfile,
      dietStyle,
      targets: calculateMacroTargets(mergedProfile, dietStyle),
    };

    const newPlan = generateWeeklyMealPlan(updatedConfig, current.customRecipes, nextPantry);
    await this.saveHouseholdRaw(updatedConfig.householdCode, updatedConfig, newPlan, nextPantry, []);
    return this.getHouseholdState(updatedConfig.householdCode);
  }

  public async resetHousehold(rawCode: string): Promise<HouseholdState> {
    const code = normalizeCode(rawCode);
    const config = createBlankConfig(code);
    const emptyPlan = createEmptyPlan(config);
    await this.rest(`daily_food_logs?household_code=eq.${encodeURIComponent(code)}`, {
      method: 'DELETE',
    });
    await this.saveHouseholdRaw(code, config, emptyPlan, [], []);
    return this.getHouseholdState(code);
  }

  public async regeneratePlan(rawCode: string): Promise<HouseholdState> {
    const current = await this.ensureHousehold(rawCode);
    const newPlan = generateWeeklyMealPlan(current.config, current.customRecipes, current.pantryIds);
    await this.saveHouseholdRaw(
      current.config.householdCode,
      current.config,
      newPlan,
      current.pantryIds,
      []
    );
    return this.getHouseholdState(current.config.householdCode);
  }

  public async swapMeal(
    rawCode: string,
    dayIndex: number,
    slotType: MealSlotType,
    recipeId: string
  ): Promise<HouseholdState> {
    const current = await this.ensureHousehold(rawCode);
    const allRecipes = [...PERUVIAN_RECIPES, ...current.customRecipes];
    const targetRecipe = allRecipes.find((r) => r.id === recipeId);
    if (!targetRecipe) {
      throw new Error('Receta no encontrada en el catálogo');
    }

    const updatedPlan = swapMealInPlan(
      current.plan,
      dayIndex,
      slotType,
      targetRecipe,
      current.config,
      current.customRecipes
    );

    await this.saveHouseholdRaw(
      current.config.householdCode,
      current.config,
      updatedPlan,
      current.pantryIds,
      current.checkedGroceryIds
    );
    return this.getHouseholdState(current.config.householdCode);
  }

  public async toggleMealEaten(
    rawCode: string,
    dayIndex: number,
    slotType: MealSlotType,
    desiredEaten?: boolean
  ): Promise<HouseholdState> {
    const current = await this.ensureHousehold(rawCode);
    const code = current.config.householdCode;
    const todayIso = this.getTodayIso();
    const deterministicLogId = buildPlanMealLogId(code, dayIndex, slotType);

    let mealFound = false;
    let nextEaten = false;
    let targetLogId = deterministicLogId;
    let toggledMealName = '';
    let toggledMealData = null as { kcal: number; proteinG: number; carbsG: number; fatG: number } | null;

    const newDays = current.plan.days.map((d) => {
      if (d.dayIndex !== dayIndex) return d;
      const meals = d.meals.map((m) => {
        if (m.slotType !== slotType) return m;
        mealFound = true;
        targetLogId = m.eatenLogId || deterministicLogId;
        nextEaten = desiredEaten !== undefined ? desiredEaten : !m.eaten;
        toggledMealName = m.recipeName;
        toggledMealData = {
          kcal: m.kcalPerPerson,
          proteinG: m.proteinG,
          carbsG: m.carbsG,
          fatG: m.fatG,
        };
        if (nextEaten) {
          return { ...m, eaten: true, eatenLogId: targetLogId };
        }
        const { eatenLogId: _removed, ...rest } = m;
        return { ...rest, eaten: false };
      });
      return { ...d, meals };
    });

    if (!mealFound) {
      return current;
    }

    const updatedPlan = recalculateWeeklyTotals(newDays, current.config, current.customRecipes);
    await this.saveHouseholdRaw(
      code,
      current.config,
      updatedPlan,
      current.pantryIds,
      current.checkedGroceryIds
    );

    if (nextEaten && toggledMealData) {
      await this.rest('daily_food_logs?on_conflict=id', {
        method: 'POST',
        prefer: 'resolution=merge-duplicates,return=minimal',
        body: {
          id: targetLogId,
          household_code: code,
          date_iso: todayIso,
          slot_type: slotType,
          food_name: toggledMealName,
          grams: 350,
          kcal: toggledMealData.kcal,
          protein_g: toggledMealData.proteinG,
          carbs_g: toggledMealData.carbsG,
          fat_g: toggledMealData.fatG,
          source: 'plan',
        },
      });
    } else {
      await this.rest(
        `daily_food_logs?id=eq.${encodeURIComponent(targetLogId)}&household_code=eq.${encodeURIComponent(code)}`,
        { method: 'DELETE' }
      );
    }

    return this.getHouseholdState(code);
  }

  public async setPantry(rawCode: string, pantryIds: string[]): Promise<HouseholdState> {
    const current = await this.ensureHousehold(rawCode);
    const unique = [...new Set(pantryIds)];
    await this.saveHouseholdRaw(
      current.config.householdCode,
      current.config,
      current.plan,
      unique,
      current.checkedGroceryIds
    );
    return this.getHouseholdState(current.config.householdCode);
  }

  public async toggleGroceryChecked(rawCode: string, ingredientId: string): Promise<HouseholdState> {
    const current = await this.ensureHousehold(rawCode);
    const set = new Set(current.checkedGroceryIds);
    if (set.has(ingredientId)) {
      set.delete(ingredientId);
    } else {
      set.add(ingredientId);
    }
    await this.saveHouseholdRaw(
      current.config.householdCode,
      current.config,
      current.plan,
      current.pantryIds,
      [...set]
    );
    return this.getHouseholdState(current.config.householdCode);
  }

  public async addCustomRecipe(rawCode: string, recipe: Recipe): Promise<HouseholdState> {
    const current = await this.ensureHousehold(rawCode);
    await this.rest('custom_recipes', {
      method: 'POST',
      prefer: 'return=minimal',
      body: {
        id: recipe.id,
        household_code: current.config.householdCode,
        recipe_json: recipe,
        created_at: new Date().toISOString(),
      },
    });
    return this.getHouseholdState(current.config.householdCode);
  }

  public async addFoodLog(
    rawCode: string,
    entry: Omit<DailyFoodLogEntry, 'id'>
  ): Promise<HouseholdState> {
    const current = await this.ensureHousehold(rawCode);
    const id = `log_${randomUUID().slice(0, 8)}`;
    await this.rest('daily_food_logs', {
      method: 'POST',
      prefer: 'return=minimal',
      body: {
        id,
        household_code: current.config.householdCode,
        date_iso: entry.dateIso,
        slot_type: entry.slotType,
        food_name: entry.foodName,
        grams: entry.grams,
        kcal: entry.kcal,
        protein_g: entry.proteinG,
        carbs_g: entry.carbsG,
        fat_g: entry.fatG,
        source: entry.source,
      },
    });
    return this.getHouseholdState(current.config.householdCode);
  }

  public async deleteFoodLog(rawCode: string, logId: string): Promise<HouseholdState> {
    const current = await this.ensureHousehold(rawCode);
    await this.rest(
      `daily_food_logs?id=eq.${encodeURIComponent(logId)}&household_code=eq.${encodeURIComponent(current.config.householdCode)}`,
      { method: 'DELETE' }
    );
    return this.getHouseholdState(current.config.householdCode);
  }
}
