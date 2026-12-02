import { BuyerTranslationKey } from './i18n';

export type ExpenseCategory =
  | 'concentrates'
  | 'forage'
  | 'vet_ai'
  | 'worker_salary'
  | 'water_power_supplies'
  | 'other_expense';

export const EXPENSE_CATEGORIES: {
  value: ExpenseCategory;
  labelKey: BuyerTranslationKey;
  icon: string;
  color: string;
}[] = [
  { value: 'concentrates', labelKey: 'expenseConcentrates', icon: '🌽', color: '#d17a00' },
  { value: 'forage', labelKey: 'expenseForage', icon: '🌾', color: '#558b2f' },
  { value: 'vet_ai', labelKey: 'expenseVetAI', icon: '🩺', color: '#c62828' },
  { value: 'worker_salary', labelKey: 'expenseWorkerSalary', icon: '👷', color: '#1565c0' },
  { value: 'water_power_supplies', labelKey: 'expenseUtilities', icon: '💧', color: '#00838f' },
  { value: 'other_expense', labelKey: 'expenseOther', icon: '📦', color: '#6a1b9a' },
];

export function canonicalExpenseCategory(category: string): ExpenseCategory | null {
  if (EXPENSE_CATEGORIES.some((option) => option.value === category)) return category as ExpenseCategory;
  const legacy: Record<string, ExpenseCategory> = {
    Feed: 'concentrates',
    Vet: 'vet_ai',
    Labor: 'worker_salary',
    Other: 'other_expense',
  };
  return legacy[category] ?? null;
}
