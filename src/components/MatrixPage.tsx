import React, { useState } from "react";
import { 
  Download, 
  Grid, 
  Calendar, 
  PlusCircle, 
  MinusCircle, 
  HelpCircle,
  FileCheck,
  TrendingUp,
  TrendingDown,
  Info,
  Edit2,
  Check,
  X
} from "lucide-react";
import { FinanceLog, BudgetRecommendation, Commitment, SavingGoal, getNormalizedMonthlyRate } from "../types";

interface MatrixPageProps {
  logs: FinanceLog[];
  customCategories: string[];
  currencySymbol: string;
  theme: 'dark' | 'light' | 'terracotta' | 'neubrutalism' | 'cozy-pixel' | 'midnight-pastel' | 'vivid-ledger';
  monthlyBudgets: Record<string, BudgetRecommendation[]>;
  getRecommendationsForMonth: (year: number, month: number) => BudgetRecommendation[];
  selectedMonth: number;
  selectedYear: number;
  setSelectedMonth: (m: number) => void;
  setSelectedYear: (y: number) => void;
  onUpdateBudgetForMonth: (year: number, month: number, newRecs: BudgetRecommendation[]) => void;
  totalMonthlyIncome: number;
  commitments?: Commitment[];
  savingGoals?: SavingGoal[];
}

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

