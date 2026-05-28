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
}

export interface FinanceLog {
  id: string;
  type: 'income' | 'expense';
  amount: number;
  category: string;
  description: string;
  date: string; // ISO String or YYYY-MM-DD
  paymentMethod?: string;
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
  type: 'income' | 'expense';
  category: string;
  description: string;
  date: string;
  paymentMethod?: string;
  confidence?: number;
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
