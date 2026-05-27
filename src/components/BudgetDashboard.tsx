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
  ListFilter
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
  const [incomeInput, setIncomeInput] = useState(incomeSetup.incomeAmount.toString());
  const [periodInput, setPeriodInput] = useState<'weekly' | 'monthly'>(incomeSetup.period);
  const [isEditingIncome, setIsEditingIncome] = useState(false);
  const [newCatInput, setNewCatInput] = useState("");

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

  // Flexible expense logged in May 2026 (or just total logs for current session)
  const currentMonthExpenses = logs
    .filter(l => l.type === 'expense')
    .reduce((acc, l) => acc + l.amount, 0);

  const getCategorySpend = (category: string) => {
    return logs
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

  const remainingDisposableBudget = disposableIncome - currentMonthExpenses;
  const remainingDays = 6; // Assume typical monthly track
  const safeDailySpending = remainingDisposableBudget > 0 ? (remainingDisposableBudget / Math.max(remainingDays, 1)) : 0;

  return (
    <div className="space-y-6 text-slate-200">
      
      {/* 4 Cards Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        
        {/* Income Card */}
        <motion.div 
          className="bg-[#161B22] p-3.5 sm:p-5 rounded-xl sm:rounded-2xl border border-slate-800 flex flex-col justify-between shadow-xl"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="flex justify-between items-start gap-1">
            <div className="min-w-0">
              <p className="text-[10px] sm:text-xs font-semibold text-slate-500 uppercase tracking-widest truncate">Monthly Income</p>
              {isEditingIncome ? (
                <form onSubmit={handleIncomeSubmit} className="mt-2 space-y-2">
                  <div className="flex flex-col sm:flex-row gap-1.5">
                    <input 
                      type="number" 
                      value={incomeInput}
                      onChange={e => setIncomeInput(e.target.value)}
                      className="w-full sm:w-20 text-xs bg-[#0A0B0E] border border-slate-700 text-white rounded px-2 py-1 outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                    <select 
                      value={periodInput}
                      onChange={e => setPeriodInput(e.target.value as 'weekly' | 'monthly')}
                      className="text-[10px] bg-[#0A0B0E] text-slate-300 border border-slate-700 rounded p-1 outline-none"
                    >
                      <option value="monthly">Monthly</option>
                      <option value="weekly">Weekly</option>
                    </select>
                  </div>
                  <div className="flex gap-1.5">
                    <button type="submit" className="text-[10px] bg-emerald-500 text-black font-semibold rounded px-2 py-0.5 hover:bg-emerald-600">Save</button>
                    <button type="button" onClick={() => setIsEditingIncome(false)} className="text-[10px] bg-slate-800 text-slate-300 rounded px-2 py-0.5">Cancel</button>
                  </div>
                </form>
              ) : (
                <div className="flex items-baseline gap-0.5 sm:gap-1 mt-1 flex-wrap">
                  <span className="text-base sm:text-2xl font-bold tracking-tight text-white truncate">{currencySymbol} {monthlyIncome.toFixed(0)}</span>
                  <span className="text-[9px] sm:text-xs text-slate-500">/mo</span>
                </div>
              )}
            </div>
            <div className="p-1.5 sm:p-2.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-lg sm:rounded-xl flex items-center justify-center shrink-0">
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
              className="text-[10px] sm:text-[11px] text-emerald-400 font-semibold hover:underline text-left mt-3 flex items-center gap-1"
            >
              <Edit2 className="w-2.5 h-2.5 sm:w-3 sm:h-3" /> Adjust
            </button>
          )}
        </motion.div>

        {/* Fixed Commitments */}
        <motion.div 
          className="bg-[#161B22] p-3.5 sm:p-5 rounded-xl sm:rounded-2xl border border-slate-800 flex flex-col justify-between shadow-xl"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
        >
          <div className="flex justify-between items-start gap-1">
            <div className="min-w-0">
              <p className="text-[10px] sm:text-xs font-semibold text-slate-500 uppercase tracking-widest truncate">Commitments</p>
              <div className="flex items-baseline gap-0.5 sm:gap-1 mt-1 flex-wrap">
                <span className="text-base sm:text-2xl font-bold tracking-tight text-rose-400 truncate">{currencySymbol} {totalCommitments.toFixed(0)}</span>
                <span className="text-[9px] sm:text-xs text-slate-500">/mo</span>
              </div>
            </div>
            <div className="p-1.5 sm:p-2.5 bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded-lg sm:rounded-xl flex items-center justify-center shrink-0">
              <CalendarDays className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </div>
          </div>
          <div className="text-[9px] sm:text-[11px] text-slate-400 mt-3 flex items-center gap-1 truncate">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-rose-400 shrink-0"></span>
            <span className="truncate">{commitments.filter(c => c.isEnabled).length} active</span>
          </div>
        </motion.div>

        {/* Disposable AI Limit */}
        <motion.div 
          className={`bg-[#161B22] p-3.5 sm:p-5 rounded-xl sm:rounded-2xl border ${disposableIncome < 0 ? 'border-rose-950 bg-rose-950/20' : 'border-slate-800'} flex flex-col justify-between shadow-xl`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <div className="flex justify-between items-start gap-1">
            <div className="min-w-0">
              <p className="text-[10px] sm:text-xs font-semibold text-slate-500 uppercase tracking-widest truncate">Disposable Cap</p>
              <div className="flex items-baseline gap-0.5 sm:gap-1 mt-1 flex-wrap">
                <span className={`text-base sm:text-2xl font-bold tracking-tight truncate ${disposableIncome < 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                  {currencySymbol} {disposableIncome.toFixed(0)}
                </span>
                <span className="text-[9px] sm:text-xs text-slate-500">/mo</span>
              </div>
            </div>
            <div className={`p-1.5 sm:p-2.5 rounded-lg sm:rounded-xl flex items-center justify-center shrink-0 ${disposableIncome < 0 ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'}`}>
              <TrendingUp className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </div>
          </div>
          <div className="text-[9px] sm:text-[11px] text-slate-400 mt-3 truncate">
            {disposableIncome < 0 ? (
              <span className="text-rose-400 flex items-center gap-0.5 sm:gap-1 font-semibold truncate">
                <AlertTriangle className="h-3 w-3 shrink-0" /> Overload!
              </span>
            ) : (
              <span className="truncate">{((disposableIncome / (monthlyIncome || 1)) * 100).toFixed(0)}% free cash</span>
            )}
          </div>
        </motion.div>

        {/* Flexible Expenses Spent */}
        <motion.div 
          className="bg-[#161B22] p-3.5 sm:p-5 rounded-xl sm:rounded-2xl border border-slate-800 flex flex-col justify-between shadow-xl"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
        >
          <div className="flex justify-between items-start gap-1">
            <div className="min-w-0">
              <p className="text-[10px] sm:text-xs font-semibold text-slate-500 uppercase tracking-widest truncate">Logged Spends</p>
              <div className="flex items-baseline gap-0.5 sm:gap-1 mt-1 flex-wrap">
                <span className="text-base sm:text-2xl font-bold tracking-tight text-white truncate">{currencySymbol} {currentMonthExpenses.toFixed(0)}</span>
              </div>
            </div>
            <div className="p-1.5 sm:p-2.5 bg-amber-500/10 text-amber-500 border border-amber-500/20 rounded-lg sm:rounded-xl flex items-center justify-center shrink-0">
              <TrendingDown className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </div>
          </div>
          <div className="text-[9px] sm:text-[11px] text-slate-400 mt-3 flex items-center gap-1 truncate">
            <Target className="h-3 w-3 text-emerald-400 shrink-0" />
            <span className="truncate">Daily: {currencySymbol}{safeDailySpending > 0 ? safeDailySpending.toFixed(0) : "0"}</span>
          </div>
        </motion.div>
      </div>

      {/* Critical Deficit Alert */}
      {disposableIncome < 0 && (
        <motion.div 
          className="bg-rose-950/40 border border-rose-800/80 rounded-xl p-4 flex gap-3 text-rose-200 shadow-lg"
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <AlertTriangle className="h-5 w-5 flex-shrink-0 text-rose-400 mt-0.5" />
          <div>
            <h4 className="font-bold text-sm text-rose-300">Liability Overload Warning!</h4>
            <p className="text-xs mt-1 leading-relaxed">
              Your fixed commitments ({currencySymbol} {totalCommitments.toFixed(2)}) exceed your incoming funds. Click the "Generate AI recommendations" button below to parse custom category spending safety limits or consult Jordan in the AI Coach chat.
            </p>
          </div>
        </motion.div>
      )}

      {/* AI Recommendation Strategy Panel */}
      <div className="bg-[#161B22] rounded-xl sm:rounded-2xl p-4 sm:p-6 border border-slate-800 shadow-xl flex flex-col md:flex-row gap-4 sm:gap-6 items-stretch md:items-center justify-between">
        <div className="space-y-1.5 flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold px-2.5 py-1 rounded-lg text-[9px] sm:text-[10px] flex items-center gap-1.5 uppercase font-mono tracking-wider">
              <Sparkles className="h-3 w-3 sm:h-3.5 sm:w-3.5 animate-pulse" /> AI Strategic Allocation
            </span>
          </div>
          <p className="text-xs leading-relaxed text-slate-400 max-w-xl">
            Our neural model analyzes your total commitments and dynamic income to establish sound, safe expense caps. Feel free to define custom spending spheres.
          </p>
          {coachingAdvice && (
            <motion.div 
              className="bg-[#0D0F14] border border-slate-800/80 p-3 sm:p-4 rounded-xl mt-3 text-xs text-slate-300 shadow-sm leading-relaxed"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              <span className="font-bold text-emerald-400 block mb-0.5 sm:mb-1 text-[11px] sm:text-xs">AI Financial Coach Insights:</span>
              <p className="italic text-slate-300 text-[11px] sm:text-xs">"{coachingAdvice}"</p>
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
              className="px-3 py-2 text-xs bg-[#0A0B0E] border border-slate-700 text-white rounded-xl placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-emerald-500 flex-1 min-w-[140px]"
            />
            <button type="submit" className="bg-slate-800 hover:bg-slate-700 text-white text-[11px] font-bold px-3 py-2 rounded-xl border border-slate-700">Add</button>
          </form>

          {customCategories.length > 0 && (
            <div className="flex flex-wrap gap-1.5 max-w-xs md:justify-end">
              {customCategories.map(cat => (
                <span key={cat} className="text-[9px] bg-slate-900 border border-slate-800 px-2 py-0.5 rounded text-slate-400">{cat}</span>
              ))}
            </div>
          )}

          <button
            onClick={onGenerateAIRecommendations}
            disabled={isGeneratingAI}
            className="w-full bg-emerald-500 hover:bg-emerald-600 text-[#0A0B0E] font-bold text-xs rounded-xl px-5 py-3 transition shadow-lg flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isGeneratingAI ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-black border-t-transparent rounded-full animate-spin"></div>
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
        <div className="bg-[#161B22] p-4 sm:p-5 rounded-xl sm:rounded-2xl border border-slate-800 shadow-xl lg:col-span-8 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-xs sm:text-sm font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0"></span>
              Category Spend Review
            </h3>
          </div>
          <div className="h-60 sm:h-80 w-full text-xs">
            {recommendations.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-500 gap-3 text-center py-8 px-4 border border-dashed border-slate-800 rounded-xl bg-slate-900/10">
                <Target className="h-8 w-8 text-slate-600" />
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">No Budget Data to Map</h4>
                <p className="max-w-md text-xs leading-relaxed text-slate-400">
                  Please type a category name in the custom slot or click the <strong>Generate AI Recommendations</strong> engine in the strategic allocation card to build balanced limits.
                </p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                  <XAxis dataKey="name" stroke="#64748B" fontSize={10} tickLine={false} />
                  <YAxis stroke="#64748B" fontSize={10} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#11141B', borderColor: '#334155', color: '#E2E8F0', fontSize: '11px' }}
                    cursor={{ fill: 'rgba(51, 65, 85, 0.2)' }}
                  />
                  <Legend iconSize={8} verticalAlign="top" height={36} wrapperStyle={{ fontSize: '10px' }} />
                  <Bar dataKey="Budget" fill="#10B981" radius={[4, 4, 0, 0]} maxBarSize={20} />
                  <Bar dataKey="Spent" fill="#EF4444" radius={[4, 4, 0, 0]} maxBarSize={20} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Resource Distribution pie chart */}
        <div className="bg-[#161B22] p-4 sm:p-5 rounded-xl sm:rounded-2xl border border-slate-800 shadow-xl lg:col-span-4 space-y-4">
          <h3 className="text-xs sm:text-sm font-bold text-white uppercase tracking-wider">
            Plan Distribution
          </h3>
          <div className="h-44 sm:h-52 w-full flex items-center justify-center relative">
            {recommendations.length === 0 ? (
              <div className="text-slate-500 text-xs text-center py-8 px-4 border border-dashed border-slate-800 rounded-xl bg-slate-900/10 flex flex-col items-center justify-center gap-2 h-full w-full">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Plan is unallocated</span>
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
                  <Tooltip 
                    formatter={(value) => `${currencySymbol} ${value}`}
                    contentStyle={{ backgroundColor: '#11141B', borderColor: '#334155', color: '#E2E8F0', fontSize: '11px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
            {recommendations.length > 0 && (
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none mt-2">
                <span className="text-[9px] uppercase font-mono text-slate-500">Total</span>
                <span className="text-xs sm:text-sm font-bold text-white">{currencySymbol} {monthlyIncome.toFixed(0)}</span>
              </div>
            )}
          </div>
          {/* Pie chart legends */}
          <div className="max-h-24 overflow-y-auto space-y-1.5 text-[11px] pr-1 scrollbar-thin">
            {recommendations.length === 0 ? (
              <p className="text-[10px] text-slate-500 italic text-center">Add spheres to view weight slices</p>
            ) : (
              pieData.map((item, index) => (
                <div key={item.name} className="flex justify-between items-center text-slate-400 gap-2">
                  <div className="flex items-center gap-1.5 truncate">
                    <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: COLORS[index % COLORS.length] }}></span>
                    <span className="truncate text-[10px] sm:text-[11px]">{item.name}</span>
                  </div>
                  <span className="font-semibold text-slate-300 font-mono text-[10px] sm:text-[11px] whitespace-nowrap">{currencySymbol} {item.value} ({( (item.value / (monthlyIncome || 1)) * 100).toFixed(0)}%)</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Category Progress Bars */}
      <div className="bg-[#161B22] p-4 sm:p-6 rounded-xl sm:rounded-2xl border border-slate-800 shadow-xl space-y-4">
        <h3 className="text-xs sm:text-sm font-bold text-white uppercase tracking-wider">Category Budgets VS Flexible Logged Expense</h3>
        {recommendations.length === 0 ? (
          <div className="p-8 text-center text-slate-500 flex flex-col items-center justify-center gap-3 border border-dashed border-slate-800 rounded-xl bg-slate-900/10">
            <AlertTriangle className="h-8 w-8 text-amber-500/80" />
            <p className="max-w-md text-xs leading-relaxed text-slate-400">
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
                <div key={rec.category} className="border border-slate-800 p-4 rounded-xl bg-slate-900/40 space-y-2">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="font-bold text-xs text-slate-200">{rec.category}</span>
                      <p className="text-[10px] text-slate-500 mt-0.5">{rec.description || "Active spending sphere"}</p>
                    </div>
                    <div className="text-right">
                      <span className={`text-xs font-bold ${isOverBudget ? 'text-rose-400 shadow-[0_0_5px_rgba(239,68,68,0.2)]' : 'text-slate-200'}`}>
                        {currencySymbol} {actual.toFixed(2)}
                      </span>
                      <span className="text-xs text-slate-500"> / {currencySymbol} {rec.amount.toFixed(0)}</span>
                    </div>
                  </div>
                  <div className="w-full bg-[#0A0B0E] h-2 rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full transition-all duration-300 ${isOverBudget ? 'bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.5)]' : 'bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]'}`}
                      style={{ width: `${percentSpent}%` }}
                    ></div>
                  </div>
                  <div className="flex justify-between items-center text-[10px]">
                    <span className="text-slate-500">{(actual / (rec.amount || 1) * 100).toFixed(0)}% Cap Used</span>
                    {isOverBudget && <span className="text-rose-400 font-bold tracking-wider animate-pulse">ALERT: OVERBUDGET</span>}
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
