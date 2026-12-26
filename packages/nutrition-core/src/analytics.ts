import { createHash, randomUUID } from 'node:crypto';
import type { MealSlotType } from './types.ts';

export const ANALYTICS_EVENT_NAMES = Object.freeze([
  'onboarding_started',
  'onboarding_completed',
  'plan_generated',
  'grocery_list_opened',
  'grocery_list_exported',
  'meal_swapped',
  'pantry_updated',
  'diary_log_created',
  'diary_log_reverted',
  'weekly_return',
] as const);

export type AnalyticsEventName = (typeof ANALYTICS_EVENT_NAMES)[number];

export const ANALYTICS_ALLOWED_METADATA_KEYS = new Set<string>([
  'channel',
  'slotType',
  'itemCount',
  'format',
  'source',
  'mealPrepMode',
]);

/**
 * Campos sensibles explícitamente prohibidos en eventos analíticos (minimización).
 */
export const ANALYTICS_FORBIDDEN_KEYS = new Set<string>([
  'peso',
  'weightKg',
  'weight',
  'talla',
  'heightCm',
  'height',
  'edad',
  'age',
  'sexo',
  'sex',
  'alergias',
  'allergies',
  'dislikedIngredients',
  'forbiddenFoodsCustom',
  'macros',
  'kcal',
  'proteinG',
  'carbsG',
  'fatG',
  'fiberG',
  'ironMg',
  'foodName',
  'scanText',
  'pantryScanText',
  'rawIngredientsText',
  'rawStepsText',
  'name',
  'nombre',
  'email',
  'correo',
  'phone',
  'telefono',
  'dni',
  'householdCode',
  'actorId',
  'csrfToken',
  'inviteToken',
  'cookie',
]);

export const ANALYTICS_MAX_METADATA_KEYS = 4;
export const ANALYTICS_MAX_STRING_VALUE_LEN = 32;

export interface AnalyticsSafeMetadata {
  channel?: string;
  slotType?: MealSlotType;
  itemCount?: number;
  format?: 'whatsapp_text';
  source?: 'plan' | 'tpca_plato' | 'manual';
  mealPrepMode?: boolean;
}

export interface AnalyticsEventRecord {
  id: string;
  pseudonymousId: string;
  eventName: AnalyticsEventName;
  localDateIso: string;
  metadata: AnalyticsSafeMetadata;
  createdAt: string;
}

export function resolveAnalyticsSalt(explicitSalt?: string): string {
  const fromArg = explicitSalt?.trim();
  if (fromArg) return fromArg;
  const fromEnv = process.env.ANALYTICS_SALT?.trim();
  if (fromEnv) return fromEnv;
  return 'meal-planner-pe-analytics-v1';
}

/**
 * Genera un identificador seudónimo unidireccional (SHA-256 truncado a 24 hex)
 * para métricas de activación y retorno sin almacenar householdCode ni actorId en claro.
 */
export function derivePseudonymousId(householdCode: string, salt?: string): string {
  const normalized = householdCode.trim().toUpperCase();
  const effectiveSalt = resolveAnalyticsSalt(salt);
  return `ps_${createHash('sha256').update(`${effectiveSalt}:${normalized}`, 'utf8').digest('hex').slice(0, 24)}`;
}

export function buildAnalyticsEvent(input: {
  householdCode: string;
  eventName: AnalyticsEventName;
  localDateIso: string;
  metadata?: AnalyticsSafeMetadata;
  nowIso?: string;
  id?: string;
}): AnalyticsEventRecord {
  return {
    id: input.id ?? `evt_${randomUUID().slice(0, 12)}`,
    pseudonymousId: derivePseudonymousId(input.householdCode),
    eventName: input.eventName,
    localDateIso: input.localDateIso,
    metadata: input.metadata ?? {},
    createdAt: input.nowIso ?? new Date().toISOString(),
  };
}

export function trackEvent(
  event: AnalyticsEventRecord,
  sink: (record: AnalyticsEventRecord) => void
): AnalyticsEventRecord {
  sink(event);
  return event;
}