export function MatrixPage({
  logs,
  customCategories,
  currencySymbol,
  theme,
  monthlyBudgets,
  getRecommendationsForMonth,
  selectedMonth,
  selectedYear,
  setSelectedMonth,
  setSelectedYear,
  onUpdateBudgetForMonth,
  totalMonthlyIncome,
  commitments = [],
  savingGoals = []
}: MatrixPageProps) {
  const [matrixYear, setMatrixYear] = useState<number>(selectedYear);
  const [isEditing, setIsEditing] = useState(false);
  const [editAmounts, setEditAmounts] = useState<Record<string, number>>({});

  // Fixed Bills and Envelope are permanent dedicated rows at the top of the Matrix
  const rowsToRender = Array.from(new Set(["Fixed Bills", "Envelope", ...customCategories]));

  const startEditing = () => {
    const initialAmounts: Record<string, number> = {};
    customCategories.forEach(cat => {
      initialAmounts[cat] = getCellMetrics(selectedMonth, cat).budget;
    });
    setEditAmounts(initialAmounts);
    setIsEditing(true);
  };

  const handleSaveEdits = () => {
    const currentRecs = getRecommendationsForMonth(matrixYear, selectedMonth);
    const newRecs = customCategories.map(cat => {
      const existingRec = currentRecs.find(r => r.category.toLowerCase().trim() === cat.toLowerCase().trim());
      const userAmount = editAmounts[cat] !== undefined ? editAmounts[cat] : (existingRec ? existingRec.amount : 0);
      const denominator = totalMonthlyIncome || 1;
      const userPercentage = parseFloat(((userAmount / denominator) * 100).toFixed(1));
      return {
        category: existingRec ? existingRec.category : cat,
        amount: userAmount,
        percentage: userPercentage,
        description: existingRec?.description || `Spending allocation for ${cat}`
      };
    });
    onUpdateBudgetForMonth(matrixYear, selectedMonth, newRecs);
    setIsEditing(false);
  };

  // Helper: compute details for a specific category in a specific month
  const getCellMetrics = (monthIdx: number, category: string) => {
    const monthId = `${matrixYear}-${String(monthIdx + 1).padStart(2, '0')}`;
    
    // Check if Fixed Bills
    const isFixedBillsCategory = category.toLowerCase().trim() === "fixed bills";
    if (isFixedBillsCategory) {
      const budgetObj = commitments
        .filter(c => c.isEnabled)
        .reduce((sum, c) => sum + getNormalizedMonthlyRate(c.amount, c.frequency), 0);
      const actualObj = logs
        .filter(l => !l.excludeFromBudget && l.date.substring(0, 7) === monthId && (l.category.toLowerCase().trim() === "commitment" || l.category.toLowerCase().trim() === "fixed bills"))
        .reduce((sum, l) => sum + l.amount, 0);
      return { budget: budgetObj, actual: actualObj, variance: budgetObj - actualObj };
    }

    // Check if Envelope
    const isEnvelopeCategory = category.toLowerCase().trim() === "envelope";
    if (isEnvelopeCategory) {
      const budgetObj = (savingGoals || [])
        .filter(g => !g.isDeleted && !g.isArchived && g.saving_treatment === 'history')
        .reduce((sum, g) => sum + g.targetAmount, 0);
      const actualObj = logs
        .filter(l => {
          if (l.excludeFromBudget) return false;
          const cat = l.category?.toLowerCase() || "";
          const desc = l.description?.toLowerCase() || "";
          return (
            l.date.substring(0, 7) === monthId &&
            l.type === "expense" && (
              cat === "savings goal expense" || 
              cat.includes("envelope") || 
              desc.includes("envelope")
            )
          );
        })
        .reduce((sum, l) => sum + l.amount, 0);
      return { budget: budgetObj, actual: actualObj, variance: budgetObj - actualObj };
    }

    // Get recommendations for that year/month
    const recs = getRecommendationsForMonth(matrixYear, monthIdx);
    const budgetItem = recs.find(r => r.category.toLowerCase().trim() === category.toLowerCase().trim());
    const budget = budgetItem ? budgetItem.amount : 0;

    const actual = logs
      .filter(l => !l.excludeFromBudget && l.date.substring(0, 7) === monthId && l.type === "expense" && l.category.toLowerCase().trim() === category.toLowerCase().trim())
      .reduce((sum, l) => sum + l.amount, 0);

    return { budget, actual, variance: budget - actual };
  };

  // Helper: Get monthly totals for the entire table footer columns
  const getMonthTotalMetrics = (monthIdx: number) => {
    let totalBudget = 0;
    let totalActual = 0;
    
    rowsToRender.forEach(cat => {
      const { budget, actual } = getCellMetrics(monthIdx, cat);
      totalBudget += budget;
      totalActual += actual;
    });

    return { totalBudget, totalActual, variance: totalBudget - totalActual };
  };

  // Generate and download CSV
  const handleExportCSV = () => {
    // CSV headers matching schema exactly
    const csvHeaders = ["Year", "Month", "Category Name", "Budget Amount", "Actual Spending", "Difference (Variance)"];
    
    const csvRows: string[][] = [csvHeaders];

    MONTH_NAMES.forEach((mName, mIdx) => {
      rowsToRender.forEach(category => {
        const { budget, actual, variance } = getCellMetrics(mIdx, category);
        csvRows.push([
          String(matrixYear),
          mName,
          category,
          budget.toFixed(2),
          actual.toFixed(2),
          variance.toFixed(2)
        ]);
      });
    });

    // Convert array of arrays to CSV string format with proper quoting
    const csvContent = "data:text/csv;charset=utf-8," 
      + csvRows.map(row => row.map(cell => `"${cell.replace(/"/g, '""')}"`).join(",")).join("\n");
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Aura_Matrix_Report_${matrixYear}.csv`);
    document.body.appendChild(link); // Required for FF
    link.click();
    document.body.removeChild(link);
  };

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

    explanationBg: theme === 'cozy-pixel' || theme === 'neubrutalism'
      ? 'bg-slate-50 border-2 border-black rounded-none p-4'
      : theme === 'terracotta'
        ? 'bg-[#FBEAE6] border border-[#E2725B]/20 rounded-2xl p-4'
        : theme === 'light' || theme === 'vivid-ledger'
          ? 'bg-blue-500/5 border border-blue-200 rounded-2xl p-4'
          : 'bg-slate-800/30 border border-[#233549] p-4 rounded-2xl',

    rowHover: theme === 'cozy-pixel' || theme === 'neubrutalism'
      ? 'hover:bg-slate-100 transition-colors'
      : theme === 'terracotta'
        ? 'hover:bg-[#FCF2EA] transition-colors'
        : isLightTheme
          ? 'hover:bg-slate-50 transition-colors'
          : 'hover:bg-slate-800/40 transition-colors',

    tableHeaderBg: theme === 'cozy-pixel' || theme === 'neubrutalism'
      ? 'bg-slate-200 text-black border-b-2 border-black'
      : theme === 'terracotta'
        ? 'bg-[#FCF2EA] text-[#2D2825] border-b border-[#EADAC9]'
        : isLightTheme
          ? 'bg-slate-50 text-slate-700 border-b border-slate-200'
          : 'bg-slate-900/45 text-slate-400 border-b border-[#233549]',

    tableBorder: theme === 'cozy-pixel' || theme === 'neubrutalism'
      ? 'border-black'
      : theme === 'terracotta'
        ? 'border-[#EADAC9]'
        : isLightTheme
          ? 'border-slate-200'
          : 'border-[#233549]',

    headerIcon: theme === 'cozy-pixel' || theme === 'neubrutalism'
      ? 'text-black'
      : theme === 'terracotta'
        ? 'text-[#E2725B]'
        : theme === 'light'
          ? 'text-violet-600'
          : theme === 'vivid-ledger'
            ? 'text-indigo-600'
            : 'text-[#3b82f6]', // dark

    aggCardBg: theme === 'cozy-pixel'
      ? 'bg-white border-2 border-[#4A4A4A] shadow-[3px_3px_0px_0px_#4A4A4A] rounded-none'
      : theme === 'neubrutalism'
        ? 'bg-white border-2 border-black shadow-[4px_4px_0px_0px_#000] rounded-none'
        : theme === 'terracotta'
          ? 'bg-[#FBEAE6] border border-[#E2725B]/25 rounded-2xl shadow-sm'
          : theme === 'light' || theme === 'vivid-ledger'
            ? 'bg-gradient-to-br from-[#f5f3ff] to-[#edd1ff]/30 border border-purple-200 rounded-2xl shadow-sm'
            : 'bg-gradient-to-br from-[#122237] to-[#122e47] border border-[#233549] rounded-2xl shadow-xl', // dark

    aggBoxBg: theme === 'cozy-pixel' || theme === 'neubrutalism'
      ? 'bg-slate-50 border-2 border-black rounded-none p-4'
      : theme === 'terracotta'
        ? 'bg-[#FFF8F4]/80 border border-[#EADAC9] rounded-xl p-4'
        : theme === 'light' || theme === 'vivid-ledger'
          ? 'bg-slate-50 border border-slate-205 rounded-xl p-4'
          : 'bg-slate-900/40 border border-[#233549] rounded-xl p-4', // dark
  };

  return (
    <div className="space-y-6 text-left">
      {/* Top Controls Board */}
      <div className={`flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-4 ${theme === 'neubrutalism' || theme === 'cozy-pixel' ? 'border-black' : theme === 'terracotta' ? 'border-[#EADAC9]' : 'border-[#233549]'}`}>
        <div>
          <h2 className={`text-xl font-black ${styles.textTitle} flex items-center gap-2`}>
            <Grid className={`w-5 h-5 ${styles.headerIcon}`} />
            <span>Yearly One-Year Budget Matrix</span>
          </h2>
          <p className={`text-xs ${styles.textMuted}`}>
            A complete calendar breakdown mapping target limits against actual expenditures securely.
          </p>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          <div className="flex items-center gap-1.5">
            <span className={`text-[11px] font-bold uppercase tracking-widest ${styles.textMuted}`}>Active Matrix Year</span>
            <select
              value={matrixYear}
              onChange={e => {
                const yr = Number(e.target.value);
                setMatrixYear(yr);
                setSelectedYear(yr);
              }}
              className={`${styles.selectInput} outline-none cursor-pointer focus:ring-1 focus:ring-blue-500/35`}
            >
              {[ -2, -1, 0, 1, 2].map(addY => {
                const yr = new Date().getFullYear() + addY;
                return <option key={yr} value={yr}>{yr}</option>;
              })}
            </select>
          </div>

          <button
            type="button"
            onClick={handleExportCSV}
            className={`${styles.buttonPrimary} text-xs font-bold py-2.5 px-4 flex items-center gap-2 transition`}
          >
            <Download className="w-3.5 h-3.5" />
            <span>Generate CSV Report</span>
          </button>
        </div>
      </div>

      {/* Interactive Explanation Box */}
      <div className={`${styles.explanationBg} flex items-start gap-4 shadow-xs`}>
        <Info className={`w-5 h-5 shrink-0 mt-0.5 ${styles.headerIcon}`} />
        <p className={`text-[11px] leading-relaxed ${styles.textBody}`}>
          <strong>How to Read the Grid:</strong> Each intersection cell details the planned <strong>Budget (B)</strong> limit in blue relative to the <strong>Actual Spending (A)</strong> compiled from actual ledger logs for that particular category in that month. Hovering over headings facilitates navigation. Click any month headers or select list dropdowns to configure deeper detail analysis views.
        </p>
      </div>

      {/* Main Budget Grid View */}
      <div className={`p-4 rounded-2xl ${styles.cardBg} shadow-sm overflow-hidden`}>
        <div className="overflow-x-auto scrollbar-thin">
          <table className="min-w-[1200px] w-full text-xs font-sans text-left border-collapse">
            <thead>
              <tr className={`${styles.tableHeaderBg} text-[10px] font-black uppercase tracking-wider`}>
                <th className="py-3 px-4 font-black">Category Name</th>
                {MONTH_NAMES.map((mName, idx) => (
                  <th 
                    key={mName} 
                    onClick={() => setSelectedMonth(idx)}
                    className={`py-3 px-2 text-center cursor-pointer transition uppercase font-black hover:text-[#3b82f6] ${
                      selectedMonth === idx 
                        ? (theme === 'neubrutalism' || theme === 'cozy-pixel' ? 'text-blue-600 bg-yellow-105 border-x-2 border-black' : 'text-blue-500 bg-blue-500/5 font-black border-x border-slate-300 dark:border-slate-800')
                        : ""
                    }`}
                  >
                    {mName.substring(0, 3)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rowsToRender.map((category) => (
                <tr key={category} className={`border-b ${theme === 'neubrutalism' || theme === 'cozy-pixel' ? 'border-black' : theme === 'terracotta' ? 'border-[#EADAC9]/60' : 'border-[#233549]/40'} ${styles.rowHover}`}>
                  <td className={`py-3.5 px-4 font-bold max-w-[180px] truncate ${styles.textTitle}`}>{category}</td>
                  {MONTH_NAMES.map((_, mIdx) => {
                    const { budget, actual, variance } = getCellMetrics(mIdx, category);
                    const isOver = actual > budget && budget > 0;
                    return (
                      <td 
                        key={`${category}-${mIdx}`} 
                        className={`py-2 px-1 text-center font-mono ${
                          selectedMonth === mIdx ? "bg-blue-500/5" : ""
                        }`}
                      >
                        <div className="flex flex-col items-center justify-center space-y-0.5 text-[9px]">
                          <span className={`${theme === 'terracotta' ? 'text-amber-700' : 'text-blue-500 dark:text-blue-400'} font-bold`}>B: {currencySymbol}{Math.round(budget)}</span>
                          <span className={`${isOver ? "text-rose-500 font-bold" : "text-emerald-500 font-semibold"}`}>
                            A: {currencySymbol}{Math.round(actual)}
                          </span>
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}

              {/* Total Summary Row */}
              <tr className={`${
                theme === 'cozy-pixel' || theme === 'neubrutalism'
                  ? 'bg-slate-150 text-black border-t-2 border-black'
                  : theme === 'terracotta'
                    ? 'bg-[#FCF2EA] text-[#2D2825] border-t-2 border-[#EADAC9]'
                    : isLightTheme
                      ? 'bg-slate-100 text-slate-800 border-t-2 border-slate-205'
                      : 'bg-slate-900/65 text-white border-t-2 border-[#233549]'
              } font-bold`}>
                <td className="py-4 px-4 uppercase font-black tracking-widest text-slate-500">Month Aggregate Net</td>
                {MONTH_NAMES.map((_, mIdx) => {
                  const { totalBudget, totalActual } = getMonthTotalMetrics(mIdx);
                  const isPositive = totalBudget - totalActual >= 0;
                  return (
                    <td 
                      key={`total-${mIdx}`} 
                      className={`py-3 px-1 text-center font-mono text-[9px] ${
                        selectedMonth === mIdx ? "bg-blue-500/10" : ""
                      }`}
                    >
                      <div className="flex flex-col items-center justify-center space-y-0.5 font-bold">
                        <span className="text-slate-500 font-semibold">{currencySymbol}{Math.round(totalBudget)}</span>
                        <span className={isPositive ? "text-emerald-500" : "text-rose-500"}>
                          {currencySymbol}{Math.round(totalActual)}
                        </span>
                      </div>
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Selected Month Detail Drilling Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Detail overview column */}
        <div className={`p-5 rounded-2xl ${styles.cardBg} space-y-4`}>
          <div className={`flex items-center justify-between border-b pb-3 ${theme === 'neubrutalism' || theme === 'cozy-pixel' ? 'border-black' : theme === 'terracotta' ? 'border-[#EADAC9]' : 'border-[#233549]'}`}>
            <div>
              <h3 className={`text-xs font-black uppercase tracking-widest flex items-center gap-1.5 ${styles.textTitle}`}>
                <Calendar className={`w-4 h-4 ${styles.headerIcon}`} />
                <span>Selected Month Detail Matrix View</span>
              </h3>
              <p className={`text-[11px] ${styles.textMuted}`}>Scoped to {MONTH_NAMES[selectedMonth]} {matrixYear}</p>
            </div>

            <div className="flex items-center gap-1.5">
              {isEditing ? (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={handleSaveEdits}
                    className="flex items-center gap-1 bg-emerald-500 hover:bg-emerald-600 text-slate-950 px-2 py-1 rounded text-[10px] font-black uppercase transition cursor-pointer font-bold"
                    title="Save Changes"
                  >
                    <Check className="w-3 h-3 font-black" />
                    <span>Save</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="flex items-center gap-1 bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 px-2 py-1 rounded text-[10px] font-black uppercase transition cursor-pointer font-bold"
                    title="Cancel"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={startEditing}
                  className="flex items-center gap-1 bg-indigo-50 hover:bg-indigo-150 dark:bg-slate-800 dark:hover:bg-slate-700 text-indigo-600 dark:text-emerald-400 border border-slate-200 dark:border-slate-800 px-2.5 py-1.5 rounded-lg text-[10px] font-bold uppercase transition cursor-pointer"
                  title="Modify Assigned Budget Amounts"
                >
                  <Edit2 className="w-3 h-3" />
                  <span>Edit</span>
                </button>
              )}

              {/* Quick switcher */}
              <select
                value={selectedMonth}
                onChange={e => {
                  setSelectedMonth(Number(e.target.value));
                  setIsEditing(false);
                }}
                className={`${styles.selectInput} outline-none cursor-pointer focus:ring-1 focus:ring-blue-500 text-[11px] px-2 py-1`}
              >
                {MONTH_NAMES.map((name, idx) => (
                  <option key={name} value={idx}>{name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Drill Table */}
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full text-xs text-left border-collapse font-sans">
              <thead>
                <tr className={`${styles.tableHeaderBg} text-[10px] font-black uppercase tracking-wider`}>
                  <th className="py-2.5 px-3">Category Name</th>
                  <th className="py-2.5 px-3 text-right">Budget Assigned</th>
                  <th className="py-2.5 px-3 text-right">Actual Outlay</th>
                  <th className="py-2.5 px-3 text-right">Variance</th>
                  <th className="py-2.5 px-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody>
                {rowsToRender.map(cat => {
                  const { budget: originalBudget, actual } = getCellMetrics(selectedMonth, cat);
                  const budget = isEditing && editAmounts[cat] !== undefined ? editAmounts[cat] : originalBudget;
                  const variance = budget - actual;
                  const isOver = actual > budget && budget > 0;
                  const isCalculated = cat === "Fixed Bills" || cat === "Envelope";

                  return (
                    <tr key={cat} className={`border-b ${theme === 'neubrutalism' || theme === 'cozy-pixel' ? 'border-black' : theme === 'terracotta' ? 'border-[#EADAC9]/50' : 'border-[#233549]/20'} ${styles.rowHover}`}>
                      <td className={`py-3 px-3 font-bold max-w-[150px] truncate ${styles.textTitle}`}>{cat}</td>
                      <td className="py-2 px-3 text-right font-mono font-bold">
                        {isEditing ? (
                          isCalculated ? (
                            <span className="text-[10px] text-slate-500 font-medium italic" title="Calculated from commitments/saving goals tab">
                              {cat === "Fixed Bills" ? "From Commitments" : "From Saving Goals"} ({currencySymbol}{budget.toFixed(2)})
                            </span>
                          ) : (
                            <div className="flex items-center justify-end gap-1">
                              <span className="text-slate-400 font-bold">{currencySymbol}</span>
                              <input
                                type="number"
                                value={editAmounts[cat] !== undefined ? editAmounts[cat] : ""}
                                onChange={(e) => {
                                  const val = parseFloat(e.target.value) || 0;
                                  setEditAmounts(prev => ({
                                    ...prev,
                                    [cat]: val
                                  }));
                                }}
                                className="bg-white dark:bg-[#0d1117] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-lg px-2 py-1 font-mono text-xs text-right w-20 focus:outline-none focus:border-indigo-500 font-extrabold"
                              />
                            </div>
                          )
                        ) : (
                          `${currencySymbol}${budget.toFixed(2)}`
                        )}
                      </td>
                      <td className={`py-3 px-3 text-right font-mono font-bold ${styles.textBody}`}>{currencySymbol}{actual.toFixed(2)}</td>
                      <td className={`py-3 px-3 text-right font-mono font-black ${variance >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                        {variance >= 0 ? "+" : ""}{currencySymbol}{variance.toFixed(2)}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <span className={`text-[10px] uppercase font-black tracking-wider px-2 py-0.5 rounded-md ${
                          budget === 0 
                            ? "bg-slate-100 dark:bg-slate-800 text-slate-400"
                            : isOver 
                              ? "bg-rose-500/10 text-rose-500 border border-rose-500/20" 
                              : "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20"
                        }`}>
                          {budget === 0 ? "Inactive" : isOver ? "Over Limit" : "Safe Zone"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Selected Month totals summary block card */}
        <div className={`p-5 rounded-2xl ${styles.aggCardBg} shadow-sm text-left flex flex-col justify-between space-y-4`}>
          <div className="space-y-4">
            <div>
              <h4 className={`text-xs font-black uppercase tracking-widest flex items-center gap-1.5 ${styles.textTitle}`}>
                <FileCheck className="w-4 h-4 text-blue-500" />
                <span>Aggregated Monthly Totals</span>
              </h4>
              <p className={`text-[10px] ${styles.textMuted} mt-1`}>Summary parameters scoped for {MONTH_NAMES[selectedMonth]} {matrixYear}.</p>
            </div>

            {(() => {
              const { totalBudget, totalActual, variance } = getMonthTotalMetrics(selectedMonth);
              const isOver = totalActual > totalBudget && totalBudget > 0;
              const percentUsed = totalBudget > 0 ? (totalActual / totalBudget) * 100 : 0;
              return (
                <div className="space-y-4">
                  {/* Item lines */}
                  <div className={`${styles.aggBoxBg} space-y-3`}>
                    <div className="flex items-center justify-between text-xs font-bold font-mono">
                      <span className={`uppercase text-[9px] tracking-wider ${styles.textMuted}`}>Total Month Budget</span>
                      <span className={`text-sm ${styles.textTitle}`}>{currencySymbol}{totalBudget.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                    </div>

                    <div className={`flex items-center justify-between text-xs font-bold font-mono border-t pt-2 ${theme === 'neubrutalism' || theme === 'cozy-pixel' ? 'border-black' : theme === 'terracotta' ? 'border-[#EADAC9]' : 'border-[#233549]/45'}`}>
                      <span className={`uppercase text-[9px] tracking-wider ${styles.textMuted}`}>Total Month Actual</span>
                      <span className={`text-sm ${styles.textTitle}`}>{currencySymbol}{totalActual.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                    </div>

                    <div className={`flex items-center justify-between text-xs font-bold font-mono border-t pt-2 ${theme === 'neubrutalism' || theme === 'cozy-pixel' ? 'border-black' : theme === 'terracotta' ? 'border-[#EADAC9]' : 'border-[#233549]/45'}`}>
                      <span className={`uppercase text-[9px] tracking-wider ${styles.textMuted}`}>Aggregate Net Balance</span>
                      <span className={`text-sm font-black ${variance >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                        {variance >= 0 ? "+" : ""}{currencySymbol}{variance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="space-y-1.5">
                    <div className={`flex justify-between items-center text-[10px] font-bold ${styles.textMuted}`}>
                      <span className="uppercase tracking-wider">Ceiling usage</span>
                      <span>{percentUsed.toFixed(1)}%</span>
                    </div>
                    <div className="w-full bg-slate-100 dark:bg-slate-900 rounded-full h-2 overflow-hidden border border-slate-200 dark:border-slate-800">
                      <div 
                        className={`h-full rounded-full transition-all duration-300 ${
                          isOver ? "bg-rose-500 animate-pulse" : "bg-blue-500"
                        }`} 
                        style={{ width: `${Math.min(100, percentUsed)}%` }}
                      />
                    </div>
                  </div>

                  {/* Message report banner */}
                  <div className={`p-3.5 rounded-xl text-[10px] leading-relaxed flex items-center gap-2 border ${
                    variance >= 0 
                      ? "bg-emerald-500/5 text-emerald-600 dark:text-emerald-300 border-emerald-500/15" 
                      : "bg-rose-500/5 text-rose-600 dark:text-rose-300 border-rose-500/15"
                  }`}>
                    {variance >= 0 ? (
                      <>
                        <TrendingUp className="w-4 h-4 text-emerald-500 shrink-0" />
                        <span>Excellent! You spent less than the budget ceilings in {MONTH_NAMES[selectedMonth]}. Keep scaling your wealth!</span>
                      </>
                    ) : (
                      <>
                        <TrendingDown className="w-4 h-4 text-rose-500 shrink-0" />
                        <span>Warning! Total expenditures exceed calculated monthly budget criteria. Check individual item lines to restore safe levels.</span>
                      </>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>

          <div className={`pt-2 text-center border-t mt-4 ${theme === 'neubrutalism' || theme === 'cozy-pixel' ? 'border-black' : theme === 'terracotta' ? 'border-[#EADAC9]' : 'border-[#233549]'}`}>
            <span className={`text-[8px] uppercase tracking-widest block font-bold ${styles.textMuted}`}>
              Multi-Month Matrix Reports 
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
