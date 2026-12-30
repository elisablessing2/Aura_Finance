import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Wallet, 
  TrendingUp, 
  TrendingDown, 
  AlertTriangle, 
  Sparkles, 
  CalendarDays,
  Target,
  Edit2,
  ListFilter,
  ChevronDown,
  Plus,
  X,
  Archive,
  Check,
  Scale,
  Star,
  EyeOff
} from "lucide-react";
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  Legend, 
  Cell,
  PieChart,
  Pie
} from "recharts";
import { FinanceLog, Commitment, BudgetRecommendation, IncomeSetup, getNormalizedMonthlyRate, SavingGoal, FinancialAccount } from "../types";
import RenderMessageText from "./RenderMessageText";

interface BudgetDashboardProps {
  accounts?: FinancialAccount[];
  incomeSetup: IncomeSetup;
  commitments: Commitment[];
  logs: FinanceLog[];
  recommendations: BudgetRecommendation[];
  onUpdateIncome: (income: IncomeSetup) => void;
  onGenerateAIRecommendations: () => void;
  isGeneratingAI: boolean;
  coachingAdvice?: string;
  customCategories: string[];
  onAddCustomCategory: (cat: string) => void;
  onRemoveCustomCategory?: (cat: string) => void;
  currencySymbol?: string;
  theme?: string;
  selectedMonth: number;
  selectedYear: number;
  setSelectedMonth: (m: number) => void;
  setSelectedYear: (y: number) => void;
  isBudgetSavedThisMonth: boolean;
  onSaveBudgetThisMonth: () => void;
  onEditDistribution: () => void;
  onAutoBalance?: () => void;
  useDecimals?: boolean;
  savingGoals?: SavingGoal[];
}

const COLORS = ["#10B981", "#8B5CF6", "#F59E0B", "#EF4444", "#3B82F6", "#EC4899", "#14B8A6", "#6366F1"];
const NEUBRUTALISM_PASTELS = ["#D2F4EB", "#FFCDD2", "#EDE7F6", "#FFF9C4", "#E8F0FE", "#FFE5E2", "#E2FBE9"];

