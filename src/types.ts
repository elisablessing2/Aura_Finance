export interface IncomeSetup {
  incomeAmount: number;
  period: 'weekly' | 'monthly';
  totalMonthlyIncome: number;
}

export interface BudgetRecommendation {
  category: string;
  percentage: number; // e.g. 20 for 20%
  amount: number;      // Calculated amount in user currency
  description?: string;
}

export interface Commitment {
  id: string;
  name: string;
  amount: number;
  dueDate?: string; // Date format or day of month
  frequency: 'weekly' | 'monthly' | 'yearly';
  category: string;
  notes?: string;
  isEnabled: boolean;
  account_id?: string; // Optional assigned wallet ID
}

export interface FinancialAccount {
  id: string;
  name: string;
  icon: string;       // Lucide icon name, e.g., 'Wallet', 'PiggyBank', etc.
  color: string;      // Tailwind bg class prefix or full class (e.g. 'emerald-500', '#10B981')
  notes?: string;
  initialBalance: number;
  createdAt: string;
  isDeleted?: boolean;
  excludeFromBudget?: boolean;
}

export interface FinanceLog {
  id: string;
  type: 'income' | 'expense' | 'transfer';
  amount: number;
  category: string;
  description: string;
  date: string; // ISO String or YYYY-MM-DD
  paymentMethod?: string;
  account_id?: string; // Foreign key referencing FinancialAccount.id
  from_account_id?: string; // Origin account ID for transfers
  to_account_id?: string;   // Destination account ID for transfers
  saving_goal_id?: string;  // Optional linked saving goal ID
  excludeFromBudget?: boolean; // Flag to bypass budget calculations
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  citations?: { title: string; uri: string }[];
}

export interface QuickScanResult {
  amount: number;
  type: 'income' | 'expense' | 'transfer';
  category: string;
  description: string;
  date: string;
  paymentMethod?: string;
  confidence?: number;
  account_id?: string;
  from_account_id?: string;
  to_account_id?: string;
}

export interface SandboxLogItem extends QuickScanResult {
  id: string;
  isSelected: boolean;
}

export interface TrashLog extends FinanceLog {
  deletedAt: string; // ISO String format YYYY-MM-DDTHH:mm:ss.sssZ
}

export interface TrashCommitment extends Commitment {
  deletedAt: string; // ISO String format YYYY-MM-DDTHH:mm:ss.sssZ
}

export interface SavingGoal {
  id: string;
  title: string;
  currentAmount: number;
  targetAmount: number;
  isDeleted?: boolean;
  deletedAt?: string;
  account_id?: string; // Optional assigned wallet ID
  saving_treatment?: 'savings' | 'history'; // Wallet treatment options
  isMonthly?: boolean; // If true, tracks savings month-to-month and resets
  isArchived?: boolean; // If true, stored in archived envelopes & goals vault
}

/**
 * Normalizes an amount with a given frequency into a standard monthly rate.
 * Standardizes conversions across all modules down to identical decimal precision.
 */
export function getNormalizedMonthlyRate(amount: number, frequency: 'weekly' | 'monthly' | 'yearly'): number {
  if (frequency === 'weekly') {
    return amount * 4.33;
  }
  if (frequency === 'yearly') {
    return amount / 12;
  }
  return amount;
}


