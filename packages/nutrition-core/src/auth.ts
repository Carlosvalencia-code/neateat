import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export type HouseholdRole = 'owner' | 'member';

export type HouseholdAction =
  | 'read'
  | 'onboarding'
  | 'mutate_plan'
  | 'mutate_grocery'
  | 'export_grocery'
  | 'mutate_pantry'
  | 'import_recipe'
  | 'mutate_diary'
  | 'create_invite'
  | 'reset_household'
  | 'delete_household';

export interface SessionActor {
  actorId: string;
  csrfToken: string;
  issuedAt: number;
  expiresAt: number;
}

export interface HouseholdMembership {
  householdCode: string;
  actorId: string;
  role: HouseholdRole;
  createdAt: string;
}

export interface HouseholdInviteRecord {
  tokenHash: string;
  householdCode: string;
  createdByActorId: string;
  expiresAt: string;
  usedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
}

export const SESSION_COOKIE_NAME = 'kp_session';
export const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 días
export const INVITE_TTL_SECONDS = 24 * 60 * 60; // 24 horas
export const MIN_SESSION_SECRET_LENGTH = 32;

const OWNER_ONLY_ACTIONS = new Set<HouseholdAction>([
  'reset_household',
  'create_invite',
  'delete_household',
]);
const ACTOR_ID_REGEX = /^act_[a-f0-9]{24}$/;
const CSRF_TOKEN_REGEX = /^[A-Za-z0-9_-]{32,64}$/;

/**
 * Error controlado cuando el entorno de producción no define SESSION_SECRET válido (fail-closed).
 */
export class AuthConfigError extends Error {
  public readonly statusCode = 503;
  public readonly code = 'AUTH_NOT_CONFIGURED';

  constructor(message = 'La configuración de sesión del servidor no está disponible') {
    super(message);
    this.name = 'AuthConfigError';
  }
}

export function isProductionRuntime(): boolean {
  return Boolean(process.env.VERCEL || process.env.NODE_ENV === 'production');
}

export function createActorId(): string {
  return `act_${randomBytes(12).toString('hex')}`;
}

export function createCsrfToken(): string {
  return randomBytes(24).toString('base64url');
}

export function createInviteToken(): string {
  return randomBytes(32).toString('base64url');
}

export function hashInviteToken(rawToken: string): string {
  return createHash('sha256').update(rawToken, 'utf8').digest('hex');
}

function signPayload(encodedPayload: string, secret: string): string {
  return createHmac('sha256', secret).update(encodedPayload, 'utf8').digest('base64url');
}

export function createSessionActor(nowMs: number = Date.now()): SessionActor {
  const issuedAt = Math.floor(nowMs / 1000);
  return {
    actorId: createActorId(),
    csrfToken: createCsrfToken(),
    issuedAt,
    expiresAt: issuedAt + SESSION_TTL_SECONDS,
  };
}

export function encodeSessionCookieValue(actor: SessionActor, secret: string): string {
  if (secret.length < MIN_SESSION_SECRET_LENGTH) {
    throw new AuthConfigError();
  }
  const encodedPayload = Buffer.from(JSON.stringify(actor), 'utf8').toString('base64url');
  const signature = signPayload(encodedPayload, secret);
  return `${encodedPayload}.${signature}`;
}

export function verifySessionCookieValue(
  cookieValue: string | undefined,
  secret: string,
  nowMs: number = Date.now()
): SessionActor | null {
  if (!cookieValue || secret.length < MIN_SESSION_SECRET_LENGTH) {
    return null;
  }

  const parts = cookieValue.split('.');
  if (parts.length !== 2) {
    return null;
  }
  const [encodedPayload, providedSig] = parts;
  if (!encodedPayload || !providedSig) {
    return null;
  }

  const expectedSig = signPayload(encodedPayload, secret);
  const a = Buffer.from(providedSig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return null;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'));
  } catch {
    return null;
  }

  if (typeof parsed !== 'object' || parsed === null) {
    return null;
  }

  const record = parsed as Record<string, unknown>;
  if (
    typeof record.actorId !== 'string' ||
    !ACTOR_ID_REGEX.test(record.actorId) ||
    typeof record.csrfToken !== 'string' ||
    !CSRF_TOKEN_REGEX.test(record.csrfToken) ||
    typeof record.issuedAt !== 'number' ||
    !Number.isInteger(record.issuedAt) ||
    typeof record.expiresAt !== 'number' ||
    !Number.isInteger(record.expiresAt)
  ) {
    return null;
  }

  const nowSec = Math.floor(nowMs / 1000);
  if (record.expiresAt <= nowSec || record.issuedAt > nowSec + 60) {
    return null;
  }

  return {
    actorId: record.actorId,
    csrfToken: record.csrfToken,
    issuedAt: record.issuedAt,
    expiresAt: record.expiresAt,
  };
}

export function verifyCsrfToken(actor: SessionActor, headerValue: string | undefined): boolean {
  if (!headerValue || typeof headerValue !== 'string') {
    return false;
  }
  const a = Buffer.from(actor.csrfToken, 'utf8');
  const b = Buffer.from(headerValue.trim(), 'utf8');
  return a.length === b.length && timingSafeEqual(a, b);
}

export function parseCookieHeader(headerValue: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!headerValue) return result;
  for (const part of headerValue.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (!key) continue;
    result[key] = val;
  }
  return result;
}

export function buildSessionCookieHeader(
  value: string,
  options: { secure: boolean; maxAgeSeconds?: number; sameSite?: 'Lax' | 'None' }
): string {
  const maxAge = options.maxAgeSeconds ?? SESSION_TTL_SECONDS;
  const sameSite = options.sameSite ?? 'Lax';
  const parts = [
    `${SESSION_COOKIE_NAME}=${value}`,
    'HttpOnly',
    `SameSite=${sameSite}`,
    'Path=/',
    `Max-Age=${maxAge}`,
  ];
  if (options.secure || sameSite === 'None') {
    parts.push('Secure');
  }
  if (sameSite === 'None') {
    parts.push('Partitioned');
  }
  return parts.join('; ');
}

export function buildClearSessionCookieHeader(options: {
  secure: boolean;
  sameSite?: 'Lax' | 'None';
}): string {
  return buildSessionCookieHeader('', {
    secure: options.secure,
    sameSite: options.sameSite,
    maxAgeSeconds: 0,
  });
}

export function authorizeHouseholdAction(
  actor: SessionActor | null,
  membership: HouseholdMembership | null,
  action: HouseholdAction
): { allowed: true; role: HouseholdRole } | { allowed: false; statusCode: 401 | 403; code: string } {
  if (!actor) {
    return { allowed: false, statusCode: 401, code: 'UNAUTHENTICATED' };
  }
  if (!membership || membership.actorId !== actor.actorId) {
    return { allowed: false, statusCode: 403, code: 'FORBIDDEN' };
  }
  if (OWNER_ONLY_ACTIONS.has(action) && membership.role !== 'owner') {
    return { allowed: false, statusCode: 403, code: 'FORBIDDEN' };
  }
  return { allowed: true, role: membership.role };
}

export function isInviteUsable(invite: HouseholdInviteRecord | null, nowMs: number = Date.now()): boolean {
  if (!invite) return false;
  if (invite.usedAt !== null) return false;
  if (invite.revokedAt !== null) return false;
  const expiresMs = Date.parse(invite.expiresAt);
  if (!Number.isFinite(expiresMs) || expiresMs <= nowMs) return false;
  return true;
}
