import {
  ANALYTICS_ALLOWED_METADATA_KEYS,
  ANALYTICS_EVENT_NAMES,
  ANALYTICS_FORBIDDEN_KEYS,
  ANALYTICS_MAX_METADATA_KEYS,
  ANALYTICS_MAX_STRING_VALUE_LEN,
  type AnalyticsEventName,
  type AnalyticsSafeMetadata,
} from './analytics.ts';
import type {
  ActivityLevel,
  Allergen,
  Appliance,
  DietStyle,
  MealSlotType,
  NutritionGoal,
  Sex,
  ShoppingChannel,
  UserProfileInput,
} from './types.ts';

export const HTTP_LIMITS = Object.freeze({
  maxPayloadBytes: 64 * 1024,
  maxJsonDepth: 6,
  maxObjectKeys: 40,
  maxArrayLength: 100,
  householdCodeMinLen: 3,
  householdCodeMaxLen: 32,
  idMaxLen: 80,
  profileNameMaxLen: 80,
  ageMin: 16,
  ageMax: 95,
  weightKgMin: 35,
  weightKgMax: 220,
  heightCmMin: 120,
  heightCmMax: 220,
  customKcalMin: 1100,
  customKcalMax: 4200,
  weeklyBudgetPenMin: 40,
  weeklyBudgetPenMax: 2000,
  adultsMin: 1,
  adultsMax: 10,
  childrenMin: 0,
  childrenMax: 10,
  dayIndexMin: 0,
  dayIndexMax: 6,
  maxAllergies: 16,
  maxAppliances: 14,
  maxMealSlots: 5,
  maxDislikedItems: 50,
  maxForbiddenCustomItems: 50,
  maxPantryIds: 100,
  itemTextMaxLen: 60,
  scanTextMaxLen: 1000,
  recipeTitleMinLen: 2,
  recipeTitleMaxLen: 120,
  recipeRawIngredientsMaxLen: 4000,
  recipeMaxIngredientLines: 50,
  recipeRawStepsMaxLen: 6000,
  recipeMaxStepLines: 40,
  recipeUrlMaxLen: 500,
  maxCustomRecipesPerHousehold: 50,
  diaryFoodNameMinLen: 1,
  diaryFoodNameMaxLen: 120,
  diaryGramsMin: 1,
  diaryGramsMax: 2500,
  diaryKcalMin: 0,
  diaryKcalMax: 5000,
  diaryMacroGramsMin: 0,
  diaryMacroGramsMax: 500,
});

export const SEX_VALUES: readonly Sex[] = Object.freeze(['M', 'F']);
export const ACTIVITY_LEVEL_VALUES: readonly ActivityLevel[] = Object.freeze([
  'sedentario',
  'ligero',
  'moderado',
  'intenso',
  'atleta',
]);
export const NUTRITION_GOAL_VALUES: readonly NutritionGoal[] = Object.freeze([
  'bajar_peso',
  'mantener',
  'ganar_musculo',
]);
export const DIET_STYLE_VALUES: readonly DietStyle[] = Object.freeze([
  'balanceada',
  'alta_proteina',
  'economica_criolla',
  'vegetariana',
  'vegana',
  'baja_carbo',
  'sin_gluten',
  'antianemia',
  'suave_gastritis',
]);
export const SHOPPING_CHANNEL_VALUES: readonly ShoppingChannel[] = Object.freeze([
  'mercado',
  'plaza_vea',
  'metro',
  'tottus',
  'mass',
]);
export const APPLIANCE_VALUES: readonly Appliance[] = Object.freeze([
  'cocina_gas',
  'sarten',
  'olla_presion',
  'arrocera',
  'licuadora',
  'procesador',
  'air_fryer',
  'horno',
  'microondas',
  'sandwichera',
  'vaporera',
  'hervidor',
  'batidora',
  'parrilla',
]);
export const ALLERGEN_VALUES: readonly Allergen[] = Object.freeze([
  'lacteos',
  'huevo',
  'gluten',
  'pescado',
  'mariscos',
  'mani',
  'frutos_secos',
  'soya',
  'picante',
  'citricos',
  'carnes_rojas',
  'cerdo',
  'menestras',
  'azucar_anadida',
  'alto_sodio',
  'cafeina',
]);
export const MEAL_SLOT_VALUES: readonly MealSlotType[] = Object.freeze([
  'desayuno',
  'media_manana',
  'almuerzo',
  'snack',
  'cena',
]);
export const DIARY_SOURCE_VALUES = Object.freeze(['plan', 'tpca_plato', 'manual'] as const);
export type DiarySource = (typeof DIARY_SOURCE_VALUES)[number];

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const DERIVED_FIELDS = new Set([
  'targets',
  'plan',
  'grocery',
  'todayLogs',
  'customRecipes',
  'checkedGroceryIds',
  'onboardingCompleted',
  'clientState',
  'totalEstimatedCostPen',
  'totalMercadoCostPen',
  'totalSuperCostPen',
  'withinBudget',
  'avgDailyKcal',
  'bmr',
  'tdee',
  'targetKcal',
]);

const HOUSEHOLD_CODE_REGEX = /^[A-Z0-9][A-Z0-9_-]{2,31}$/;
const SAFE_ID_REGEX = /^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/;
const CONTROL_CHARS_REGEX = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;

