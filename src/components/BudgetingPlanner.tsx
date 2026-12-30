import React, { useState } from "react";
import { 
  PieChart, 
  TrendingUp, 
  Coins, 
  AlertCircle, 
  CalendarDays, 
  PiggyBank, 
  HelpCircle, 
  CheckCircle2, 
  Lock, 
  Unlock, 
  ArrowRightLeft,
  Settings2,
  RefreshCw,
  Info
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { IncomeSetup, Commitment, SavingGoal, FinanceLog, BudgetRecommendation } from "../types";

interface BudgetingPlannerProps {
  incomeSetup: IncomeSetup;
  commitments: Commitment[];
  logs: FinanceLog[];
  savingGoals: SavingGoal[];
  customCategories: string[];
  archivedCategories: string[];
  nonPlannedCategories: string[];
  setNonPlannedCategories: (cats: string[] | ((prev: string[]) => string[])) => void;
  recommendations: BudgetRecommendation[];
  monthlyBudgets: Record<string, BudgetRecommendation[]>;
  setMonthlyBudgets: (budgets: Record<string, BudgetRecommendation[]> | ((prev: Record<string, BudgetRecommendation[]>) => Record<string, BudgetRecommendation[]>)) => void;
  currencySymbol: string;
  theme: string;
  selectedMonth: number;
  selectedYear: number;
  useDecimals: boolean;
}

export const BudgetingPlanner: React.FC<BudgetingPlannerProps> = ({
  incomeSetup,
  commitments,
  logs,
  savingGoals,
  customCategories,
  archivedCategories,
  nonPlannedCategories,
  setNonPlannedCategories,
  recommendations,
  monthlyBudgets,
  setMonthlyBudgets,
  currencySymbol,
  theme,
  selectedMonth,
  selectedYear,
  useDecimals,
}) => {
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [tempPercentage, setTempPercentage] = useState<string>("");

  const MONTHS = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  const monthId = `${selectedYear}-${String(selectedMonth + 1).padStart(2, "0")}`;

  // 1. Core Calculations
  const totalMonthlyIncome = incomeSetup.totalMonthlyIncome || 0;

  // Commitments calculation
  const activeCommitments = commitments.filter(c => c.isEnabled && !c.notes?.includes("[archived]"));
  const totalCommitmentsCost = activeCommitments.reduce((sum, c) => sum + c.amount, 0);

  // Active standard categories (excluding archived ones)
  const activeCategories = customCategories.filter(
    cat => !archivedCategories.some(ac => ac.toLowerCase().trim() === cat.toLowerCase().trim())
  );

  // Get active budget recommendations for this specific month
  const getMonthRecs = (): BudgetRecommendation[] => {
    let base = monthlyBudgets[monthId] || [];
    if (base.length === 0) {
      // nearest previous month with budget
      const sortedMonths = Object.keys(monthlyBudgets)
        .filter(m => m < monthId)
        .sort((a, b) => b.localeCompare(a));
      
      base = sortedMonths.length > 0 ? (monthlyBudgets[sortedMonths[0]] || []) : recommendations;
    }

    // Align with activeCategories
    return activeCategories.map(cat => {
      const found = base.find(b => b.category.toLowerCase().trim() === cat.toLowerCase().trim());
      // If it is non-planned, force budget to 0
      const isNonPlanned = nonPlannedCategories.includes(cat);
      if (isNonPlanned) {
        return {
          category: cat,
          percentage: 0,
          amount: 0,
          description: `Non-budgeted discretionary spending for ${cat}`
        };
      }
      if (found) {
        return {
          ...found,
          category: cat,
          amount: (found.percentage / 100) * (totalMonthlyIncome - totalCommitmentsCost)
        };
      }
      return {
        category: cat,
        percentage: 0,
        amount: 0,
        description: `Spending allocation for ${cat}`
      };
    });
  };

  const activeRecs = getMonthRecs();

  // Active Savings Goals contributions
  const activeSavingsList = savingGoals.filter(g => !g.isDeleted && !g.isArchived && g.saving_treatment === "savings");
  const totalSavingsTargets = activeSavingsList.reduce((sum, g) => sum + g.targetAmount, 0);

  // Planned Categories Budget (sum of amounts for categories that are PLANNED)
  const plannedCategoriesBudgetTotal = activeRecs
    .filter(r => !nonPlannedCategories.includes(r.category))
    .reduce((sum, r) => sum + r.amount, 0);

  // Layer 1: Total Planned Budget
  const totalLayer1Planned = totalCommitmentsCost + totalSavingsTargets + plannedCategoriesBudgetTotal;

  // Unallocated Discretionary Pool (Layer 1 leftover)
  const initialUnallocatedPool = Math.max(0, totalMonthlyIncome - totalLayer1Planned);

  // Layer 2: Spending calculations for current month
  const getCategorySpentThisMonth = (category: string) => {
    return logs
      .filter(l => {
        if (l.type !== "expense") return false;
        if (l.category.toLowerCase().trim() !== category.toLowerCase().trim()) return false;
        if (!l.date) return false;
        const parts = l.date.split("-");
        if (parts.length < 2) return false;
        const logYear = parseInt(parts[0], 10);
        const logMonth = parseInt(parts[1], 10) - 1;
        return logYear === selectedYear && logMonth === selectedMonth;
      })
      .reduce((sum, l) => sum + l.amount, 0);
  };

  // Spending in NON-PLANNED categories
  const nonPlannedSpendingTotal = activeCategories
    .filter(cat => nonPlannedCategories.includes(cat))
    .reduce((sum, cat) => sum + getCategorySpentThisMonth(cat), 0);

  // Remaining Unallocated Pool after Layer 2 non-planned spending
  const remainingUnallocatedPool = initialUnallocatedPool - nonPlannedSpendingTotal;

  // Actual spent on PLANNED categories
  const plannedSpendingTotal = activeCategories
    .filter(cat => !nonPlannedCategories.includes(cat))
    .reduce((sum, cat) => sum + getCategorySpentThisMonth(cat), 0);

  // Toggling category planning status
  const handleToggleCategoryMode = (category: string) => {
    if (nonPlannedCategories.includes(category)) {
      // Switch back to Planned
      setNonPlannedCategories(prev => prev.filter(c => c !== category));
    } else {
      // Switch to Non-Planned
      setNonPlannedCategories(prev => [...prev, category]);
      
      // Also adjust budget settings by zeroing out this category's percentage in recommendations
      const updatedRecs = activeRecs.map(rec => {
        if (rec.category === category) {
          return { ...rec, percentage: 0, amount: 0 };
        }
        return rec;
      });
      
      setMonthlyBudgets(prev => ({
        ...prev,
        [monthId]: updatedRecs
      }));
    }
  };

  const handleSavePercentage = (category: string, pctStr: string) => {
    const parsed = parseFloat(pctStr);
    if (isNaN(parsed) || parsed < 0 || parsed > 100) return;

    // Build or update recommendations
    const updatedRecs = activeRecs.map(rec => {
      if (rec.category === category) {
        return {
          ...rec,
          percentage: parsed,
          amount: (parsed / 100) * (totalMonthlyIncome - totalCommitmentsCost)
        };
      }
      return rec;
    });

    setMonthlyBudgets(prev => ({
      ...prev,
      [monthId]: updatedRecs
    }));
    setEditingCategory(null);
  };

  // Percentages for Unified Progress Bar
  const plannedPct = totalMonthlyIncome > 0 ? (totalLayer1Planned / totalMonthlyIncome) * 100 : 0;
  const initialUnallocatedPct = totalMonthlyIncome > 0 ? (initialUnallocatedPool / totalMonthlyIncome) * 100 : 0;
  
  // Non planned spending as percent of total monthly cash
  const nonPlannedSpendPct = totalMonthlyIncome > 0 ? (nonPlannedSpendingTotal / totalMonthlyIncome) * 100 : 0;
  const remainingUnallocatedPct = Math.max(0, initialUnallocatedPct - nonPlannedSpendPct);

  // Formatting helpers
  const fmt = (num: number) => {
    return useDecimals ? num.toFixed(2) : Math.round(num).toLocaleString();
  };

  // Coaching tips from Jordan about this two-layer model
  const getCoachInsights = () => {
    if (remainingUnallocatedPool < 0) {
      return {
        title: "Warning: Discretionary Leakage!",
        text: `Your actual spending on non-budgeted categories (${currencySymbol}${fmt(nonPlannedSpendingTotal)}) has completely consumed your leftover unallocated pool of ${currencySymbol}${fmt(initialUnallocatedPool)}, putting you ${currencySymbol}${fmt(Math.abs(remainingUnallocatedPool))} in the negative. To avoid borrowing from savings, consider switching some high-risk discretionary categories (e.g. "${nonPlannedCategories[0] || 'Lifestyle'}") back to 'Planned' mode with a strict budget cap immediately.`,
        status: "danger"
      };
    }
    
    if (nonPlannedSpendingTotal > initialUnallocatedPool * 0.75) {
      return {
        title: "Discretionary Pool Depletion Alert",
        text: `Non-budgeted spending is currently taking up ${(nonPlannedSpendingTotal / (initialUnallocatedPool || 1) * 100).toFixed(0)}% of your discretionary pool. You have only ${currencySymbol}${fmt(remainingUnallocatedPool)} remaining for other floating expenses. Watch your cards carefully!`,
        status: "warning"
      };
    }

    if (plannedCategoriesBudgetTotal > totalMonthlyIncome * 0.6) {
      return {
        title: "Heavy Rigid Planning Strategy",
        text: `You have locked ${(plannedCategoriesBudgetTotal / totalMonthlyIncome * 100).toFixed(0)}% of your total income into planned category limits. While this maximizes control, it leaves your floating discretionary pool fairly tight at ${currencySymbol}${fmt(initialUnallocatedPool)}. If you feel constrained, relax some category budgets or shift them to 'Non-Planned' layer-2 tracking.`,
        status: "info"
      };
    }

    return {
      title: "Optimized Spending Architecture",
      text: `Your two-layer layout is perfectly healthy! You have committed ${currencySymbol}${fmt(totalLayer1Planned)} to your planned budgeting layer, leaving a comfortable ${currencySymbol}${fmt(initialUnallocatedPool)} discretionary sandbox. Your actual non-budgeted spending is sitting safe at ${currencySymbol}${fmt(nonPlannedSpendingTotal)}. Great job keeping transactions balanced!`,
      status: "success"
    };
  };

  const coachInsight = getCoachInsights();

  // Color mappings
  const terracottaTheme = theme === 'terracotta';
  const neubrutalismTheme = theme === 'neubrutalism';
  const cozyPixelTheme = theme === 'cozy-pixel';
  const vividLedgerTheme = theme === 'vivid-ledger';

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10">
      {/* Header banner */}
      <div className={`p-6 rounded-3xl border flex flex-col md:flex-row justify-between items-start md:items-center gap-4 ${
        terracottaTheme ? 'bg-[#FFEDE9] border-[#EADAC9] text-[#2D2825]' : 
        neubrutalismTheme ? 'bg-[#F8E14B] border-black border-2 shadow-[4px_4px_0px_#000]' :
        cozyPixelTheme ? 'bg-white border-2 border-[#4A4A4A]' :
        vividLedgerTheme ? 'bg-[#6366F1]/5 border-[#6366F1]/10 text-slate-900 dark:text-white' :
        'bg-slate-900/35 border-slate-800'
      }`}>
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <h1 className={`text-xl sm:text-2xl font-black ${terracottaTheme ? 'text-[#E2725B]' : neubrutalismTheme ? 'text-black' : 'text-slate-900 dark:text-white'}`}>
              Two-Layer Budget & Spending Engine
            </h1>
            <button 
              onClick={() => setShowInfoModal(true)}
              className={`p-1 rounded-full cursor-pointer transition ${
                terracottaTheme ? 'hover:bg-[#E2725B]/10 text-[#E2725B]' : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400'
              }`}
              title="How does two-layer budgeting work?"
            >
              <HelpCircle className="w-4.5 h-4.5" />
            </button>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-2xl">
            Separate your rigid planned commitments (Layer 1) from actual floating expenses (Layer 2). Categories set as <span className="font-bold text-indigo-600 dark:text-indigo-400">Budget Planned</span> have a hard cap, while <span className="font-bold text-rose-500">Non-Budget Planned</span> items seamlessly consume your remaining unallocated cash pool.
          </p>
        </div>
        
        <div className="flex items-center gap-2 shrink-0 bg-white/40 dark:bg-slate-900/40 px-3.5 py-1.5 rounded-2xl border border-slate-200/50 dark:border-slate-800">
          <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></div>
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-600 dark:text-slate-300 font-mono">
            Active: {MONTHS[selectedMonth]} {selectedYear}
          </span>
        </div>
      </div>

      {/* Unified Progress Bar Component */}
      <div className={`p-6 rounded-3xl border ${
        terracottaTheme ? 'bg-white border-[#EADAC9]' :
        neubrutalismTheme ? 'bg-white border-2 border-black shadow-[4px_4px_0px_#000]' :
        cozyPixelTheme ? 'bg-white border-2 border-[#4A4A4A]' :
        'bg-[#161B22]/80 border-slate-800'
      }`}>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mb-4">
          <div>
            <h2 className={`text-xs font-black uppercase tracking-widest ${terracottaTheme ? 'text-[#E2725B]' : 'text-slate-400'}`}>
              Unified Budget & Spending Ledger (Planned vs. Total Cash)
            </h2>
            <p className="text-[11px] text-slate-400">
              Visual allocation of your total monthly cash ({currencySymbol}{fmt(totalMonthlyIncome)}).
            </p>
          </div>
          <div className="flex items-center gap-4 text-[10px] font-bold font-mono">
            <span className="flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400">
              <span className="w-2 h-2 rounded-full bg-indigo-500"></span>
              Layer 1 Planned: {plannedPct.toFixed(0)}%
            </span>
            <span className="flex items-center gap-1.5 text-rose-500">
              <span className="w-2 h-2 rounded-full bg-rose-500"></span>
              Layer 2 Non-Planned Spends: {nonPlannedSpendPct.toFixed(0)}%
            </span>
            <span className="flex items-center gap-1.5 text-emerald-500">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              Remaining Pool: {remainingUnallocatedPct.toFixed(0)}%
            </span>
          </div>
        </div>

        {/* Dual-layered progress track bar */}
        <div className="relative h-7 w-full bg-slate-100 dark:bg-slate-800 rounded-2xl overflow-hidden border border-slate-200/40 dark:border-slate-800 flex">
          {/* Layer 1: Planned Budget Bar */}
          <div 
            style={{ width: `${Math.min(100, plannedPct)}%` }} 
            className="h-full bg-indigo-500/85 dark:bg-indigo-600/85 transition-all duration-300 flex items-center justify-center text-[10px] text-white font-extrabold font-mono overflow-hidden whitespace-nowrap px-1 border-r border-indigo-700/30"
            title={`Planned budgets: ${currencySymbol}${fmt(totalLayer1Planned)}`}
          >
            {plannedPct > 12 && `Layer 1 Planned: ${currencySymbol}${fmt(totalLayer1Planned)}`}
          </div>

          {/* Layer 2: Non-planned spending (eats into unallocated) */}
          {nonPlannedSpendingTotal > 0 && (
            <div 
              style={{ width: `${Math.min(100 - plannedPct, nonPlannedSpendPct)}%` }} 
              className="h-full bg-rose-500/90 transition-all duration-300 flex items-center justify-center text-[10px] text-white font-extrabold font-mono overflow-hidden whitespace-nowrap px-1 border-r border-rose-700/30"
              title={`Discretionary Spends: ${currencySymbol}${fmt(nonPlannedSpendingTotal)}`}
            >
              {nonPlannedSpendPct > 12 && `Spent: ${currencySymbol}${fmt(nonPlannedSpendingTotal)}`}
            </div>
          )}

          {/* Remaining Unallocated pool */}
          <div 
            style={{ width: `${Math.max(0, 100 - plannedPct - nonPlannedSpendPct)}%` }} 
            className="h-full bg-emerald-500/85 transition-all duration-300 flex items-center justify-center text-[10px] text-white font-extrabold font-mono overflow-hidden whitespace-nowrap px-1"
            title={`Leftover Unallocated Pool: ${currencySymbol}${fmt(remainingUnallocatedPool)}`}
          >
            {remainingUnallocatedPct > 12 && `Unallocated Pool: ${currencySymbol}${fmt(remainingUnallocatedPool)}`}
          </div>
        </div>

        {/* Over budget caution */}
        {remainingUnallocatedPool < 0 && (
          <div className="mt-3 bg-rose-500/10 border border-rose-500/20 px-4 py-2.5 rounded-xl flex items-center gap-2 text-rose-600 dark:text-rose-400 text-xs font-black">
            <AlertCircle className="w-4 h-4 shrink-0 animate-bounce" />
            <span>CRITICAL OVERDRAFT: Non-planned categories have exceeded your unallocated cash pool by {currencySymbol}{fmt(Math.abs(remainingUnallocatedPool))}!</span>
          </div>
        )}
      </div>

      {/* Main Budget Grid layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Core Layers and Metrics - Left Side */}
        <div className="lg:col-span-4 space-y-6">
          {/* Key layer cards */}
          <div className={`p-6 rounded-3xl border ${
            terracottaTheme ? 'bg-[#FFEDE9]/40 border-[#EADAC9]' : 'bg-[#161B22]/80 border-slate-800'
          } space-y-5`}>
            <h3 className="text-xs font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">
              Layer Metrics Engine
            </h3>

            {/* Total Income Metric */}
            <div className="flex justify-between items-center p-3.5 rounded-2xl bg-white dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800/80">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800">
                  <Coins className="w-4 h-4 text-slate-500" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">Total Monthly Income</h4>
                  <p className="text-[10px] text-slate-400">Net monthly cash flow</p>
                </div>
              </div>
              <span className="font-mono text-sm font-black text-slate-900 dark:text-white">
                {currencySymbol} {fmt(totalMonthlyIncome)}
              </span>
            </div>

            {/* Layer 1: Planned Budgets Card */}
            <div className="flex justify-between items-center p-3.5 rounded-2xl bg-indigo-500/5 border border-indigo-500/15">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-indigo-500/10">
                  <Lock className="w-4 h-4 text-indigo-500" />
                </div>
                <div>
                  <h4 className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400">Layer 1: Planned Budget</h4>
                  <p className="text-[10px] text-slate-400">Commitments, Savings & Caps</p>
                </div>
              </div>
              <span className="font-mono text-sm font-black text-indigo-600 dark:text-indigo-400">
                {currencySymbol} {fmt(totalLayer1Planned)}
              </span>
            </div>

            {/* Disposable / Leftover Sandbox Pool Card */}
            <div className="flex justify-between items-center p-3.5 rounded-2xl bg-emerald-500/5 border border-emerald-500/15">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-emerald-500/10">
                  <Unlock className="w-4 h-4 text-emerald-500" />
                </div>
                <div>
                  <h4 className="text-xs font-extrabold text-emerald-500">Unallocated Sandbox Pool</h4>
                  <p className="text-[10px] text-slate-400">Leftover discretionary reserve</p>
                </div>
              </div>
              <span className="font-mono text-sm font-black text-emerald-500">
                {currencySymbol} {fmt(initialUnallocatedPool)}
              </span>
            </div>

            {/* Layer 2: Non-Planned Spend */}
            <div className="flex justify-between items-center p-3.5 rounded-2xl bg-rose-500/5 border border-rose-500/15">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-rose-500/10">
                  <ArrowRightLeft className="w-4 h-4 text-rose-500" />
                </div>
                <div>
                  <h4 className="text-xs font-extrabold text-rose-500">Layer 2: Non-Planned Spend</h4>
                  <p className="text-[10px] text-slate-400">Total floating actual expenses</p>
                </div>
              </div>
              <span className="font-mono text-sm font-black text-rose-500">
                {currencySymbol} {fmt(nonPlannedSpendingTotal)}
              </span>
            </div>

            {/* Remaining Cash */}
            <div className={`flex justify-between items-center p-4 rounded-2xl border ${
              remainingUnallocatedPool < 0 ? 'bg-rose-500/10 border-rose-500/30' : 'bg-emerald-500/10 border-emerald-500/30'
            }`}>
              <div>
                <h4 className={`text-xs font-black uppercase tracking-wider ${remainingUnallocatedPool < 0 ? 'text-rose-500' : 'text-emerald-500'}`}>
                  Remaining Sandbox Pool
                </h4>
                <p className="text-[10px] text-slate-400">Available floating spending cash</p>
              </div>
              <span className={`font-mono text-base font-black ${remainingUnallocatedPool < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                {remainingUnallocatedPool < 0 ? "-" : ""}{currencySymbol}{fmt(Math.abs(remainingUnallocatedPool))}
              </span>
            </div>
          </div>

          {/* AI Coaching Tips Card */}
          <div className={`p-6 rounded-3xl border relative overflow-hidden ${
            coachInsight.status === 'danger' ? 'bg-rose-500/5 border-rose-500/15' :
            coachInsight.status === 'warning' ? 'bg-amber-500/5 border-amber-500/15' :
            coachInsight.status === 'success' ? 'bg-emerald-500/5 border-emerald-500/15' :
            'bg-slate-900/40 border-slate-800'
          }`}>
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${
                  coachInsight.status === 'danger' ? 'bg-rose-500' :
                  coachInsight.status === 'warning' ? 'bg-amber-500' :
                  coachInsight.status === 'success' ? 'bg-emerald-500' :
                  'bg-indigo-500'
                }`}></div>
                <h4 className={`text-xs font-black uppercase tracking-wider ${
                  coachInsight.status === 'danger' ? 'text-rose-500' :
                  coachInsight.status === 'warning' ? 'text-amber-500' :
                  coachInsight.status === 'success' ? 'text-emerald-500' :
                  'text-indigo-500'
                }`}>
                  Coach Jordan Analysis
                </h4>
              </div>
              <h5 className="text-xs font-extrabold text-slate-900 dark:text-white">
                {coachInsight.title}
              </h5>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed font-medium">
                {coachInsight.text}
              </p>
            </div>
          </div>
        </div>

        {/* Categories Manager - Right Side */}
        <div className="lg:col-span-8 space-y-6">
          <div className={`p-6 rounded-3xl border ${
            terracottaTheme ? 'bg-white border-[#EADAC9]' : 'bg-[#161B22]/80 border-slate-800'
          }`}>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <h3 className={`text-sm font-black ${terracottaTheme ? 'text-[#E2725B]' : 'text-slate-900 dark:text-white'}`}>
                  Budget Structure Allocation & Interactive Toggles
                </h3>
                <p className="text-xs text-slate-400">
                  Configure which categories are tracked in Layer 1 (Planned budget bounds) vs Layer 2 (Non-planned unallocated depletion).
                </p>
              </div>
            </div>

            <div className="space-y-4">
              {activeCategories.map(category => {
                const isNonPlanned = nonPlannedCategories.includes(category);
                const rec = activeRecs.find(r => r.category === category);
                const actualSpent = getCategorySpentThisMonth(category);
                const limitAmount = rec ? rec.amount : 0;
                const limitPercentage = rec ? rec.percentage : 0;
                const isOverBudget = limitAmount > 0 && actualSpent > limitAmount;

                return (
                  <div 
                    key={category}
                    className={`p-4 rounded-2xl border transition-all duration-300 ${
                      isNonPlanned ? 'bg-rose-500/5 border-rose-500/10' : 'bg-indigo-500/5 border-indigo-500/10'
                    } hover:shadow-md`}
                  >
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                      {/* Left: category metadata */}
                      <div className="space-y-1 pr-2">
                        <div className="flex items-center gap-2">
                          <h4 className="text-xs font-black text-slate-800 dark:text-slate-200">
                            {category}
                          </h4>
                          <span className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md ${
                            isNonPlanned ? 'bg-rose-500/15 text-rose-500' : 'bg-indigo-500/15 text-indigo-500'
                          }`}>
                            {isNonPlanned ? "Layer 2: Non-Planned" : "Layer 1: Budget Planned"}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400">
                          {isNonPlanned 
                            ? `Floating discretionary expenses subtract from remaining sandbox cash.` 
                            : `Assigned hard monthly budget cap of ${limitPercentage}% (${currencySymbol}${fmt(limitAmount)}).`
                          }
                        </p>
                      </div>

                      {/* Right: toggle structure and editing */}
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {/* Edit button (Only if Planned) */}
                        {!isNonPlanned && (
                          <div className="flex items-center gap-1">
                            {editingCategory === category ? (
                              <div className="flex items-center gap-1">
                                <input 
                                  type="number"
                                  value={tempPercentage}
                                  onChange={(e) => setTempPercentage(e.target.value)}
                                  className="w-14 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 px-2 py-1 text-xs font-bold rounded-lg font-mono text-center focus:ring-1 focus:ring-indigo-505"
                                  placeholder="%"
                                  min="0"
                                  max="100"
                                />
                                <button 
                                  onClick={() => handleSavePercentage(category, tempPercentage)}
                                  className="bg-indigo-600 text-white font-extrabold text-[10px] px-2 py-1 rounded-lg cursor-pointer"
                                >
                                  Set
                                </button>
                                <button 
                                  onClick={() => setEditingCategory(null)}
                                  className="text-slate-400 text-[10px] px-1 hover:text-slate-500"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button 
                                onClick={() => {
                                  setEditingCategory(category);
                                  setTempPercentage(String(limitPercentage));
                                }}
                                className="p-1.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition cursor-pointer"
                                title="Adjust budget percentage"
                              >
                                <Settings2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        )}

                        {/* Interactive toggle button */}
                        <button 
                          onClick={() => handleToggleCategoryMode(category)}
                          className={`text-[9px] font-black uppercase tracking-wider px-2.5 py-1.5 rounded-xl border cursor-pointer transition shadow-xs flex items-center gap-1 ${
                            isNonPlanned 
                              ? 'bg-indigo-600 hover:bg-indigo-700 text-white border-transparent' 
                              : 'bg-rose-500 hover:bg-rose-600 text-white border-transparent'
                          }`}
                        >
                          {isNonPlanned ? "Switch to Planned" : "Switch to Non-Planned"}
                        </button>
                      </div>
                    </div>

                    {/* Progress details */}
                    <div className="mt-4 pt-3.5 border-t border-slate-200/25 dark:border-slate-800/30 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                      <div className="flex items-center gap-4 text-[11px] font-bold">
                        <span className="text-slate-500">
                          Spent: <strong className="font-mono text-slate-850 dark:text-slate-100">{currencySymbol}{fmt(actualSpent)}</strong>
                        </span>
                        {!isNonPlanned && (
                          <span className="text-slate-500">
                            Limit: <strong className="font-mono text-slate-850 dark:text-slate-100">{currencySymbol}{fmt(limitAmount)}</strong>
                          </span>
                        )}
                      </div>

                      {/* Bar and tags */}
                      <div className="w-full sm:w-64 flex items-center gap-3">
                        {!isNonPlanned ? (
                          <>
                            <div className="flex-grow h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden border border-slate-200/30 dark:border-slate-800/20">
                              <div 
                                style={{ width: `${Math.min((actualSpent / (limitAmount || 1)) * 100, 100)}%` }} 
                                className={`h-full rounded-full transition-all duration-300 ${isOverBudget ? "bg-rose-500 animate-pulse" : "bg-indigo-500"}`}
                              ></div>
                            </div>
                            <span className={`text-[10px] font-black shrink-0 font-mono ${isOverBudget ? "text-rose-500" : "text-indigo-500"}`}>
                              {limitAmount > 0 ? `${((actualSpent / limitAmount) * 100).toFixed(0)}%` : "0% Cap"}
                            </span>
                          </>
                        ) : (
                          <div className="flex items-center gap-1.5 text-[10px] font-bold text-rose-500/80">
                            <Info className="w-3.5 h-3.5" />
                            <span>Reduces unallocated pool directly</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Commitments and Savings Goals summaries */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Commitments widget summary */}
        <div className={`p-6 rounded-3xl border ${
          terracottaTheme ? 'bg-white border-[#EADAC9]' : 'bg-[#161B22]/80 border-slate-800'
        }`}>
          <div className="flex items-center gap-2 mb-4">
            <div className="p-2 rounded-xl bg-indigo-500/10">
              <CalendarDays className="w-4.5 h-4.5 text-indigo-500" />
            </div>
            <div>
              <h3 className="text-xs font-black uppercase tracking-widest text-slate-400">
                Layer 1: Fixed Commitments
              </h3>
              <p className="text-[11px] text-slate-500">
                Rigid bills and subscriptions accounted for in Layer 1.
              </p>
            </div>
          </div>

          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {activeCommitments.length === 0 ? (
              <p className="text-[11px] text-slate-400 py-4 text-center">No fixed commitments registered.</p>
            ) : (
              activeCommitments.map(c => (
                <div key={c.id} className="flex justify-between items-center p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/55 border border-slate-100 dark:border-slate-800/40 text-xs font-bold">
                  <span className="text-slate-700 dark:text-slate-300 truncate pr-2">{c.name}</span>
                  <span className="font-mono text-slate-900 dark:text-white shrink-0">
                    {currencySymbol} {fmt(c.amount)} <span className="text-[10px] text-slate-400 font-sans uppercase">/{c.frequency}</span>
                  </span>
                </div>
              ))
            )}
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center text-xs font-bold">
            <span className="text-slate-400">Total Fixed Costs:</span>
            <span className="font-mono text-indigo-600 dark:text-indigo-400">{currencySymbol} {fmt(totalCommitmentsCost)} /month</span>
          </div>
        </div>

        {/* Savings targets summary */}
        <div className={`p-6 rounded-3xl border ${
          terracottaTheme ? 'bg-white border-[#EADAC9]' : 'bg-[#161B22]/80 border-slate-800'
        }`}>
          <div className="flex items-center gap-2 mb-4">
            <div className="p-2 rounded-xl bg-indigo-500/10">
              <PiggyBank className="w-4.5 h-4.5 text-indigo-500" />
            </div>
            <div>
              <h3 className="text-xs font-black uppercase tracking-widest text-slate-400">
                Layer 1: Savings Targets
              </h3>
              <p className="text-[11px] text-slate-500">
                Committed asset allocations included inside Layer 1.
              </p>
            </div>
          </div>

          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {activeSavingsList.length === 0 ? (
              <p className="text-[11px] text-slate-400 py-4 text-center">No active savings goals.</p>
            ) : (
              activeSavingsList.map(g => (
                <div key={g.id} className="flex justify-between items-center p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/55 border border-slate-100 dark:border-slate-800/40 text-xs font-bold">
                  <span className="text-slate-700 dark:text-slate-300 truncate pr-2">{g.title}</span>
                  <span className="font-mono text-slate-900 dark:text-white shrink-0">
                    {currencySymbol} {fmt(g.targetAmount)} <span className="text-[10px] text-slate-400 font-sans">Target</span>
                  </span>
                </div>
              ))
            )}
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center text-xs font-bold">
            <span className="text-slate-400">Total Asset Targets:</span>
            <span className="font-mono text-indigo-600 dark:text-indigo-400">{currencySymbol} {fmt(totalSavingsTargets)}</span>
          </div>
        </div>
      </div>

      {/* Explanation Modal */}
      <AnimatePresence>
        {showInfoModal && (
          <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-3xl max-w-xl w-full shadow-2xl space-y-4"
            >
              <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
                <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Info className="w-5 h-5 text-[#E2725B]" /> The Two-Layer Budgeting Concept
                </h3>
                <button 
                  onClick={() => setShowInfoModal(false)}
                  className="text-slate-400 hover:text-slate-500 font-bold text-xs"
                >
                  Close
                </button>
              </div>

              <div className="text-xs space-y-3.5 text-slate-600 dark:text-slate-300 leading-relaxed">
                <p>
                  Most traditional budgeting tools restrict you with frustrating rigid constraints on <em>every single dollar</em>. This two-layer framework is designed to replicate high-end professional asset tracking while preserving flexibility:
                </p>
                
                <div className="p-3 bg-indigo-500/5 border border-indigo-500/10 rounded-xl">
                  <strong className="text-indigo-600 dark:text-indigo-400 font-extrabold uppercase tracking-wide text-[10px] block mb-1">
                    Layer 1: The Rigid Core (Budget Planned)
                  </strong>
                  Includes fixed commitments (subscriptions, rent, power bills), structured savings goals, and regular spending categories that you explicitly want to keep under strict caps (e.g. food). Together, these form your **Planned Budget**.
                </div>

                <div className="p-3 bg-rose-500/5 border border-rose-500/10 rounded-xl">
                  <strong className="text-rose-500 font-extrabold uppercase tracking-wide text-[10px] block mb-1">
                    Layer 2: The Adaptive Sandbox (Non-Budget Planned)
                  </strong>
                  All other discretionary items (e.g. hobbies, dining out, lifestyle luxuries) don't need arbitrary category limits. Instead, any expenditure in these categories simply **reduces your remaining unallocated discretionary pool** of money in real time.
                </div>

                <p className="bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-200/40 dark:border-slate-800/55">
                  <strong>Unified progress advantage</strong>: By having a combined view of planned core allocations vs unallocated floating pools, you gain complete structural freedom. You can easily drag a category from Planned to Non-Planned as your habits shift, or let Jordan help auto-balance your remaining unallocated reserve pool dynamically!
                </p>
              </div>

              <div className="pt-2 flex justify-end">
                <button 
                  onClick={() => setShowInfoModal(false)}
                  className="bg-indigo-600 text-white font-extrabold text-xs py-2 px-5 rounded-xl cursor-pointer"
                >
                  Got it, perfect!
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
