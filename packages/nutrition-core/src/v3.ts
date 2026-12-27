import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { ValidationError } from './contracts.ts';

const scryptAsync = promisify(scryptCallback);
const SCRYPT_KEY_LENGTH = 64;

export const LEGAL_POLICY_VERSION = 'pe-2026-v3.0';

export const PLAN_TIERS = Object.freeze(['free', 'plus_hogar', 'coaches_v1'] as const);
export type PlanTier = (typeof PLAN_TIERS)[number];

export const BILLING_MODE_MANUAL = 'manual_yape_plin' as const;
export type BillingMode = typeof BILLING_MODE_MANUAL;

export const SUBSCRIPTION_STATUSES = Object.freeze([
  'active',
  'grace',
  'past_due',
  'canceled',
] as const);
export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number];

export interface HouseholdConsentRecord {
  householdCode: string;
  actorId: string;
  email: string | null;
  termsPrivacyAccepted: true;
  termsPrivacyVersion: string;
  termsPrivacyAcceptedAt: string;
  marketingOptIn: boolean;
  marketingOptInAt: string | null;
  marketingOptInSource: 'signup_checkbox_v3' | null;
}

export interface HouseholdSubscriptionRecord {
  householdCode: string;
  planTier: PlanTier;
  billingMode: BillingMode;
  status: SubscriptionStatus;
  periodEnd: string | null;
  updatedAt: string;
}

export interface ManualPlanCatalogItem {
  tier: PlanTier;
  name: string;
  referentialPricePen: number;
  cadence: string;
  summary: string;
}

export const MANUAL_PLAN_CATALOG: readonly ManualPlanCatalogItem[] = Object.freeze([
  {
    tier: 'free',
    name: 'Free Hogar',
    referentialPricePen: 0,
    cadence: 'Sin costo',
    summary: 'Plan semanal, despensa, lista en soles y exportación manual a WhatsApp.',
  },
  {
    tier: 'plus_hogar',
    name: 'Plus Hogar',
    referentialPricePen: 19,
    cadence: 'Mes · activación manual Yape/Plin',
    summary: 'Historial multi-semana y ajustes locales de precios (v3.1, sin cobro automático).',
  },
  {
    tier: 'coaches_v1',
    name: 'Coaches v1 ligero',
    referentialPricePen: 49,
    cadence: 'Mes · activación manual Yape/Plin',
    summary: 'Asignar plantillas y resumen a WhatsApp (sin logos white-label ni subdominios).',
  },
]);

/**
 * Error explícito cuando faltan credenciales persistentes en deploy/producción.
 * Prohibe el fallback silencioso a SQLite :memory: en entornos compartidos.
 */
export class StoreConfigError extends Error {
  public readonly statusCode = 503;
  public readonly code = 'STORE_NOT_CONFIGURED';

  constructor(
    message = 'Almacenamiento remoto no configurado. Define SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY (no se permite fallback silencioso a :memory:).'
  ) {
    super(message);
    this.name = 'StoreConfigError';
  }
}

export function createDefaultSubscription(
  householdCode: string,
  nowIso: string = new Date().toISOString()
): HouseholdSubscriptionRecord {
  return {
    householdCode,
    planTier: 'free',
    billingMode: BILLING_MODE_MANUAL,
    status: 'active',
    periodEnd: null,
    updatedAt: nowIso,
  };
}

/**
 * Evalúa el plan efectivo degradando a 'free' cuando la vigencia expiró
 * o el estado es past_due / canceled.
 */
export function evaluateEffectivePlanTier(
  subscription: HouseholdSubscriptionRecord,
  nowMs: number = Date.now()
): PlanTier {
  if (subscription.planTier === 'free') return 'free';
  if (subscription.status === 'canceled' || subscription.status === 'past_due') return 'free';
  if (subscription.periodEnd) {
    const endMs = Date.parse(subscription.periodEnd);
    if (Number.isFinite(endMs) && endMs < nowMs) {
      return subscription.status === 'grace' ? subscription.planTier : 'free';
    }
  }
  return subscription.planTier;
}

const CONSENT_ALLOWED_KEYS = new Set([
  'householdCode',
  'email',
  'termsPrivacyAccepted',
  'marketingOptIn',
]);

const EMAIL_SIMPLE_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export interface ValidatedConsentRequest {
  householdCode: string;
  email: string | null;
  termsPrivacyAccepted: true;
  marketingOptIn: boolean;
}