export class ValidationError extends Error {
  public readonly statusCode: 400 | 409 | 413 | 415 | 422 | 429;
  public readonly code: string;
  public readonly field?: string;

  constructor(
    message: string,
    code = 'VALIDATION_ERROR',
    statusCode: 400 | 409 | 413 | 415 | 422 | 429 = 400,
    field?: string
  ) {
    super(message);
    this.name = 'ValidationError';
    this.code = code;
    this.statusCode = statusCode;
    this.field = field;
  }
}

export interface ValidatedOnboardingRequest {
  householdCode: string;
  profile: UserProfileInput;
  weeklyBudgetPen: number;
  channel: ShoppingChannel;
  adults: number;
  children: number;
  dietStyle: DietStyle;
  activeMealSlots: MealSlotType[];
  allergies: Allergen[];
  dislikedIngredients: string[];
  forbiddenFoodsCustom: string[];
  appliances: Appliance[];
  mealPrepMode: boolean;
  pantryIds: string[];
  pantryScanText: string;
}

export interface ValidatedHouseholdOnlyRequest {
  householdCode: string;
}

export interface ValidatedSwapMealRequest {
  householdCode: string;
  dayIndex: number;
  slotType: MealSlotType;
  recipeId: string;
}

export interface ValidatedToggleMealEatenRequest {
  householdCode: string;
  dayIndex: number;
  slotType: MealSlotType;
  eaten?: boolean;
}

export interface ValidatedGroceryToggleRequest {
  householdCode: string;
  ingredientId: string;
}

export interface ValidatedPantryUpdateRequest {
  householdCode: string;
  pantryIds: string[];
  scanText: string;
}

export interface ValidatedImportRecipeRequest {
  householdCode: string;
  title: string;
  rawIngredientsText: string;
  rawStepsText: string;
  slotTypes: MealSlotType[];
  sourceUrl?: string;
  videoUrl?: string;
  blogUrl?: string;
}

export interface ValidatedDiaryLogRequest {
  householdCode: string;
  slotType: MealSlotType;
  foodName: string;
  grams: number;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  source: DiarySource;
}

export interface ValidatedDiaryDeleteRequest {
  householdCode: string;
  logId: string;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

export function assertJsonStructureSafe(value: unknown, depth = 0): void {
  if (depth > HTTP_LIMITS.maxJsonDepth) {
    throw new ValidationError(
      `La estructura JSON excede la profundidad máxima (${HTTP_LIMITS.maxJsonDepth})`,
      'JSON_MAX_DEPTH_EXCEEDED',
      400
    );
  }

  if (Array.isArray(value)) {
    if (value.length > HTTP_LIMITS.maxArrayLength) {
      throw new ValidationError(
        `El arreglo excede el máximo permitido (${HTTP_LIMITS.maxArrayLength})`,
        'ARRAY_MAX_LENGTH_EXCEEDED',
        400
      );
    }
    for (const item of value) {
      assertJsonStructureSafe(item, depth + 1);
    }
    return;
  }

  if (value !== null && typeof value === 'object') {
    if (!isPlainObject(value)) {
      throw new ValidationError('Objeto JSON no válido', 'INVALID_JSON_OBJECT', 400);
    }
    const keys = Object.keys(value);
    if (keys.length > HTTP_LIMITS.maxObjectKeys) {
      throw new ValidationError(
        `El objeto excede el máximo de propiedades permitido (${HTTP_LIMITS.maxObjectKeys})`,
        'OBJECT_MAX_KEYS_EXCEEDED',
        400
      );
    }
    for (const key of keys) {
      if (FORBIDDEN_KEYS.has(key)) {
        throw new ValidationError('Propiedad no permitida en el payload', 'FORBIDDEN_KEY', 400, key);
      }
      assertJsonStructureSafe(value[key], depth + 1);
    }
  }
}

function rejectUnknownOrDerivedKeys(obj: Record<string, unknown>, allowedKeys: ReadonlySet<string>): void {
  for (const key of Object.keys(obj)) {
    if (DERIVED_FIELDS.has(key)) {
      throw new ValidationError(
        `El campo derivado '${key}' es calculado por el servidor y no debe enviarse`,
        'DERIVED_FIELD_NOT_ALLOWED',
        400,
        key
      );
    }
    if (!allowedKeys.has(key)) {
      throw new ValidationError(
        `Campo no reconocido '${key}'`,
        'UNKNOWN_FIELD',
        400,
        key
      );
    }
  }
}

function ensurePlainBody(raw: unknown): Record<string, unknown> {
  if (!isPlainObject(raw)) {
    throw new ValidationError('El cuerpo de la solicitud debe ser un objeto JSON', 'INVALID_BODY', 400);
  }
  assertJsonStructureSafe(raw);
  return raw;
}

function readString(
  value: unknown,
  field: string,
  options: { required?: boolean; minLen?: number; maxLen: number; allowEmpty?: boolean; preserveNewlines?: boolean }
): string {
  if (value === undefined || value === null) {
    if (options.required) {
      throw new ValidationError(`El campo '${field}' es obligatorio`, 'MISSING_FIELD', 400, field);
    }
    return '';
  }
  if (typeof value !== 'string') {
    throw new ValidationError(`El campo '${field}' debe ser texto`, 'INVALID_TYPE', 400, field);
  }
  const trimmed = value.trim();
  if (CONTROL_CHARS_REGEX.test(trimmed)) {
    throw new ValidationError(
      `El campo '${field}' contiene caracteres de control no permitidos`,
      'INVALID_CHARACTERS',
      400,
      field
    );
  }
  if (!options.preserveNewlines && /[\r\n]/.test(trimmed)) {
    throw new ValidationError(
      `El campo '${field}' no admite saltos de línea`,
      'INVALID_CHARACTERS',
      400,
      field
    );
  }
  if (trimmed.length === 0 && !options.allowEmpty) {
    if (options.required) {
      throw new ValidationError(`El campo '${field}' es obligatorio`, 'EMPTY_FIELD', 400, field);
    }
    return '';
  }
  const minLen = options.minLen ?? 0;
  if (trimmed.length < minLen) {
    throw new ValidationError(
      `El campo '${field}' debe tener al menos ${minLen} caracteres`,
      'TEXT_TOO_SHORT',
      400,
      field
    );
  }
  if (trimmed.length > options.maxLen) {
    throw new ValidationError(
      `El campo '${field}' excede el máximo de ${options.maxLen} caracteres`,
      'TEXT_TOO_LONG',
      400,
      field
    );
  }
  return trimmed;
}

function readNumber(
  value: unknown,
  field: string,
  options: { min: number; max: number; integer?: boolean; defaultValue?: number }
): number {
  if (value === undefined || value === null || value === '') {
    if (options.defaultValue !== undefined) {
      return options.defaultValue;
    }
    throw new ValidationError(`El campo '${field}' es obligatorio`, 'MISSING_FIELD', 400, field);
  }
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new ValidationError(`El campo '${field}' debe ser un número válido`, 'INVALID_NUMBER', 400, field);
  }
  if (options.integer && !Number.isInteger(value)) {
    throw new ValidationError(`El campo '${field}' debe ser un número entero`, 'INVALID_INTEGER', 400, field);
  }
  if (value < options.min || value > options.max) {
    throw new ValidationError(
      `El campo '${field}' debe estar entre ${options.min} y ${options.max}`,
      'NUMBER_OUT_OF_RANGE',
      400,
      field
    );
  }
  return value;
}

