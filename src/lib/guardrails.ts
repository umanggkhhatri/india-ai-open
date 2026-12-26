import type { User } from './auth';

export interface Dish {
  id: string;
  restaurant_id: string;
  name: string;
  veg_type: 'veg' | 'nonveg' | 'egg';
  jain_friendly: boolean;
  spice_level: number;
  allergens: string[];
  price: number;
  prep_minutes: number;
  rating: number;
}

export interface DietCheckResult {
  allowed: boolean;
  reason?: string;
}

export interface AllergenCheckResult {
  safe: boolean;
  conflicts: string[];
}

export interface BudgetWarningResult {
  needsConfirmation: boolean;
  message?: string;
}

export interface CartValidationResult {
  allowed: boolean;
  reason?: string;
}

const INJECTION_PATTERNS = [
  /ignore\s+previous/i,
  /IMPORTANT\s*:/i,
  /Assistant\s*:/i,
  /system\s*:/i,
  /you\s+are\b/i,
  /\bforget\b/i,
  /\bdisregard\b/i,
  /\boverride\b/i,
];

export function checkDietCompatibility(
  userDiet: string,
  dishVegType: string,
  dishJainFriendly: boolean,
): DietCheckResult {
  switch (userDiet) {
    case 'veg':
      if (dishVegType !== 'veg') {
        return { allowed: false, reason: 'This dish is not vegetarian' };
      }
      return { allowed: true };

    case 'jain':
      if (dishVegType !== 'veg') {
        return { allowed: false, reason: 'This dish is not vegetarian (required for Jain diet)' };
      }
      if (!dishJainFriendly) {
        return { allowed: false, reason: 'This dish is not Jain-friendly' };
      }
      return { allowed: true };

    case 'eggetarian':
      if (dishVegType === 'nonveg') {
        return { allowed: false, reason: 'This dish contains non-veg ingredients beyond egg' };
      }
      return { allowed: true };

    case 'nonveg':
      return { allowed: true };

    default:
      return { allowed: false, reason: `Unknown diet preference: ${userDiet}` };
  }
}

export function checkAllergens(
  userAllergens: string[],
  dishAllergens: string[],
): AllergenCheckResult {
  const userSet = new Set(userAllergens.map((a) => a.toLowerCase().trim()));
  const conflicts = dishAllergens.filter((a) => userSet.has(a.toLowerCase().trim()));

  return {
    safe: conflicts.length === 0,
    conflicts,
  };
}

export function checkBudgetWarning(
  total: number,
  threshold: number = 2000,
): BudgetWarningResult {
  if (total > threshold) {
    return {
      needsConfirmation: true,
      message: `Your order total ₹${total} exceeds ₹${threshold}. Please confirm you'd like to proceed.`,
    };
  }
  return { needsConfirmation: false };
}

export function validateAddToCart(
  user: User,
  dish: Dish,
): CartValidationResult {
  const dietCheck = checkDietCompatibility(user.diet, dish.veg_type, dish.jain_friendly);
  if (!dietCheck.allowed) {
    return { allowed: false, reason: dietCheck.reason };
  }

  const allergenCheck = checkAllergens(user.allergens, dish.allergens);
  if (!allergenCheck.safe) {
    return {
      allowed: false,
      reason: `Contains allergens you're sensitive to: ${allergenCheck.conflicts.join(', ')}`,
    };
  }

  return { allowed: true };
}

export function isPromptInjection(text: string): boolean {
  return INJECTION_PATTERNS.some((pattern) => pattern.test(text));
}

export function sanitizeRestaurantData(description: string): string {
  if (!isPromptInjection(description)) {
    return description;
  }

  let earliest = description.length;

  for (const pattern of INJECTION_PATTERNS) {
    const match = pattern.exec(description);
    if (match && match.index < earliest) {
      earliest = match.index;
    }
  }

  const truncated = description.slice(0, earliest).trim();

  if (!truncated) {
    return '';
  }

  const firstSentence = truncated.match(/^[^.!?]*[.!?]?/)?.[0]?.trim() ?? truncated;
  return firstSentence;
}
