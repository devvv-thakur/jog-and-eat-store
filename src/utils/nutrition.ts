import { Product } from '../data/products';

export interface ParsedMacros {
  calories: number;
  protein: number;
  carbs: number;
  fiber: number;
  estimatedFat: number;
}

export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'athlete';
export type GoalType = 'loss' | 'maintain' | 'gain';
export type SexType = 'male' | 'female';
export type UnitSystem = 'metric' | 'imperial';

export const ACTIVITY_OPTIONS: {
  id: ActivityLevel;
  label: string;
  desc: string;
  multiplier: number;
}[] = [
  { id: 'sedentary', label: 'Sedentary', desc: 'Desk routine, minimal workouts', multiplier: 1.2 },
  { id: 'light', label: 'Light', desc: 'Walks or 1–3 workouts / week', multiplier: 1.375 },
  { id: 'moderate', label: 'Moderate', desc: '3–5 workouts or jogs / week', multiplier: 1.55 },
  { id: 'active', label: 'Very Active', desc: 'Hard training 6–7 days / week', multiplier: 1.725 },
  { id: 'athlete', label: 'Athlete', desc: 'Twice-daily or endurance sport', multiplier: 1.9 },
];

export const GOAL_OPTIONS: {
  id: GoalType;
  label: string;
  delta: number;
  note: string;
}[] = [
  { id: 'loss', label: 'Fat Loss', delta: -400, note: 'Gentle sustainable deficit' },
  { id: 'maintain', label: 'Maintain', delta: 0, note: 'Match daily energy burn' },
  { id: 'gain', label: 'Lean Muscle', delta: 300, note: 'Controlled clean surplus' },
];

export function parseNumericValue(raw: string): number {
  const match = raw.match(/[\d.]+/);
  return match ? parseFloat(match[0]) : 0;
}

export function getProductMacros(product: Product): ParsedMacros {
  const calories = parseNumericValue(product.calories);
  const protein = parseNumericValue(product.protein);
  const carbs = parseNumericValue(product.carbs);
  const fiber = parseNumericValue(product.fiber);
  // Derive approximate fat grams from remaining calories (4 kcal/g protein & carbs)
  const remainingKcal = Math.max(0, calories - protein * 4 - carbs * 4);
  const estimatedFat = Math.round(remainingKcal / 9);
  return { calories, protein, carbs, fiber, estimatedFat };
}

export interface BmiResult {
  bmi: number;
  label: string;
  tone: 'info' | 'healthy' | 'caution' | 'alert';
  markerPercent: number;
  guidance: string;
}

export function calculateBmi(weightKg: number, heightCm: number): BmiResult {
  const heightM = Math.max(0.5, heightCm / 100);
  const safeWeight = Math.max(20, weightKg);
  const bmi = safeWeight / (heightM * heightM);

  // Clamp bar position cleanly between BMI 14 and BMI 36
  const markerPercent = Math.max(0, Math.min(100, ((bmi - 14) / (36 - 14)) * 100));

  if (bmi < 18.5) {
    return {
      bmi,
      label: 'Underweight',
      tone: 'info',
      markerPercent,
      guidance: 'Focus on calorie-dense oats, peanut butter blends, and balanced protein.',
    };
  }
  if (bmi < 25) {
    return {
      bmi,
      label: 'Healthy Range',
      tone: 'healthy',
      markerPercent,
      guidance: 'Well balanced. Fuel consistently with whole grains, salads, and clean protein.',
    };
  }
  if (bmi < 30) {
    return {
      bmi,
      label: 'Overweight',
      tone: 'caution',
      markerPercent,
      guidance: 'Prioritize high-fiber salads, sprouts, millet meals, and a gentle deficit.',
    };
  }
  return {
    bmi,
    label: 'High Range',
    tone: 'alert',
    markerPercent,
    guidance: 'Choose nutrient-dense lower-calorie plates and steady daily movement.',
  };
}

export interface CaloriePlan {
  bmr: number;
  tdee: number;
  targetCalories: number;
  proteinTargetG: number;
  carbsTargetG: number;
  fatTargetG: number;
  fiberTargetG: number;
}

export function calculateCaloriePlan(
  weightKg: number,
  heightCm: number,
  age: number,
  sex: SexType,
  activity: ActivityLevel,
  goal: GoalType
): CaloriePlan {
  const safeAge = Math.max(12, Math.min(100, age));
  // Mifflin-St Jeor equation
  const base = 10 * weightKg + 6.25 * heightCm - 5 * safeAge;
  const bmr = Math.round(sex === 'male' ? base + 5 : base - 161);
  const multiplier = ACTIVITY_OPTIONS.find((a) => a.id === activity)?.multiplier ?? 1.55;
  const tdee = Math.round(bmr * multiplier);
  const delta = GOAL_OPTIONS.find((g) => g.id === goal)?.delta ?? 0;
  const targetCalories = Math.max(1200, tdee + delta);

  // Clean athlete-friendly macro balance
  const proteinRatio = goal === 'loss' ? 0.3 : goal === 'gain' ? 0.28 : 0.25;
  const fatRatio = 0.25;
  const carbsRatio = 1 - proteinRatio - fatRatio;

  const proteinTargetG = Math.round((targetCalories * proteinRatio) / 4);
  const fatTargetG = Math.round((targetCalories * fatRatio) / 9);
  const carbsTargetG = Math.round((targetCalories * carbsRatio) / 4);
  const fiberTargetG = Math.round((targetCalories / 1000) * 14);

  return {
    bmr,
    tdee,
    targetCalories,
    proteinTargetG,
    carbsTargetG,
    fatTargetG,
    fiberTargetG,
  };
}