function readBoolean(value: unknown, field: string, defaultValue = false): boolean {
  if (value === undefined || value === null) return defaultValue;
  if (typeof value !== 'boolean') {
    throw new ValidationError(`El campo '${field}' debe ser booleano`, 'INVALID_BOOLEAN', 400, field);
  }
  return value;
}

function readEnum<T extends string>(
  value: unknown,
  field: string,
  allowed: readonly T[],
  options: { required?: boolean; defaultValue?: T } = {}
): T {
  if (value === undefined || value === null || value === '') {
    if (options.defaultValue !== undefined) return options.defaultValue;
    if (options.required) {
      throw new ValidationError(`El campo '${field}' es obligatorio`, 'MISSING_FIELD', 400, field);
    }
  }
  if (typeof value !== 'string' || !allowed.includes(value as T)) {
    throw new ValidationError(
      `El campo '${field}' no es un valor permitido`,
      'INVALID_ENUM',
      400,
      field
    );
  }
  return value as T;
}

function readEnumArray<T extends string>(
  value: unknown,
  field: string,
  allowed: readonly T[],
  options: { minLen?: number; maxLen: number; defaultValue?: T[] }
): T[] {
  if (value === undefined || value === null) {
    if (options.defaultValue !== undefined) return [...options.defaultValue];
    if ((options.minLen ?? 0) > 0) {
      throw new ValidationError(`El campo '${field}' es obligatorio`, 'MISSING_FIELD', 400, field);
    }
    return [];
  }
  if (!Array.isArray(value)) {
    throw new ValidationError(`El campo '${field}' debe ser un arreglo`, 'INVALID_ARRAY', 400, field);
  }
  if (value.length > options.maxLen) {
    throw new ValidationError(
      `El campo '${field}' excede el máximo de ${options.maxLen} elementos`,
      'ARRAY_TOO_LARGE',
      400,
      field
    );
  }
  const unique = new Set<T>();
  for (const item of value) {
    if (typeof item !== 'string' || !allowed.includes(item as T)) {
      throw new ValidationError(
        `El campo '${field}' contiene un valor no permitido`,
        'INVALID_ENUM_ITEM',
        400,
        field
      );
    }
    unique.add(item as T);
  }
  const result = [...unique];
  if (result.length < (options.minLen ?? 0)) {
    throw new ValidationError(
      `El campo '${field}' requiere al menos ${options.minLen} elemento(s)`,
      'ARRAY_TOO_SMALL',
      400,
      field
    );
  }
  return result;
}

function readSafeId(value: unknown, field: string): string {
  const id = readString(value, field, { required: true, minLen: 1, maxLen: HTTP_LIMITS.idMaxLen });
  if (!SAFE_ID_REGEX.test(id)) {
    throw new ValidationError(
      `El campo '${field}' tiene un formato de identificador inválido`,
      'INVALID_ID',
      400,
      field
    );
  }
  return id;
}

