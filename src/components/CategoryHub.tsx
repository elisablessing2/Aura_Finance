import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Plus, 
  Trash2, 
  Edit2, 
  Check, 
  X, 
  ArrowUpRight, 
  ArrowDownRight, 
  Coins, 
  Percent, 
  PlusCircle, 
  Info,
  Archive,
  RefreshCw,
  TrendingUp,
  AlertCircle
} from "lucide-react";
import { FinanceLog, BudgetRecommendation } from "../types";

export interface IncomeCategory {
  name: string;
  target: number;
}

interface CategoryHubProps {
  customCategories: string[];
  setCustomCategories: (cats: string[]) => void;
  recommendations: BudgetRecommendation[];
  setRecommendations: (recs: BudgetRecommendation[]) => void;
  incomeCategories: IncomeCategory[];
  setIncomeCategories: React.Dispatch<React.SetStateAction<IncomeCategory[]>>;
  logs: FinanceLog[];
  setLogs: React.Dispatch<React.SetStateAction<FinanceLog[]>>;
  currencySymbol: string;
  theme: string;
  selectedMonth: number;
  selectedYear: number;
  totalMonthlyIncome: number;
  handleRenameCategory: (oldName: string, newName: string) => void;
  handleAddCustomCategory: (cat: string) => void;
  handleRemoveCustomCategory: (cat: string) => void;
  onSaveBudgetThisMonth?: () => void;
  useDecimals?: boolean;
}