export default function BudgetDashboard({
  accounts = [],
  incomeSetup,
  commitments,
  logs,
  recommendations,
  onUpdateIncome,
  onGenerateAIRecommendations,
  isGeneratingAI,
  coachingAdvice,
  customCategories,
  onAddCustomCategory,
  onRemoveCustomCategory,
  currencySymbol = "RM",
  theme = "dark",
  selectedMonth,
  selectedYear,
  setSelectedMonth,
  setSelectedYear,
  isBudgetSavedThisMonth,
  onSaveBudgetThisMonth,
  onEditDistribution,
  onAutoBalance,
  useDecimals = true,
  savingGoals = []
}: BudgetDashboardProps) {
  const [incomeInput, setIncomeInput] = useState(incomeSetup.incomeAmount.toString());
  const [periodInput, setPeriodInput] = useState<'weekly' | 'monthly'>(incomeSetup.period);
  const [isEditingIncome, setIsEditingIncome] = useState(false);
  const [newCatInput, setNewCatInput] = useState("");
  const [isMobilePickerOpen, setIsMobilePickerOpen] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [isProgressAccordionOpen, setIsProgressAccordionOpen] = useState(() => {
    try {
      const saved = localStorage.getItem("isProgressAccordionOpen");
      return saved !== null ? saved === "true" : true;
    } catch {
      return true;
    }
  });
  const [isChartsAccordionOpen, setIsChartsAccordionOpen] = useState(() => {
    try {
      const saved = localStorage.getItem("isChartsAccordionOpen");
      return saved !== null ? saved === "true" : true;
    } catch {
      return true;
    }
  });
  const [isNotificationDismissed, setIsNotificationDismissed] = useState(false);

  // Default wallet preference stored in localStorage
  const [defaultWalletFilter, setDefaultWalletFilter] = useState<string>(() => {
    try {
      return localStorage.getItem("aura_default_budget_wallet") || "combine";
    } catch {
      return "combine";
    }
  });

  const [selectedWalletFilter, setSelectedWalletFilter] = useState<string>(defaultWalletFilter);

  const handleSetDefaultWallet = (walletId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      localStorage.setItem("aura_default_budget_wallet", walletId);
      setDefaultWalletFilter(walletId);
    } catch (err) {
      console.warn("Failed to set default wallet in localStorage", err);
    }
  };

  useEffect(() => {
    try {
      localStorage.setItem("isProgressAccordionOpen", String(isProgressAccordionOpen));
    } catch (e) {
      console.warn("localStorage setItem failed:", e);
    }
  }, [isProgressAccordionOpen]);

  useEffect(() => {
    try {
      localStorage.setItem("isChartsAccordionOpen", String(isChartsAccordionOpen));
    } catch (e) {
      console.warn("localStorage setItem failed:", e);
    }
  }, [isChartsAccordionOpen]);

  const MONTHS = [
    "January", "February", "March", "April", "May", "June", 
    "July", "August", "September", "October", "November", "December"
  ];
  const YEARS = [2024, 2025, 2026, 2027, 2028, 2029, 2030];

  // 1. Omit logs marked excludeFromBudget or from accounts marked excludeFromBudget
  const eligibleLogs = logs.filter(l => {
    if (l.excludeFromBudget) {
      return false;
    }
    const accId = l.account_id || "primary-wallet";
    const parentAccount = (accounts || []).find(a => a.id === accId);
    if (parentAccount && parentAccount.excludeFromBudget) {
      return false;
    }
    return true;
  });

  // Filter logs dynamically by selected month and year
  const filteredLogsForMonth = eligibleLogs.filter(l => {
    if (!l.date) return false;
    const parts = l.date.split("-");
    if (parts.length >= 2) {
      const y = parseInt(parts[0], 10);
      const m = parseInt(parts[1], 10) - 1; // 0-based month
      return y === selectedYear && m === selectedMonth;
    }
    const logDate = new Date(l.date);
    return !isNaN(logDate.getTime()) && logDate.getMonth() === selectedMonth && logDate.getFullYear() === selectedYear;
  });

  // Apply wallet selection filter
  const walletLogsForMonth = selectedWalletFilter === "combine"
    ? filteredLogsForMonth
    : filteredLogsForMonth.filter(l => (l.account_id || "primary-wallet") === selectedWalletFilter);

  // 2. Filter commitments
  const eligibleCommitments = commitments.filter(c => {
    if (!c.isEnabled) return false;
    if (c.account_id) {
      const acc = (accounts || []).find(a => a.id === c.account_id);
      if (acc && acc.excludeFromBudget) return false;
      if (selectedWalletFilter !== "combine" && c.account_id !== selectedWalletFilter) {
        return false;
      }
    } else if (selectedWalletFilter !== "combine" && selectedWalletFilter !== "primary-wallet") {
      return false;
    }
    return true;
  });

  const totalCommitments = eligibleCommitments
    .reduce((acc, c) => acc + getNormalizedMonthlyRate(c.amount, c.frequency), 0);

  // Monthly income logic
  let walletMonthlyIncome = incomeSetup.totalMonthlyIncome;
  if (walletMonthlyIncome <= 0) {
    const walletIncomeLogs = walletLogsForMonth.filter(l => l.type === "income");
    if (walletIncomeLogs.length > 0) {
      walletMonthlyIncome = walletIncomeLogs.reduce((sum, l) => sum + l.amount, 0);
    }
  }

  const monthlyIncome = walletMonthlyIncome;
  const disposableIncome = Math.max(0, monthlyIncome - totalCommitments);

  // Flexible expense logged in selected month for selected wallet
  const currentMonthExpenses = walletLogsForMonth
    .filter(l => l.type === 'expense')
    .reduce((acc, l) => acc + l.amount, 0);

  const getCategorySpend = (category: string) => {
    return walletLogsForMonth
      .filter(l => l.type === 'expense' && l.category.toLowerCase().trim() === category.toLowerCase().trim())
      .reduce((sum, current) => sum + current.amount, 0);
  };

  const handleIncomeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseFloat(incomeInput) || 0;
    const totalMonthly = getNormalizedMonthlyRate(parsedAmount, periodInput === 'weekly' ? 'weekly' : 'monthly');
    onUpdateIncome({
      incomeAmount: parsedAmount,
      period: periodInput,
      totalMonthlyIncome: totalMonthly
    });
    setIsEditingIncome(false);
  };

  const handleAddCat = (e: React.FormEvent) => {
    e.preventDefault();
    if (newCatInput.trim()) {
      onAddCustomCategory(newCatInput.trim());
      setNewCatInput("");
    }
  };

  // Recharts details
  // Budget for active envelope / history goals
  const envelopeBudget = (savingGoals || [])
    .filter(g => {
      if (g.isDeleted || g.isArchived || g.saving_treatment !== 'history') return false;
      if (g.account_id) {
        const acc = (accounts || []).find(a => a.id === g.account_id);
        if (acc && acc.excludeFromBudget) return false;
        if (selectedWalletFilter !== "combine" && g.account_id !== selectedWalletFilter) return false;
      } else if (selectedWalletFilter !== "combine" && selectedWalletFilter !== "primary-wallet") {
        return false;
      }
      return true;
    })
    .reduce((sum, g) => sum + g.targetAmount, 0);

  const envelopeSpent = walletLogsForMonth
    .filter(l => {
      const cat = l.category?.toLowerCase() || "";
      const desc = l.description?.toLowerCase() || "";
      return (
        l.type === "expense" && (
          cat === "savings goal expense" || 
          cat.includes("envelope") || 
          desc.includes("envelope")
        )
      );
    })
    .reduce((sum, l) => sum + l.amount, 0);

  // Budget for active commitments
  const fixedBillsBudget = totalCommitments;

  const fixedBillsSpent = walletLogsForMonth
    .filter(l => {
      const cat = l.category?.toLowerCase() || "";
      return cat === "commitment" || cat === "fixed bills";
    })
    .reduce((sum, l) => sum + l.amount, 0);

  // Budget and actual savings addition for active savings goals
  const activeSavingGoalsList = (savingGoals || [])
    .filter(g => {
      if (g.isDeleted || g.isArchived || g.saving_treatment !== 'savings') return false;
      if (g.account_id) {
        const acc = (accounts || []).find(a => a.id === g.account_id);
        if (acc && acc.excludeFromBudget) return false;
        if (selectedWalletFilter !== "combine" && g.account_id !== selectedWalletFilter) return false;
      } else if (selectedWalletFilter !== "combine" && selectedWalletFilter !== "primary-wallet") {
        return false;
      }
      return true;
    });

  const savingGoalsBudget = activeSavingGoalsList
    .reduce((sum, g) => sum + g.targetAmount, 0);

  const getGoalMonthlyAddedLocal = (goal: any) => {
    return walletLogsForMonth
      .filter(l => {
        const desc = l.description?.toLowerCase() || "";
        const titleStr = goal.title.toLowerCase();
        const isMatch = l.saving_goal_id === goal.id || desc.includes(titleStr);
        
        return isMatch && (
          l.category === 'Savings Addition (Income)' || 
          l.category === 'Savings Transfer' ||
          l.category === 'Savings Goal Expense'
        );
      })
      .reduce((sum, current) => sum + current.amount, 0);
  };

  const savingGoalsSpent = activeSavingGoalsList
    .reduce((sum, g) => sum + getGoalMonthlyAddedLocal(g), 0);

  // Unify standard recommendations and permanent spheres
  const allSpheres = [
    {
      name: "Fixed Bills",
      budget: fixedBillsBudget,
      spent: fixedBillsSpent,
      description: "Paid liabilities & fixed obligations"
    },
    {
      name: "Savings Goals",
      budget: savingGoalsBudget,
      spent: savingGoalsSpent,
      description: "Active Asset Retention Goals"
    },
    {
      name: "Envelope",
      budget: envelopeBudget,
      spent: envelopeSpent,
      description: "Budget envelopes & saved targets"
    },
    ...recommendations.map(rec => {
      const spent = getCategorySpend(rec.category);
      return {
        name: rec.category,
        budget: rec.amount,
        spent: spent,
        description: rec.description || "Active spending sphere"
      };
    })
  ];

  const chartData = allSpheres.map(s => ({
    name: s.name,
    Budget: useDecimals ? Number(s.budget.toFixed(2)) : Math.round(s.budget),
    Spent: useDecimals ? Number(s.spent.toFixed(2)) : Math.round(s.spent),
  }));

  const pieData = allSpheres.map(s => ({
    name: s.name,
    value: useDecimals ? Number(s.budget.toFixed(2)) : Math.round(s.budget)
  })).filter(item => item.value > 0);

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3 rounded-xl text-slate-800 dark:text-slate-200 shadow-xl text-xs space-y-1">
          <p className="font-bold border-b border-slate-100 dark:border-slate-800 pb-1 mb-1 text-[10px] uppercase text-slate-500 dark:text-slate-400">{label}</p>
          {payload.map((item: any) => (
            <div key={item.name} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: item.fill }}></span>
                {item.name}:
              </span>
              <span className="font-mono font-bold text-slate-850 dark:text-slate-100">{currencySymbol} {Number(item.value).toFixed(useDecimals ? 2 : 0)}</span>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  const remainingDisposableBudget = disposableIncome - currentMonthExpenses;
  // Calculate remaining days realistically if current month selected
  const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();
  const currentDay = new Date().getMonth() === selectedMonth && new Date().getFullYear() === selectedYear ? new Date().getDate() : 1;
  const remainingDays = Math.max(daysInMonth - currentDay + 1, 1);
  const safeDailySpending = remainingDisposableBudget > 0 ? (remainingDisposableBudget / remainingDays) : 0;

  return (
    <div className="space-y-6 text-slate-800 dark:text-slate-200">
      
      {/* Date Switcher Banner - Keep Desktop/Tablet unchanged, Mobile collapsible flyout / pocket */}
      {/* 1. Desktop & Tablet Mode Banner (md and above) */}
      <div id="active-ledger-view-card" className="hidden md:flex bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 items-center justify-between gap-4 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 rounded-xl shrink-0">
            <CalendarDays className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-extrabold text-slate-950 dark:text-white uppercase tracking-wider truncate">
              {MONTHS[selectedMonth]} {selectedYear} Activity
            </h2>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
              Filtering category budgets & logged discretionary spends dynamically
            </p>
          </div>
        </div>

        <div className="flex gap-2 items-center flex-wrap">
          {/* Wallet Selector Dropdown */}
          <div className="flex items-center gap-1.5 bg-white dark:bg-[#0A0B0E] border border-slate-300 dark:border-slate-700 px-3 py-2 rounded-xl shadow-xs">
            <Wallet className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
            <select
              value={selectedWalletFilter}
              onChange={(e) => setSelectedWalletFilter(e.target.value)}
              className="bg-transparent text-slate-900 dark:text-white text-xs font-bold focus:outline-none cursor-pointer pr-1 max-w-[150px] sm:max-w-none truncate"
            >
              <option value="combine" className="bg-white dark:bg-[#0A0B0E] text-slate-900 dark:text-white">
                Combine All Wallets
              </option>
              {(accounts || []).filter(a => !a.isDeleted && !a.excludeFromBudget).map(a => (
                <option key={a.id} value={a.id} className="bg-white dark:bg-[#0A0B0E] text-slate-900 dark:text-white">
                  {a.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={(e) => handleSetDefaultWallet(selectedWalletFilter, e)}
              title={defaultWalletFilter === selectedWalletFilter ? "Current Default Wallet" : "Set as Default Wallet"}
              className={`p-1 rounded-md transition cursor-pointer shrink-0 ${
                defaultWalletFilter === selectedWalletFilter
                  ? 'text-amber-400 fill-amber-400 bg-amber-400/10'
                  : 'text-slate-400 hover:text-amber-400'
              }`}
            >
              <Star className="w-3.5 h-3.5" />
            </button>
          </div>

          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(parseInt(e.target.value, 10))}
            className="bg-white dark:bg-[#0A0B0E] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white px-3 py-2 rounded-xl text-xs font-bold focus:outline-none focus:border-emerald-500 cursor-pointer"
          >
            {MONTHS.map((m, idx) => (
              <option key={m} value={idx} className="bg-white dark:bg-[#0A0B0E] text-slate-900 dark:text-white">{m}</option>
            ))}
          </select>

          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(parseInt(e.target.value, 10))}
            className="bg-white dark:bg-[#0A0B0E] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white px-3 py-2 rounded-xl text-xs font-bold focus:outline-none focus:border-emerald-500 cursor-pointer"
          >
            {YEARS.map((y) => (
              <option key={y} value={y} className="bg-white dark:bg-[#0A0B0E] text-slate-900 dark:text-white">{y}</option>
            ))}
          </select>
        </div>
      </div>

      {/* 2. Mobile Mode Collapsible Flyout (below md) */}
      <div id="active-ledger-view-card" className="md:hidden flex flex-col bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <button
          type="button"
          onClick={() => setIsMobilePickerOpen(prev => !prev)}
          className="w-full p-3.5 flex items-center justify-between gap-3 bg-white dark:bg-[#11141B] cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-900/40 text-left"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <CalendarDays className="h-4.5 w-4.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <div className="min-w-0">
              <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold uppercase tracking-widest block font-mono">Active Ledger View</span>
              <span className="text-xs font-black text-black dark:text-white uppercase font-mono block tracking-normal mt-0.5">
                {MONTHS[selectedMonth]} {selectedYear}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-850 px-2.5 py-1.5 rounded-xl">
            <span className="text-[9px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider font-mono">Adjust</span>
            <ChevronDown className={`h-3 w-3 text-slate-500 dark:text-slate-400 transition-transform duration-250 ${isMobilePickerOpen ? 'rotate-180' : ''}`} />
          </div>
        </button>

        {isMobilePickerOpen && (
          <div className="p-3.5 border-t border-slate-200 dark:border-slate-800/60 bg-slate-50 dark:bg-[#0E1117] flex flex-col gap-2.5">
            <div>
              <label className="text-[9px] text-slate-500 block uppercase font-mono font-bold mb-1.5">Filter Wallet</label>
              <div className="flex items-center gap-1.5 bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 px-3 py-2 rounded-xl">
                <Wallet className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                <select
                  value={selectedWalletFilter}
                  onChange={(e) => setSelectedWalletFilter(e.target.value)}
                  className="w-full bg-transparent text-slate-900 dark:text-white text-xs font-bold focus:outline-none cursor-pointer"
                >
                  <option value="combine" className="bg-white dark:bg-[#0A0B0E] text-slate-900 dark:text-white">
                    Combine All Wallets
                  </option>
                  {(accounts || []).filter(a => !a.isDeleted && !a.excludeFromBudget).map(a => (
                    <option key={a.id} value={a.id} className="bg-white dark:bg-[#0A0B0E] text-slate-900 dark:text-white">
                      {a.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={(e) => handleSetDefaultWallet(selectedWalletFilter, e)}
                  title={defaultWalletFilter === selectedWalletFilter ? "Current Default Wallet" : "Set as Default Wallet"}
                  className={`p-1 rounded-md transition cursor-pointer shrink-0 ${
                    defaultWalletFilter === selectedWalletFilter
                      ? 'text-amber-400 fill-amber-400 bg-amber-400/10'
                      : 'text-slate-400 hover:text-amber-400'
                  }`}
                >
                  <Star className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="flex gap-2.5">
              <div className="flex-1">
                <label className="text-[9px] text-slate-500 block uppercase font-mono font-bold mb-1.5">Select Month</label>
                <select
                  value={selectedMonth}
                  onChange={(e) => {
                    setSelectedMonth(parseInt(e.target.value, 10));
                    setIsMobilePickerOpen(false);
                  }}
                  className="w-full bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white px-3 py-2 rounded-xl text-xs font-bold focus:outline-none focus:border-emerald-500 cursor-pointer"
                >
                  {MONTHS.map((m, idx) => (
                    <option key={m} value={idx} className="bg-white dark:bg-[#0A0B0E] text-slate-900 dark:text-white">{m}</option>
                  ))}
                </select>
              </div>

              <div className="flex-1">
                <label className="text-[9px] text-slate-500 block uppercase font-mono font-bold mb-1.5">Select Year</label>
                <select
                  value={selectedYear}
                  onChange={(e) => {
                    setSelectedYear(parseInt(e.target.value, 10));
                    setIsMobilePickerOpen(false);
                  }}
                  className="w-full bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white px-3 py-2 rounded-xl text-xs font-bold focus:outline-none focus:border-emerald-500 cursor-pointer"
                >
                  {YEARS.map((y) => (
                    <option key={y} value={y} className="bg-white dark:bg-[#0A0B0E] text-slate-900 dark:text-white">{y}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 4 Cards Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        
        {/* Income Card */}
        <motion.div 
          id="dashboard-income-card"
          className={`relative overflow-hidden p-3.5 sm:p-5 flex flex-col justify-between min-h-[125px] ${
            theme === 'cozy-pixel'
              ? 'bg-[#D4BFFF] border-2 border-[#4A4A4A] rounded-none shadow-[3px_3px_0px_0px_#4A4A4A] text-[#4A4A4A]'
              : theme === 'neubrutalism' 
                ? 'bg-[#D2F4EB] border-2 border-black rounded shadow-[4px_4px_0px_0px_#000000] text-black' 
                : 'bg-gradient-to-br from-emerald-600 to-teal-500 dark:from-emerald-700 dark:to-teal-600 border border-emerald-500/30 dark:border-emerald-600/20 rounded-xl sm:rounded-2xl shadow-xl text-white'
          }`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {/* Neon Glow Light Circle */}
          {theme !== 'neubrutalism' && theme !== 'cozy-pixel' && theme !== 'terracotta' && (
            <>
              <div className="absolute -right-6 -bottom-6 w-24 h-24 rounded-full bg-emerald-400/30 dark:bg-emerald-500/20 blur-xl pointer-events-none z-0" />
              <div className="absolute -left-6 -top-6 w-18 h-18 rounded-full bg-teal-400/15 dark:bg-teal-500/10 blur-lg pointer-events-none z-0" />
            </>
          )}

          <div className="relative z-10 flex justify-between items-start gap-1">
            <div className="min-w-0">
              <p className={`text-[10px] sm:text-xs font-semibold uppercase tracking-widest truncate ${
                theme === 'cozy-pixel' ? 'text-[#4A4A4A] font-black' :
                theme === 'neubrutalism' ? 'text-black/85 font-black font-sans' : 'text-emerald-100 dark:text-emerald-50'
              }`}>Monthly Income</p>
              {isEditingIncome ? (
                <form onSubmit={handleIncomeSubmit} className="mt-2 space-y-2">
                  <div className="flex flex-col sm:flex-row gap-1.5">
                    <input 
                      type="number" 
                      value={incomeInput}
                      onChange={e => setIncomeInput(e.target.value)}
                      className="w-full sm:w-20 text-xs bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 text-slate-850 dark:text-white rounded px-2 py-1 outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                    <select 
                      value={periodInput}
                      onChange={e => setPeriodInput(e.target.value as 'weekly' | 'monthly')}
                      className="text-[10px] bg-white dark:bg-[#0A0B0E] text-slate-750 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded p-1 outline-none cursor-pointer"
                    >
                      <option value="monthly">Monthly</option>
                      <option value="weekly">Weekly</option>
                    </select>
                  </div>
                  <div className="flex gap-1.5">
                    <button type="submit" className="text-[10px] bg-emerald-500 hover:bg-emerald-600 text-black font-semibold rounded px-2 py-0.5 cursor-pointer">Save</button>
                    <button type="button" onClick={() => setIsEditingIncome(false)} className="text-[10px] bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-650 dark:text-slate-300 rounded px-2 py-0.5 cursor-pointer">Cancel</button>
                  </div>
                </form>
              ) : (
                <div className="flex items-baseline gap-0.5 sm:gap-1 mt-1 flex-wrap relative z-10">
                  <span className={`text-base sm:text-2xl font-bold tracking-tight truncate ${
                    theme === 'cozy-pixel' ? 'text-[#4A4A4A] font-black' :
                    theme === 'neubrutalism' ? 'text-black font-black font-sans' : 'text-white'
                  }`}>{currencySymbol} {monthlyIncome.toFixed(useDecimals ? 2 : 0)}</span>
                  <span className={`text-[9px] sm:text-xs font-medium ${theme === 'neubrutalism' || theme === 'cozy-pixel' ? 'text-[#4A4A4A] font-bold' : 'text-emerald-100/90'}`}>/mo</span>
                </div>
              )}
            </div>
            <div className={`p-1.5 sm:p-2.5 flex items-center justify-center shrink-0 ${
              theme === 'cozy-pixel'
                ? 'bg-white text-[#4A4A4A] border-2 border-[#4A4A4A] rounded-none shadow-none z-10'
                : theme === 'neubrutalism' 
                  ? 'bg-black text-[#D2F4EB] border-2 border-black shadow-none' 
                  : 'bg-white/15 text-white border border-white/20 rounded-lg sm:rounded-xl shadow-inner'
            }`}>
              <Wallet className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </div>
          </div>
          {!isEditingIncome && (
            <button 
              onClick={() => {
                setIncomeInput(incomeSetup.incomeAmount.toString());
                setPeriodInput(incomeSetup.period);
                setIsEditingIncome(true);
              }}
              className={`relative z-10 text-[10px] sm:text-[11px] hover:underline text-left mt-3 flex items-center gap-1 cursor-pointer font-bold ${
                theme === 'cozy-pixel' ? 'text-[#4A4A4A] border-2 border-[#4A4A4A] bg-[#FFF9C4] px-2.5 py-1 rounded-none font-black uppercase tracking-wide shadow-[2px_2px_0px_#4A4A4A]' :
                theme === 'neubrutalism' ? 'text-black border-2 border-black bg-white px-2 py-0.5 rounded font-black uppercase tracking-wide shadow-[2px_2px_0px_#000]' : 'text-white hover:text-emerald-100 bg-white/10 hover:bg-white/20 border border-white/10 rounded px-2 py-0.5 transition'
              }`}
            >
              <Edit2 className="w-2.5 h-2.5 sm:w-3 sm:h-3" /> Adjust
            </button>
          )}
        </motion.div>

        {/* Fixed Commitments */}
        <motion.div 
          id="dashboard-commitments-card"
          className={`relative overflow-hidden p-3.5 sm:p-5 flex flex-col justify-between min-h-[125px] ${
            theme === 'cozy-pixel'
              ? 'bg-[#FFD1DC] border-2 border-[#4A4A4A] rounded-none shadow-[3px_3px_0px_0px_#4A4A4A] text-[#4A4A4A]'
              : theme === 'neubrutalism' 
                ? 'bg-[#FFCDD2] border-2 border-black rounded shadow-[4px_4px_0px_0px_#000000] text-black' 
                : 'bg-gradient-to-br from-rose-600 to-pink-500 dark:from-rose-700 dark:to-pink-600 border border-rose-500/30 dark:border-rose-600/20 rounded-xl sm:rounded-2xl shadow-xl text-white'
          }`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
        >
          {/* Neon Glow Light Circle */}
          {theme !== 'neubrutalism' && theme !== 'cozy-pixel' && theme !== 'terracotta' && (
            <>
              <div className="absolute -right-6 -bottom-6 w-24 h-24 rounded-full bg-rose-450/30 dark:bg-rose-550/20 blur-xl pointer-events-none z-0" />
              <div className="absolute -left-6 -top-6 w-18 h-18 rounded-full bg-orange-400/15 dark:bg-orange-500/10 blur-lg pointer-events-none z-0" />
            </>
          )}

          <div className="relative z-10 flex justify-between items-start gap-1">
            <div className="min-w-0">
              <p className={`text-[10px] sm:text-xs font-semibold uppercase tracking-widest truncate ${
                theme === 'cozy-pixel' ? 'text-[#4A4A4A] font-black' :
                theme === 'neubrutalism' ? 'text-black/85 font-black font-sans' : 'text-rose-100 dark:text-rose-50'
              }`}>Commitments</p>
              <div className="flex items-baseline gap-0.5 sm:gap-1 mt-1 flex-wrap">
                <span className={`text-base sm:text-2xl font-bold tracking-tight truncate ${
                  theme === 'cozy-pixel' ? 'text-[#4A4A4A] font-black' :
                  theme === 'neubrutalism' ? 'text-black font-black font-sans' : 'text-white'
                }`}>{currencySymbol} {totalCommitments.toFixed(useDecimals ? 2 : 0)}</span>
                <span className={`text-[9px] sm:text-xs font-medium ${theme === 'neubrutalism' || theme === 'cozy-pixel' ? 'text-[#4A4A4A] font-bold' : 'text-rose-100/90'}`}>/mo</span>
              </div>
            </div>
            <div className={`p-1.5 sm:p-2.5 flex items-center justify-center shrink-0 ${
              theme === 'cozy-pixel'
                ? 'bg-white text-[#4A4A4A] border-2 border-[#4A4A4A] rounded-none shadow-none z-10'
                : theme === 'neubrutalism' 
                  ? 'bg-black text-[#FFCDD2] border-2 border-black shadow-none' 
                  : 'bg-white/15 text-white border border-white/20 rounded-lg sm:rounded-xl shadow-inner'
            }`}>
              <CalendarDays className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </div>
          </div>
          <div className={`relative z-10 text-[9px] sm:text-[11px] mt-3 flex items-center gap-1 truncate ${theme === 'neubrutalism' || theme === 'cozy-pixel' ? 'text-[#4A4A4A] font-bold' : 'text-rose-100 dark:text-rose-200 font-medium'}`}>
            <span className={`inline-block w-1.5 h-1.5 rounded-full shrink-0 ${theme === 'neubrutalism' || theme === 'cozy-pixel' ? 'bg-[#4A4A4A]' : 'bg-white'}`}></span>
            <span className="truncate">{commitments.filter(c => c.isEnabled).length} active</span>
          </div>
        </motion.div>

        {/* Disposable AI Limit */}
        <motion.div 
          id="dashboard-disposable-card"
          className={`relative overflow-hidden p-3.5 sm:p-5 flex flex-col justify-between min-h-[125px] ${
            theme === 'cozy-pixel'
              ? 'bg-[#BFFFC7] border-2 border-[#4A4A4A] rounded-none shadow-[3px_3px_0px_0px_#4A4A4A] text-[#4A4A4A]'
              : theme === 'neubrutalism' 
                ? 'bg-[#EDE7F6] border-2 border-black rounded shadow-[4px_4px_0px_0px_#000000] text-black' 
                : (disposableIncome < 0 
                    ? 'bg-gradient-to-br from-red-800 to-red-400 dark:from-red-950 dark:to-red-500 border border-red-500/30 dark:border-rose-600/20 rounded-xl sm:rounded-2xl shadow-xl text-white' 
                    : 'bg-gradient-to-br from-purple-900 to-purple-400 dark:from-purple-950 dark:to-purple-500 border border-purple-500/30 dark:border-purple-600/20 rounded-xl sm:rounded-2xl shadow-xl text-white')
          }`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          {/* Neon Glow Light Circle */}
          {theme !== 'neubrutalism' && theme !== 'cozy-pixel' && theme !== 'terracotta' && (
            <>
              <div className={`absolute -right-6 -bottom-6 w-24 h-24 rounded-full blur-xl pointer-events-none z-0 ${
                disposableIncome < 0 
                  ? 'bg-rose-500/30 dark:bg-rose-500/20' 
                  : 'bg-purple-500/30 dark:bg-purple-500/20'
              }`} />
              <div className="absolute -left-6 -top-6 w-18 h-18 rounded-full bg-violet-400/15 dark:bg-violet-500/10 blur-lg pointer-events-none z-0" />
            </>
          )}

          <div className="relative z-10 flex justify-between items-start gap-1">
            <div className="min-w-0">
              <p className={`text-[10px] sm:text-xs font-semibold uppercase tracking-widest truncate ${
                theme === 'cozy-pixel' ? 'text-[#4A4A4A] font-black' :
                theme === 'neubrutalism' ? 'text-black/85 font-black font-sans' : (disposableIncome < 0 ? 'text-red-100 dark:text-red-50' : 'text-purple-100 dark:text-purple-50')
              }`}>Disposable Cap</p>
              <div className="flex items-baseline gap-0.5 sm:gap-1 mt-1 flex-wrap">
                <span className={`text-base sm:text-2xl font-bold tracking-tight truncate ${
                  theme === 'cozy-pixel' ? 'text-[#4A4A4A] font-black' :
                  theme === 'neubrutalism' ? 'text-black font-black font-sans' : 'text-white'
                }`}>
                  {currencySymbol} {disposableIncome.toFixed(useDecimals ? 2 : 0)}
                </span>
                <span className={`text-[9px] sm:text-xs font-medium ${theme === 'neubrutalism' || theme === 'cozy-pixel' ? 'text-[#4A4A4A] font-bold' : (disposableIncome < 0 ? 'text-red-100/90' : 'text-purple-100/90')}`}>/mo</span>
              </div>
            </div>
            <div className={`p-1.5 sm:p-2.5 flex items-center justify-center shrink-0 relative z-10 ${
              theme === 'cozy-pixel'
                ? 'bg-white text-[#4A4A4A] border-2 border-[#4A4A4A] rounded-none shadow-none z-10'
                : theme === 'neubrutalism' 
                  ? 'bg-black text-[#EDE7F6] border-2 border-black shadow-none' 
                  : 'bg-white/15 text-white border border-white/20 rounded-lg sm:rounded-xl shadow-inner'
            }`}>
              <TrendingUp className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </div>
          </div>
          <div className={`relative z-10 text-[9px] sm:text-[11px] mt-3 truncate ${theme === 'neubrutalism' || theme === 'cozy-pixel' ? 'text-[#4A4A4A] font-bold' : (disposableIncome < 0 ? 'text-red-100 font-bold' : 'text-purple-100 dark:text-purple-200 font-medium')}`}>
            {disposableIncome < 0 ? (
              <span className="text-white flex items-center gap-0.5 sm:gap-1 font-black truncate animate-pulse bg-red-700/40 px-1.5 py-0.5 rounded border border-white/20">
                <AlertTriangle className="h-3 w-3 shrink-0 text-white" /> Overload!
              </span>
            ) : (
              <span className="truncate">{((disposableIncome / (monthlyIncome || 1)) * 100).toFixed(0)}% free cash</span>
            )}
          </div>
        </motion.div>

        {/* Flexible Expenses Spent */}
        <motion.div 
          id="dashboard-logged-card"
          className={`relative overflow-hidden p-3.5 sm:p-5 flex flex-col justify-between min-h-[125px] ${
            theme === 'cozy-pixel'
              ? 'bg-[#FFF9C4] border-2 border-[#4A4A4A] rounded-none shadow-[3px_3px_0px_0px_#4A4A4A] text-[#4A4A4A]'
              : theme === 'neubrutalism' 
                ? 'bg-[#FFF9C4] border-2 border-black rounded shadow-[4px_4px_0px_0px_#000000] text-black' 
                : 'bg-gradient-to-br from-amber-500 to-orange-500 dark:from-amber-600 dark:to-orange-600 border border-amber-500/30 dark:border-amber-600/20 rounded-xl sm:rounded-2xl shadow-xl text-white'
          }`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
        >
          {/* Neon Glow Light Circle */}
          {theme !== 'neubrutalism' && theme !== 'cozy-pixel' && theme !== 'terracotta' && (
            <>
              <div className="absolute -right-6 -bottom-6 w-24 h-24 rounded-full bg-amber-400/30 dark:bg-amber-500/20 blur-xl pointer-events-none z-0" />
              <div className="absolute -left-6 -top-6 w-18 h-18 rounded-full bg-yellow-400/15 dark:bg-yellow-500/10 blur-lg pointer-events-none z-0" />
            </>
          )}

          <div className="relative z-10 flex justify-between items-start gap-1">
            <div className="min-w-0">
              <p className={`text-[10px] sm:text-xs font-semibold uppercase tracking-widest truncate ${
                theme === 'cozy-pixel' ? 'text-[#4A4A4A] font-black' :
                theme === 'neubrutalism' ? 'text-black/85 font-black font-sans' : 'text-amber-50 dark:text-amber-50'
              }`}>Logged Spends</p>
              <div className="flex items-baseline gap-0.5 sm:gap-1 mt-1 flex-wrap">
                <span className={`text-base sm:text-2xl font-bold tracking-tight truncate ${
                  theme === 'cozy-pixel' ? 'text-[#4A4A4A] font-black' :
                  theme === 'neubrutalism' ? 'text-black font-black font-sans' : 'text-white'
                }`}>{currencySymbol} {currentMonthExpenses.toFixed(useDecimals ? 2 : 0)}</span>
              </div>
            </div>
            <div className={`p-1.5 sm:p-2.5 flex items-center justify-center shrink-0 relative z-10 ${
              theme === 'cozy-pixel'
                ? 'bg-white text-[#4A4A4A] border-2 border-[#4A4A4A] rounded-none shadow-none z-10'
                : theme === 'neubrutalism' 
                  ? 'bg-black text-[#FFF9C4] border-2 border-black shadow-none' 
                  : 'bg-white/15 text-white border border-white/20 rounded-lg sm:rounded-xl shadow-inner'
            }`}>
              <TrendingDown className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </div>
          </div>
          <div className={`relative z-10 text-[9px] sm:text-[11px] mt-3 flex items-center gap-1 truncate ${theme === 'neubrutalism' || theme === 'cozy-pixel' ? 'text-[#4A4A4A] font-bold' : 'text-amber-50 dark:text-amber-200 font-medium'}`}>
            <Target className={`h-3 w-3 shrink-0 ${theme === 'neubrutalism' || theme === 'cozy-pixel' ? 'text-[#4A4A4A]' : 'text-white'}`} />
            <span className="truncate">Daily: {currencySymbol}{safeDailySpending > 0 ? safeDailySpending.toFixed(useDecimals ? 2 : 0) : "0"}</span>
          </div>
        </motion.div>
      </div>

      {/* Missing Budget Notification Card (placed directly below the 4 main tiles cards) */}
      {(!isBudgetSavedThisMonth && !isNotificationDismissed) && (
        <motion.div 
          className={`p-4 sm:p-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 relative overflow-hidden transition-all duration-300 ${
            theme === 'cozy-pixel'
              ? 'bg-[#FFF9C4] border-2 border-[#4A4A4A] rounded-none shadow-[3px_3px_0px_0px_#4A4A4A] text-[#4A4A4A]'
              : theme === 'neubrutalism' 
                ? 'bg-[#FFF9C4] border-2 border-black rounded shadow-[4px_4px_0px_0px_#000000] text-black' 
                : 'bg-gradient-to-r from-amber-500/10 via-amber-600/5 to-transparent border border-amber-500/30 rounded-xl sm:rounded-2xl shadow-xl'
          }`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95 }}
        >
          <div className="flex gap-3 items-start">
            <div className={`p-2 rounded-xl mt-0.5 shrink-0 ${
              theme === 'neubrutalism' || theme === 'cozy-pixel'
                ? 'bg-black text-amber-300'
                : 'bg-amber-500/20 text-amber-500 border border-amber-500/20'
            }`}>
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h4 className={`font-extrabold text-xs sm:text-sm uppercase tracking-wider ${
                theme === 'neubrutalism' || theme === 'cozy-pixel' ? 'text-black' : 'text-slate-800 dark:text-amber-400 font-sans'
              }`}>
                Unsaved Budget Distribution Notice
              </h4>
              <p className={`text-xs mt-1 leading-relaxed max-w-2xl ${
                theme === 'neubrutalism' || theme === 'cozy-pixel' ? 'text-black/85 font-mono font-bold' : 'text-slate-650 dark:text-slate-350 font-sans'
              }`}>
                You have not yet committed or locked in your budget plan distribution for the current month (<strong className="text-amber-600 dark:text-amber-400">{MONTHS[selectedMonth]} {selectedYear}</strong>). Please review and save your plan distribution.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
            <button
              type="button"
              onClick={() => {
                setIsChartsAccordionOpen(true);
                setTimeout(() => {
                  const element = document.getElementById("dashboard-visual-chart-room");
                  if (element) {
                    element.scrollIntoView({ behavior: "smooth", block: "center" });
                  }
                }, 120);
              }}
              className={`px-3.5 py-1.5 font-bold rounded-lg text-xs transition cursor-pointer flex items-center gap-1.5 shadow-sm ${
                theme === 'cozy-pixel' 
                  ? 'bg-[#E3F2FD] border-2 border-[#4A4A4A] text-[#4A4A4A] font-black uppercase shadow-[2px_2px_0px_0px_#4A4A4A]' 
                  : theme === 'neubrutalism' 
                    ? 'bg-amber-100 text-black border-2 border-black font-black uppercase shadow-[2px_2px_0px_0px_#000]' 
                    : 'bg-[#10B981] hover:bg-[#059669] text-white dark:bg-emerald-750 dark:hover:bg-emerald-650 font-semibold'
              }`}
            >
              📊 Expand & View Charts
            </button>
            <button
              type="button"
              onClick={onSaveBudgetThisMonth}
              className={`px-3.5 py-1.5 font-bold rounded-lg text-xs transition cursor-pointer flex items-center gap-1 shadow-sm ${
                theme === 'cozy-pixel' ? 'bg-[#FFF9C4] border-2 border-[#4A4A4A] text-[#4A4A4A] font-black uppercase shadow-[2px_2px_0px_0px_#4A4A4A]' :
                theme === 'neubrutalism' ? 'bg-black text-white border-2 border-black font-black uppercase shadow-[2px_2px_0px_0px_#000]' :
                'bg-amber-500 hover:bg-amber-400 text-slate-950'
              }`}
            >
              <Check className="w-3.5 h-3.5" /> Save Budget Now
            </button>
            <button
              type="button"
              onClick={() => setIsNotificationDismissed(true)}
              className={`px-3.5 py-1.5 font-extrabold rounded-lg text-xs transition cursor-pointer ${
                theme === 'cozy-pixel' || theme === 'neubrutalism'
                  ? 'border-2 border-black bg-white text-black font-black uppercase'
                  : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-650 dark:text-slate-305'
              }`}
            >
              Dismiss
            </button>
          </div>
        </motion.div>
      )}

      {/* Critical Deficit Alert */}
      {disposableIncome < 0 && (
        <motion.div 
          className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/80 rounded-xl p-4 flex gap-3 text-rose-800 dark:text-rose-200 shadow-lg mb-4"
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <AlertTriangle className="h-5 w-5 flex-shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
          <div>
            <h4 className="font-bold text-sm text-rose-700 dark:text-rose-300">Liability Overload Warning!</h4>
            <p className="text-xs mt-1 leading-relaxed text-rose-600 dark:text-rose-200">
              Your fixed commitments ({currencySymbol} {totalCommitments.toFixed(2)}) exceed your incoming funds. Click the "Generate AI recommendations" button below to parse custom category spending safety limits or consult Jordan in the AI Coach chat.
            </p>
          </div>
        </motion.div>
      )}

      {/* Unbalanced Budget Allocation Alert (Fix 2) */}
      {(() => {
        if (recommendations.length === 0) return null;

        let excludeFixedObligations = false;
        let excludeSavingGoals = false;
        let excludeEnvelopeBudgets = false;
        let excludedCategories: Record<string, boolean> = {};

        try {
          excludeFixedObligations = localStorage.getItem("aura_exclude_fixed_obligations") === "true";
        } catch {}
        try {
          excludeSavingGoals = localStorage.getItem("aura_exclude_saving_goals") === "true";
        } catch {}
        try {
          excludeEnvelopeBudgets = localStorage.getItem("aura_exclude_envelope_budgets") === "true";
        } catch {}
        try {
          const stored = localStorage.getItem("aura_excluded_categories");
          if (stored) excludedCategories = JSON.parse(stored);
        } catch {}

        // Baseline monthly income from plan setup (fallback to monthlyIncome if 0)
        const basePlanIncome = incomeSetup.totalMonthlyIncome > 0 ? incomeSetup.totalMonthlyIncome : monthlyIncome;

        const sumOfRecs = recommendations
          .filter(r => !excludedCategories[r.category])
          .reduce((sum, r) => sum + r.percentage, 0);

        const totalFixedObligations = (commitments || [])
          .filter(c => c.isEnabled)
          .reduce((sum, c) => sum + getNormalizedMonthlyRate(c.amount, c.frequency), 0);

        const fixedObligationsPct = excludeFixedObligations ? 0 : (basePlanIncome > 0 ? (totalFixedObligations / basePlanIncome) * 100 : 0);
        
        const activeSavingGoalsList = (savingGoals || [])
          .filter(g => !g.isDeleted && !g.isArchived && g.saving_treatment === 'savings');
        const savingGoalsBudget = activeSavingGoalsList.reduce((sum, g) => sum + g.targetAmount, 0);
        const savingGoalsPct = excludeSavingGoals ? 0 : (basePlanIncome > 0 ? (savingGoalsBudget / basePlanIncome) * 100 : 0);

        const envelopeBudget = (savingGoals || [])
          .filter(g => !g.isDeleted && !g.isArchived && g.saving_treatment === 'history')
          .reduce((sum, g) => sum + g.targetAmount, 0);
        const envelopePct = excludeEnvelopeBudgets ? 0 : (basePlanIncome > 0 ? (envelopeBudget / basePlanIncome) * 100 : 0);

        const totalPercent = sumOfRecs + fixedObligationsPct + savingGoalsPct + envelopePct;
        const isBudgetBalanced = Math.abs(totalPercent - 100) < 0.25;

        if (isBudgetBalanced) return null;

        const hasExclusions = excludeFixedObligations || excludeSavingGoals || excludeEnvelopeBudgets || Object.values(excludedCategories).some(Boolean);

        return (
          <motion.div 
            className="mb-4 bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 text-amber-500 shadow-lg"
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="flex gap-2.5 items-start">
              <AlertTriangle className="h-5 w-5 shrink-0 text-amber-550 mt-0.5" />
              <div>
                <h4 className="font-extrabold text-sm text-amber-500 flex items-center gap-2">
                  <span>Unbalanced Plan Allocation Weights!</span>
                  {hasExclusions && (
                    <span className="text-[10px] font-mono bg-amber-500/20 text-amber-400 border border-amber-500/30 px-1.5 py-0.5 rounded font-normal">
                      Exclusions Active
                    </span>
                  )}
                </h4>
                <p className="text-xs mt-1 leading-relaxed text-slate-400 dark:text-slate-300 max-w-xl">
                  Your current active distributed plan weight equals <span className="font-mono font-bold text-amber-500 bg-amber-550/10 px-1 py-0.5 rounded">{totalPercent.toFixed(1)}%</span> (Active Categories {sumOfRecs.toFixed(1)}%
                  {!excludeFixedObligations && fixedObligationsPct > 0 ? ` + Fixed Obligations ${fixedObligationsPct.toFixed(1)}%` : ""}
                  {!excludeSavingGoals && savingGoalsPct > 0 ? ` + Savings ${savingGoalsPct.toFixed(1)}%` : ""}
                  {!excludeEnvelopeBudgets && envelopePct > 0 ? ` + Envelopes ${envelopePct.toFixed(1)}%` : ""}
                  ). Slices must sum to exactly <strong className="text-amber-500">100%</strong> to preserve ledger flow calculations.
                </p>
              </div>
            </div>
            <button
              onClick={onAutoBalance || onEditDistribution}
              className="px-4 py-2 bg-amber-500 text-slate-950 font-black text-xs uppercase tracking-dark rounded-xl hover:bg-amber-400 cursor-pointer transition flex items-center gap-1.5 shrink-0 self-end sm:self-center"
            >
              <Scale className="w-3.5 h-3.5" /> Auto-Balance Weights
            </button>
          </motion.div>
        );
      })()}

      {/* Categories section */}
      <div id="horizontal-category-scroll-card" className="bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xl space-y-4">
        {/* 2-line Horizontal Scroll Container */}
        <div className="relative">
          {/* Subtle horizontal mask gradient to indicate scrollability */}
          <div className="absolute right-0 top-0 bottom-0 w-12 bg-gradient-to-l from-white dark:from-[#11141B] to-transparent pointer-events-none z-10" />
          
          <div className="grid grid-rows-2 grid-flow-col auto-cols-max gap-x-2.5 gap-y-2.5 overflow-x-auto pb-2 scrollbar-thin scroll-smooth pr-6">
             {/* The first element is always the '+' button in Row 1 Col 1 */}
            <motion.button
              type="button"
              onClick={() => setShowAddForm(prev => !prev)}
              className={
                theme === 'neubrutalism'
                  ? `row-span-1 h-9 flex items-center justify-center gap-1.5 px-4 rounded-full border-2 border-black font-black text-xs bg-[#F8E14B] text-black shadow-none active:translate-y-0.5 cursor-pointer select-none`
                  : `row-span-1 h-9 flex items-center justify-center gap-1.5 px-4 rounded-xl border font-bold text-xs transition cursor-pointer select-none ${
                      showAddForm 
                        ? 'bg-rose-500/10 text-rose-500 border-rose-500/30' 
                        : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 hover:border-emerald-500/40'
                    }`
              }
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              {showAddForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              <span className="font-sans">New Category</span>
            </motion.button>

            {/* Then map all customCategories */}
            {customCategories.map((cat, idx) => {
              const pastelColor = NEUBRUTALISM_PASTELS[idx % NEUBRUTALISM_PASTELS.length];
              return (
                <motion.div
                  key={cat}
                  layoutId={`cat-pill-${cat}`}
                  className={
                    theme === 'neubrutalism'
                      ? "category-pill row-span-1 h-9 flex items-center gap-2 px-3.5 border-2 border-black rounded-full text-black text-xs font-black select-none shadow-none"
                      : "row-span-1 h-9 flex items-center gap-2 px-3.5 bg-slate-50 dark:bg-[#0D1117] border border-slate-200 dark:border-slate-800/80 rounded-xl text-slate-800 dark:text-slate-200 text-xs font-semibold hover:border-emerald-500/50 dark:hover:border-emerald-400/40 hover:bg-white dark:hover:bg-[#161B22] transition duration-200 select-none group"
                  }
                  style={theme === 'neubrutalism' ? { backgroundColor: pastelColor } : undefined}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: Math.min(idx * 0.01, 0.15) }}
                >
                  {/* Colored visual indicator */}
                  {theme !== 'neubrutalism' && (
                    <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: COLORS[idx % COLORS.length] }} />
                  )}
                  <span className="truncate max-w-[130px] font-sans">{cat}</span>

                  {onRemoveCustomCategory && (
                    <button
                      type="button"
                      onClick={() => onRemoveCustomCategory(cat)}
                      className={
                        theme === 'neubrutalism'
                          ? "p-0.5 text-black hover:text-indigo-650 rounded-full transition cursor-pointer select-none font-bold"
                          : "p-0.5 text-slate-400 hover:text-indigo-500 dark:text-slate-500 dark:hover:text-indigo-400 rounded-full transition cursor-pointer opacity-80 group-hover:opacity-100"
                      }
                      title="Archive category"
                    >
                      <Archive className="w-3.5 h-3.5" />
                    </button>
                  )}
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Dynamic Expandable Add Category Form */}
        <AnimatePresence>
          {showAddForm && (
            <motion.div
              initial={{ opacity: 0, height: 0, y: -10 }}
              animate={{ opacity: 1, height: "auto", y: 0 }}
              exit={{ opacity: 0, height: 0, y: -10 }}
              transition={{ duration: 0.2, ease: "easeInOut" }}
              className="overflow-hidden"
            >
              <form 
                onSubmit={(e) => {
                  e.preventDefault();
                  if (newCatInput.trim()) {
                    onAddCustomCategory(newCatInput.trim());
                    setNewCatInput("");
                    setShowAddForm(false);
                  }
                }}
                className="max-w-md w-full bg-slate-50 dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-inner relative mt-1"
              >
                <label className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider block font-mono mb-1.5">
                  Type new category name
                </label>
                <div className="relative flex items-center">
                  <input
                    type="text"
                    value={newCatInput}
                    onChange={(e) => setNewCatInput(e.target.value)}
                    placeholder="e.g. Shopping, Subscription..."
                    autoFocus
                    className="w-full pl-3.5 pr-20 py-2.5 text-xs bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700/80 text-slate-850 dark:text-white rounded-xl placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500"
                  />
                  <div className="absolute right-1 top-1 flex gap-1">
                    <button
                      type="submit"
                      disabled={!newCatInput.trim()}
                      className="px-4 py-1.5 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-40 text-black font-extrabold text-[10px] uppercase tracking-wider rounded-lg transition cursor-pointer"
                    >
                      Add
                    </button>
                  </div>
                </div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Visual Charts section with Accordion wrapper */}
      <div id="dashboard-visual-chart-room" className="bg-white dark:bg-[#161B22] rounded-xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
        {/* Accordion Header */}
        <button
          type="button"
          onClick={() => setIsChartsAccordionOpen(prev => !prev)}
          className="w-full p-4 sm:p-5 flex items-center justify-between gap-4 cursor-pointer hover:bg-slate-50/50 dark:hover:bg-slate-900/30 transition duration-200 text-left select-none border-none outline-none"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 rounded-xl shrink-0">
              <span className="text-emerald-600 dark:text-emerald-400 text-sm font-bold">📊</span>
            </div>
            <div className="min-w-0">
              <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold uppercase tracking-widest block font-mono">
                Performance Analytics
              </span>
              <h4 className="text-xs sm:text-sm font-bold text-slate-850 dark:text-white uppercase tracking-normal mt-0.5 font-sans">
                Visual Chart Room
              </h4>
            </div>
          </div>
          
          <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 px-3 py-1.5 rounded-xl text-[10px] text-slate-500 dark:text-slate-400 font-bold font-mono">
            <span>{isChartsAccordionOpen ? "HIDE PANEL" : "EXPAND"}</span>
            <ChevronDown className={`h-3 w-3 text-slate-500 transition-transform duration-300 ${isChartsAccordionOpen ? 'rotate-180' : ''}`} />
          </div>
        </button>

        {/* Collapsible Content */}
        <AnimatePresence initial={false}>
          {isChartsAccordionOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25, ease: "easeInOut" }}
              className="overflow-hidden border-t border-slate-200 dark:border-slate-800"
            >
              <div className="p-4 sm:p-6 bg-slate-50/15 dark:bg-[#0D0F14]/15 space-y-6 flex flex-col">
                
                {/* 1. Resource Distribution pie chart (Placed directly ABOVE Category Spend Review) */}
                <div className={`p-4 sm:p-5 rounded-xl sm:rounded-2xl border shadow-sm space-y-4 ${
                  theme === 'cozy-pixel'
                    ? 'bg-white border-2 border-[#4A4A4A] rounded-none shadow-[3px_3px_0px_0px_#4A4A4A] text-black'
                    : theme === 'neubrutalism' 
                      ? 'bg-[#EDE7F6] border-2 border-black rounded shadow-[4px_4px_0px_0px_#000000] text-black' 
                      : 'bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800'
                }`}>
                  <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800/60 pb-3">
                    <h3 className={`text-xs sm:text-sm font-bold uppercase tracking-wider flex items-center gap-1.5 ${
                      theme === 'neubrutalism' || theme === 'cozy-pixel' ? 'text-black' : 'text-slate-800 dark:text-white font-sans'
                    }`}>
                      <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 shrink-0"></span>
                      Plan Distribution
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                    {/* The Chart (Col span 5) */}
                    <div className="md:col-span-5 h-44 sm:h-52 w-full flex items-center justify-center relative">
                      {recommendations.length === 0 ? (
                        <div className="text-slate-505 text-xs text-center py-8 px-4 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-900/10 flex flex-col items-center justify-center gap-2 h-full w-full">
                          <span className="text-[10px] text-slate-550 dark:text-slate-450 font-bold uppercase tracking-wider font-mono">Plan is unallocated</span>
                          <p className="text-[10px] text-slate-500 max-w-xs leading-relaxed">
                            Allocation slices are inactive. Enable categories or trigger dynamic AI budgets to see the chart.
                          </p>
                        </div>
                      ) : (
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={pieData}
                              cx="50%"
                              cy="50%"
                              innerRadius={45}
                              outerRadius={65}
                              paddingAngle={3}
                              dataKey="value"
                            >
                              {pieData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                              ))}
                            </Pie>
                            <Tooltip content={<CustomTooltip />} />
                          </PieChart>
                        </ResponsiveContainer>
                      )}
                      {recommendations.length > 0 && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none mt-2">
                          <span className={`text-[9px] uppercase font-mono ${
                            theme === 'neubrutalism' || theme === 'cozy-pixel' ? 'text-black/60 font-bold' : 'text-slate-500'
                          }`}>Total</span>
                          <span className={`text-xs sm:text-sm font-bold ${
                            theme === 'neubrutalism' || theme === 'cozy-pixel' ? 'text-black font-black' : 'text-slate-850 dark:text-white'
                          }`}>{currencySymbol} {monthlyIncome.toFixed(useDecimals ? 2 : 0)}</span>
                        </div>
                      )}
                    </div>

                    {/* Chart Legends (Col span 7) */}
                    <div className="md:col-span-7">
                      <div className="max-h-[150px] overflow-y-auto space-y-1.5 text-[11px] pr-1 scrollbar-thin">
                        {recommendations.length === 0 ? (
                          <p className="text-[10px] text-slate-550 italic text-center">Add spheres to view weight slices</p>
                        ) : (
                          pieData.map((item, index) => (
                            <div key={item.name} className={`flex justify-between items-center gap-2 ${
                              theme === 'neubrutalism' || theme === 'cozy-pixel' ? 'text-black' : 'text-slate-600 dark:text-slate-400'
                            }`}>
                              <div className="flex items-center gap-1.5 truncate">
                                <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: COLORS[index % COLORS.length] }}></span>
                                <span className="truncate text-[10px] sm:text-[11px] font-medium">{item.name}</span>
                              </div>
                              <span className={`font-semibold font-mono text-[10px] sm:text-[11px] whitespace-nowrap ${
                                theme === 'neubrutalism' || theme === 'cozy-pixel' ? 'text-black font-bold' : 'text-slate-700 dark:text-slate-350'
                              }`}>{currencySymbol} {item.value.toFixed(useDecimals ? 2 : 0)} ({( (item.value / (monthlyIncome || 1)) * 100).toFixed(0)}%)</span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Actions buttons directly below the Plan Distribution chart */}
                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800/65 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={onSaveBudgetThisMonth}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                        isBudgetSavedThisMonth 
                          ? (theme === 'neubrutalism' || theme === 'cozy-pixel'
                              ? "bg-slate-200 border-2 border-black text-black font-black cursor-default"
                              : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 cursor-default") 
                          : (theme === 'cozy-pixel' 
                              ? "bg-[#D4BFFF] border-2 border-[#4A4A4A] text-[#4A4A4A] font-black uppercase shadow-[2px_2px_0px_#4A4A4A]"
                              : theme === 'neubrutalism'
                                ? "bg-black text-white font-black border-2 border-black uppercase shadow-[2px_2px_0px_0px_#000]"
                                : "bg-blue-600 hover:bg-blue-500 text-white shadow-sm")
                      }`}
                      disabled={isBudgetSavedThisMonth}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{isBudgetSavedThisMonth ? "Saved for this month" : "Save budget"}</span>
                    </button>
                    
                    <button
                      type="button"
                      onClick={onEditDistribution}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                        theme === 'cozy-pixel' 
                          ? "bg-white border-2 border-[#4A4A4A] text-black font-black uppercase shadow-[2px_2px_0px_#4A4A4A]"
                          : theme === 'neubrutalism'
                            ? "bg-white text-black font-black border-2 border-black uppercase shadow-[2px_2px_0px_#000]"
                            : "bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700/60"
                      }`}
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span>Edit Distribution</span>
                    </button>
                  </div>
                </div>

                {/* 2. Rec Comparison Recharts Box (Category Spend Review) */}
                <div className={`p-4 sm:p-5 rounded-xl sm:rounded-2xl border shadow-sm space-y-4 ${
                  theme === 'cozy-pixel'
                    ? 'bg-white border-2 border-[#4A4A4A] rounded-none shadow-[3px_3px_0px_0px_#4A4A4A] text-black'
                    : theme === 'neubrutalism' 
                      ? 'bg-[#EDE7F6] border-2 border-black rounded shadow-[4px_4px_0px_0px_#000000] text-black' 
                      : 'bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800'
                }`}>
                  <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800/60 pb-3">
                    <h3 className={`text-xs sm:text-sm font-bold uppercase tracking-wider flex items-center gap-1.5 ${
                      theme === 'neubrutalism' || theme === 'cozy-pixel' ? 'text-black' : 'text-slate-800 dark:text-white font-sans'
                    }`}>
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0"></span>
                      Category Spend Review
                    </h3>
                  </div>
                  <div className="h-60 sm:h-80 w-full text-xs">
                    {recommendations.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center text-slate-505 gap-3 text-center py-8 px-4 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-900/10">
                        <Target className="h-8 w-8 text-slate-400" />
                        <h4 className="text-xs font-bold text-slate-700 dark:text-slate-350 uppercase tracking-wider font-sans">No Budget Data to Map</h4>
                        <p className="max-w-md text-xs leading-relaxed text-slate-500 dark:text-slate-400 font-sans">
                          Please type a category name in the custom slot or click the <strong>Generate AI Recommendations</strong> engine in the strategic allocation card to build balanced limits.
                        </p>
                      </div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                          <XAxis dataKey="name" stroke="#64748B" fontSize={10} tickLine={false} />
                          <YAxis stroke="#64748B" fontSize={10} tickLine={false} />
                          <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(51, 65, 85, 0.05)' }} />
                          <Legend iconSize={8} verticalAlign="top" height={36} wrapperStyle={{ fontSize: '10px' }} />
                          <Bar dataKey="Budget" fill="#10B981" radius={[4, 4, 0, 0]} maxBarSize={20} />
                          <Bar dataKey="Spent" fill="#EF4444" radius={[4, 4, 0, 0]} maxBarSize={20} />
                        </BarChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </div>

              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Category Progress Bars */}
      <div id="dashboard-budget-vs-actual-flow" className="bg-white dark:bg-[#161B22] rounded-xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
        {/* Accordion Header */}
        <button
          type="button"
          onClick={() => setIsProgressAccordionOpen(prev => !prev)}
          className="w-full p-4 sm:p-5 flex items-center justify-between gap-4 cursor-pointer hover:bg-slate-50/50 dark:hover:bg-slate-900/30 transition duration-200 text-left select-none border-none outline-none"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 rounded-xl shrink-0">
              <ListFilter className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold uppercase tracking-widest block font-mono">
                Performance Tracker
              </span>
              <h4 className="text-xs sm:text-sm font-bold text-slate-850 dark:text-white uppercase tracking-normal mt-0.5 font-sans">
                BUDGET VS ACTUAL FLOW
              </h4>
            </div>
          </div>
          
          <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 px-3 py-1.5 rounded-xl text-[10px] text-slate-500 dark:text-slate-400 font-bold font-mono">
            <span>{isProgressAccordionOpen ? "HIDE PANEL" : "EXPAND"}</span>
            <ChevronDown className={`h-3 w-3 text-slate-500 transition-transform duration-300 ${isProgressAccordionOpen ? 'rotate-180' : ''}`} />
          </div>
        </button>

        {/* Accordion Content */}
        <AnimatePresence initial={false}>
          {isProgressAccordionOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25, ease: "easeInOut" }}
              className="overflow-hidden"
            >
              <div className="p-4 sm:p-6 border-t border-slate-200 dark:border-slate-800 bg-slate-50/20 dark:bg-[#0D0F14]/20 space-y-4">
                {allSpheres.length === 0 ? (
                  <div className="p-8 text-center text-slate-500 flex flex-col items-center justify-center gap-3 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-900/10">
                    <AlertTriangle className="h-8 w-8 text-amber-500/80" />
                    <p className="max-w-md text-xs leading-relaxed text-slate-500 dark:text-slate-405">
                      No active spending spheres mapped yet. Fill out an expense category above or load AI recommendations to monitor real-time spent metrics.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
                    {allSpheres.map((s) => {
                      const actual = s.spent;
                      const percentSpent = Math.min((actual / (s.budget || 1)) * 105, 100);
                      const isOverBudget = actual > s.budget;

                      return (
                        <div key={s.name} className="border border-slate-200 dark:border-slate-800 p-4 rounded-xl bg-slate-55 dark:bg-slate-900/40 space-y-2">
                          <div className="flex justify-between items-start">
                            <div>
                              <span className="font-bold text-xs text-slate-800 dark:text-slate-200">{s.name}</span>
                              <p className="text-[10px] text-slate-400 mt-0.5">{s.description || "Active spending sphere"}</p>
                            </div>
                            <div className="text-right">
                              <span className={`text-xs font-bold ${isOverBudget && s.budget > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-805 dark:text-slate-250'}`}>
                                {currencySymbol} {actual.toFixed(useDecimals ? 2 : 0)}
                              </span>
                              <span className="text-xs text-slate-550 dark:text-slate-400"> / {currencySymbol} {s.budget.toFixed(useDecimals ? 2 : 0)}</span>
                            </div>
                          </div>
                          <div className="w-full bg-slate-100 dark:bg-[#0A0B0E] h-2 rounded-full overflow-hidden">
                            <div 
                              className={`h-full rounded-full transition-all duration-300 ${isOverBudget && s.budget > 0 ? 'bg-rose-500' : 'bg-emerald-500'}`}
                              style={{ width: `${percentSpent}%` }}
                            ></div>
                          </div>
                          <div className="flex justify-between items-center text-[10px]">
                            <span className="text-slate-500">{(actual / (s.budget || 1) * 100).toFixed(0)}% Cap Used</span>
                            {isOverBudget && s.budget > 0 && <span className="text-rose-600 dark:text-rose-400 font-bold tracking-wider animate-pulse">ALERT: OVERBUDGET</span>}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