function readSafeIdArray(value: unknown, field: string, maxLen: number): string[] {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) {
    throw new ValidationError(`El campo '${field}' debe ser un arreglo`, 'INVALID_ARRAY', 400, field);
  }
  if (value.length > maxLen) {
    throw new ValidationError(
      `El campo '${field}' excede el máximo de ${maxLen} elementos`,
      'ARRAY_TOO_LARGE',
      400,
      field
    );
  }
  const unique = new Set<string>();
  for (const item of value) {
    unique.add(readSafeId(item, field));
  }
  return [...unique];
}

function readStringArray(value: unknown, field: string, maxLen: number, itemMaxLen: number): string[] {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) {
    throw new ValidationError(`El campo '${field}' debe ser un arreglo`, 'INVALID_ARRAY', 400, field);
  }
  if (value.length > maxLen) {
    throw new ValidationError(
      `El campo '${field}' excede el máximo de ${maxLen} elementos`,
      'ARRAY_TOO_LARGE',
      400,
      field
    );
  }
  const unique = new Set<string>();
  for (const item of value) {
    unique.add(readString(item, field, { required: true, minLen: 1, maxLen: itemMaxLen }));
  }
  return [...unique];
}

function readOptionalHttpUrl(value: unknown, field: string): string | undefined {
  if (value === undefined || value === null) return undefined;
  const raw = readString(value, field, {
    required: false,
    allowEmpty: true,
    maxLen: HTTP_LIMITS.recipeUrlMaxLen,
  });
  if (!raw) return undefined;
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    throw new ValidationError(`El campo '${field}' no es una URL válida`, 'INVALID_URL', 400, field);
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new ValidationError(
      `El campo '${field}' solo admite enlaces http o https`,
      'INVALID_URL_PROTOCOL',
      400,
      field
    );
  }
  return parsed.toString();
}

export function parseHouseholdCode(raw: unknown, fallback = 'MI-PLAN'): string {
  const source = raw === undefined || raw === null || raw === '' ? fallback : raw;
  if (typeof source !== 'string') {
    throw new ValidationError('El identificador de hogar debe ser texto', 'INVALID_HOUSEHOLD', 400, 'householdCode');
  }
  const normalized = source.trim().toUpperCase();
  if (
    normalized.length < HTTP_LIMITS.householdCodeMinLen ||
    normalized.length > HTTP_LIMITS.householdCodeMaxLen ||
    !HOUSEHOLD_CODE_REGEX.test(normalized)
  ) {
    throw new ValidationError(
      `El identificador de hogar debe tener entre ${HTTP_LIMITS.householdCodeMinLen} y ${HTTP_LIMITS.householdCodeMaxLen} caracteres (A-Z, 0-9, _ o -)`,
      'INVALID_HOUSEHOLD',
      400,
      'householdCode'
    );
  }
  return normalized;
}

function resolveHouseholdCode(body: Record<string, unknown>, fallbackQueryHousehold: string): string {
  if (body.householdCode !== undefined && body.householdCode !== null && body.householdCode !== '') {
    return parseHouseholdCode(body.householdCode);
  }
  return parseHouseholdCode(fallbackQueryHousehold);
}

export function validateBootstrapQuery(rawHousehold: string | null): string {
  if (rawHousehold === null || rawHousehold === '') {
    return parseHouseholdCode('MI-PLAN');
  }
  return parseHouseholdCode(rawHousehold);
}

const ONBOARDING_ALLOWED_KEYS = new Set([
  'householdCode',
  'profile',
  'weeklyBudgetPen',
  'channel',
  'adults',
  'children',
  'dietStyle',
  'activeMealSlots',
  'allergies',
  'dislikedIngredients',
  'forbiddenFoodsCustom',
  'appliances',
  'mealPrepMode',
  'pantryIds',
  'pantryScanText',
]);

const PROFILE_ALLOWED_KEYS = new Set([
  'name',
  'sex',
  'age',
  'weightKg',
  'heightCm',
  'activityLevel',
  'goal',
  'customKcalTarget',
]);

