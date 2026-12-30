import React, { useState, useEffect } from "react";
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Sparkles, 
  Calendar,
  Layers,
  Activity,
  ArrowRight,
  PieChart as PieIcon,
  BarChart2 as BarIcon,
  HelpCircle,
  BrainCircuit,
  Loader2
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Cell,
  Pie
} from "recharts";
import { FinanceLog, BudgetRecommendation } from "../types";

interface SummaryPageProps {
  logs: FinanceLog[];
  customCategories: string[];
  currencySymbol: string;
  theme: 'dark' | 'light' | 'terracotta' | 'neubrutalism' | 'cozy-pixel' | 'midnight-pastel' | 'vivid-ledger';
  monthlyBudgets: Record<string, BudgetRecommendation[]>;
  getRecommendationsForMonth: (year: number, month: number) => BudgetRecommendation[];
  incomeAmount: number;
  totalMonthlyIncome: number;
  selectedMonth: number;
  selectedYear: number;
  setSelectedMonth: (m: number) => void;
  setSelectedYear: (y: number) => void;
  customGeminiApiKey: string;
  useDecimals?: boolean;
}

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

export function SummaryPage({
  logs,
  customCategories,
  currencySymbol,
  theme,
  monthlyBudgets,
  getRecommendationsForMonth,
  totalMonthlyIncome,
  selectedMonth,
  selectedYear,
  setSelectedMonth,
  setSelectedYear,
  customGeminiApiKey,
  useDecimals = true
}: SummaryPageProps) {
  const [summaryMode, setSummaryMode] = useState<"yearly" | "monthly">("monthly");
  const [selectedCategory, setSelectedCategory] = useState<string>(customCategories[0] || "Food");
  const [aiInsights, setAiInsights] = useState<string>("");
  const [isGeneratingInsights, setIsGeneratingInsights] = useState<boolean>(false);

  // Auto fallback to first category if active selected category has been deleted or is not custom
  useEffect(() => {
    if (!customCategories.includes(selectedCategory) && customCategories.length > 0) {
      setSelectedCategory(customCategories[0]);
    }
  }, [customCategories, selectedCategory]);

  // Helper: extract month actuals
  const getActualMetrics = (year: number, monthIdx: number) => {
    const monthStr = `${year}-${String(monthIdx + 1).padStart(2, '0')}`;
    const monthLogs = logs.filter(log => !log.excludeFromBudget && log.date.substring(0, 7) === monthStr);
    
    const income = monthLogs
      .filter(l => l.type === "income")
      .reduce((sum, l) => sum + l.amount, 0);

    const expense = monthLogs
      .filter(l => l.type === "expense")
      .reduce((sum, l) => sum + l.amount, 0);

    return { income, expense };
  };

  // 1. YEARLY METRICS & TRENDS
  const yearlyData = Array.from({ length: 12 }, (_, i) => {
    const { income, expense } = getActualMetrics(selectedYear, i);
    const savings = income - expense;
    const savingsRate = income > 0 ? Math.max(0, Math.min(100, (savings / income) * 100)) : 0;
    
    // Sum targets
    const recommendations = getRecommendationsForMonth(selectedYear, i);
    const budgetedAmount = recommendations.reduce((sum, r) => sum + r.amount, 0);

    return {
      monthName: MONTH_NAMES[i].substring(0, 3),
      monthIndex: i,
      income,
      expense,
      savings,
      savingsRate: Math.round(savingsRate),
      budgeted: budgetedAmount,
      netVariance: budgetedAmount - expense
    };
  });

  // Totals for active selected Year
  const totalYearlyIncome = yearlyData.reduce((sum, d) => sum + d.income, 0);
  const totalYearlyExpense = yearlyData.reduce((sum, d) => sum + d.expense, 0);
  const totalYearlySavings = totalYearlyIncome - totalYearlyExpense;
  const yearlySavingsRate = totalYearlyIncome > 0 ? (totalYearlySavings / totalYearlyIncome) * 100 : 0;
  const totalYearlyBudget = yearlyData.reduce((sum, d) => sum + d.budgeted, 0);

  // 2. SELECTED MONTH METRICS
  const monthId = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}`;
  const monthLogs = logs.filter(l => !l.excludeFromBudget && l.date.substring(0, 7) === monthId);
  const activeMonthActualIncome = monthLogs.filter(l => l.type === "income").reduce((s, l) => s + l.amount, 0);
  const activeMonthActualSpending = monthLogs
    .filter(l => l.type === "expense")
    .reduce((s, l) => s + l.amount, 0);
  
  // Custom Category allocations for Selected Month
  const activeMonthBudget = getRecommendationsForMonth(selectedYear, selectedMonth);
  const activeMonthBudgetTotal = activeMonthBudget.reduce((s, r) => s + r.amount, 0);

  const activeMonthSavings = activeMonthActualIncome - activeMonthActualSpending;
  const activeMonthSavingsRate = activeMonthActualIncome > 0 ? (activeMonthSavings / activeMonthActualIncome) * 100 : 0;

  // Selected Month Breakdown list matching current active custom categories:
  const categoryBreakdown = customCategories.map(cat => {
    const budgetItem = activeMonthBudget.find(b => b.category.toLowerCase().trim() === cat.toLowerCase().trim());
    const budgeted = budgetItem ? budgetItem.amount : 0;
    const actual = monthLogs
      .filter(l => l.type === "expense" && l.category.toLowerCase().trim() === cat.toLowerCase().trim())
      .reduce((sum, l) => sum + l.amount, 0);

    const variance = budgeted - actual;
    return {
      category: cat,
      budgeted,
      actual,
      variance,
      ratio: budgeted > 0 ? (actual / budgeted) * 100 : 0
    };
  });

  // Pie chart actual allocation
  const pieColors = ["#3B82F6", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6", "#EC4899", "#34D399", "#A78BFA", "#F472B6"];
  const pieData = categoryBreakdown
    .filter(c => c.actual > 0)
    .map((c, i) => ({
      name: c.category,
      value: Number(c.actual.toFixed(useDecimals ? 2 : 0)),
      color: pieColors[i % pieColors.length]
    }));

  // 3. CATEGORY 12-MONTH HISTORIC SCOPE
  const categoryHistory = Array.from({ length: 12 }, (_, index) => {
    // Current index represents months counting back from the selected month/year
    const dateObj = new Date(selectedYear, selectedMonth - 11 + index, 1);
    const y = dateObj.getFullYear();
    const m = dateObj.getMonth();
    const mId = `${y}-${String(m + 1).padStart(2, '0')}`;

    const recs = getRecommendationsForMonth(y, m);
    const bItem = recs.find(r => r.category.toLowerCase().trim() === selectedCategory.toLowerCase().trim());
    const budgetVal = bItem ? bItem.amount : 0;

    const actualVal = logs
      .filter(l => !l.excludeFromBudget && l.date.substring(0, 7) === mId && l.type === "expense" && l.category.toLowerCase().trim() === selectedCategory.toLowerCase().trim())
      .reduce((sum, l) => sum + l.amount, 0);

    return {
      label: `${MONTH_NAMES[m].substring(0, 3)} ${String(y).substring(2)}`,
      budget: Number(budgetVal.toFixed(useDecimals ? 2 : 0)),
      actual: Number(actualVal.toFixed(useDecimals ? 2 : 0)),
      variance: Number((budgetVal - actualVal).toFixed(useDecimals ? 2 : 0))
    };
  });

  // Handle Generate Intelligent Category Advice
  const handleGenerateCategoryAdvice = async () => {
    setIsGeneratingInsights(true);
    setAiInsights("");
    try {
      const response = await fetch("/api/ai/category-insights", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          ...(customGeminiApiKey ? { "x-user-api-key": customGeminiApiKey } : {})
        },
        body: JSON.stringify({
          category: selectedCategory,
          currencySymbol,
          data: categoryHistory.map(h => ({
            month: h.label,
            budget: h.budget,
            actual: h.actual,
            variance: h.variance
          }))
        })
      });

      if (!response.ok) {
        throw new Error("Unable to retrieve AI analysis parameters.");
      }

      const resData = await response.json();
      setAiInsights(resData.insights);
    } catch (e: any) {
      console.error(e);
      setAiInsights(`Unable to connect to Jordan Coach servers. To maximize your **${selectedCategory}** results, budget tightly, address high spending months, and maintain a high balance ratio!`);
    } finally {
      setIsGeneratingInsights(false);
    }
  };

  // Clear insights when category of interest or year changes to prevent automated API rate-limiting
  useEffect(() => {
    setAiInsights("");
  }, [selectedCategory, selectedYear]);

  // Dynamic theme-based styles mapping
  const isLightTheme = ['light', 'terracotta', 'vivid-ledger', 'cozy-pixel'].includes(theme);

  const styles = {
    cardBg: theme === 'cozy-pixel'
      ? 'bg-white border-2 border-[#4A4A4A] shadow-[3px_3px_0px_0px_#4A4A4A] rounded-none'
      : theme === 'neubrutalism'
        ? 'bg-white border-2 border-black shadow-[4px_4px_0px_0px_#000000]'
        : theme === 'terracotta'
          ? 'bg-[#FFF8F4] border border-[#EADAC9] rounded-2xl shadow-sm'
          : theme === 'light'
            ? 'bg-white border border-slate-200 rounded-2xl shadow-sm'
            : theme === 'vivid-ledger'
              ? 'bg-white border border-slate-100 rounded-2xl shadow-md'
              : 'bg-[#161B22] border border-slate-800/80 rounded-2xl shadow-xl', // dark / midnight-pastel

    textTitle: theme === 'cozy-pixel' || theme === 'neubrutalism'
      ? 'text-black font-black'
      : theme === 'terracotta'
        ? 'text-[#2D2825] font-bold'
        : theme === 'light' || theme === 'vivid-ledger'
          ? 'text-slate-900 font-extrabold'
          : 'text-white font-extrabold', // dark

    textBody: theme === 'cozy-pixel' || theme === 'neubrutalism'
      ? 'text-black/80 font-bold'
      : theme === 'terracotta'
        ? 'text-[#5C544E]'
        : theme === 'light' || theme === 'vivid-ledger'
          ? 'text-slate-600'
          : 'text-slate-300', // dark

    textMuted: theme === 'cozy-pixel' || theme === 'neubrutalism'
      ? 'text-black/60 font-semibold'
      : theme === 'terracotta'
        ? 'text-[#8C7E74]'
        : theme === 'light' || theme === 'vivid-ledger'
          ? 'text-slate-500'
          : 'text-slate-400', // dark

    buttonPrimary: theme === 'cozy-pixel'
      ? 'bg-[#D4BFFF] text-[#4A4A4A] border-2 border-[#4A4A4A] font-extrabold shadow-[2px_2px_0px_0px_#4A4A4A] rounded-none hover:bg-[#bca5eb]'
      : theme === 'neubrutalism'
        ? 'bg-[#F8E14B] text-black border-2 border-black font-black shadow-[2px_2px_0px_0px_#000] rounded hover:bg-[#e4cd2c]'
        : theme === 'terracotta'
          ? 'bg-[#E2725B] text-white font-bold hover:bg-[#c95d48] rounded-xl'
          : theme === 'light'
            ? 'bg-violet-600 text-white font-semibold hover:bg-violet-700 rounded-xl'
            : theme === 'vivid-ledger'
              ? 'bg-[#6366F1] text-white font-semibold hover:bg-indigo-700 rounded-xl'
              : 'bg-blue-600 text-white font-semibold hover:bg-blue-700 rounded-xl', // dark

    selectInput: theme === 'cozy-pixel'
      ? 'bg-white text-black border-2 border-[#4A4A4A] font-bold rounded-none px-3 py-1.5'
      : theme === 'neubrutalism'
        ? 'bg-white text-black border-2 border-black font-black rounded-none shadow-[2px_2px_0px_0px_#000] px-3 py-1.5'
        : theme === 'terracotta'
          ? 'bg-[#FFF8F4] text-[#2D2825] border border-[#EADAC9] font-bold rounded-xl px-3 py-1.5'
          : theme === 'light' || theme === 'vivid-ledger'
            ? 'bg-white text-slate-800 border border-slate-250 font-bold rounded-xl px-3 py-1.5'
            : 'bg-[#1b2531] text-white border border-[#233549] font-bold rounded-xl px-3 py-1.5', // dark

    segmentBg: theme === 'cozy-pixel' || theme === 'neubrutalism'
      ? 'bg-slate-100 border-2 border-black rounded-none p-0.5'
      : theme === 'terracotta'
        ? 'bg-[#FCF2EA] border border-[#EADAC9] rounded-xl p-0.5'
        : theme === 'light' || theme === 'vivid-ledger'
          ? 'bg-slate-100 border border-slate-205 rounded-xl p-0.5'
          : 'bg-slate-800 border border-slate-705 rounded-xl p-0.5', // dark

    segmentActive: theme === 'cozy-pixel'
      ? 'bg-[#D4BFFF] text-[#4A4A4A] border-2 border-[#4A4A4A] font-extrabold rounded-none'
      : theme === 'neubrutalism'
        ? 'bg-[#F8E14B] text-black border-2 border-black font-black rounded-none'
        : theme === 'terracotta'
          ? 'bg-[#E2725B] text-white font-bold rounded-lg'
          : theme === 'light'
            ? 'bg-violet-600 text-white font-bold rounded-lg'
            : theme === 'vivid-ledger'
              ? 'bg-indigo-650 text-white font-bold rounded-lg'
              : 'bg-blue-600 text-white font-bold rounded-lg', // dark

    segmentInactive: theme === 'cozy-pixel' || theme === 'neubrutalism'
      ? 'text-black/60 hover:text-black font-bold'
      : theme === 'terracotta'
        ? 'text-[#8C7E74] hover:text-[#2D2825] font-bold'
        : theme === 'light' || theme === 'vivid-ledger'
          ? 'text-slate-500 hover:text-slate-800 font-medium'
          : 'text-slate-400 hover:text-white font-medium', // dark

    adviceCardBg: theme === 'cozy-pixel'
      ? 'bg-white border-2 border-[#4A4A4A] shadow-[3px_3px_0px_0px_#4A4A4A] rounded-none'
      : theme === 'neubrutalism'
        ? 'bg-white border-2 border-black shadow-[4px_4px_0px_0px_#000] rounded-none'
        : theme === 'terracotta'
          ? 'bg-[#FBEAE6] border border-[#E2725B]/25 rounded-2xl shadow-sm'
          : theme === 'light' || theme === 'vivid-ledger'
            ? 'bg-gradient-to-br from-[#f5f3ff] to-[#edd1ff]/30 border border-purple-200 rounded-2xl shadow-sm'
            : 'bg-gradient-to-br from-[#122237] to-[#1e1d35] border border-blue-500/15 rounded-2xl shadow-xl', // dark

    adviceBoxBg: theme === 'cozy-pixel' || theme === 'neubrutalism'
      ? 'bg-slate-50 border-2 border-black rounded-none p-4'
      : theme === 'terracotta'
        ? 'bg-[#FFF8F4]/80 border border-[#EADAC9] rounded-xl p-4'
        : theme === 'light' || theme === 'vivid-ledger'
          ? 'bg-slate-50 border border-slate-200 rounded-xl p-4'
          : 'bg-slate-900/50 border border-slate-800 rounded-xl p-4', // dark

    headerIcon: theme === 'cozy-pixel' || theme === 'neubrutalism'
      ? 'text-black'
      : theme === 'terracotta'
        ? 'text-[#E2725B]'
        : theme === 'light'
          ? 'text-violet-600'
          : theme === 'vivid-ledger'
            ? 'text-indigo-600'
            : 'text-blue-400', // dark
  };

  const gridStroke = theme === 'neubrutalism' || theme === 'cozy-pixel'
    ? '#CCCCCC'
    : theme === 'terracotta'
      ? '#DCD0C4'
      : isLightTheme
        ? '#E2E8F0'
        : '#233549';

  const axisStroke = theme === 'neubrutalism' || theme === 'cozy-pixel'
    ? '#4A4A4A'
    : theme === 'terracotta'
      ? '#8C7E74'
      : isLightTheme
        ? '#64748B'
        : '#94A3B8';

  const tooltipStyle = isLightTheme
    ? { backgroundColor: "#ffffff", borderColor: "#cbd5e1", borderRadius: "10px", color: "#0f172a" }
    : { backgroundColor: "#1e293b", borderColor: "#475569", borderRadius: "10px", color: "#ffffff" };

  return (
    <div className="space-y-6">
      {/* Upper Navigation and Swapper Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className={`text-xl font-black ${styles.textTitle} flex items-center gap-2`}>
            <Activity className={`w-5 h-5 ${styles.headerIcon}`} />
            <span>Sphere Summary Analytics</span>
          </h2>
          <p className={`text-xs ${styles.textMuted}`}>
            Intelligent tracking matrices and budget trends analyzed by Gemini.
          </p>
        </div>

        {/* Filters Panel */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Segment Toggle */}
          <div className={`flex items-center ${styles.segmentBg}`}>
            <button
              type="button"
              onClick={() => setSummaryMode("monthly")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition uppercase ${
                summaryMode === "monthly" 
                  ? styles.segmentActive
                  : styles.segmentInactive
              }`}
            >
              Monthly Scope
            </button>
            <button
              type="button"
              onClick={() => setSummaryMode("yearly")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition uppercase ${
                summaryMode === "yearly" 
                  ? styles.segmentActive
                  : styles.segmentInactive
              }`}
            >
              Yearly Trend
            </button>
          </div>

          {/* Month Selector Column */}
          {summaryMode === "monthly" && (
            <select
              value={selectedMonth}
              onChange={e => setSelectedMonth(Number(e.target.value))}
              className={`${styles.selectInput} outline-none cursor-pointer focus:ring-1 focus:ring-blue-500/35`}
            >
              {MONTH_NAMES.map((name, idx) => (
                <option key={name} value={idx}>{name}</option>
              ))}
            </select>
          )}

          {/* Year Selector Column */}
          <select
            value={selectedYear}
            onChange={e => setSelectedYear(Number(e.target.value))}
            className={`${styles.selectInput} outline-none cursor-pointer focus:ring-1 focus:ring-blue-500/35`}
          >
            {[-2, -1, 0, 1, 2].map(addY => {
              const yr = new Date().getFullYear() + addY;
              return <option key={yr} value={yr}>{yr}</option>;
            })}
          </select>
        </div>
      </div>

      {/* Main KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Income */}
        <div className={`p-5 rounded-2xl ${styles.cardBg} space-y-2`}>
          <div className="flex items-center justify-between">
            <span className={`text-[10px] font-black uppercase tracking-widest block ${styles.textMuted}`}>Actual Total Income</span>
            <span className="p-1.5 bg-emerald-500/10 text-emerald-500 rounded-lg"><TrendingUp className="w-3.5 h-3.5" /></span>
          </div>
          <p className={`text-xl font-black ${styles.textTitle}`}>
            {currencySymbol} {(summaryMode === "monthly" ? activeMonthActualIncome : totalYearlyIncome).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <span className={`text-[10px] block font-medium ${styles.textMuted}`}>
            Represented via actual transaction ledger logs.
          </span>
        </div>

        {/* KPI 2: Expenses */}
        <div className={`p-5 rounded-2xl ${styles.cardBg} space-y-2`}>
          <div className="flex items-center justify-between">
            <span className={`text-[10px] font-black uppercase tracking-widest block ${styles.textMuted}`}>Actual Total Expenses</span>
            <span className="p-1.5 bg-rose-500/10 text-rose-500 rounded-lg"><TrendingDown className="w-3.5 h-3.5" /></span>
          </div>
          <p className="text-xl font-black text-rose-500">
            {currencySymbol} {(summaryMode === "monthly" ? activeMonthActualSpending : totalYearlyExpense).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <span className={`text-[10px] block font-medium ${styles.textMuted}`}>
            Total actual recorded spending.
          </span>
        </div>

        {/* KPI 3: Savings Accumulation */}
        <div className={`p-5 rounded-2xl ${styles.cardBg} space-y-2`}>
          <div className="flex items-center justify-between">
            <span className={`text-[10px] font-black uppercase tracking-widest block ${styles.textMuted}`}>Net Savings Margin</span>
            <span className="p-1.5 bg-blue-500/10 text-blue-500 rounded-lg"><DollarSign className="w-3.5 h-3.5" /></span>
          </div>
          <p className={`text-xl font-black ${styles.textTitle}`}>
            {currencySymbol} {(summaryMode === "monthly" ? activeMonthSavings : totalYearlySavings).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <span className={`text-[10px] block font-medium ${styles.textMuted}`}>
            Actual Net cashflow variance.
          </span>
        </div>

        {/* KPI 4: Savings Rate */}
        <div className={`p-5 rounded-2xl ${styles.cardBg} space-y-2`}>
          <div className="flex items-center justify-between">
            <span className={`text-[10px] font-black uppercase tracking-widest block ${styles.textMuted}`}>Active Savings Rate</span>
            <span className="p-1.5 bg-purple-500/10 text-purple-500 rounded-lg"><Sparkles className="w-3.5 h-3.5" /></span>
          </div>
          <p className={`text-xl font-black ${styles.textTitle}`}>
            {(summaryMode === "monthly" ? activeMonthSavingsRate : yearlySavingsRate).toFixed(1)}%
          </p>
          <div className="w-full bg-slate-200 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
            <div 
              className="bg-purple-500 h-full rounded-full transition-all duration-300" 
              style={{ width: `${Math.max(0, Math.min(100, summaryMode === "monthly" ? activeMonthSavingsRate : yearlySavingsRate))}%` }}
            />
          </div>
        </div>
      </div>

      {/* Main Charts Row */}
      {summaryMode === "yearly" ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Chart B: Yearly Income vs Expenses */}
          <div className={`p-5 rounded-2xl ${styles.cardBg} space-y-4`}>
            <div>
              <h3 className={`text-xs font-black uppercase tracking-widest flex items-center gap-1.5 ${styles.textTitle}`}>
                <BarIcon className={`w-4 h-4 ${styles.headerIcon}`} />
                <span>Income vs Expenses Annual Breakdown</span>
              </h3>
              <p className={`text-[11px] ${styles.textMuted}`}>Monthly budget and spending levels across the selected year.</p>
            </div>
            <div className="h-72 w-full text-xs">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={yearlyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                  <XAxis dataKey="monthName" stroke={axisStroke} />
                  <YAxis stroke={axisStroke} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(value: any) => [`${currencySymbol}${parseFloat(value).toFixed(useDecimals ? 2 : 0)}`, 'Amount']} />
                  <Legend />
                  <Line type="monotone" dataKey="income" name="Actual Income" stroke="#10B981" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                  <Line type="monotone" dataKey="expense" name="Actual Spending" stroke="#EF4444" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                  <Line type="monotone" strokeDasharray="5 5" dataKey="budgeted" name="Total Budgeted" stroke="#3B82F6" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart C: Yearly Savings Rate Variance */}
          <div className={`p-5 rounded-2xl ${styles.cardBg} space-y-4`}>
            <div>
              <h3 className={`text-xs font-black uppercase tracking-widest flex items-center gap-1.5 ${styles.textTitle}`}>
                <TrendingUp className={`w-4 h-4 ${styles.headerIcon}`} />
                <span>Net budget variance trend ($)</span>
              </h3>
              <p className={`text-[11px] ${styles.textMuted}`}>Difference between total monthly allocated budget and actual expenses (positive is under budget).</p>
            </div>
            <div className="h-72 w-full text-xs">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={yearlyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                  <XAxis dataKey="monthName" stroke={axisStroke} />
                  <YAxis stroke={axisStroke} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(value: any) => [`${currencySymbol}${parseFloat(value).toFixed(useDecimals ? 2 : 0)}`, 'Variance']} />
                  <Legend />
                  <Bar dataKey="netVariance" name="Net Budget Variance ($)" radius={[4, 4, 0, 0]}>
                    {yearlyData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.netVariance >= 0 ? "#10B981" : "#EF4444"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Chart A: Monthly Category Actual Allocations (Pie Chart) */}
          <div className={`p-5 rounded-2xl ${styles.cardBg} lg:col-span-1 flex flex-col justify-between space-y-4`}>
            <div>
              <h3 className={`text-xs font-black uppercase tracking-widest flex items-center gap-1.5 ${styles.textTitle}`}>
                <PieIcon className={`w-4 h-4 ${styles.headerIcon}`} />
                <span>Actual Spend Distribution</span>
              </h3>
              <p className={`text-[11px] ${styles.textMuted}`}>Share of actual spending by category for {MONTH_NAMES[selectedMonth]}.</p>
            </div>

            {pieData.length > 0 ? (
              <div className="space-y-4 py-4">
                <div className="h-44 w-full flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={70}
                        paddingAngle={3}
                        dataKey="value"
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value: any) => `${currencySymbol}${parseFloat(value).toFixed(useDecimals ? 2 : 0)}`} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[10px]">
                  {pieData.slice(0, 6).map(item => (
                    <div key={item.name} className={`flex items-center gap-1.5 ${styles.textBody}`}>
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                      <span className="truncate">{item.name}: <strong className={styles.textTitle}>{currencySymbol}{item.value.toFixed(useDecimals ? 2 : 0)}</strong></span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-center py-12 flex flex-col items-center justify-center space-y-2">
                <HelpCircle className={`w-8 h-8 animate-pulse ${styles.textMuted}`} />
                <span className={`text-xs uppercase tracking-wider font-extrabold ${styles.textTitle}`}>No Expense Logs Saved</span>
                <p className={`text-[10px] max-w-[200px] ${styles.textMuted}`}>Record cash outlays in this month to enable distribution rendering.</p>
              </div>
            )}
          </div>

          {/* Chart B: Monthly Budget vs Actual Bar Chart comparison */}
          <div className={`p-5 rounded-2xl ${styles.cardBg} lg:col-span-2 space-y-4`}>
            <div>
              <h3 className={`text-xs font-black uppercase tracking-widest flex items-center gap-1.5 ${styles.textTitle}`}>
                <Layers className={`w-4 h-4 ${styles.headerIcon}`} />
                <span>Category Budget vs Actual Spend Levels</span>
              </h3>
              <p className={`text-[11px] ${styles.textMuted}`}>Direct monthly actual outlay levels plotted against designated budget ceilings.</p>
            </div>
            <div className="h-64 w-full text-xs">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryBreakdown} layout="vertical" margin={{ left: 15, right: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} horizontal={false} />
                  <XAxis type="number" stroke={axisStroke} />
                  <YAxis type="category" dataKey="category" stroke={axisStroke} width={90} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(value: any) => `${currencySymbol}${parseFloat(value).toFixed(useDecimals ? 2 : 0)}`} />
                  <Legend />
                  <Bar dataKey="budgeted" name="Plan Budget Ceiling" fill="#1D4ED8" radius={[0, 4, 4, 0]} barSize={10} />
                  <Bar dataKey="actual" name="Actual outlay" fill="#10B981" radius={[0, 4, 4, 0]} barSize={10} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Category Selection Breakdown with Jordan AI Coach advice */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Trailing history analysis */}
        <div className={`p-5 rounded-2xl ${styles.cardBg} text-left lg:col-span-7 space-y-4`}>
          <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-3 ${theme === 'neubrutalism' || theme === 'cozy-pixel' ? 'border-black' : theme === 'terracotta' ? 'border-[#EADAC9]' : 'border-slate-200 dark:border-slate-800'}`}>
            <div>
              <h3 className={`text-xs font-black uppercase tracking-widest flex items-center gap-1.5 ${styles.textTitle}`}>
                <BrainCircuit className={`w-4 h-4 ${styles.headerIcon}`} />
                <span>Historic Trailing Category Analytics</span>
              </h3>
              <p className={`text-[11px] ${styles.textMuted}`}>Evaluates actual outlay levels relative to budget ceilings over the last 12 months.</p>
            </div>

            {/* Selector drop box */}
            <select
              value={selectedCategory}
              onChange={e => setSelectedCategory(e.target.value)}
              className={`${styles.selectInput} outline-none cursor-pointer focus:ring-1 focus:ring-blue-500`}
            >
              {customCategories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div className="h-64 w-full text-xs">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={categoryHistory}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                <XAxis dataKey="label" stroke={axisStroke} />
                <YAxis stroke={axisStroke} />
                <Tooltip contentStyle={tooltipStyle} formatter={(value: any) => `${currencySymbol}${parseFloat(value).toFixed(useDecimals ? 2 : 0)}`} />
                <Legend />
                <Line type="monotone" dataKey="budget" name="Ceiling Plan Budget" stroke="#2563EB" strokeWidth={2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="actual" name="Actual Total Spent" stroke="#10B981" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Gemini AI Coach Generative Insights Section */}
        <div className={`p-5 rounded-2xl ${styles.adviceCardBg} text-left lg:col-span-5 flex flex-col justify-between space-y-4 shadow-sm`}>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className={`text-xs font-black uppercase tracking-widest flex items-center gap-1.5 ${styles.textTitle}`}>
                <Sparkles className="w-4 h-4 text-purple-500 animate-pulse" />
                <span>Jordan Coach Advice Feed</span>
              </h4>
              <button
                type="button"
                onClick={handleGenerateCategoryAdvice}
                disabled={isGeneratingInsights}
                className={`${styles.buttonPrimary} font-bold text-[10px] uppercase tracking-wider py-1.5 px-3 rounded-lg flex items-center gap-1 cursor-pointer transition`}
              >
                {isGeneratingInsights ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                <span>Re-Analyze</span>
              </button>
            </div>

            <p className={`text-[10px] leading-relaxed font-semibold ${styles.textBody}`}>
              Evaluation based on training sets of your trailing 12-month metrics for the category <strong className={theme === 'terracotta' ? 'text-[#E2725B]' : 'text-blue-500 dark:text-blue-400'}>"{selectedCategory}"</strong>.
            </p>

            {/* Insights Display panel */}
            <div className={`${styles.adviceBoxBg} rounded-xl min-h-[175px] max-h-[300px] overflow-y-auto space-y-3 scrollbar-thin`}>
              {isGeneratingInsights ? (
                <div className={`flex flex-col items-center justify-center space-y-3 py-12 ${styles.textMuted}`}>
                  <Loader2 className={`w-7 h-7 animate-spin ${styles.headerIcon}`} />
                  <p className="text-xs font-mono tracking-wider animate-pulse uppercase">Consulting Gemini Expert Models...</p>
                </div>
              ) : aiInsights ? (
                <div className={`text-xs leading-relaxed space-y-2 whitespace-pre-wrap font-sans ${styles.textBody}`}>
                  {aiInsights}
                </div>
              ) : (
                <div className={`flex flex-col items-center justify-center space-y-2 py-12 text-center text-[10px] ${styles.textMuted}`}>
                  <HelpCircle className="w-6 h-6 shrink-0" />
                  <p className="uppercase tracking-wider font-extrabold select-none">No active reports created</p>
                  <button
                    type="button"
                    onClick={handleGenerateCategoryAdvice}
                    className={`hover:underline cursor-pointer uppercase font-black tracking-widest ${theme === 'terracotta' ? 'text-[#E2725B]' : 'text-blue-500 dark:text-blue-400'}`}
                  >
                    Click to Query AI coach insights now
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className={`pt-2 border-t mt-3 ${theme === 'neubrutalism' || theme === 'cozy-pixel' ? 'border-black' : theme === 'terracotta' ? 'border-[#EADAC9]' : 'border-slate-200 dark:border-slate-800'}`}>
            <span className={`text-[9px] font-bold uppercase tracking-widest block text-center ${styles.textMuted}`}>
              Aura Financial BYOK AI Workspace
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