export function CategoryHub({
  customCategories,
  setCustomCategories,
  recommendations,
  setRecommendations,
  incomeCategories,
  setIncomeCategories,
  logs,
  setLogs,
  currencySymbol,
  theme,
  selectedMonth,
  selectedYear,
  totalMonthlyIncome,
  handleRenameCategory,
  handleAddCustomCategory,
  handleRemoveCustomCategory,
  onSaveBudgetThisMonth,
  useDecimals = true
}: CategoryHubProps) {
  // Tabs: 'expense' (Budget vs Expense tracker), 'income' (Income targets)
  const [activeTab, setActiveTab] = useState<'expense' | 'income'>('expense');

  // Addition forms states
  const [newExpenseName, setNewExpenseName] = useState("");
  const [newIncomeName, setNewIncomeName] = useState("");
  const [newIncomeTarget, setNewIncomeTarget] = useState("");

  // Edit states
  const [editingExpense, setEditingExpense] = useState<string | null>(null);
  const [expenseEditName, setExpenseEditName] = useState("");
  const [editingExpenseBudgetId, setEditingExpenseBudgetId] = useState<string | null>(null);
  const [expenseBudgetPct, setExpenseBudgetPct] = useState("");

  const [editingIncome, setEditingIncome] = useState<string | null>(null);
  const [incomeEditName, setIncomeEditName] = useState("");
  const [incomeEditTarget, setIncomeEditTarget] = useState("");

  // Helper: Month/Year strings for filtering
  const targetMonthStr = String(selectedMonth + 1).padStart(2, '0');
  const monthLogs = logs.filter(log => {
    if (log.excludeFromBudget) return false;
    if (!log.date) return false;
    const parts = log.date.split('-');
    return parts[0] === String(selectedYear) && parts[1] === targetMonthStr;
  });

  // Theme support styles resolver
  const getThemeStyles = () => {
    const isNeubrutalism = theme === 'neubrutalism';
    const isCozyPixel = theme === 'cozy-pixel';
    const isTerracotta = theme === 'terracotta';
    const isVividLedger = theme === 'vivid-ledger';
    const isMidnightPastel = theme === 'midnight-pastel';
    const isLight = theme === 'light';

    if (isNeubrutalism) {
      return {
        card: "bg-white border-3 border-black rounded-none p-5 text-black shadow-[4px_4px_0_0_#000] space-y-4",
        tabActive: "bg-[#F8E14B] text-black border-2 border-black rounded-none shadow-[2px_2px_0_0_#000] font-black uppercase text-xs px-4 py-2",
        tabInactive: "bg-white text-black border-2 border-black hover:bg-neutral-50 rounded-none font-bold uppercase text-xs px-4 py-2",
        progressTrack: "bg-neutral-200 border-2 border-black h-4 rounded-none overflow-hidden relative",
        progressColor: "bg-[#38BDF8] border-r-2 border-black",
        badge: "bg-amber-300 text-black border border-black font-mono font-black text-[9px] px-2 py-0.5 rounded-none uppercase",
        input: "bg-white border-2 border-black text-black text-xs px-2.5 py-1.5 focus:outline-none rounded-none w-full font-mono",
        btnPrimary: "bg-[#A3E635] hover:bg-[#8fd127] text-black border-2 border-black rounded-none font-bold uppercase text-xs px-4 py-2 shadow-[2px_2px_0_0_#000] transition active:translate-y-0.5",
        btnSecondary: "bg-white hover:bg-neutral-50 text-black border-2 border-black rounded-none font-bold uppercase text-[10px] px-3 py-1.5 shadow-[1px_1px_0_0_#000] transition active:translate-y-0.5",
        btnDanger: "bg-rose-400 hover:bg-rose-500 text-black border-2 border-black rounded-none font-bold uppercase text-[10px] px-3 py-1.5 shadow-[1px_1px_0_0_#000]",
        textTitle: "text-base font-black text-black tracking-wide uppercase font-sans",
        textValue: "font-mono font-black text-sm text-black"
      };
    }
    if (isCozyPixel) {
      return {
        card: "bg-white border-2 border-[#4A4A4A] rounded-none p-5 text-[#4A4A4A] space-y-4 shadow-none",
        tabActive: "bg-[#D4BFFF] text-[#4A4A4A] border-2 border-[#4A4A4A] rounded-none font-bold uppercase text-xs px-4 py-2",
        tabInactive: "bg-white text-[#4A4A4A]/70 border-2 border-dashed border-[#4A4A4A]/40 hover:bg-[#D4BFFF]/10 rounded-none font-bold uppercase text-xs px-4 py-2",
        progressTrack: "bg-neutral-100 border-2 border-[#4A4A4A] h-3.5 rounded-none overflow-hidden relative",
        progressColor: "bg-[#96F2D7]",
        badge: "bg-[#FFD8A8] text-[#4A4A4A] border border-[#4A4A4A] font-mono font-black text-[9px] px-2 py-0.5 rounded-none",
        input: "bg-white border-2 border-[#4A4A4A] text-[#4A4A4A] text-xs px-2.5 py-1.5 focus:outline-none rounded-none w-full",
        btnPrimary: "bg-[#D4BFFF] hover:bg-[#beabf0] text-[#4A4A4A] border-2 border-[#4A4A4A] rounded-none font-bold uppercase text-xs px-4 py-2 transition active:scale-95",
        btnSecondary: "bg-white hover:bg-[#F8F9FA] text-[#4A4A4A] border-2 border-[#4A4A4A] rounded-none font-bold uppercase text-[10px] px-3 py-1.5 active:scale-95",
        btnDanger: "bg-[#FFC9C9] hover:bg-[#ffb3b3] text-[#4A4A4A] border-2 border-[#4A4A4A] rounded-none font-bold uppercase text-[10px] px-3 py-1.5",
        textTitle: "text-base font-bold text-[#4A4A4A] tracking-wider uppercase",
        textValue: "font-mono font-bold text-sm text-[#4A4A4A]"
      };
    }
    if (isTerracotta) {
      return {
        card: "bg-[#FFF8F4] border border-[#FFF8F4]/10 dark:bg-[#1C1412] dark:border-[#FFF8F4]/10 rounded-2xl p-5 text-slate-800 dark:text-[#FFF8F4] space-y-4 shadow-md",
        tabActive: "bg-[#E2725B] text-white rounded-xl font-bold uppercase text-xs px-4 py-2 shadow-xs",
        tabInactive: "bg-[#E2725B]/10 text-[#E2725B] dark:text-[#FFF8F4]/70 hover:bg-[#E2725B]/20 rounded-xl font-medium uppercase text-xs px-4 py-2 transition",
        progressTrack: "bg-orange-100/30 dark:bg-orange-950/20 h-2.5 rounded-full overflow-hidden relative border border-[#E2725B]/10",
        progressColor: "bg-[#E2725B]",
        badge: "bg-orange-500/10 text-[#E2725B] dark:text-[#FFA08C] font-mono font-bold text-[9px] px-2 py-0.5 rounded-md border border-[#E2725B]/10",
        input: "w-full bg-[#FFF8F4] dark:bg-[#251A18] border border-orange-200 dark:border-orange-900 rounded-xl px-2.5 py-1.5 text-slate-900 dark:text-white text-xs outline-none focus:ring-1 focus:ring-[#E2725B]",
        btnPrimary: "bg-[#E2725B] hover:bg-[#c95b45] text-white rounded-xl font-bold uppercase text-xs px-4 py-2 transition shadow-xs",
        btnSecondary: "bg-orange-500/10 hover:bg-orange-500/15 text-[#E2725B] dark:text-orange-300 rounded-xl font-semibold uppercase text-[10px] px-3 py-1.5 transition",
        btnDanger: "bg-rose-500/10 hover:bg-rose-500/25 text-rose-600 dark:text-rose-400 rounded-xl font-semibold uppercase text-[10px] px-3 py-1.5 transition",
        textTitle: "text-base font-bold text-[#E2725B] dark:text-[#FFF8F4] tracking-wide uppercase",
        textValue: "font-mono font-bold text-sm text-slate-800 dark:text-[#FFF8F4]"
      };
    }
    if (isVividLedger) {
      return {
        card: "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 text-slate-800 dark:text-slate-205 space-y-4 shadow-xs",
        tabActive: "bg-[#6366F1] text-white rounded-xl font-bold uppercase text-xs px-4 py-2 shadow-sm border border-[#BEF264]/40",
        tabInactive: "bg-slate-100 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 hover:text-[#6366F1] rounded-xl font-semibold uppercase text-xs px-4 py-2 transition",
        progressTrack: "bg-slate-100 dark:bg-slate-950 h-3 rounded-full overflow-hidden relative border border-slate-200 dark:border-slate-800",
        progressColor: "bg-gradient-to-r from-[#6366F1] to-[#a582ff]",
        badge: "bg-[#BEF264]/10 text-emerald-600 dark:text-[#BEF264] border border-[#BEF264]/20 font-mono font-extrabold text-[9px] px-2 py-0.5 rounded-md uppercase",
        input: "w-full bg-[#FCFDFE] dark:bg-[#090D16] border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 py-1.5 text-slate-900 dark:text-white text-xs outline-none focus:ring-1 focus:ring-[#6366F1]",
        btnPrimary: "bg-[#6366F1] hover:bg-[#5254d8] text-white border border-[#BEF264]/30 rounded-xl font-bold uppercase text-xs px-4 py-2 transition shadow-sm",
        btnSecondary: "bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl font-semibold uppercase text-[10px] px-3 py-1.5 transition",
        btnDanger: "bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 rounded-xl font-semibold uppercase text-[10px] px-3 py-1.5 cursor-pointer transition",
        textTitle: "text-base font-black text-slate-900 dark:text-white tracking-wide uppercase",
        textValue: "font-mono font-bold text-sm text-slate-800 dark:text-slate-200"
      };
    }
    if (isMidnightPastel) {
      return {
        card: "bg-[#181524]/60 border border-[#72E1D1]/15 rounded-2xl p-5 text-[#E6E1E5]/90 space-y-4 shadow-lg backdrop-blur-md",
        tabActive: "bg-[#6C5CE7] text-white rounded-xl font-black uppercase text-xs px-4 py-2 shadow-md border border-[#72E1D1]/30",
        tabInactive: "bg-[#6C5CE7]/10 text-[#E2725B]/90 hover:bg-[#6C5CE7]/25 text-[#72E1D1] rounded-xl font-semibold uppercase text-xs px-4 py-2 transition",
        progressTrack: "bg-[#252033] h-2.5 rounded-full overflow-hidden relative border border-[#72E1D1]/5",
        progressColor: "bg-gradient-to-r from-[#6C5CE7] to-[#72E1D1]",
        badge: "bg-[#72E1D1]/15 text-[#72E1D1] font-mono font-bold text-[9px] px-2 py-0.5 rounded-md border border-[#72E1D1]/10",
        input: "w-full bg-[#181524] border border-[#72E1D1]/20 rounded-xl px-2.5 py-1.5 text-white text-xs outline-none focus:ring-1 focus:ring-[#72E1D1]",
        btnPrimary: "bg-[#6C5CE7] hover:bg-[#5a4bc0] text-white border border-[#72E1D1]/20 rounded-xl font-bold uppercase text-xs px-4 py-2 transition shadow-md",
        btnSecondary: "bg-[#72E1D1]/10 hover:bg-[#72E1D1]/20 text-[#72E1D1] rounded-xl font-semibold uppercase text-[10px] px-3 py-1.5 transition",
        btnDanger: "bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 rounded-xl font-semibold uppercase text-[10px] px-3 py-1.5 transition",
        textTitle: "text-base font-black text-[#72E1D1] tracking-wide uppercase",
        textValue: "font-mono font-bold text-sm text-[#E6E1E5]"
      };
    }
    if (isLight) {
      return {
        card: "bg-white border border-slate-205 rounded-2xl p-5 text-slate-800 space-y-4 shadow-sm",
        tabActive: "bg-emerald-600 text-white rounded-xl font-bold uppercase text-xs px-4 py-2 shadow-xs",
        tabInactive: "bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl font-medium uppercase text-xs px-4 py-2 transition",
        progressTrack: "bg-slate-100 h-2.5 rounded-full overflow-hidden relative",
        progressColor: "bg-emerald-600",
        badge: "bg-emerald-500/10 text-emerald-700 font-mono font-bold text-[9px] px-2 py-0.5 rounded-md border border-emerald-550/10",
        input: "w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-slate-900 text-xs outline-none focus:ring-1 focus:ring-emerald-500",
        btnPrimary: "bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold uppercase text-xs px-4 py-2 transition shadow-xs",
        btnSecondary: "bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold uppercase text-[10px] px-3 py-1.5 transition",
        btnDanger: "bg-rose-500/10 hover:bg-rose-500/25 text-rose-600 rounded-xl font-semibold uppercase text-[10px] px-3 py-1.5 transition",
        textTitle: "text-base font-bold text-slate-800 tracking-wide uppercase",
        textValue: "font-mono font-bold text-sm text-slate-850"
      };
    }

    // Default system dark theme
    return {
      card: "bg-[#11141B]/95 backdrop-blur-md border border-slate-800/80 rounded-2xl p-5 text-slate-300 space-y-4 shadow-lg",
      tabActive: "bg-emerald-500 text-black rounded-xl font-bold uppercase text-xs px-4 py-2 shadow-md shadow-emerald-500/10",
      tabInactive: "bg-slate-800/60 hover:bg-slate-800 text-slate-400 rounded-xl font-medium uppercase text-xs px-4 py-2 transition",
      progressTrack: "bg-slate-900/80 h-2.5 rounded-full overflow-hidden relative border border-slate-800/40",
      progressColor: "bg-emerald-400",
      badge: "bg-emerald-500/10 text-emerald-400 font-mono font-bold text-[9px] px-1.5 py-0.5 rounded-md border border-emerald-500/15",
      input: "w-full bg-[#0A0B0E] border border-slate-800 rounded-xl px-2.5 py-1.5 text-white text-xs outline-none focus:ring-1 focus:ring-emerald-500",
      btnPrimary: "bg-emerald-500 hover:bg-emerald-400 text-black rounded-xl font-bold uppercase text-xs px-4 py-2 transition shadow-md shadow-emerald-500/5",
      btnSecondary: "bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl font-medium uppercase text-[10px] px-3 py-1.5 transition",
      btnDanger: "bg-rose-500/10 hover:bg-rose-500/20 text-rose-450 border border-rose-500/15 rounded-xl font-medium uppercase text-[10px] px-3 py-1.5 transition",
      textTitle: "text-base font-black text-slate-100 tracking-wide uppercase",
      textValue: "font-mono font-bold text-sm text-slate-200"
    };
  };

  const st = getThemeStyles();

  // 1. Expense Calculations
  const expenseSummary = customCategories.map(cat => {
    const budgetedRec = recommendations.find(r => r.category.toLowerCase().trim() === cat.toLowerCase().trim());
    const budgetPct = budgetedRec ? budgetedRec.percentage : 0;
    const budgetAmt = budgetedRec ? budgetedRec.amount : 0;

    // Actual spent
    const actualSpent = monthLogs
      .filter(l => l.type === 'expense' && l.category.toLowerCase().trim() === cat.toLowerCase().trim())
      .reduce((sum, l) => sum + l.amount, 0);

    return {
      category: cat,
      budgetPct,
      budgetAmt,
      actualSpent,
      percentageOfBudget: budgetAmt > 0 ? (actualSpent / budgetAmt) * 105 : 0
    };
  });

  // Sort Expense by Highest Spending or Highest% Spent optionally, let's keep it clean
  const sortedExpenses = [...expenseSummary].sort((a, b) => b.actualSpent - a.actualSpent);

  // 2. Income Calculations
  const incomeSummary = incomeCategories.map(ic => {
    const actualReceived = monthLogs
      .filter(l => l.type === 'income' && l.category.toLowerCase().trim() === ic.name.toLowerCase().trim())
      .reduce((sum, l) => sum + l.amount, 0);

    return {
      ...ic,
      actualReceived,
      percentageOfTarget: ic.target > 0 ? (actualReceived / ic.target) * 100 : 0
    };
  });

  // Action: Add Expense Category
  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newExpenseName.trim();
    if (!trimmed) return;
    handleAddCustomCategory(trimmed);
    setNewExpenseName("");
  };

  // Action: Rename Expense Category
  const handleConfirmRenameExpense = (oldName: string) => {
    const trimmed = expenseEditName.trim();
    if (!trimmed || trimmed === oldName) {
      setEditingExpense(null);
      return;
    }
    handleRenameCategory(oldName, trimmed);
    setEditingExpense(null);
  };

  // Action: Edit Expense Budget
  const handleSaveExpenseBudget = (categoryName: string) => {
    const value = parseFloat(expenseBudgetPct);
    if (isNaN(value)) {
      setEditingExpenseBudgetId(null);
      return;
    }

    const roundedPct = parseFloat(Math.max(0, Math.min(100, value)).toFixed(2));
    const calculatedAmt = parseFloat(((roundedPct / 100) * totalMonthlyIncome).toFixed(2));

    const updated = recommendations.map(r => {
      if (r.category === categoryName) {
        return { ...r, percentage: roundedPct, amount: calculatedAmt };
      }
      return r;
    });

    setRecommendations(updated);
    setEditingExpenseBudgetId(null);
    if (onSaveBudgetThisMonth) {
      onSaveBudgetThisMonth();
    }
  };

  // Action: Add Income Category
  const handleAddIncome = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newIncomeName.trim();
    const targetVal = parseFloat(newIncomeTarget) || 0;
    if (!trimmed) return;

    if (incomeCategories.some(c => c.name.toLowerCase() === trimmed.toLowerCase())) {
      setNewIncomeName("");
      return;
    }

    setIncomeCategories([...incomeCategories, { name: trimmed, target: targetVal }]);
    setNewIncomeName("");
    setNewIncomeTarget("");
  };

  // Action: Rename Income Category & Propagate to Logs
  const handleConfirmRenameIncome = (oldName: string) => {
    const trimmed = incomeEditName.trim();
    if (!trimmed || trimmed === oldName) {
      setEditingIncome(null);
      return;
    }

    const value = parseFloat(incomeEditTarget);
    const targetVal = isNaN(value) ? 0 : Math.max(0, value);

    // Update Income Categories list
    setIncomeCategories(
      incomeCategories.map(ic => 
        ic.name === oldName 
          ? { name: trimmed, target: targetVal } 
          : ic
      )
    );

    // Swap category names inside existing income logs
    setLogs(
      logs.map(log => 
        log.type === 'income' && log.category.toLowerCase().trim() === oldName.toLowerCase().trim()
          ? { ...log, category: trimmed }
          : log
      )
    );

    setEditingIncome(null);
  };

  // Action: Remove Income Category
  const handleRemoveIncomeCategory = (nameToRemove: string) => {
    setIncomeCategories(incomeCategories.filter(ic => ic.name !== nameToRemove));
  };

  // Calculation for progress indicators color mapping
  const getProgressBarColor = (percent: number) => {
    if (percent >= 100) return "bg-rose-500";
    if (percent >= 85) return "bg-amber-500";
    return st.progressColor;
  };

  return (
    <div className="space-y-6">
      {/* Dynamic Selector Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div className="space-y-1">
          <h2 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-wider font-sans">
            Category Hub
          </h2>
          <p className="text-xs text-[#E2725B] font-mono font-bold tracking-widest uppercase">
            {theme === 'cozy-pixel' ? ':: CUSTOM SPHERES ::' : 'Aura Finance Ecosystem'}
          </p>
        </div>

        {/* Tab Buttons Selection Row */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-900/10 dark:bg-slate-900/40 rounded-2xl border border-slate-200/50 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setActiveTab('expense')}
            className={activeTab === 'expense' ? st.tabActive : st.tabInactive}
          >
            Expenses & Budgets
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('income')}
            className={activeTab === 'income' ? st.tabActive : st.tabInactive}
          >
            Income Targets
          </button>
        </div>
      </div>

      {/* Main Panel */}
      <AnimatePresence mode="wait">
        {activeTab === 'expense' ? (
          <motion.div
            key="expense-tab"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="grid grid-cols-1 lg:grid-cols-3 gap-6"
          >
            {/* Left Col: Lists Progress indicators */}
            <div className="lg:col-span-2 space-y-4">
              <div className={st.card}>
                <div className="flex items-center justify-between">
                  <h3 className={st.textTitle}>Budget vs Expense Tracker</h3>
                  <span className={st.badge}>
                    {logs.filter(l => l.type === 'expense').length} logs total
                  </span>
                </div>

                <p className="text-xs text-slate-500 dark:text-slate-400">
                  This lightweight view compares your current actual expenses for <strong className="text-slate-450">{String(selectedMonth + 1).padStart(2,'0')}/{selectedYear}</strong> against budgeted shares allocated in settings.
                </p>

                {sortedExpenses.length === 0 ? (
                  <div className="py-12 text-center bg-slate-100/50 dark:bg-slate-950/45 rounded-2xl border border-slate-200 dark:border-slate-800">
                    <p className="text-xs text-slate-500">No active spending spheres. Click add custom on the right panel.</p>
                  </div>
                ) : (
                  <div className="space-y-4 pt-2">
                    {sortedExpenses.map(item => {
                      const spendPercent = item.budgetAmt > 0 ? (item.actualSpent / item.budgetAmt) * 100 : 0;
                      const isEditingName = editingExpense === item.category;
                      const isEditingBudget = editingExpenseBudgetId === item.category;

                      return (
                        <div key={item.category} className="space-y-2 p-3.5 bg-slate-100/30 dark:bg-slate-900/20 border border-slate-200/40 dark:border-slate-800/40 rounded-xl hover:border-slate-350 dark:hover:border-slate-700/60 transition">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                            {/* Rename Area */}
                            <div className="flex-1">
                              {isEditingName ? (
                                <div className="flex items-center gap-1.5">
                                  <input
                                    type="text"
                                    value={expenseEditName}
                                    onChange={e => setExpenseEditName(e.target.value)}
                                    className={st.input}
                                    style={{ maxWidth: '180px' }}
                                    placeholder="Change name"
                                    autoFocus
                                  />
                                  <button
                                    onClick={() => handleConfirmRenameExpense(item.category)}
                                    className="p-1 text-emerald-500 hover:bg-emerald-500/10 rounded"
                                    title="Save name"
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={() => setEditingExpense(null)}
                                    className="p-1 text-rose-500 hover:bg-rose-500/10 rounded"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ) : (
                                <div className="flex items-center gap-2">
                                  <span className="font-extrabold text-xs text-slate-900 dark:text-white truncate max-w-[150px]">{item.category}</span>
                                  <button
                                    onClick={() => {
                                      setEditingExpense(item.category);
                                      setExpenseEditName(item.category);
                                    }}
                                    className="text-slate-400 hover:text-indigo-400 p-0.5"
                                    title="Rename Sphere"
                                  >
                                    <Edit2 className="w-3 h-3" />
                                  </button>
                                </div>
                              )}
                            </div>

                            {/* Budget Share Modifier & Stats */}
                            <div className="flex items-center gap-3">
                              {isEditingBudget ? (
                                <div className="flex items-center gap-1">
                                  <input
                                    type="number"
                                    value={expenseBudgetPct}
                                    onChange={e => setExpenseBudgetPct(e.target.value)}
                                    className={st.input}
                                    style={{ maxWidth: '74px' }}
                                    placeholder="Pct %"
                                    autoFocus
                                  />
                                  <span className="text-[10px] text-slate-405 font-mono">%</span>
                                  <button
                                    onClick={() => handleSaveExpenseBudget(item.category)}
                                    className="p-1 text-emerald-500 hover:bg-emerald-500/10 rounded"
                                    title="Confirm Budget %"
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={() => setEditingExpenseBudgetId(null)}
                                    className="p-1 text-rose-500 hover:bg-rose-500/10 rounded"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ) : (
                                <div className="flex items-center gap-1">
                                  <span className="text-[10px] text-slate-500">Budget:</span>
                                  <span className="font-mono text-xs font-bold text-slate-755 dark:text-slate-350">
                                    {item.budgetPct}% ({currencySymbol}{item.budgetAmt.toFixed(useDecimals ? 2 : 0)})
                                  </span>
                                  <button
                                    onClick={() => {
                                      setEditingExpenseBudgetId(item.category);
                                      setExpenseBudgetPct(String(item.budgetPct));
                                    }}
                                    className="text-slate-400 hover:text-emerald-450 p-0.5"
                                    title="Edit budget percentage"
                                  >
                                    <Percent className="w-3 h-3" />
                                  </button>
                                </div>
                              )}

                              <div className="text-right whitespace-nowrap">
                                <span className="text-[10px] text-slate-500">Spent:</span>
                                <span className={`font-mono text-xs font-black ml-1 ${item.actualSpent > item.budgetAmt ? "text-rose-500" : "text-slate-900 dark:text-slate-300"}`}>
                                  {currencySymbol}{item.actualSpent.toFixed(useDecimals ? 2 : 0)}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Progress gauge bar */}
                          <div className={st.progressTrack}>
                            <div
                              className={`h-full ${getProgressBarColor(spendPercent)} rounded-none transition-all duration-500`}
                              style={{ width: `${Math.min(100, spendPercent)}%` }}
                            />
                          </div>

                          <div className="flex items-center justify-between font-mono text-[9px] uppercase tracking-wide">
                            <span className={spendPercent > 100 ? "text-rose-450 font-black" : "text-slate-500"}>
                              {spendPercent > 100 ? "⚠️ Overspent Limit" : `${spendPercent.toFixed(1)}% of Budget`}
                            </span>
                            <span className="text-slate-500">
                              {spendPercent < 100 
                                ? `Remaining: ${currencySymbol}${(item.budgetAmt - item.actualSpent).toFixed(useDecimals ? 2 : 0)}` 
                                : `Exceeded By: ${currencySymbol}${(item.actualSpent - item.budgetAmt).toFixed(useDecimals ? 2 : 0)}`
                              }
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Right Side: Manage Custom Expense spheres */}
            <div className="space-y-4">
              <div className={st.card}>
                <h3 className={st.textTitle}>Create Custom Sphere</h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-405 leading-relaxed">
                  Add custom subdivisions to keep track of specialized spending activities. Added spheres appear in ledger forms immediately.
                </p>

                <form onSubmit={handleAddExpense} className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-[9px] uppercase font-mono tracking-wider text-slate-500 block">Category Name</label>
                    <input
                      type="text"
                      value={newExpenseName}
                      onChange={e => setNewExpenseName(e.target.value)}
                      className={st.input}
                      placeholder="e.g. Travel, Cosmetics, Kids"
                    />
                  </div>
                  <button type="submit" className={`w-full ${st.btnPrimary} flex items-center justify-center gap-1.5`}>
                    <Plus className="w-4 h-4" /> Add Expense Sphere
                  </button>
                </form>
              </div>

              <div className={st.card}>
                <h3 className={st.textTitle}>Existing Categories ({customCategories.length})</h3>
                <div className="max-h-72 overflow-y-auto space-y-2">
                  {customCategories.map(cat => (
                    <div key={cat} className="flex items-center justify-between p-2 bg-slate-100/15 dark:bg-slate-900/10 border border-slate-205 dark:border-slate-800 rounded-xl">
                      <span className="text-xs font-semibold text-slate-750 dark:text-slate-250 truncate block px-1">{cat}</span>
                      <button
                        onClick={() => handleRemoveCustomCategory(cat)}
                        className={st.btnDanger}
                        title="Remove category"
                      >
                        <Trash2 className="w-3 h-3 text-rose-500" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="income-tab"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="grid grid-cols-1 lg:grid-cols-3 gap-6"
          >
            {/* Left Col: Income Progress list and target management */}
            <div className="lg:col-span-2 space-y-4">
              <div className={st.card}>
                <div className="flex items-center justify-between">
                  <h3 className={st.textTitle}>Income Streams & Target Gauges</h3>
                  <span className={st.badge}>
                    {incomeSummary.length} streams
                  </span>
                </div>

                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Track actual cash receipts for <strong className="text-slate-450">{String(selectedMonth + 1).padStart(2,'0')}/{selectedYear}</strong> against your target expected goals for each individual category.
                </p>

                {incomeSummary.length === 0 ? (
                  <div className="py-12 text-center bg-slate-105/45 dark:bg-slate-950/45 rounded-2xl border border-slate-200 dark:border-slate-800">
                    <p className="text-xs text-slate-500">No active income categories. Create a source in the setup panel.</p>
                  </div>
                ) : (
                  <div className="space-y-4 pt-2">
                    {incomeSummary.map(item => {
                      const isEditing = editingIncome === item.name;
                      const progress = item.target > 0 ? (item.actualReceived / item.target) * 100 : 0;

                      return (
                        <div key={item.name} className="space-y-2.5 p-3.5 bg-slate-100/30 dark:bg-slate-900/20 border border-slate-200/40 dark:border-slate-800/40 rounded-xl">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            {/* Title Stream Block */}
                            <div className="flex-1">
                              {isEditing ? (
                                <div className="space-y-2 max-w-sm">
                                  <div className="flex items-center gap-1.5">
                                    <input
                                      type="text"
                                      value={incomeEditName}
                                      onChange={e => setIncomeEditName(e.target.value)}
                                      className={st.input}
                                      placeholder="Change source name"
                                    />
                                    <input
                                      type="number"
                                      value={incomeEditTarget}
                                      onChange={e => setIncomeEditTarget(e.target.value)}
                                      className={st.input}
                                      placeholder="Target Goal"
                                    />
                                    <button
                                      onClick={() => handleConfirmRenameIncome(item.name)}
                                      className="p-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-500 rounded"
                                      title="Confirm Changes"
                                    >
                                      <Check className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      onClick={() => setEditingIncome(null)}
                                      className="p-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 rounded"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <div className="flex items-center gap-2">
                                  <Coins className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                                  <span className="font-extrabold text-xs text-slate-900 dark:text-white truncate block max-w-[160px]">{item.name}</span>
                                  <button
                                    onClick={() => {
                                      setEditingIncome(item.name);
                                      setIncomeEditName(item.name);
                                      setIncomeEditTarget(String(item.target));
                                    }}
                                    className="text-slate-405 hover:text-indigo-400 p-0.5"
                                    title="Edit target or rename source stream"
                                  >
                                    <Edit2 className="w-3 h-3" />
                                  </button>
                                </div>
                              )}
                            </div>

                            {/* Targets Tracker numbers */}
                            <div className="flex items-center gap-4 text-right whitespace-nowrap">
                              <div>
                                <span className="text-[10px] text-slate-500 block uppercase">Target expected</span>
                                <span className="font-mono text-xs font-bold text-slate-750 dark:text-slate-200">
                                  {currencySymbol}{item.target.toLocaleString(undefined, { minimumFractionDigits: useDecimals ? 2 : 0, maximumFractionDigits: useDecimals ? 2 : 0 })}
                                </span>
                              </div>
                              <div>
                                <span className="text-[10px] text-slate-500 block uppercase">Actual Received</span>
                                <span className="font-mono text-xs font-black text-emerald-500">
                                  {currencySymbol}{item.actualReceived.toLocaleString(undefined, { minimumFractionDigits: useDecimals ? 2 : 0, maximumFractionDigits: useDecimals ? 2 : 0 })}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Progress Gauge */}
                          <div className={st.progressTrack}>
                            <div
                              className="h-full bg-emerald-500 rounded-none transition-all duration-500"
                              style={{ width: `${Math.min(100, progress)}%` }}
                            />
                          </div>

                          <div className="flex items-center justify-between font-mono text-[9px] uppercase tracking-wide text-slate-500">
                            <span>{progress.toFixed(1)}% of expectancy target</span>
                            <span>
                              {progress >= 100 
                                ? "🎯 Goal Completed!" 
                                : `Deficit: ${currencySymbol}${(item.target - item.actualReceived).toFixed(useDecimals ? 2 : 0)}`
                              }
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Right Side: Setup Income Source stream */}
            <div className="space-y-4">
              <div className={st.card}>
                <h3 className={st.textTitle}>Create Custom Stream</h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-405 leading-relaxed">
                  Map and coordinate your discrete monthly earning streams (e.g. wages, client contracts, digital store passive rewards) to specify target goal margins.
                </p>

                <form onSubmit={handleAddIncome} className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-[9px] uppercase font-mono tracking-wider text-slate-500 block">Stream Name</label>
                    <input
                      type="text"
                      value={newIncomeName}
                      onChange={e => setNewIncomeName(e.target.value)}
                      className={st.input}
                      placeholder="e.g. Consulting, Dividends"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[9px] uppercase font-mono tracking-wider text-slate-500 block">Target expected Goal ({currencySymbol})</label>
                    <input
                      type="number"
                      value={newIncomeTarget}
                      onChange={e => setNewIncomeTarget(e.target.value)}
                      className={st.input}
                      placeholder="e.g. 1500"
                    />
                  </div>
                  <button type="submit" className={`w-full ${st.btnPrimary} flex items-center justify-center gap-1.5`}>
                    <Plus className="w-4 h-4" /> Add Income Source
                  </button>
                </form>
              </div>

              <div className={st.card}>
                <h3 className={st.textTitle}>Active Streams ({incomeCategories.length})</h3>
                <div className="max-h-72 overflow-y-auto space-y-2">
                  {incomeCategories.map(ic => (
                    <div key={ic.name} className="flex items-center justify-between p-2 bg-slate-100/15 dark:bg-slate-900/10 border border-slate-205 dark:border-slate-800 rounded-xl">
                      <div className="truncate block px-1">
                        <span className="text-xs font-bold text-slate-750 dark:text-slate-250 block">{ic.name}</span>
                        <span className="text-[9px] font-mono text-slate-500 uppercase tracking-widest block">Goal: {currencySymbol}{ic.target.toFixed(0)}</span>
                      </div>
                      <button
                        onClick={() => handleRemoveIncomeCategory(ic.name)}
                        className={st.btnDanger}
                        title="Remove income category"
                      >
                        <Trash2 className="w-3 h-3 text-rose-500" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