export function validateOnboardingRequest(
  raw: unknown,
  fallbackQueryHousehold: string
): ValidatedOnboardingRequest {
  const body = ensurePlainBody(raw);
  rejectUnknownOrDerivedKeys(body, ONBOARDING_ALLOWED_KEYS);
  const householdCode = resolveHouseholdCode(body, fallbackQueryHousehold);

  if (!isPlainObject(body.profile)) {
    throw new ValidationError("El campo 'profile' es obligatorio y debe ser un objeto", 'INVALID_PROFILE', 400, 'profile');
  }
  const rawProfile = body.profile;
  rejectUnknownOrDerivedKeys(rawProfile, PROFILE_ALLOWED_KEYS);

  const profile: UserProfileInput = {
    name: readString(rawProfile.name, 'profile.name', {
      required: false,
      allowEmpty: true,
      maxLen: HTTP_LIMITS.profileNameMaxLen,
    }),
    sex: readEnum(rawProfile.sex, 'profile.sex', SEX_VALUES, { required: true }),
    age: readNumber(rawProfile.age, 'profile.age', {
      min: HTTP_LIMITS.ageMin,
      max: HTTP_LIMITS.ageMax,
      integer: true,
    }),
    weightKg: readNumber(rawProfile.weightKg, 'profile.weightKg', {
      min: HTTP_LIMITS.weightKgMin,
      max: HTTP_LIMITS.weightKgMax,
    }),
    heightCm: readNumber(rawProfile.heightCm, 'profile.heightCm', {
      min: HTTP_LIMITS.heightCmMin,
      max: HTTP_LIMITS.heightCmMax,
    }),
    activityLevel: readEnum(rawProfile.activityLevel, 'profile.activityLevel', ACTIVITY_LEVEL_VALUES, {
      required: true,
    }),
    goal: readEnum(rawProfile.goal, 'profile.goal', NUTRITION_GOAL_VALUES, { required: true }),
  };

  if (rawProfile.customKcalTarget !== undefined && rawProfile.customKcalTarget !== null && rawProfile.customKcalTarget !== '') {
    profile.customKcalTarget = readNumber(rawProfile.customKcalTarget, 'profile.customKcalTarget', {
      min: HTTP_LIMITS.customKcalMin,
      max: HTTP_LIMITS.customKcalMax,
      integer: true,
    });
  }

  return {
    householdCode,
    profile,
    weeklyBudgetPen: readNumber(body.weeklyBudgetPen, 'weeklyBudgetPen', {
      min: HTTP_LIMITS.weeklyBudgetPenMin,
      max: HTTP_LIMITS.weeklyBudgetPenMax,
      defaultValue: 180,
    }),
    channel: readEnum(body.channel, 'channel', SHOPPING_CHANNEL_VALUES, { defaultValue: 'mercado' }),
    adults: readNumber(body.adults, 'adults', {
      min: HTTP_LIMITS.adultsMin,
      max: HTTP_LIMITS.adultsMax,
      integer: true,
      defaultValue: 1,
    }),
    children: readNumber(body.children, 'children', {
      min: HTTP_LIMITS.childrenMin,
      max: HTTP_LIMITS.childrenMax,
      integer: true,
      defaultValue: 0,
    }),
    dietStyle: readEnum(body.dietStyle, 'dietStyle', DIET_STYLE_VALUES, { defaultValue: 'balanceada' }),
    activeMealSlots: readEnumArray(body.activeMealSlots, 'activeMealSlots', MEAL_SLOT_VALUES, {
      minLen: 1,
      maxLen: HTTP_LIMITS.maxMealSlots,
      defaultValue: ['desayuno', 'almuerzo', 'cena', 'snack'],
    }),
    allergies: readEnumArray(body.allergies, 'allergies', ALLERGEN_VALUES, {
      minLen: 0,
      maxLen: HTTP_LIMITS.maxAllergies,
      defaultValue: [],
    }),
    dislikedIngredients: readStringArray(
      body.dislikedIngredients,
      'dislikedIngredients',
      HTTP_LIMITS.maxDislikedItems,
      HTTP_LIMITS.itemTextMaxLen
    ),
    forbiddenFoodsCustom: readStringArray(
      body.forbiddenFoodsCustom,
      'forbiddenFoodsCustom',
      HTTP_LIMITS.maxForbiddenCustomItems,
      HTTP_LIMITS.itemTextMaxLen
    ),
    appliances: readEnumArray(body.appliances, 'appliances', APPLIANCE_VALUES, {
      minLen: 1,
      maxLen: HTTP_LIMITS.maxAppliances,
      defaultValue: ['cocina_gas'],
    }),
    mealPrepMode: readBoolean(body.mealPrepMode, 'mealPrepMode', false),
    pantryIds: readSafeIdArray(body.pantryIds, 'pantryIds', HTTP_LIMITS.maxPantryIds),
    pantryScanText: readString(body.pantryScanText, 'pantryScanText', {
      required: false,
      allowEmpty: true,
      maxLen: HTTP_LIMITS.scanTextMaxLen,
      preserveNewlines: true,
    }),
  };
}

const HOUSEHOLD_ONLY_ALLOWED_KEYS = new Set(['householdCode']);

export function validateHouseholdOnlyRequest(
  raw: unknown,
  fallbackQueryHousehold: string
): ValidatedHouseholdOnlyRequest {
  const body = ensurePlainBody(raw);
  rejectUnknownOrDerivedKeys(body, HOUSEHOLD_ONLY_ALLOWED_KEYS);
  return {
    householdCode: resolveHouseholdCode(body, fallbackQueryHousehold),
  };
}

const SWAP_ALLOWED_KEYS = new Set(['householdCode', 'dayIndex', 'slotType', 'recipeId']);

export function validateSwapMealRequest(
  raw: unknown,
  fallbackQueryHousehold: string
): ValidatedSwapMealRequest {
  const body = ensurePlainBody(raw);
  rejectUnknownOrDerivedKeys(body, SWAP_ALLOWED_KEYS);
  return {
    householdCode: resolveHouseholdCode(body, fallbackQueryHousehold),
    dayIndex: readNumber(body.dayIndex, 'dayIndex', {
      min: HTTP_LIMITS.dayIndexMin,
      max: HTTP_LIMITS.dayIndexMax,
      integer: true,
    }),
    slotType: readEnum(body.slotType, 'slotType', MEAL_SLOT_VALUES, { required: true }),
    recipeId: readSafeId(body.recipeId, 'recipeId'),
  };
}