export function validateConsentRequest(
  raw: unknown,
  fallbackQueryHousehold: string
): ValidatedConsentRequest {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new ValidationError('El cuerpo JSON debe ser un objeto plano', 'INVALID_BODY', 400);
  }
  const body = raw as Record<string, unknown>;
  for (const key of Object.keys(body)) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
      throw new ValidationError('Propiedad prohibida en solicitud', 'FORBIDDEN_KEY', 400, key);
    }
    if (!CONSENT_ALLOWED_KEYS.has(key)) {
      throw new ValidationError(`Propiedad no permitida: '${key}'`, 'UNKNOWN_FIELD', 400, key);
    }
  }

  const rawCode =
    typeof body.householdCode === 'string' && body.householdCode.trim()
      ? body.householdCode.trim().toUpperCase()
      : fallbackQueryHousehold.trim().toUpperCase();

  if (!/^[A-Z0-9][A-Z0-9_-]{2,31}$/.test(rawCode)) {
    throw new ValidationError('Código de hogar inválido', 'INVALID_HOUSEHOLD_CODE', 400, 'householdCode');
  }

  let email: string | null = null;
  if (body.email !== undefined && body.email !== null && body.email !== '') {
    if (typeof body.email !== 'string') {
      throw new ValidationError('Correo electrónico inválido', 'INVALID_EMAIL', 400, 'email');
    }
    const normalized = body.email.trim().toLowerCase();
    if (normalized.length > 0) {
      if (normalized.length > 160 || !EMAIL_SIMPLE_REGEX.test(normalized)) {
        throw new ValidationError('Ingresa un correo electrónico válido', 'INVALID_EMAIL', 400, 'email');
      }
      email = normalized;
    }
  }

  if (body.termsPrivacyAccepted !== true) {
    throw new ValidationError(
      'Debes aceptar los Términos y la Política de Privacidad (Ley N° 29733)',
      'TERMS_CONSENT_REQUIRED',
      400,
      'termsPrivacyAccepted'
    );
  }

  let marketingOptIn = false;
  if (body.marketingOptIn !== undefined) {
    if (typeof body.marketingOptIn !== 'boolean') {
      throw new ValidationError(
        'marketingOptIn debe ser booleano',
        'INVALID_BOOLEAN',
        400,
        'marketingOptIn'
      );
    }
    marketingOptIn = body.marketingOptIn;
  }

  return {
    householdCode: rawCode,
    email,
    termsPrivacyAccepted: true,
    marketingOptIn,
  };
}

export interface UserAccountRecord {
  email: string;
  actorId: string;
  passwordHash: string;
  householdCode: string;
  createdAt: string;
  updatedAt: string;
}

export interface PublicAccountSummary {
  email: string;
  householdCode: string;
  createdAt: string;
  emailConfirmed: boolean;
}

export function toPublicAccountSummary(account: UserAccountRecord): PublicAccountSummary {
  return {
    email: account.email,
    householdCode: account.householdCode,
    createdAt: account.createdAt,
    emailConfirmed: false,
  };
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString('hex');
  const derived = (await scryptAsync(password, salt, SCRYPT_KEY_LENGTH)) as Buffer;
  return `scrypt$${salt}$${derived.toString('hex')}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const derived = (await scryptAsync(password, salt, SCRYPT_KEY_LENGTH)) as Buffer;
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

const REGISTER_ALLOWED_KEYS = new Set(['email', 'password', 'termsPrivacyAccepted']);
const LOGIN_ALLOWED_KEYS = new Set(['email', 'password']);

export interface ValidatedRegisterAccountRequest {
  email: string;
  password: string;
  termsPrivacyAccepted: true;
}

export interface ValidatedLoginAccountRequest {
  email: string;
  password: string;
}

function normalizeRequiredEmail(rawEmail: unknown): string {
  if (typeof rawEmail !== 'string') {
    throw new ValidationError('Ingresa un correo electrónico válido', 'INVALID_EMAIL', 400, 'email');
  }
  const normalized = rawEmail.trim().toLowerCase();
  if (!normalized || normalized.length > 160 || !EMAIL_SIMPLE_REGEX.test(normalized)) {
    throw new ValidationError('Ingresa un correo electrónico válido', 'INVALID_EMAIL', 400, 'email');
  }
  return normalized;
}

export function validateRegisterAccountRequest(raw: unknown): ValidatedRegisterAccountRequest {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new ValidationError('El cuerpo JSON debe ser un objeto plano', 'INVALID_BODY', 400);
  }
  const body = raw as Record<string, unknown>;
  for (const key of Object.keys(body)) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
      throw new ValidationError('Propiedad prohibida en solicitud', 'FORBIDDEN_KEY', 400, key);
    }
    if (!REGISTER_ALLOWED_KEYS.has(key)) {
      throw new ValidationError(`Propiedad no permitida: '${key}'`, 'UNKNOWN_FIELD', 400, key);
    }
  }
  const email = normalizeRequiredEmail(body.email);
  if (typeof body.password !== 'string' || body.password.length < 8 || body.password.length > 128) {
    throw new ValidationError(
      'La contraseña debe tener entre 8 y 128 caracteres',
      'INVALID_PASSWORD',
      400,
      'password'
    );
  }
  if (body.termsPrivacyAccepted !== true) {
    throw new ValidationError(
      'Debes aceptar los Términos y la Política de Privacidad (Ley N° 29733)',
      'TERMS_CONSENT_REQUIRED',
      400,
      'termsPrivacyAccepted'
    );
  }
  return { email, password: body.password, termsPrivacyAccepted: true };
}

export function validateLoginAccountRequest(raw: unknown): ValidatedLoginAccountRequest {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new ValidationError('El cuerpo JSON debe ser un objeto plano', 'INVALID_BODY', 400);
  }
  const body = raw as Record<string, unknown>;
  for (const key of Object.keys(body)) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
      throw new ValidationError('Propiedad prohibida en solicitud', 'FORBIDDEN_KEY', 400, key);
    }
    if (!LOGIN_ALLOWED_KEYS.has(key)) {
      throw new ValidationError(`Propiedad no permitida: '${key}'`, 'UNKNOWN_FIELD', 400, key);
    }
  }
  const email = normalizeRequiredEmail(body.email);
  if (typeof body.password !== 'string' || body.password.length === 0 || body.password.length > 128) {
    throw new ValidationError('Ingresa tu contraseña', 'INVALID_PASSWORD', 400, 'password');
  }
  return { email, password: body.password };
}
