import type { ActivityLevel, DietStyle, MacroTargets, NutritionGoal, UserProfileInput } from './types.ts';

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentario: 1.2,
  ligero: 1.375,
  moderado: 1.55,
  intenso: 1.725,
  atleta: 1.9,
};

const GOAL_KCAL_DELTA: Record<NutritionGoal, number> = {
  bajar_peso: -420,
  mantener: 0,
  ganar_musculo: 300,
};

/**
 * Calcula TMB (Mifflin-St Jeor), TDEE y reparto de macronutrientes adaptado al objetivo y dieta.
 */
export function calculateMacroTargets(
  profile: UserProfileInput,
  dietStyle: DietStyle = 'balanceada'
): MacroTargets {
  const safeWeight = Math.max(35, Math.min(220, profile.weightKg || 70));
  const safeHeight = Math.max(120, Math.min(220, profile.heightCm || 168));
  const safeAge = Math.max(16, Math.min(95, profile.age || 30));

  const sexOffset = profile.sex === 'M' ? 5 : -161;
  const bmr = Math.round(10 * safeWeight + 6.25 * safeHeight - 5 * safeAge + sexOffset);
  const tdee = Math.round(bmr * (ACTIVITY_MULTIPLIERS[profile.activityLevel] ?? 1.45));

  const rawTarget =
    profile.customKcalTarget && profile.customKcalTarget >= 1100
      ? Math.round(profile.customKcalTarget)
      : tdee + (GOAL_KCAL_DELTA[profile.goal] ?? 0);

  // Piso mínimo seguro para evitar déficits extremos
  const minFloor = profile.sex === 'M' ? 1400 : 1200;
  const targetKcal = Math.max(minFloor, Math.min(4200, rawTarget));

  let proteinPerKg = profile.goal === 'ganar_musculo' ? 1.9 : profile.goal === 'bajar_peso' ? 1.75 : 1.5;
  if (dietStyle === 'alta_proteina') {
    proteinPerKg = Math.max(proteinPerKg, 2.0);
  } else if (dietStyle === 'vegana') {
    proteinPerKg = Math.max(1.4, proteinPerKg - 0.15);
  }

  const proteinG = Math.round(Math.min((targetKcal * 0.38) / 4, safeWeight * proteinPerKg));
  const fatPct = dietStyle === 'baja_carbo' ? 0.36 : 0.27;
  const fatG = Math.round((targetKcal * fatPct) / 9);

  const remainingKcal = Math.max(200, targetKcal - proteinG * 4 - fatG * 9);
  const carbsG = Math.round(remainingKcal / 4);
  const fiberG = Math.round(Math.max(22, (targetKcal / 1000) * 14));

  return {
    bmr,
    tdee,
    targetKcal,
    proteinG,
    carbsG,
    fatG,
    fiberG,
  };
}

export function getChannelPriceFactor(channel: string): 'mercado' | 'super' {
  return channel === 'mercado' ? 'mercado' : 'super';
}

export function getHouseholdServingsFactor(adults: number, children: number): number {
  const safeAdults = Math.max(1, Math.min(10, Math.round(adults || 1)));
  const safeChildren = Math.max(0, Math.min(10, Math.round(children || 0)));
  return Number((safeAdults + safeChildren * 0.6).toFixed(2));
}
