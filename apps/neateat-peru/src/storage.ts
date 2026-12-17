import { DatabaseSync } from 'node:sqlite';
import { randomUUID } from 'node:crypto';
import {
  buildConsolidatedGroceryList,
  calculateMacroTargets,
  generateWeeklyMealPlan,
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
  onboarded: boolean;
  config: HouseholdConfig;
  plan: WeeklyPlan | null;
  pantryIds: string[];
  checkedGroceryIds: string[];
  customRecipes: Recipe[];
  grocery: GrocerySummary | null;
  todayLogs: DailyFoodLogEntry[];
}

export function createEmptyConfig(householdCode = 'MI-HOGAR'): HouseholdConfig {
  const profile = {
    name: '',
    sex: 'F' as const,
    age: 28,
    weightKg: 65,
    heightCm: 165,
    activityLevel: 'moderado' as const,
    goal: 'bajar_peso' as const,
  };
  const dietStyle = 'balanceada' as const;
  return {
    householdCode,
    onboarded: false,
    profile,
    targets: calculateMacroTargets(profile, dietStyle),
    weeklyBudgetPen: 160,
    channel: 'mercado',
    adults: 1,
    children: 0,
    dietStyle,
    allergies: [],
    excludedIngredients: [],
    appliances: ['cocina_gas', 'sarten', 'licuadora'],
    mealPrepMode: false,
  };
}

export function createDemoConfig(householdCode = 'LIMA-DEMO'): HouseholdConfig {
  const profile = {
    name: 'Valeria Paredes',
    sex: 'F' as const,
    age: 29,
    weightKg: 64,
    heightCm: 162,
    activityLevel: 'moderado' as const,
    goal: 'bajar_peso' as const,
  };
  const dietStyle = 'balanceada' as const;
  return {
    householdCode,
    onboarded: true,
    primaryMotivation: 'ahorrar',
    profile,
    targets: calculateMacroTargets(profile, dietStyle),
    weeklyBudgetPen: 185,
    channel: 'mercado',
    adults: 2,
    children: 0,
    dietStyle,
    allergies: [],
    excludedIngredients: [],
    appliances: ['cocina_gas', 'sarten', 'arrocera', 'licuadora'],
    mealPrepMode: true,
  };
}

export class NeatEatPeruStore {
  private readonly db: DatabaseSync;

  constructor(dbPath: string = ':memory:') {
    this.db = new DatabaseSync(dbPath);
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
    return new Date().toISOString().slice(0, 10);
  }

  public ensureHousehold(rawCode: string): HouseholdState {
    const code = rawCode.trim().toUpperCase() || 'MI-HOGAR';
    const row = this.db
      .prepare('SELECT * FROM households WHERE household_code = ?')
      .get(code) as
      | {
          household_code: string;
          config_json: string;
          plan_json: string;
          pantry_json: string;
          checked_grocery_json: string;
        }
      | undefined;

    if (!row) {
      const config = createEmptyConfig(code);
      this.saveHouseholdRaw(code, config, null, [], []);
      return this.getHouseholdState(code);
    }

    return this.getHouseholdState(code);
  }

  public resetHousehold(rawCode: string): HouseholdState {
    const code = rawCode.trim().toUpperCase() || 'MI-HOGAR';
    const config = createEmptyConfig(code);
    this.db.prepare('DELETE FROM daily_food_logs WHERE household_code = ?').run(code);
    this.db.prepare('DELETE FROM custom_recipes WHERE household_code = ?').run(code);
    this.saveHouseholdRaw(code, config, null, [], []);
    return this.getHouseholdState(code);
  }

  public loadDemoHousehold(rawCode: string): HouseholdState {
    const code = rawCode.trim().toUpperCase() || 'MI-HOGAR';
    const config = createDemoConfig(code);
    const plan = generateWeeklyMealPlan(config);
    const defaultPantry = ['arroz', 'aceite_vegetal', 'cebolla_roja', 'limon'];
    this.saveHouseholdRaw(code, config, plan, defaultPantry, []);
    return this.getHouseholdState(code);
  }