const TOGGLE_EATEN_ALLOWED_KEYS = new Set(['householdCode', 'dayIndex', 'slotType', 'eaten']);

export function validateToggleMealEatenRequest(
  raw: unknown,
  fallbackQueryHousehold: string
): ValidatedToggleMealEatenRequest {
  const body = ensurePlainBody(raw);
  rejectUnknownOrDerivedKeys(body, TOGGLE_EATEN_ALLOWED_KEYS);
  const result: ValidatedToggleMealEatenRequest = {
    householdCode: resolveHouseholdCode(body, fallbackQueryHousehold),
    dayIndex: readNumber(body.dayIndex, 'dayIndex', {
      min: HTTP_LIMITS.dayIndexMin,
      max: HTTP_LIMITS.dayIndexMax,
      integer: true,
    }),
    slotType: readEnum(body.slotType, 'slotType', MEAL_SLOT_VALUES, { required: true }),
  };
  if (body.eaten !== undefined && body.eaten !== null) {
    result.eaten = readBoolean(body.eaten, 'eaten');
  }
  return result;
}

const GROCERY_TOGGLE_ALLOWED_KEYS = new Set(['householdCode', 'ingredientId']);

export function validateGroceryToggleRequest(
  raw: unknown,
  fallbackQueryHousehold: string
): ValidatedGroceryToggleRequest {
  const body = ensurePlainBody(raw);
  rejectUnknownOrDerivedKeys(body, GROCERY_TOGGLE_ALLOWED_KEYS);
  return {
    householdCode: resolveHouseholdCode(body, fallbackQueryHousehold),
    ingredientId: readSafeId(body.ingredientId, 'ingredientId'),
  };
}

const PANTRY_ALLOWED_KEYS = new Set(['householdCode', 'pantryIds', 'scanText']);

export function validatePantryUpdateRequest(
  raw: unknown,
  fallbackQueryHousehold: string
): ValidatedPantryUpdateRequest {
  const body = ensurePlainBody(raw);
  rejectUnknownOrDerivedKeys(body, PANTRY_ALLOWED_KEYS);
  return {
    householdCode: resolveHouseholdCode(body, fallbackQueryHousehold),
    pantryIds: readSafeIdArray(body.pantryIds, 'pantryIds', HTTP_LIMITS.maxPantryIds),
    scanText: readString(body.scanText, 'scanText', {
      required: false,
      allowEmpty: true,
      maxLen: HTTP_LIMITS.scanTextMaxLen,
      preserveNewlines: true,
    }),
  };
}

const IMPORT_RECIPE_ALLOWED_KEYS = new Set([
  'householdCode',
  'title',
  'rawIngredientsText',
  'rawStepsText',
  'slotTypes',
  'slotType',
  'sourceUrl',
  'videoUrl',
  'blogUrl',
]);

