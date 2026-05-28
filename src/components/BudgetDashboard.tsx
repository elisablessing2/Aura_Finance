import React, { useState } from "react";
import { motion } from "motion/react";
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
  ChevronDown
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
import { FinanceLog, Commitment, BudgetRecommendation, IncomeSetup } from "../types";

interface BudgetDashboardProps {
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
  currencySymbol?: string;
}

const COLORS = ["#10B981", "#8B5CF6", "#F59E0B", "#EF4444", "#3B82F6", "#EC4899", "#14B8A6", "#6366F1"];

export default function BudgetDashboard({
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
  currencySymbol = "RM"
}: BudgetDashboardProps) {
  const [selectedMonth, setSelectedMonth] = useState<number>(() => {
    return new Date().getMonth(); // 0-based month (e.g., 4 is May)
  });
  const [selectedYear, setSelectedYear] = useState<number>(() => {
    return new Date().getFullYear(); // e.g. 2026
  });

  const [incomeInput, setIncomeInput] = useState(incomeSetup.incomeAmount.toString());
  const [periodInput, setPeriodInput] = useState<'weekly' | 'monthly'>(incomeSetup.period);
  const [isEditingIncome, setIsEditingIncome] = useState(false);
  const [newCatInput, setNewCatInput] = useState("");
  const [isMobilePickerOpen, setIsMobilePickerOpen] = useState(false);

  const MONTHS = [
    "January", "February", "March", "April", "May", "June", 
    "July", "August", "September", "October", "November", "December"
  ];
  const YEARS = [2024, 2025, 2026, 2027, 2028, 2029, 2030];

  const monthlyIncome = incomeSetup.totalMonthlyIncome;
  
  // Total commitment fixed costs
  const totalCommitments = commitments
    .filter(c => c.isEnabled)
    .reduce((acc, c) => {
      let amt = c.amount;
      if (c.frequency === 'weekly') amt *= 4.33;
      if (c.frequency === 'yearly') amt /= 12;
      return acc + amt;
    }, 0);

  const disposableIncome = monthlyIncome - totalCommitments;

  // Filter logs dynamically by selected month and year
  const filteredLogsForMonth = logs.filter(l => {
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

  // Flexible expense logged in selected month
  const currentMonthExpenses = filteredLogsForMonth
    .filter(l => l.type === 'expense')
    .reduce((acc, l) => acc + l.amount, 0);

  const getCategorySpend = (category: string) => {
    return filteredLogsForMonth
      .filter(l => l.type === 'expense' && l.category.toLowerCase().trim() === category.toLowerCase().trim())
      .reduce((sum, current) => sum + current.amount, 0);
  };

  const handleIncomeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseFloat(incomeInput) || 0;
    const totalMonthly = periodInput === 'weekly' ? parsedAmount * 4.33 : parsedAmount;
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
  const chartData = recommendations.map(rec => {
    const act = getCategorySpend(rec.category);
    return {
      name: rec.category,
      Budget: Math.round(rec.amount),
      Spent: Math.round(act),
    };
  });

  const pieData = recommendations.map(rec => ({
    name: rec.category,
    value: Math.round(rec.amount)
  })).filter(item => item.value > 0);

  if (totalCommitments > 0) {
    pieData.push({
      name: "Fixed Commitments",
      value: Math.round(totalCommitments)
    });
  }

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
              <span className="font-mono font-bold text-slate-850 dark:text-slate-100">{currencySymbol} {item.value}</span>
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
      <div className="hidden md:flex bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 items-center justify-between gap-4 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 rounded-xl shrink-0">
            <CalendarDays className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-extrabold text-slate-950 dark:text-white uppercase tracking-wider truncate">
              {MONTHS[selectedMonth]} {selectedYear} sandbox Activity
            </h2>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
              Filtering category budgets & logged discretionary spends dynamically
            </p>
          </div>
        </div>

        <div className="flex gap-2">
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
      <div className="md:hidden flex flex-col bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <button
          type="button"
          onClick={() => setIsMobilePickerOpen(prev => !prev)}
          className="w-full p-3.5 flex items-center justify-between gap-3 bg-white dark:bg-[#11141B] cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-900/40 text-left"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <CalendarDays className="h-4.5 w-4.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <div className="min-w-0">
              <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold uppercase tracking-widest block font-mono">Active Sandbox View</span>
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
          <div className="p-3.5 border-t border-slate-200 dark:border-slate-800/60 bg-slate-50 dark:bg-[#0E1117] flex gap-2.5">
            <div className="flex-1">
              <label className="text-[9px] text-slate-500 block uppercase font-mono font-bold mb-1.5">Sandbox Month</label>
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
              <label className="text-[9px] text-slate-500 block uppercase font-mono font-bold mb-1.5">Sandbox Year</label>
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
        )}
      </div>

      {/* 4 Cards Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        
        {/* Income Card */}
        <motion.div 
          className="relative overflow-hidden bg-white dark:bg-[#161B22] p-3.5 sm:p-5 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between shadow-xl min-h-[125px]"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {/* Neon Glow Light Circle */}
          <div className="absolute -right-6 -bottom-6 w-24 h-24 rounded-full bg-emerald-400/35 dark:bg-emerald-500/25 blur-xl pointer-events-none z-0" />
          <div className="absolute -left-6 -top-6 w-18 h-18 rounded-full bg-teal-400/20 dark:bg-teal-500/10 blur-lg pointer-events-none z-0" />

          <div className="relative z-10 flex justify-between items-start gap-1">
            <div className="min-w-0">
              <p className="text-[10px] sm:text-xs font-semibold text-slate-500 dark:text-slate-450 uppercase tracking-widest truncate">Monthly Income</p>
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
                  <span className="text-base sm:text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400 truncate">{currencySymbol} {monthlyIncome.toFixed(0)}</span>
                  <span className="text-[9px] sm:text-xs text-slate-550 font-medium">/mo</span>
                </div>
              )}
            </div>
            <div className="p-1.5 sm:p-2.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-500/20 rounded-lg sm:rounded-xl flex items-center justify-center shrink-0">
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
              className="relative z-10 text-[10px] sm:text-[11px] text-emerald-600 dark:text-emerald-400 font-bold hover:underline text-left mt-3 flex items-center gap-1 cursor-pointer"
            >
              <Edit2 className="w-2.5 h-2.5 sm:w-3 sm:h-3" /> Adjust
            </button>
          )}
        </motion.div>

        {/* Fixed Commitments */}
        <motion.div 
          className="relative overflow-hidden bg-white dark:bg-[#161B22] p-3.5 sm:p-5 rounded-xl sm:rounded-2xl border border-slate-205 dark:border-slate-800 flex flex-col justify-between shadow-xl min-h-[125px]"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
        >
          {/* Neon Glow Light Circle */}
          <div className="absolute -right-6 -bottom-6 w-24 h-24 rounded-full bg-rose-400/35 dark:bg-rose-500/25 blur-xl pointer-events-none z-0" />
          <div className="absolute -left-6 -top-6 w-18 h-18 rounded-full bg-orange-400/20 dark:bg-orange-500/10 blur-lg pointer-events-none z-0" />

          <div className="relative z-10 flex justify-between items-start gap-1">
            <div className="min-w-0">
              <p className="text-[10px] sm:text-xs font-semibold text-slate-500 dark:text-slate-455 uppercase tracking-widest truncate">Commitments</p>
              <div className="flex items-baseline gap-0.5 sm:gap-1 mt-1 flex-wrap">
                <span className="text-base sm:text-2xl font-bold tracking-tight text-rose-600 dark:text-rose-400 truncate">{currencySymbol} {totalCommitments.toFixed(0)}</span>
                <span className="text-[9px] sm:text-xs text-slate-550 font-medium">/mo</span>
              </div>
            </div>
            <div className="p-1.5 sm:p-2.5 bg-rose-500/10 text-rose-550 dark:text-rose-400 border border-rose-105 dark:border-rose-500/20 rounded-lg sm:rounded-xl flex items-center justify-center shrink-0">
              <CalendarDays className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </div>
          </div>
          <div className="relative z-10 text-[9px] sm:text-[11px] text-slate-650 dark:text-slate-400 mt-3 flex items-center gap-1 truncate font-medium">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-rose-500 dark:bg-rose-400 shrink-0"></span>
            <span className="truncate">{commitments.filter(c => c.isEnabled).length} active</span>
          </div>
        </motion.div>

        {/* Disposable AI Limit */}
        <motion.div 
          className={`relative overflow-hidden p-3.5 sm:p-5 rounded-xl sm:rounded-2xl border flex flex-col justify-between shadow-xl min-h-[125px] ${
            disposableIncome < 0 
              ? 'bg-rose-50 dark:bg-rose-950/20 border-rose-200 dark:border-rose-950 text-rose-600' 
              : 'bg-white dark:bg-[#161B22] border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200'
          }`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          {/* Neon Glow Light Circle */}
          <div className={`absolute -right-6 -bottom-6 w-24 h-24 rounded-full blur-xl pointer-events-none z-0 ${
            disposableIncome < 0 
              ? 'bg-rose-500/40 dark:bg-rose-500/25' 
              : 'bg-indigo-500/35 dark:bg-indigo-500/25'
          }`} />
          <div className="absolute -left-6 -top-6 w-18 h-18 rounded-full bg-violet-400/20 dark:bg-violet-500/10 blur-lg pointer-events-none z-0" />

          <div className="relative z-10 flex justify-between items-start gap-1">
            <div className="min-w-0">
              <p className="text-[10px] sm:text-xs font-semibold text-slate-500 dark:text-slate-455 uppercase tracking-widest truncate">Disposable Cap</p>
              <div className="flex items-baseline gap-0.5 sm:gap-1 mt-1 flex-wrap">
                <span className={`text-base sm:text-2xl font-bold tracking-tight truncate ${disposableIncome < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                  {currencySymbol} {disposableIncome.toFixed(0)}
                </span>
                <span className="text-[9px] sm:text-xs text-slate-550 font-medium">/mo</span>
              </div>
            </div>
            <div className={`p-1.5 sm:p-2.5 rounded-lg sm:rounded-xl flex items-center justify-center shrink-0 relative z-10 ${disposableIncome < 0 ? 'bg-rose-500/10 text-rose-550 dark:text-rose-400 border border-rose-105 dark:border-rose-500/20' : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-500/20'}`}>
              <TrendingUp className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </div>
          </div>
          <div className="relative z-10 text-[9px] sm:text-[11px] text-slate-650 dark:text-slate-400 mt-3 truncate font-medium">
            {disposableIncome < 0 ? (
              <span className="text-rose-600 dark:text-rose-400 flex items-center gap-0.5 sm:gap-1 font-semibold truncate animate-pulse">
                <AlertTriangle className="h-3 w-3 shrink-0 text-rose-600" /> Overload!
              </span>
            ) : (
              <span className="truncate">{((disposableIncome / (monthlyIncome || 1)) * 100).toFixed(0)}% free cash</span>
            )}
          </div>
        </motion.div>

        {/* Flexible Expenses Spent */}
        <motion.div 
          className="relative overflow-hidden bg-white dark:bg-[#161B22] p-3.5 sm:p-5 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between shadow-xl min-h-[125px]"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
        >
          {/* Neon Glow Light Circle */}
          <div className="absolute -right-6 -bottom-6 w-24 h-24 rounded-full bg-amber-400/35 dark:bg-amber-500/25 blur-xl pointer-events-none z-0" />
          <div className="absolute -left-6 -top-6 w-18 h-18 rounded-full bg-yellow-400/20 dark:bg-yellow-500/10 blur-lg pointer-events-none z-0" />

          <div className="relative z-10 flex justify-between items-start gap-1">
            <div className="min-w-0">
              <p className="text-[10px] sm:text-xs font-semibold text-slate-500 dark:text-slate-450 uppercase tracking-widest truncate">Logged Spends</p>
              <div className="flex items-baseline gap-0.5 sm:gap-1 mt-1 flex-wrap">
                <span className="text-base sm:text-2xl font-bold tracking-tight text-amber-500 dark:text-amber-400 truncate">{currencySymbol} {currentMonthExpenses.toFixed(0)}</span>
              </div>
            </div>
            <div className="p-1.5 sm:p-2.5 bg-amber-500/10 text-amber-600 dark:text-amber-500 border border-amber-100 dark:border-amber-500/20 rounded-lg sm:rounded-xl flex items-center justify-center shrink-0 relative z-10">
              <TrendingDown className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </div>
          </div>
          <div className="relative z-10 text-[9px] sm:text-[11px] text-slate-650 dark:text-slate-400 mt-3 flex items-center gap-1 truncate font-medium">
            <Target className="h-3 w-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span className="truncate">Daily: {currencySymbol}{safeDailySpending > 0 ? safeDailySpending.toFixed(0) : "0"}</span>
          </div>
        </motion.div>
      </div>

      {/* Critical Deficit Alert */}
      {disposableIncome < 0 && (
        <motion.div 
          className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/80 rounded-xl p-4 flex gap-3 text-rose-800 dark:text-rose-200 shadow-lg"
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

      {/* AI Recommendation Strategy Panel */}
      <div className="bg-white dark:bg-[#161B22] rounded-xl sm:rounded-2xl p-4 sm:p-6 border border-slate-205 dark:border-slate-800 shadow-xl flex flex-col md:flex-row gap-4 sm:gap-6 items-stretch md:items-center justify-between">
        <div className="space-y-1.5 flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-500/20 font-bold px-2.5 py-1 rounded-lg text-[9px] sm:text-[10px] flex items-center gap-1.5 uppercase font-mono tracking-wider">
              <Sparkles className="h-3 w-3 sm:h-3.5 sm:w-3.5 animate-pulse" /> AI Strategic Allocation
            </span>
          </div>
          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400 max-w-xl font-medium">
            Our neural model analyzes your total commitments and dynamic income to establish sound, safe expense caps. Feel free to define custom spending spheres.
          </p>
          {coachingAdvice && (
            <motion.div 
              className="bg-slate-50 dark:bg-[#0D0F14] border border-slate-200 dark:border-slate-800/80 p-3 sm:p-4 rounded-xl mt-3 text-xs text-slate-700 dark:text-slate-300 shadow-sm leading-relaxed"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              <span className="font-bold text-emerald-600 dark:text-emerald-400 block mb-0.5 sm:mb-1 text-[11px] sm:text-xs">AI Financial Coach Insights:</span>
              <p className="italic text-slate-600 dark:text-slate-300 text-[11px] sm:text-xs">"{coachingAdvice}"</p>
            </motion.div>
          )}
        </div>
        <div className="flex-shrink-0 w-full md:w-auto space-y-2.5 sm:space-y-3">
          {/* Custom Category Setup inside Dashboard */}
          <form onSubmit={handleAddCat} className="flex gap-2 w-full">
            <input 
              type="text"
              value={newCatInput}
              onChange={e => setNewCatInput(e.target.value)}
              placeholder="Add Custom Category..."
              className="px-3 py-2 text-xs bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 text-slate-850 dark:text-white rounded-xl placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-emerald-500 flex-1 min-w-[140px]"
            />
            <button type="submit" className="bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-white text-[11px] font-bold px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer">Add</button>
          </form>

          {customCategories.length > 0 && (
            <div className="flex flex-wrap gap-1.5 max-w-xs md:justify-end">
              {customCategories.map(cat => (
                <span key={cat} className="text-[9px] bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-2 py-0.5 rounded text-slate-500 dark:text-slate-400 font-mono font-bold">{cat}</span>
              ))}
            </div>
          )}

          <button
            onClick={onGenerateAIRecommendations}
            disabled={isGeneratingAI}
            className="w-full bg-emerald-500 hover:bg-emerald-600 text-[#0A0B0E] font-bold text-xs rounded-xl px-5 py-3 transition shadow-lg flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            {isGeneratingAI ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-slate-900 border-t-transparent rounded-full animate-spin"></div>
                Optimizing Budget...
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                Generate AI Recommendations
              </>
            )}
          </button>
        </div>
      </div>

      {/* Visual Charts section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6">
        
        {/* Rec Comparison Recharts Box */}
        <div className="bg-white dark:bg-[#161B22] p-4 sm:p-5 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl lg:col-span-8 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-xs sm:text-sm font-bold text-slate-800 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0"></span>
              Category Spend Review
            </h3>
          </div>
          <div className="h-60 sm:h-80 w-full text-xs">
            {recommendations.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-500 gap-3 text-center py-8 px-4 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-900/10">
                <Target className="h-8 w-8 text-slate-400" />
                <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">No Budget Data to Map</h4>
                <p className="max-w-md text-xs leading-relaxed text-slate-500 dark:text-slate-400">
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

        {/* Resource Distribution pie chart */}
        <div className="bg-white dark:bg-[#161B22] p-4 sm:p-5 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl lg:col-span-4 space-y-4">
          <h3 className="text-xs sm:text-sm font-bold text-slate-800 dark:text-white uppercase tracking-wider">
            Plan Distribution
          </h3>
          <div className="h-44 sm:h-52 w-full flex items-center justify-center relative">
            {recommendations.length === 0 ? (
              <div className="text-slate-500 text-xs text-center py-8 px-4 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-900/10 flex flex-col items-center justify-center gap-2 h-full w-full">
                <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider font-mono">Plan is unallocated</span>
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
                <span className="text-[9px] uppercase font-mono text-slate-505 dark:text-slate-500">Total</span>
                <span className="text-xs sm:text-sm font-bold text-slate-850 dark:text-white">{currencySymbol} {monthlyIncome.toFixed(0)}</span>
              </div>
            )}
          </div>
          {/* Pie chart legends */}
          <div className="max-h-24 overflow-y-auto space-y-1.5 text-[11px] pr-1 scrollbar-thin">
            {recommendations.length === 0 ? (
              <p className="text-[10px] text-slate-500 italic text-center">Add spheres to view weight slices</p>
            ) : (
              pieData.map((item, index) => (
                <div key={item.name} className="flex justify-between items-center text-slate-600 dark:text-slate-400 gap-2">
                  <div className="flex items-center gap-1.5 truncate">
                    <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: COLORS[index % COLORS.length] }}></span>
                    <span className="truncate text-[10px] sm:text-[11px] font-medium">{item.name}</span>
                  </div>
                  <span className="font-semibold text-slate-700 dark:text-slate-300 font-mono text-[10px] sm:text-[11px] whitespace-nowrap">{currencySymbol} {item.value} ({( (item.value / (monthlyIncome || 1)) * 100).toFixed(0)}%)</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Category Progress Bars */}
      <div className="bg-white dark:bg-[#161B22] p-4 sm:p-6 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
        <h3 className="text-xs sm:text-sm font-bold text-slate-800 dark:text-white uppercase tracking-wider">Category Budgets VS Flexible Logged Expense</h3>
        {recommendations.length === 0 ? (
          <div className="p-8 text-center text-slate-500 flex flex-col items-center justify-center gap-3 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-900/10">
            <AlertTriangle className="h-8 w-8 text-amber-500/80" />
            <p className="max-w-md text-xs leading-relaxed text-slate-500 dark:text-slate-405">
              No active spending spheres mapped yet. Fill out an expense category above or load AI recommendations to monitor real-time spent metrics.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
            {recommendations.map((rec) => {
              const actual = getCategorySpend(rec.category);
              const percentSpent = Math.min((actual / (rec.amount || 1)) * 105, 100);
              const isOverBudget = actual > rec.amount;

              return (
                <div key={rec.category} className="border border-slate-200 dark:border-slate-800 p-4 rounded-xl bg-slate-55 dark:bg-slate-900/40 space-y-2">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="font-bold text-xs text-slate-800 dark:text-slate-200">{rec.category}</span>
                      <p className="text-[10px] text-slate-500 mt-0.5">{rec.description || "Active spending sphere"}</p>
                    </div>
                    <div className="text-right">
                      <span className={`text-xs font-bold ${isOverBudget ? 'text-rose-600 dark:text-rose-400' : 'text-slate-805 dark:text-slate-200'}`}>
                        {currencySymbol} {actual.toFixed(2)}
                      </span>
                      <span className="text-xs text-slate-500"> / {currencySymbol} {rec.amount.toFixed(0)}</span>
                    </div>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-[#0A0B0E] h-2 rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full transition-all duration-300 ${isOverBudget ? 'bg-rose-500' : 'bg-emerald-500'}`}
                      style={{ width: `${percentSpent}%` }}
                    ></div>
                  </div>
                  <div className="flex justify-between items-center text-[10px]">
                    <span className="text-slate-500">{(actual / (rec.amount || 1) * 100).toFixed(0)}% Cap Used</span>
                    {isOverBudget && <span className="text-rose-600 dark:text-rose-400 font-bold tracking-wider animate-pulse">ALERT: OVERBUDGET</span>}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
