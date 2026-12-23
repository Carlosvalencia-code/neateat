import type { MealSlotType } from './types.ts';

export const DEFAULT_TIME_ZONE = 'America/Lima';

/**
 * Resuelve la fecha calendario local (YYYY-MM-DD) para una zona horaria IANA explícita
 * usando formatToParts (sin depender de UTC implícito ni de formato regional del host).
 */
export function getLocalDate(
  now: Date = new Date(),
  timeZone: string = DEFAULT_TIME_ZONE
): string {
  if (!(now instanceof Date) || Number.isNaN(now.getTime())) {
    throw new Error('Instante de fecha inválido');
  }

  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);

  const year = parts.find((p) => p.type === 'year')?.value;
  const month = parts.find((p) => p.type === 'month')?.value;
  const day = parts.find((p) => p.type === 'day')?.value;

  if (!year || !month || !day) {
    throw new Error(`No se pudo resolver la fecha local para la zona ${timeZone}`);
  }

  return `${year}-${month}-${day}`;
}

/**
 * Construye una identidad estable y determinista para el registro diario generado
 * desde una comida planificada. Garantiza reversibilidad exacta e idempotencia
 * sin requerir cambios de esquema SQL.
 */
export function buildPlanMealLogId(
  householdCode: string,
  dayIndex: number,
  slotType: MealSlotType
): string {
  const safeCode = householdCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  return `plan_${safeCode}_d${dayIndex}_${slotType}`;
}