  private saveHouseholdRaw(
    code: string,
    config: HouseholdConfig,
    plan: WeeklyPlan | null,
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

  public getCustomRecipes(code: string): Recipe[] {
    const rows = this.db
      .prepare('SELECT recipe_json FROM custom_recipes WHERE household_code = ? ORDER BY created_at DESC')
      .all(code) as Array<{ recipe_json: string }>;
    return rows.map((r) => JSON.parse(r.recipe_json) as Recipe);
  }

  public getTodayLogs(code: string, dateIso: string = this.getTodayIso()): DailyFoodLogEntry[] {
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

  public getHouseholdState(rawCode: string): HouseholdState {
    const code = rawCode.trim().toUpperCase() || 'MI-HOGAR';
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

    const config = JSON.parse(row.config_json) as HouseholdConfig;
    const plan = JSON.parse(row.plan_json) as WeeklyPlan | null;
    const pantryIds = JSON.parse(row.pantry_json) as string[];
    const checkedGroceryIds = JSON.parse(row.checked_grocery_json) as string[];
    const customRecipes = this.getCustomRecipes(code);
    const grocery = plan
      ? buildConsolidatedGroceryList(plan, config.channel, pantryIds, checkedGroceryIds, customRecipes)
      : null;
    const todayLogs = this.getTodayLogs(code);

    return {
      onboarded: Boolean(config.onboarded && plan),
      config,
      plan,
      pantryIds,
      checkedGroceryIds,
      customRecipes,
      grocery,
      todayLogs,
    };
  }

  public updateConfigAndRegenerate(
    rawCode: string,
    patch: Partial<HouseholdConfig>
  ): HouseholdState {
    const current = this.ensureHousehold(rawCode);
    const mergedProfile = {
      ...current.config.profile,
      ...(patch.profile ?? {}),
    };
    const dietStyle = patch.dietStyle ?? current.config.dietStyle;
    const updatedConfig: HouseholdConfig = {
      ...current.config,
      ...patch,
      onboarded: true,
      householdCode: current.config.householdCode,
      profile: mergedProfile,
      dietStyle,
      targets: calculateMacroTargets(mergedProfile, dietStyle),
    };

    const newPlan = generateWeeklyMealPlan(updatedConfig, current.customRecipes);
    this.saveHouseholdRaw(
      updatedConfig.householdCode,
      updatedConfig,
      newPlan,
      current.pantryIds,
      []
    );
    return this.getHouseholdState(updatedConfig.householdCode);
  }

  public regeneratePlan(rawCode: string): HouseholdState {
    const current = this.ensureHousehold(rawCode);
    const updatedConfig = { ...current.config, onboarded: true };
    const newPlan = generateWeeklyMealPlan(updatedConfig, current.customRecipes);
    this.saveHouseholdRaw(
      updatedConfig.householdCode,
      updatedConfig,
      newPlan,
      current.pantryIds,
      []
    );
    return this.getHouseholdState(updatedConfig.householdCode);
  }

  public swapMeal(
    rawCode: string,
    dayIndex: number,
    slotType: MealSlotType,
    recipeId: string
  ): HouseholdState {
    const current = this.ensureHousehold(rawCode);
    if (!current.plan) {
      throw new Error('Primero completa la configuración inicial para generar un plan.');
    }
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

  public toggleMealEaten(rawCode: string, dayIndex: number, slotType: MealSlotType): HouseholdState {
    const current = this.ensureHousehold(rawCode);
    if (!current.plan) return current;
    const todayIso = this.getTodayIso();
    let toggledMealName = '';
    let toggledMealData: { kcal: number; proteinG: number; carbsG: number; fatG: number } | null = null;
    let becameEaten = false;

    const newDays = current.plan.days.map((d) => {
      if (d.dayIndex !== dayIndex) return d;
      const meals = d.meals.map((m) => {
        if (m.slotType !== slotType) return m;
        becameEaten = !m.eaten;
        toggledMealName = m.recipeName;
        toggledMealData = {
          kcal: m.kcalPerPerson,
          proteinG: m.proteinG,
          carbsG: m.carbsG,
          fatG: m.fatG,
        };
        return { ...m, eaten: becameEaten };
      });
      return { ...d, meals };
    });

    const updatedPlan = recalculateWeeklyTotals(newDays, current.config, current.customRecipes);
    this.saveHouseholdRaw(
      current.config.householdCode,
      current.config,
      updatedPlan,
      current.pantryIds,
      current.checkedGroceryIds
    );

    if (becameEaten && toggledMealData) {
      this.addFoodLog(current.config.householdCode, {
        dateIso: todayIso,
        slotType,
        foodName: toggledMealName,
        grams: 350,
        kcal: toggledMealData.kcal,
        proteinG: toggledMealData.proteinG,
        carbsG: toggledMealData.carbsG,
        fatG: toggledMealData.fatG,
        source: 'plan',
      });
    }

    return this.getHouseholdState(current.config.householdCode);
  }

  public setPantry(rawCode: string, pantryIds: string[]): HouseholdState {
    const current = this.ensureHousehold(rawCode);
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

  public toggleGroceryChecked(rawCode: string, ingredientId: string): HouseholdState {
    const current = this.ensureHousehold(rawCode);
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

  public addCustomRecipe(rawCode: string, recipe: Recipe): HouseholdState {
    const current = this.ensureHousehold(rawCode);
    this.db
      .prepare(
        'INSERT INTO custom_recipes (id, household_code, recipe_json, created_at) VALUES (?, ?, ?, ?)'
      )
      .run(recipe.id, current.config.householdCode, JSON.stringify(recipe), new Date().toISOString());
    return this.getHouseholdState(current.config.householdCode);
  }

  public addFoodLog(
    rawCode: string,
    entry: Omit<DailyFoodLogEntry, 'id'>
  ): HouseholdState {
    const current = this.ensureHousehold(rawCode);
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

  public deleteFoodLog(rawCode: string, logId: string): HouseholdState {
    const current = this.ensureHousehold(rawCode);
    this.db
      .prepare('DELETE FROM daily_food_logs WHERE id = ? AND household_code = ?')
      .run(logId, current.config.householdCode);
    return this.getHouseholdState(current.config.householdCode);
  }
}