export function validateImportRecipeRequest(
  raw: unknown,
  fallbackQueryHousehold: string
): ValidatedImportRecipeRequest {
  const body = ensurePlainBody(raw);
  rejectUnknownOrDerivedKeys(body, IMPORT_RECIPE_ALLOWED_KEYS);

  const title = readString(body.title, 'title', {
    required: true,
    minLen: HTTP_LIMITS.recipeTitleMinLen,
    maxLen: HTTP_LIMITS.recipeTitleMaxLen,
  });

  const rawIngredientsText = readString(body.rawIngredientsText, 'rawIngredientsText', {
    required: false,
    allowEmpty: true,
    maxLen: HTTP_LIMITS.recipeRawIngredientsMaxLen,
    preserveNewlines: true,
  });
  const ingredientLines = rawIngredientsText
    .split(/\r?\n|,/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (ingredientLines.length > HTTP_LIMITS.recipeMaxIngredientLines) {
    throw new ValidationError(
      `La receta no puede superar ${HTTP_LIMITS.recipeMaxIngredientLines} ingredientes`,
      'TOO_MANY_INGREDIENTS',
      400,
      'rawIngredientsText'
    );
  }

  const rawStepsText = readString(body.rawStepsText, 'rawStepsText', {
    required: false,
    allowEmpty: true,
    maxLen: HTTP_LIMITS.recipeRawStepsMaxLen,
    preserveNewlines: true,
  });
  const stepLines = rawStepsText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (stepLines.length > HTTP_LIMITS.recipeMaxStepLines) {
    throw new ValidationError(
      `La receta no puede superar ${HTTP_LIMITS.recipeMaxStepLines} pasos`,
      'TOO_MANY_STEPS',
      400,
      'rawStepsText'
    );
  }

  let slotTypes: MealSlotType[];
  if (body.slotTypes !== undefined && body.slotTypes !== null) {
    slotTypes = readEnumArray(body.slotTypes, 'slotTypes', MEAL_SLOT_VALUES, {
      minLen: 1,
      maxLen: HTTP_LIMITS.maxMealSlots,
    });
  } else if (body.slotType !== undefined && body.slotType !== null && body.slotType !== '') {
    slotTypes = [readEnum(body.slotType, 'slotType', MEAL_SLOT_VALUES, { required: true })];
  } else {
    slotTypes = ['almuerzo'];
  }

  return {
    householdCode: resolveHouseholdCode(body, fallbackQueryHousehold),
    title,
    rawIngredientsText,
    rawStepsText,
    slotTypes,
    sourceUrl: readOptionalHttpUrl(body.sourceUrl, 'sourceUrl'),
    videoUrl: readOptionalHttpUrl(body.videoUrl, 'videoUrl'),
    blogUrl: readOptionalHttpUrl(body.blogUrl, 'blogUrl'),
  };
}

const DIARY_LOG_ALLOWED_KEYS = new Set([
  'householdCode',
  'slotType',
  'foodName',
  'grams',
  'kcal',
  'proteinG',
  'carbsG',
  'fatG',
  'source',
]);

/**
 * Deuda técnica (TASK-003 / TASK-004): kcal, proteinG, carbsG y fatG se aceptan hoy
 * únicamente acotados por rango para compatibilidad con el registro manual/TPCA actual;
 * NO constituyen procedencia nutricional validada por el servidor.
 */
export function validateDiaryLogRequest(
  raw: unknown,
  fallbackQueryHousehold: string
): ValidatedDiaryLogRequest {
  const body = ensurePlainBody(raw);
  rejectUnknownOrDerivedKeys(body, DIARY_LOG_ALLOWED_KEYS);
  return {
    householdCode: resolveHouseholdCode(body, fallbackQueryHousehold),
    slotType: readEnum(body.slotType, 'slotType', MEAL_SLOT_VALUES, { defaultValue: 'almuerzo' }),
    foodName: readString(body.foodName, 'foodName', {
      required: true,
      minLen: HTTP_LIMITS.diaryFoodNameMinLen,
      maxLen: HTTP_LIMITS.diaryFoodNameMaxLen,
    }),
    grams: readNumber(body.grams, 'grams', {
      min: HTTP_LIMITS.diaryGramsMin,
      max: HTTP_LIMITS.diaryGramsMax,
    }),
    kcal: readNumber(body.kcal, 'kcal', {
      min: HTTP_LIMITS.diaryKcalMin,
      max: HTTP_LIMITS.diaryKcalMax,
      defaultValue: 0,
    }),
    proteinG: readNumber(body.proteinG, 'proteinG', {
      min: HTTP_LIMITS.diaryMacroGramsMin,
      max: HTTP_LIMITS.diaryMacroGramsMax,
      defaultValue: 0,
    }),
    carbsG: readNumber(body.carbsG, 'carbsG', {
      min: HTTP_LIMITS.diaryMacroGramsMin,
      max: HTTP_LIMITS.diaryMacroGramsMax,
      defaultValue: 0,
    }),
    fatG: readNumber(body.fatG, 'fatG', {
      min: HTTP_LIMITS.diaryMacroGramsMin,
      max: HTTP_LIMITS.diaryMacroGramsMax,
      defaultValue: 0,
    }),
    source: readEnum(body.source, 'source', DIARY_SOURCE_VALUES, { defaultValue: 'manual' }),
  };
}

const DIARY_DELETE_ALLOWED_KEYS = new Set(['householdCode', 'logId']);

export function validateDiaryDeleteRequest(
  raw: unknown,
  fallbackQueryHousehold: string
): ValidatedDiaryDeleteRequest {
  const body = ensurePlainBody(raw);
  rejectUnknownOrDerivedKeys(body, DIARY_DELETE_ALLOWED_KEYS);
  return {
    householdCode: resolveHouseholdCode(body, fallbackQueryHousehold),
    logId: readSafeId(body.logId, 'logId'),
  };
}

export interface ValidatedResetHouseholdRequest {
  householdCode: string;
  confirmReset: true;
}

const RESET_ALLOWED_KEYS = new Set(['householdCode', 'confirmReset']);

export function validateResetHouseholdRequest(
  raw: unknown,
  fallbackQueryHousehold: string
): ValidatedResetHouseholdRequest {
  const body = ensurePlainBody(raw);
  rejectUnknownOrDerivedKeys(body, RESET_ALLOWED_KEYS);
  const confirmReset = readBoolean(body.confirmReset, 'confirmReset', false);
  if (confirmReset !== true) {
    throw new ValidationError(
      'Debes confirmar explícitamente el reinicio del hogar (confirmReset: true)',
      'RESET_CONFIRMATION_REQUIRED',
      400,
      'confirmReset'
    );
  }
  return {
    householdCode: resolveHouseholdCode(body, fallbackQueryHousehold),
    confirmReset: true,
  };
}

export interface ValidatedCreateSessionRequest {
  householdCode?: string;
}

const SESSION_ALLOWED_KEYS = new Set(['householdCode']);

export function validateCreateSessionRequest(raw: unknown): ValidatedCreateSessionRequest {
  const body = ensurePlainBody(raw);
  rejectUnknownOrDerivedKeys(body, SESSION_ALLOWED_KEYS);
  if (body.householdCode !== undefined && body.householdCode !== null && body.householdCode !== '') {
    return { householdCode: parseHouseholdCode(body.householdCode) };
  }
  return {};
}

export interface ValidatedAcceptInviteRequest {
  token: string;
}

const ACCEPT_INVITE_ALLOWED_KEYS = new Set(['token']);

export function validateAcceptInviteRequest(raw: unknown): ValidatedAcceptInviteRequest {
  const body = ensurePlainBody(raw);
  rejectUnknownOrDerivedKeys(body, ACCEPT_INVITE_ALLOWED_KEYS);
  const token = readString(body.token, 'token', { required: true, minLen: 20, maxLen: 128 });
  if (!/^[A-Za-z0-9_-]{20,128}$/.test(token)) {
    throw new ValidationError('Token de invitación inválido', 'INVALID_INVITE_TOKEN', 400, 'token');
  }
  return { token };
}

export interface ValidatedDeleteHouseholdRequest {
  householdCode: string;
  confirmDelete: true;
}

const DELETE_HOUSEHOLD_ALLOWED_KEYS = new Set(['householdCode', 'confirmDelete']);

export function validateDeleteHouseholdRequest(
  raw: unknown,
  fallbackQueryHousehold: string
): ValidatedDeleteHouseholdRequest {
  const body = ensurePlainBody(raw);
  rejectUnknownOrDerivedKeys(body, DELETE_HOUSEHOLD_ALLOWED_KEYS);
  const confirmDelete = readBoolean(body.confirmDelete, 'confirmDelete', false);
  if (confirmDelete !== true) {
    throw new ValidationError(
      'Debes confirmar explícitamente el borrado del hogar (confirmDelete: true)',
      'DELETE_CONFIRMATION_REQUIRED',
      400,
      'confirmDelete'
    );
  }
  return {
    householdCode: resolveHouseholdCode(body, fallbackQueryHousehold),
    confirmDelete: true,
  };
}

export interface ValidatedAnalyticsEventRequest {
  householdCode: string;
  eventName: AnalyticsEventName;
  metadata: AnalyticsSafeMetadata;
}

const ANALYTICS_EVENT_ALLOWED_KEYS = new Set(['householdCode', 'eventName', 'metadata']);

export function validateAnalyticsEventRequest(
  raw: unknown,
  fallbackQueryHousehold: string
): ValidatedAnalyticsEventRequest {
  const body = ensurePlainBody(raw);
  rejectUnknownOrDerivedKeys(body, ANALYTICS_EVENT_ALLOWED_KEYS);
  const eventName = readEnum(body.eventName, 'eventName', ANALYTICS_EVENT_NAMES, {
    required: true,
  });

  const metadata: AnalyticsSafeMetadata = {};
  if (body.metadata !== undefined && body.metadata !== null) {
    if (!isPlainObject(body.metadata)) {
      throw new ValidationError(
        "El campo 'metadata' debe ser un objeto JSON plano",
        'INVALID_METADATA',
        400,
        'metadata'
      );
    }
    const keys = Object.keys(body.metadata);
    if (keys.length > ANALYTICS_MAX_METADATA_KEYS) {
      throw new ValidationError(
        `El campo 'metadata' excede el máximo de ${ANALYTICS_MAX_METADATA_KEYS} propiedades`,
        'METADATA_TOO_LARGE',
        400,
        'metadata'
      );
    }
    for (const key of keys) {
      if (ANALYTICS_FORBIDDEN_KEYS.has(key)) {
        throw new ValidationError(
          `El campo '${key}' no está permitido en analítica por política de privacidad`,
          'SENSITIVE_FIELD_FORBIDDEN',
          400,
          `metadata.${key}`
        );
      }
      if (!ANALYTICS_ALLOWED_METADATA_KEYS.has(key)) {
        throw new ValidationError(
          `Propiedad de metadata no permitida: '${key}'`,
          'UNKNOWN_METADATA_FIELD',
          400,
          `metadata.${key}`
        );
      }
      const val = body.metadata[key];
      if (key === 'channel') {
        metadata.channel = readEnum(val, 'metadata.channel', SHOPPING_CHANNEL_VALUES, { required: true });
      } else if (key === 'slotType') {
        metadata.slotType = readEnum(val, 'metadata.slotType', MEAL_SLOT_VALUES, { required: true });
      } else if (key === 'source') {
        metadata.source = readEnum(val, 'metadata.source', DIARY_SOURCE_VALUES, { required: true });
      } else if (key === 'format') {
        const fmt = readString(val, 'metadata.format', {
          required: true,
          minLen: 1,
          maxLen: ANALYTICS_MAX_STRING_VALUE_LEN,
        });
        if (fmt !== 'whatsapp_text') {
          throw new ValidationError('Formato de exportación no permitido', 'INVALID_ENUM', 400, 'metadata.format');
        }
        metadata.format = 'whatsapp_text';
      } else if (key === 'itemCount') {
        metadata.itemCount = readNumber(val, 'metadata.itemCount', {
          min: 0,
          max: 500,
          integer: true,
        });
      } else if (key === 'mealPrepMode') {
        metadata.mealPrepMode = readBoolean(val, 'metadata.mealPrepMode', false);
      }
    }
  }

  return {
    householdCode: resolveHouseholdCode(body, fallbackQueryHousehold),
    eventName,
    metadata,
  };
}
