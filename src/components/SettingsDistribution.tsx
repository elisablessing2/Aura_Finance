import React from "react";
import { motion, AnimatePresence } from "motion/react";
import { Scale, Plus, Lock, Unlock, Edit2, Trash2, CalendarDays, RefreshCw, AlertCircle, Check, X, Archive, EyeOff } from "lucide-react";
import { BudgetRecommendation } from '../types';

interface SettingsDistributionProps {
  onBack: () => void;
  currencySymbol: string;
  totalMonthlyIncome: number;
  autoBalanceOnChange: boolean;
  setAutoBalanceOnChange: (val: boolean) => void;
  recommendations: BudgetRecommendation[];
  setRecommendations: (val: BudgetRecommendation[]) => void;
  lockedCategories: Record<string, boolean>;
  setLockedCategories: (val: Record<string, boolean>) => void;
  customCategories: string[];
  handleAddCustomCategory: (val: string, amount?: number, percentage?: number) => void;
  handleRemoveCustomCategory: (val: string) => void;
  fixedObligationsPct: number;
  totalFixedObligations: number;
  savingGoalsPct: number;
  totalSavingGoalsBudget: number;
  envelopePct: number;
  totalEnvelopeBudget: number;
  handleRenameCategory: (oldName: string, newName: string) => void;
  handlePercentageChange: (
    idx: number, 
    newPct: number, 
    customExclusions?: {
      excludeFixedObligations?: boolean;
      excludeSavingGoals?: boolean;
      excludeEnvelopeBudgets?: boolean;
      excludedCategories?: Record<string, boolean>;
    }
  ) => void;
  handleUpdateCategoryDetails?: (
    idx: number, 
    newName: string, 
    newPct: number, 
    customExclusions?: {
      excludeFixedObligations?: boolean;
      excludeSavingGoals?: boolean;
      excludeEnvelopeBudgets?: boolean;
      excludedCategories?: Record<string, boolean>;
    }
  ) => void;
  autoBalanceUnlocked: (
    idx?: number, 
    customList?: BudgetRecommendation[], 
    customExclusions?: {
      excludeFixedObligations?: boolean;
      excludeSavingGoals?: boolean;
      excludeEnvelopeBudgets?: boolean;
      excludedCategories?: Record<string, boolean>;
    }
  ) => void;
  editingCategoryIdx: number | null;
  setEditingCategoryIdx: (val: number | null) => void;
  editingCategoryInput: string;
  setEditingCategoryInput: (val: string) => void;
  setCurrentTab: (tab: any) => void;
  defaultRecommendations: BudgetRecommendation[];
  onSaveBudgetThisMonth: () => void;
  theme?: string;
  useDecimals?: boolean;
}

function ToggleSwitch({
  checked,
  onChange,
  label,
  id,
  size = "md"
}: {
  checked: boolean;
  onChange: (val: boolean) => void;
  label?: string;
  id?: string;
  size?: "sm" | "md";
}) {
  return (
    <div className="inline-flex items-center gap-1.5 select-none shrink-0">
      {label && (
        <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">
          {label}
        </span>
      )}
      <button
        type="button"
        id={id}
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex shrink-0 items-center rounded-full transition-colors duration-200 focus:outline-none cursor-pointer ${
          size === "sm" ? "h-4.5 w-8" : "h-5 w-9"
        } ${
          checked 
            ? 'bg-amber-500 dark:bg-amber-500 shadow-xs' 
            : 'bg-slate-300 dark:bg-slate-700'
        }`}
        title={checked ? "Excluded from budget calculation" : "Include in budget calculation"}
      >
        <span
          className={`inline-block rounded-full bg-white shadow-xs transition-transform duration-200 ${
            size === "sm" ? "h-3 w-3" : "h-3.5 w-3.5"
          } ${
            checked 
              ? (size === "sm" ? 'translate-x-4' : 'translate-x-4.5') 
              : 'translate-x-0.5'
          }`}
        />
      </button>
    </div>
  );
}

export default function SettingsDistribution({
  onBack,
  currencySymbol,
  totalMonthlyIncome,
  autoBalanceOnChange,
  setAutoBalanceOnChange,
  recommendations,
  setRecommendations,
  lockedCategories,
  setLockedCategories,
  customCategories,
  handleAddCustomCategory,
  handleRemoveCustomCategory,
  fixedObligationsPct,
  totalFixedObligations,
  savingGoalsPct,
  totalSavingGoalsBudget,
  envelopePct,
  totalEnvelopeBudget,
  handleRenameCategory,
  handlePercentageChange,
  handleUpdateCategoryDetails,
  autoBalanceUnlocked,
  editingCategoryIdx,
  setEditingCategoryIdx,
  editingCategoryInput,
  setEditingCategoryInput,
  setCurrentTab,
  defaultRecommendations,
  onSaveBudgetThisMonth,
  theme = "dark",
  useDecimals = true
}: SettingsDistributionProps) {
  const [newCatName, setNewCatName] = React.useState("");
  const [newCatAmount, setNewCatAmount] = React.useState<number | "">("");
  const [newCatPct, setNewCatPct] = React.useState<number | "">("");

  // Modal States for Category Edit popup form
  const [modalOpenIdx, setModalOpenIdx] = React.useState<number | null>(null);
  const [modalName, setModalName] = React.useState("");
  const [modalAmount, setModalAmount] = React.useState<string>("");
  const [modalPercentage, setModalPercentage] = React.useState<string>("");

  // Core Sections Exclusion Toggles State
  const [excludeFixedObligations, setExcludeFixedObligations] = React.useState<boolean>(() => {
    try { return localStorage.getItem("aura_exclude_fixed_obligations") === "true"; } catch { return false; }
  });
  const [excludeSavingGoals, setExcludeSavingGoals] = React.useState<boolean>(() => {
    try { return localStorage.getItem("aura_exclude_saving_goals") === "true"; } catch { return false; }
  });
  const [excludeEnvelopeBudgets, setExcludeEnvelopeBudgets] = React.useState<boolean>(() => {
    try { return localStorage.getItem("aura_exclude_envelope_budgets") === "true"; } catch { return false; }
  });

  // Category-Level Exclusion Toggles State
  const [excludedCategories, setExcludedCategories] = React.useState<Record<string, boolean>>(() => {
    try {
      const stored = localStorage.getItem("aura_excluded_categories");
      return stored ? JSON.parse(stored) : {};
    } catch {
      return {};
    }
  });

  const toggleExcludeFixedObligations = (val: boolean) => {
    setExcludeFixedObligations(val);
    try { localStorage.setItem("aura_exclude_fixed_obligations", String(val)); } catch {}
    if (autoBalanceOnChange) {
      autoBalanceUnlocked(undefined, recommendations, {
        excludeFixedObligations: val,
        excludeSavingGoals,
        excludeEnvelopeBudgets,
        excludedCategories
      });
    }
  };

  const toggleExcludeSavingGoals = (val: boolean) => {
    setExcludeSavingGoals(val);
    try { localStorage.setItem("aura_exclude_saving_goals", String(val)); } catch {}
    if (autoBalanceOnChange) {
      autoBalanceUnlocked(undefined, recommendations, {
        excludeFixedObligations,
        excludeSavingGoals: val,
        excludeEnvelopeBudgets,
        excludedCategories
      });
    }
  };

  const toggleExcludeEnvelopeBudgets = (val: boolean) => {
    setExcludeEnvelopeBudgets(val);
    try { localStorage.setItem("aura_exclude_envelope_budgets", String(val)); } catch {}
    if (autoBalanceOnChange) {
      autoBalanceUnlocked(undefined, recommendations, {
        excludeFixedObligations,
        excludeSavingGoals,
        excludeEnvelopeBudgets: val,
        excludedCategories
      });
    }
  };

  const toggleExcludeCategory = (categoryName: string) => {
    setExcludedCategories(prev => {
      const next = { ...prev, [categoryName]: !prev[categoryName] };
      try { localStorage.setItem("aura_excluded_categories", JSON.stringify(next)); } catch {}
      if (autoBalanceOnChange) {
        autoBalanceUnlocked(undefined, recommendations, {
          excludeFixedObligations,
          excludeSavingGoals,
          excludeEnvelopeBudgets,
          excludedCategories: next
        });
      }
      return next;
    });
  };

  // Effective Section Values (0% if excluded from budget calculation)
  const effectiveFixedObligationsPct = excludeFixedObligations ? 0 : fixedObligationsPct;
  const effectiveFixedObligationsAmt = excludeFixedObligations ? 0 : totalFixedObligations;

  const effectiveSavingGoalsPct = excludeSavingGoals ? 0 : savingGoalsPct;
  const effectiveSavingGoalsAmt = excludeSavingGoals ? 0 : totalSavingGoalsBudget;

  const effectiveEnvelopePct = excludeEnvelopeBudgets ? 0 : envelopePct;
  const effectiveEnvelopeAmt = excludeEnvelopeBudgets ? 0 : totalEnvelopeBudget;

  // Display Recommendations array: Excluded items automatically sorted to the very end of the list
  const displayRecommendations = React.useMemo(() => {
    return recommendations
      .map((rec, originalIdx) => ({ rec, originalIdx }))
      .sort((a, b) => {
        const aExcluded = !!excludedCategories[a.rec.category];
        const bExcluded = !!excludedCategories[b.rec.category];
        if (aExcluded === bExcluded) {
          return a.originalIdx - b.originalIdx;
        }
        return aExcluded ? 1 : -1;
      });
  }, [recommendations, excludedCategories]);

  const handleSaveModal = () => {
    if (modalOpenIdx !== null) {
      const parsedPct = parseFloat(modalPercentage) || 0;
      const exclusions = { excludeFixedObligations, excludeSavingGoals, excludeEnvelopeBudgets, excludedCategories };
      if (handleUpdateCategoryDetails) {
        handleUpdateCategoryDetails(modalOpenIdx, modalName, parsedPct, exclusions);
      } else {
        const oldRec = recommendations[modalOpenIdx];
        if (modalName.trim() !== "" && modalName !== oldRec.category) {
          handleRenameCategory(oldRec.category, modalName);
        }
        handlePercentageChange(modalOpenIdx, parsedPct, exclusions);
        if (autoBalanceOnChange) {
          autoBalanceUnlocked(modalOpenIdx, undefined, exclusions);
        }
      }
      setModalOpenIdx(null);
    }
  };

  const onAmountChangeInModal = (valStr: string) => {
    setModalAmount(valStr);
    const numericAmt = parseFloat(valStr);
    if (!isNaN(numericAmt)) {
      const income = totalMonthlyIncome || 1;
      const derivedPct = (numericAmt / income) * 100;
      setModalPercentage(derivedPct.toFixed(4));
    } else {
      setModalPercentage("");
    }
  };

  const onPercentageChangeInModal = (valStr: string) => {
    setModalPercentage(valStr);
    const numericPct = parseFloat(valStr);
    if (!isNaN(numericPct)) {
      const income = totalMonthlyIncome || 0;
      const derivedAmt = (numericPct / 100) * income;
      setModalAmount(derivedAmt.toFixed(2));
    } else {
      setModalAmount("");
    }
  };

  const handleAmountChange = (valStr: string) => {
    const amt = valStr === '' ? '' : Number(valStr);
    setNewCatAmount(amt);
    if (amt === '') {
      setNewCatPct('');
    } else {
      const income = totalMonthlyIncome || 1;
      setNewCatPct(Math.round((amt / income) * 1000) / 10);
    }
  };

  const handlePctChange = (valStr: string) => {
    const pct = valStr === '' ? '' : Number(valStr);
    setNewCatPct(pct);
    if (pct === '') {
      setNewCatAmount('');
    } else {
      const income = totalMonthlyIncome || 0;
      setNewCatAmount(Math.round((pct / 100) * income));
    }
  };

  const handleAutoAssign = () => {
    const income = totalMonthlyIncome || 1000;
    const allocated = recommendations.reduce((sum, r) => sum + r.percentage, 0) + fixedObligationsPct + savingGoalsPct + envelopePct;
    const remaining = 100 - allocated;
    let optPct = 10;
    if (remaining > 0) {
      optPct = Math.max(5, Math.min(15, Math.floor(remaining)));
    }
    setNewCatPct(optPct);
    setNewCatAmount(Math.round((optPct / 100) * income));
  };

  const getDistributionThemeStyles = () => {
    switch (theme) {
      case 'neubrutalism':
        return {
          card: "bg-white border-2 border-black text-black shadow-[4px_4px_0px_0px_#000] rounded-none p-5 space-y-4",
          headerText: "text-black font-black uppercase tracking-widest flex items-center gap-1.5",
          borderLine: "border-b-2 border-black pb-2",
          inputName: "flex-1 bg-white border-2 border-black text-xs text-black font-bold rounded-none px-3 py-2 outline-none focus:ring-0 placeholder-neutral-500",
          inputNum: "w-full bg-white border-2 border-black text-xs text-black rounded-none px-2.5 py-1.5 font-mono font-bold outline-none focus:ring-0",
          addBtn: "bg-[#F8E14B] hover:bg-[#e2ce44] text-black font-black text-xs py-2 px-4 rounded-none border-2 border-black shadow-[2px_2px_0px_0px_#000] cursor-pointer transition shrink-0",
          itemRow: "flex justify-between items-center text-xs p-2.5 bg-white rounded-none border-2 border-black text-black font-bold shadow-[2px_2px_0px_0px_#000]",
          helperCard: "bg-[#FCF5EB] p-3.5 rounded-none border-2 border-black flex flex-wrap items-center justify-between gap-3 text-xs shadow-[2px_2px_0px_0px_#000] text-black font-bold",
          helperBtn: "px-2.5 py-1.5 bg-white hover:bg-neutral-100 text-black font-black rounded-none border-2 border-black shadow-[2px_2px_0px_0px_#000] cursor-pointer transition flex items-center gap-1 shrink-0 text-[10px]",
          helperBtnReset: "px-2.5 py-1.5 bg-rose-450 hover:bg-rose-500 text-black font-black rounded-none border-2 border-black shadow-[2px_2px_0px_0px_#000] cursor-pointer transition shrink-0 text-[10px]",
          helperBtnDefault: "px-2.5 py-1.5 bg-[#F8E14B] hover:bg-[#e2ce44] text-black font-black rounded-none border-2 border-black shadow-[2px_2px_0px_0px_#000] cursor-pointer transition shrink-0 flex items-center gap-1 text-[10px]",
          helperBtnUnlock: "px-2.5 py-1.5 bg-zinc-200 hover:bg-zinc-300 text-black font-black rounded-none border-2 border-black shadow-[2px_2px_0px_0px_#000] cursor-pointer transition shrink-0 text-[10px]"
        };
      case 'cozy-pixel':
        return {
          card: "bg-white border-2 border-[#4A4A4A] text-[#4A4A4A] rounded-none p-5 space-y-4",
          headerText: "text-[#4A4A4A] font-bold uppercase tracking-widest flex items-center gap-1.5",
          borderLine: "border-b-2 border-[#4A4A4A]/20 pb-2",
          inputName: "flex-1 bg-[#FAF5FF] border-2 border-[#4A4A4A] text-xs text-[#4A4A4A] font-bold rounded-none px-3 py-2 outline-none",
          inputNum: "w-full bg-[#FAF5FF] border-2 border-[#4A4A4A] text-xs text-[#4A4A4A] rounded-none px-2.5 py-1.5 font-mono font-bold outline-none",
          addBtn: "bg-[#D4BFFF] hover:bg-[#c2aaeb] text-[#4A4A4A] font-bold text-xs py-2 px-4 rounded-none border-2 border-[#4A4A4A] cursor-pointer transition shrink-0",
          itemRow: "flex justify-between items-center text-xs p-2.5 bg-purple-50 rounded-none border border-[#4A4A4A]/30 text-[#4A4A4A]",
          helperCard: "bg-white p-3.5 rounded-none border-2 border-[#4A4A4A] flex flex-wrap items-center justify-between gap-3 text-xs text-[#4A4A4A] font-bold",
          helperBtn: "px-2.5 py-1.5 bg-[#D4BFFF] hover:bg-[#c2aaeb] text-[#4A4A4A] font-bold rounded-none border-2 border-[#4A4A4A] cursor-pointer transition flex items-center gap-1 shrink-0 text-[10px]",
          helperBtnReset: "px-2.5 py-1.5 bg-white hover:bg-purple-50 text-[#4A4A4A] font-bold rounded-none border-2 border-[#4A4A4A] cursor-pointer transition shrink-0 text-[10px]",
          helperBtnDefault: "px-2.5 py-1.5 bg-[#D4BFFF] hover:bg-[#c2aaeb] text-[#4A4A4A] font-bold rounded-none border-2 border-[#4A4A4A] cursor-pointer transition shrink-0 flex items-center gap-1 text-[10px]",
          helperBtnUnlock: "px-2.5 py-1.5 bg-white hover:bg-purple-50 text-[#4A4A4A] font-bold rounded-none border-2 border-[#4A4A4A] cursor-pointer transition shrink-0 text-[10px]"
        };
      case 'terracotta':
        return {
          card: "bg-[#FCF5EB] border border-[#EADAC9] text-[#2D2825] rounded-2xl shadow-md p-5 space-y-4",
          headerText: "text-[#2D2825] font-extrabold uppercase tracking-widest flex items-center gap-1.5",
          borderLine: "border-b border-[#EADAC9]/50 pb-2",
          inputName: "flex-1 bg-white border border-[#EADAC9] text-xs text-[#2D2825] rounded-xl px-3 py-2 outline-none focus:border-[#E2725B]",
          inputNum: "w-full bg-white border border-[#EADAC9] text-xs text-[#2D2825] rounded-xl px-2.5 py-1.5 font-mono font-bold outline-none focus:border-[#E2725B]",
          addBtn: "bg-[#E2725B] hover:bg-[#d0614a] text-white font-bold text-xs py-2 px-4 rounded-xl cursor-pointer transition shrink-0 shadow-sm",
          itemRow: "flex justify-between items-center text-xs p-2.5 bg-white rounded-xl border border-[#EADAC9]/60 text-[#2D2825]",
          helperCard: "bg-white p-3.5 rounded-xl border border-[#EADAC9]/80 flex flex-wrap items-center justify-between gap-3 text-xs text-[#2D2825] font-semibold",
          helperBtn: "px-3 py-1.5 bg-[#FCF2EA] hover:bg-[#f3e4d7] text-[#2D2825] font-bold rounded-xl border border-[#EADAC9] cursor-pointer transition flex items-center gap-1 shrink-0 text-[10px]",
          helperBtnReset: "px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold rounded-xl border border-rose-200 cursor-pointer transition shrink-0 text-[10px]",
          helperBtnDefault: "px-3 py-1.5 bg-[#E2725B] hover:bg-[#d0614a] text-white font-bold rounded-xl border border-[#E2725B]/20 cursor-pointer transition shrink-0 flex items-center gap-1 text-[10px]",
          helperBtnUnlock: "px-3 py-1.5 bg-[#FCF2EA] hover:bg-[#f3e4d7] text-[#2D2825] font-bold rounded-xl border border-[#EADAC9] cursor-pointer transition shrink-0 text-[10px]"
        };
      case 'vivid-ledger':
        return {
          card: "bg-white border border-indigo-100/80 text-slate-900 rounded-2xl shadow-md p-5 space-y-4",
          headerText: "text-slate-900 font-extrabold uppercase tracking-widest flex items-center gap-1.5",
          borderLine: "border-b border-indigo-50/50 pb-2",
          inputName: "flex-1 bg-slate-50 border border-slate-200 text-xs text-slate-900 rounded-xl px-3 py-2 outline-none focus:border-indigo-550",
          inputNum: "w-full bg-slate-50 border border-slate-200 text-xs text-slate-900 rounded-xl px-2.5 py-1.5 font-mono font-bold outline-none focus:border-indigo-550",
          addBtn: "bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-2 px-4 rounded-xl cursor-pointer transition shrink-0",
          itemRow: "flex justify-between items-center text-xs p-2.5 bg-slate-50/60 rounded-xl border border-slate-100/80 text-slate-800",
          helperCard: "bg-indigo-50/10 p-3.5 rounded-xl border border-indigo-105/40 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-805 font-semibold",
          helperBtn: "px-2.5 py-1.5 bg-indigo-50/50 hover:bg-indigo-50/80 text-indigo-650 font-bold rounded-xl border border-indigo-100/60 cursor-pointer transition flex items-center gap-1 shrink-0 text-[10px]",
          helperBtnReset: "px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-xl border border-slate-200 cursor-pointer transition shrink-0 text-[10px]",
          helperBtnDefault: "px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl cursor-pointer transition shrink-0 flex items-center gap-1 text-[10px]",
          helperBtnUnlock: "px-2.5 py-1.5 bg-slate-50 hover:bg-slate-105 text-slate-655 font-bold rounded-xl border border-slate-200 cursor-pointer transition shrink-0 text-[10px]"
        };
      case 'light':
        return {
          card: "bg-white border border-slate-200 text-slate-850 rounded-2xl shadow-sm p-5 space-y-4",
          headerText: "text-slate-900 font-extrabold uppercase tracking-widest flex items-center gap-1.5",
          borderLine: "border-b border-slate-100 pb-2",
          inputName: "flex-1 bg-slate-50 border border-slate-200 text-xs text-slate-900 rounded-xl px-3 py-2 outline-none focus:border-violet-500",
          inputNum: "w-full bg-slate-50 border border-slate-200 text-xs text-slate-900 rounded-xl px-2.5 py-1.5 font-mono font-bold outline-none focus:border-violet-500",
          addBtn: "bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs py-2 px-4 rounded-xl cursor-pointer transition shrink-0 shadow-sm",
          itemRow: "flex justify-between items-center text-xs p-2.5 bg-slate-50/80 rounded-xl border border-slate-200 text-slate-850",
          helperCard: "bg-slate-50/60 p-3.5 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-700 font-semibold",
          helperBtn: "px-2.5 py-1.5 bg-white hover:bg-slate-50 text-slate-700 font-bold rounded-xl border border-slate-200 cursor-pointer transition flex items-center gap-1 shrink-0 text-[10px]",
          helperBtnReset: "px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-[#df3c3c] font-bold rounded-xl border border-rose-200 cursor-pointer transition shrink-0 text-[10px]",
          helperBtnDefault: "px-2.5 py-1.5 bg-violet-600 hover:bg-violet-700 text-white font-bold rounded-xl cursor-pointer transition shrink-0 flex items-center gap-1 text-[10px]",
          helperBtnUnlock: "px-2.5 py-1.5 bg-white hover:bg-slate-50 text-slate-500 border border-slate-200 font-semibold rounded-xl cursor-pointer transition shrink-0 text-[10px]"
        };
      default:
        return {
          card: "bg-white dark:bg-[#161B22] p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-4",
          headerText: "text-slate-655 dark:text-slate-300 uppercase tracking-widest flex items-center gap-1.5",
          borderLine: "border-b border-slate-100 dark:border-slate-800 pb-2",
          inputName: "flex-1 bg-white dark:bg-[#0A0B0E] border border-slate-205 dark:border-slate-700 text-xs text-slate-850 dark:text-white rounded-xl px-3 py-2 focus:outline-none focus:border-emerald-500/50",
          inputNum: "w-full bg-white dark:bg-[#0A0B0E] border border-slate-205 dark:border-slate-700 text-xs text-slate-850 dark:text-white rounded-xl px-2.5 py-1.5 focus:outline-none focus:border-emerald-500/50 font-mono font-bold",
          addBtn: "bg-emerald-500 hover:bg-emerald-600 text-[#0A0B0E] font-bold text-xs py-2 px-4 rounded-xl cursor-pointer transition shrink-0",
          itemRow: "flex justify-between items-center text-xs p-2.5 bg-slate-50 dark:bg-slate-900/65 rounded-xl border border-slate-200 dark:border-slate-800/80",
          helperCard: "bg-slate-950/40 p-3.5 rounded-xl border border-slate-850 flex flex-wrap items-center justify-between gap-3 text-xs shadow-sm",
          helperBtn: "px-2.5 py-1.5 bg-slate-900 border border-slate-800 hover:border-slate-705 text-slate-300 font-extrabold rounded-lg hover:text-slate-100 cursor-pointer transition flex items-center gap-1 shrink-0 text-[10px]",
          helperBtnReset: "px-2.5 py-1.5 bg-slate-900 border border-slate-800 hover:border-slate-705 text-slate-350 font-extrabold rounded-lg hover:text-slate-100 cursor-pointer transition shrink-0 text-[10px]",
          helperBtnDefault: "px-2.5 py-1.5 bg-slate-900 border border-[#161B22] hover:border-slate-707 hover:text-emerald-300 text-emerald-400 font-extrabold rounded-lg cursor-pointer transition shrink-0 flex items-center gap-1 text-[10px]",
          helperBtnUnlock: "px-2.5 py-1.5 bg-slate-900 border border-[#161B22] hover:border-slate-705 text-slate-400 font-extrabold rounded-lg cursor-pointer transition shrink-0 text-[10px]"
        };
    }
  };

  const getModalThemeStyles = () => {
    switch (theme) {
      case 'neubrutalism':
        return {
          container: "bg-white border-3 border-black text-black shadow-[6px_6px_0px_0px_#000] rounded-none",
          headerText: "text-black font-black uppercase text-xs sm:text-sm flex items-center gap-2",
          headerBorder: "border-b-3 border-black pb-3 mb-4",
          label: "text-[10px] uppercase font-mono font-black text-black/90",
          input: "w-full bg-white border-2 border-black text-xs text-black font-extrabold rounded-none px-3.5 py-2.5 font-mono outline-none focus:ring-0",
          warningBox: "bg-[#F8E14B]/30 border-2 border-black p-2 rounded-none text-black text-[10px] italic font-bold",
          footerBorder: "pt-4 border-t-3 border-black mt-5 grid grid-cols-2 gap-2.5 sm:flex sm:justify-end sm:gap-3",
          btnCancel: "px-3 py-1.5 bg-white hover:bg-neutral-100 text-black border-2 border-black rounded-none font-bold uppercase transition active:translate-y-0.5 flex items-center justify-center gap-1.5 whitespace-nowrap flex-nowrap",
          btnSave: "px-3.5 py-1.5 bg-[#8fc122] hover:bg-[#80af1d] text-black border-2 border-black rounded-none font-black uppercase transition active:translate-y-0.5 flex items-center justify-center gap-1.5 whitespace-nowrap flex-nowrap"
        };
      case 'cozy-pixel':
        return {
          container: "bg-white border-2 border-[#4A4A4A] text-[#4A4A4A] rounded-none",
          headerText: "text-[#4A4A4A] font-bold uppercase tracking-wider text-xs flex items-center gap-2",
          headerBorder: "border-b-2 border-[#4A4A4A]/20 pb-3 mb-4",
          label: "text-[10px] uppercase font-bold text-[#4A4A4A]/80",
          input: "w-full bg-[#FAF5FF] border-2 border-[#4A4A4A] text-xs text-[#4A4A4A] font-bold rounded-none px-3.5 py-2.5 font-mono outline-none",
          warningBox: "bg-purple-50 border border-[#4A4A4A]/30 p-2 rounded-none text-[#4A4A4A] text-[10px] italic font-semibold",
          footerBorder: "pt-4 border-t-2 border-[#4A4A4A]/20 mt-5 grid grid-cols-2 gap-2.5 sm:flex sm:justify-end sm:gap-3",
          btnCancel: "px-3 py-1.5 bg-white hover:bg-neutral-50 text-[#4A4A4A] border-2 border-[#4A4A4A] rounded-none font-bold uppercase transition active:scale-95 flex items-center justify-center gap-1.5 whitespace-nowrap flex-nowrap",
          btnSave: "px-3.5 py-1.5 bg-[#D4BFFF] hover:bg-[#c2aaeb] text-[#4A4A4A] border-2 border-[#4A4A4A] rounded-none font-bold uppercase transition active:scale-95 flex items-center justify-center gap-1.5 whitespace-nowrap flex-nowrap"
        };
      case 'terracotta':
        return {
          container: "bg-[#FFF8F4] text-[#2D2825] border border-orange-200 rounded-2xl shadow-xl",
          headerText: "text-[#E2725B] font-extrabold uppercase text-xs sm:text-sm tracking-wider flex items-center gap-2",
          headerBorder: "border-b border-orange-100 pb-3 mb-4",
          label: "text-[10px] uppercase tracking-wider text-[#2D2825]/70 font-semibold",
          input: "w-full bg-white border border-orange-100 text-xs text-[#2D2825] rounded-xl px-3.5 py-2.5 outline-none font-mono focus:border-[#E2725B]",
          warningBox: "bg-orange-500/5 border border-orange-500/10 p-2.5 rounded-xl text-[#E2725B] text-[10px] italic",
          footerBorder: "pt-4 border-t border-orange-100 mt-5 grid grid-cols-2 gap-2.5 sm:flex sm:justify-end sm:gap-3",
          btnCancel: "px-3 py-1.5 bg-white hover:bg-stone-50 border border-orange-200 text-stone-600 rounded-xl transition font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap flex-nowrap",
          btnSave: "px-3.5 py-1.5 bg-[#E2725B] hover:bg-[#d0614a] text-white rounded-xl transition font-bold flex items-center justify-center gap-1.5 whitespace-nowrap flex-nowrap"
        };
      case 'vivid-ledger':
        return {
          container: "bg-white text-slate-800 border border-slate-200 rounded-2xl shadow-xl",
          headerText: "text-indigo-600 font-extrabold uppercase text-xs sm:text-sm tracking-wider flex items-center gap-2",
          headerBorder: "border-b border-slate-100 pb-3 mb-4",
          label: "text-[10px] uppercase tracking-wider text-slate-500 font-bold",
          input: "w-full bg-slate-50 border border-slate-200 text-xs text-slate-900 rounded-xl px-3.5 py-2.5 outline-none font-mono focus:border-indigo-500",
          warningBox: "bg-[#BEF264]/5 border border-[#BEF264]/20 p-2.5 rounded-xl text-indigo-600 text-[10px] italic",
          footerBorder: "pt-4 border-t border-slate-100 mt-5 grid grid-cols-2 gap-2.5 sm:flex sm:justify-end sm:gap-3",
          btnCancel: "px-3 py-1.5 bg-slate-105 hover:bg-slate-200 text-slate-700 rounded-xl transition font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap flex-nowrap",
          btnSave: "px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl transition shadow-sm font-bold flex items-center justify-center gap-1.5 whitespace-nowrap flex-nowrap"
        };
      case 'midnight-pastel':
        return {
          container: "bg-[#181524] text-[#E6E1E5] border border-[#72E1D1]/30 rounded-2xl shadow-2xl",
          headerText: "text-[#72E1D1] font-black uppercase text-xs sm:text-sm tracking-wider flex items-center gap-2",
          headerBorder: "border-b border-[#72E1D1]/10 pb-3 mb-4",
          label: "text-[10px] uppercase tracking-wider text-[#E6E1E5]/60 font-bold",
          input: "w-full bg-[#0D0A13] border border-[#72E1D1]/20 text-xs text-white rounded-xl px-3.5 py-2.5 font-mono focus:ring-1 focus:ring-[#72E1D1] outline-none",
          warningBox: "bg-[#6C5CE7]/10 border border-[#72E1D1]/10 p-2.5 rounded-xl text-[#72E1D1] text-[10px] italic",
          footerBorder: "pt-4 border-t border-[#72E1D1]/10 mt-5 grid grid-cols-2 gap-2.5 sm:flex sm:justify-end sm:gap-3",
          btnCancel: "px-3 py-1.5 bg-[#181524] hover:bg-[#252033] text-slate-300 border border-slate-700 rounded-xl transition flex items-center justify-center gap-1.5 whitespace-nowrap flex-nowrap",
          btnSave: "px-3.5 py-1.5 bg-[#6C5CE7] hover:bg-[#5a4bc0] text-white border border-[#72E1D1]/20 rounded-xl font-bold transition flex items-center justify-center gap-1.5 whitespace-nowrap flex-nowrap"
        };
      case 'light':
        return {
          container: "bg-white text-slate-800 border border-slate-200 rounded-2xl shadow-lg",
          headerText: "text-violet-600 font-bold uppercase text-xs sm:text-sm tracking-wider flex items-center gap-2",
          headerBorder: "border-b border-slate-100 pb-3 mb-4",
          label: "text-[10px] uppercase tracking-wider text-slate-500 font-bold",
          input: "w-full bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-xl px-3.5 py-2.5 font-mono focus:border-violet-500 outline-none",
          warningBox: "bg-slate-50 border border-slate-150 p-2.5 rounded-xl text-slate-500 text-[10px] italic",
          footerBorder: "pt-4 border-t border-slate-100 mt-5 grid grid-cols-2 gap-2.5 sm:flex sm:justify-end sm:gap-3",
          btnCancel: "px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap flex-nowrap",
          btnSave: "px-3.5 py-1.5 bg-violet-600 hover:bg-violet-700 text-white rounded-xl transition font-bold flex items-center justify-center gap-1.5 whitespace-nowrap flex-nowrap"
        };
      default: // Dark and system defaults
        return {
          container: "bg-[#181D26] text-white border-slate-700/80 rounded-2xl shadow-2xl",
          headerText: "text-emerald-450 font-black uppercase text-xs sm:text-sm tracking-widest flex items-center gap-2",
          headerBorder: "border-b border-slate-800 pb-3 mb-4",
          label: "text-[10px] uppercase tracking-widest text-slate-400 font-bold",
          input: "w-full bg-[#0D1117] border border-slate-700 text-white text-xs rounded-xl px-3.5 py-2.5 font-mono focus:border-emerald-500 outline-none",
          warningBox: "bg-slate-900/60 border border-slate-850 p-2.5 rounded-xl text-slate-400 text-[10px] italic",
          footerBorder: "pt-4 border-t border-slate-800 mt-5 grid grid-cols-2 gap-2.5 sm:flex sm:justify-end sm:gap-3",
          btnCancel: "px-3 py-1.5 border border-slate-705 bg-[#161B22] hover:bg-slate-850 text-slate-355 rounded-xl transition flex items-center justify-center gap-1.5 whitespace-nowrap flex-nowrap",
          btnSave: "px-3.5 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-xl transition font-bold flex items-center justify-center gap-1.5 whitespace-nowrap flex-nowrap"
        };
    }
  };

  const getStickyContainerStyle = () => {
    switch (theme) {
      case 'neubrutalism':
        return "bg-white border-3 border-black p-3.5 shadow-[4px_4px_0px_0px_#000] rounded-none";
      case 'cozy-pixel':
        return "bg-white border-2 border-[#4A4A4A] p-3 rounded-none shadow-md";
      case 'terracotta':
        return "bg-[#FCF5EB] border border-[#EADAC9] rounded-2xl p-3.5 shadow-lg";
      case 'vivid-ledger':
        return "bg-white border border-slate-200 rounded-2xl p-3.5 shadow-lg text-slate-800";
      case 'midnight-pastel':
        return "bg-[#181524] border border-[#72E1D1]/20 rounded-2xl p-3.5 shadow-xl text-white";
      case 'light':
        return "bg-white border border-slate-200 rounded-2xl p-3.5 shadow-lg text-slate-800";
      default:
        return "bg-[#181D26] border border-slate-800 rounded-2xl p-3.5 shadow-xl text-white";
    }
  };

  const getSliderCardStyle = (isLocked: boolean) => {
    if (theme === 'neubrutalism') {
      return isLocked 
        ? 'border-2 border-black bg-neutral-100 rounded-none text-neutral-500 opacity-75 shadow-[1px_1px_0px_0px_#000] p-4 space-y-3 relative group transition-all'
        : 'border-2 border-black bg-white rounded-none text-black font-semibold shadow-[2px_2px_0px_0px_#000] p-4 space-y-3 relative group transition-all';
    }
    if (theme === 'cozy-pixel') {
      return isLocked
        ? 'border-2 border-[#4A4A4A] bg-[#FAF5FF] rounded-none opacity-75 p-4 space-y-3 relative group transition-all'
        : 'border-2 border-[#4A4A4A] bg-white rounded-none text-[#4A4A4A] p-4 space-y-3 relative group transition-all';
    }
    return isLocked
      ? "bg-white dark:bg-slate-950/45 border-slate-150 dark:border-slate-950 text-slate-500 opacity-75 border rounded-xl p-4 transition-all space-y-3 relative group"
      : "bg-white dark:bg-slate-900/30 border-slate-205 dark:border-slate-800/60 hover:bg-slate-50 dark:hover:bg-slate-900/50 font-medium border rounded-xl p-4 transition-all space-y-3 relative group";
  };

  const dStyle = getDistributionThemeStyles();
  const mStyle = getModalThemeStyles();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-205 dark:border-slate-800 pb-4">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1.5 text-[11px] font-bold text-slate-605 dark:text-slate-350 hover:text-emerald-600 dark:hover:text-emerald-400 bg-slate-100 dark:bg-slate-900 border border-slate-205 dark:border-slate-800 px-3 py-2 rounded-xl cursor-pointer transition shadow-sm"
          >
            ← Back
          </button>
          <h2 className="text-sm sm:text-base font-black text-slate-905 dark:text-white uppercase tracking-wider flex items-center gap-1.5 font-sans">
            <Scale className="h-4 w-4 text-emerald-505" />
            <span>Plan Distribution Customizer</span>
          </h2>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Column 1 for Custom categories (Spheres) configuration */}
        <div className="lg:col-span-4 space-y-6">
          <div className={dStyle.card}>
            <h4 className={dStyle.headerText}>
              <Plus className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> Dynamic Category Management
            </h4>

            <div className="space-y-3 font-medium text-xs">
              <span className="text-[10px] text-slate-550 uppercase tracking-wider block font-bold">Add New Spending Spheres</span>
              
              <form 
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newCatName.trim()) return;
                  const amt = newCatAmount === '' ? 0 : Number(newCatAmount);
                  const pct = newCatPct === '' ? 0 : Number(newCatPct);
                  handleAddCustomCategory(newCatName.trim(), amt, pct);
                  setNewCatName('');
                  setNewCatAmount('');
                  setNewCatPct('');
                }}
                className="space-y-3"
              >
                {/* Name field with Add button on the far right */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    placeholder="e.g. Subscriptions / Investments"
                    className={dStyle.inputName}
                  />
                  <button 
                    type="submit" 
                    className={dStyle.addBtn}
                  >
                    Add
                  </button>
                </div>

                {/* Amount and percentage inputs with Auto button */}
                <div className="grid grid-cols-2 gap-3 pb-1">
                  <div>
                    <label className="text-[9px] text-slate-405 dark:text-slate-500 uppercase tracking-wider font-bold block mb-1">
                      Monthly Budget ({currencySymbol})
                    </label>
                    <input
                      type="number"
                      value={newCatAmount}
                      onChange={(e) => handleAmountChange(e.target.value)}
                      placeholder="e.g. 300"
                      min="0"
                      className={dStyle.inputNum}
                    />
                  </div>
                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="text-[9px] text-slate-400 dark:text-slate-500 uppercase tracking-wider font-bold block">
                        Pct (%)
                      </label>
                      <button
                        type="button"
                        onClick={handleAutoAssign}
                        className="text-[9px] text-emerald-600 dark:text-emerald-401 hover:text-emerald-505 font-extrabold cursor-pointer uppercase tracking-wider leading-none"
                        title="Auto assign optimal budget split from remaining funds"
                      >
                        Auto
                      </button>
                    </div>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        step="0.1"
                        value={newCatPct}
                        onChange={(e) => handlePctChange(e.target.value)}
                        placeholder="e.g. 5"
                        min="0"
                        max="100"
                        className={dStyle.inputNum}
                      />
                      <span className="text-[10px] text-slate-550 font-bold">%</span>
                    </div>
                  </div>
                </div>
              </form>

              <span className="text-[10px] text-slate-500 uppercase tracking-wider block pt-2 font-bold">Active Spheres List</span>
              <div className="grid grid-cols-1 gap-1.5 max-h-[180px] overflow-y-auto pr-1">
                {customCategories.length === 0 ? (
                  <p className="text-[10px] text-slate-500 italic py-2">No custom spheres added yet.</p>
                ) : (
                  customCategories.map(cat => (
                    <div key={cat} className={dStyle.itemRow}>
                      <span className="font-semibold truncate">{cat}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveCustomCategory(cat)}
                        className="text-indigo-500 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300 p-1 rounded-md transition hover:bg-indigo-55/10 cursor-pointer"
                        title="Archive this spending category"
                      >
                        <Archive className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Column 2 for Plan distribution Customization sliders list */}
        <div className="lg:col-span-8 space-y-6">
          <div className={dStyle.card}>
            <div className={dStyle.borderLine + " flex flex-col sm:flex-row sm:items-center justify-between gap-2"}>
              <div>
                <h4 className="text-xs font-bold uppercase tracking-widest flex items-center gap-1.5 font-sans">
                  <Scale className="w-4 h-4 text-emerald-500 dark:text-emerald-400" /> Manual Plan Distribution Customizer
                </h4>
                <span className="text-[10px] my-0.5 block">Configure allocation shares of your {currencySymbol} {totalMonthlyIncome.toLocaleString()} monthly income</span>
              </div>
              
              {/* Global Auto-Balance Toggle */}
              <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-900/60 px-3 py-1.5 rounded-xl border border-slate-202 dark:border-slate-800 self-start sm:self-center shrink-0 shadow-sm">
                <span className="text-[10px] text-slate-600 dark:text-slate-400 font-bold uppercase tracking-wider">Instant Auto-Balance:</span>
                <button
                  type="button"
                  onClick={() => setAutoBalanceOnChange(!autoBalanceOnChange)}
                  className={`text-[9px] font-black uppercase tracking-wider px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                    autoBalanceOnChange 
                      ? 'bg-emerald-600 text-white dark:bg-emerald-500/20 dark:text-emerald-400 border border-emerald-600/30 dark:border-emerald-500/30' 
                      : 'bg-white text-slate-700 dark:bg-slate-800 dark:text-slate-400 border border-slate-200 dark:border-slate-700/60 hover:bg-slate-50'
                  }`}
                >
                  {autoBalanceOnChange ? "Active" : "Paused"}
                </button>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-slate-605 dark:text-slate-400">
              Adjust allocation shares below. Turn on <strong className="text-emerald-605 dark:text-emerald-400 font-bold">Instant Auto-Balance</strong> to let other categories adapt dynamically, or lock categories to keep them fixed.
            </p>

            {/* Categories Sliders list */}
            {recommendations.length === 0 ? (
              <div className="bg-slate-950/10 border border-dashed border-slate-200 dark:border-slate-800 p-8 rounded-2xl text-center space-y-4">
                <div className="mx-auto w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800/40 flex items-center justify-center text-slate-404">
                  <Scale className="w-5 h-5 text-amber-500" />
                </div>
                <div className="space-y-1">
                  <h5 className="text-xs font-bold text-slate-800 dark:text-slate-300 uppercase tracking-wider">Manual Customizer Is Empty</h5>
                  <p className="text-xs text-slate-600 dark:text-slate-500 max-w-sm mx-auto leading-relaxed">
                    There are no active spending spheres or categories mapped to your plan. Add standard category presets below or use the custom category builder block on your dashboard to map weights!
                  </p>
                </div>
                
                {/* Pre-built suggestions */}
                <div className="pt-2 max-w-md mx-auto">
                  <span className="text-[10px] text-slate-500 uppercase tracking-widest font-bold block mb-2">Or click below to quick-add spending spheres:</span>
                  <div className="flex flex-wrap justify-center gap-1.5">
                    {["Savings & Emergency Fund", "Food", "Lifestyle / Fun", "Transportation", "Gym / Membership", "Bills"].map(sug => (
                      <button
                        key={sug}
                        type="button"
                        onClick={() => handleAddCustomCategory(sug)}
                        className="text-[10px] bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-300 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer transition"
                      >
                        + {sug}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Monthly Fixed Obligations Entry Card (Read-only, calculated dynamically with exclusion toggle) */}
                <div className={`border rounded-xl p-4 transition-all space-y-3 relative group font-medium ${
                  excludeFixedObligations
                    ? "bg-amber-500/5 dark:bg-amber-950/10 border-amber-500/40 text-slate-400 opacity-70"
                    : "bg-white dark:bg-slate-950/40 border-slate-205 dark:border-slate-900 text-slate-500"
                }`}>
                  <div className="flex justify-between items-center gap-2">
                    <div className="flex items-center gap-1.5 min-w-0 flex-1">
                      <span className={`p-1.5 rounded-md shrink-0 border ${
                        excludeFixedObligations
                          ? "bg-amber-500/20 text-amber-500 border-amber-500/30"
                          : "bg-slate-400/20 text-slate-600 dark:bg-slate-500/25 dark:text-white border-slate-250 dark:border-slate-500"
                      }`}>
                        <Lock className="w-3.5 h-3.5" />
                      </span>
                      <div className="flex flex-col min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className={`text-xs font-bold truncate leading-tight ${
                            excludeFixedObligations ? "text-amber-500 dark:text-amber-400 line-through" : "text-slate-800 dark:text-slate-300"
                          }`}>
                            Monthly Fixed Obligations
                          </span>
                          {excludeFixedObligations && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase tracking-wider bg-amber-500/15 text-amber-500 border border-amber-500/30 flex items-center gap-1 shrink-0">
                              <EyeOff className="w-2.5 h-2.5" /> Excluded
                            </span>
                          )}
                        </div>
                        <span className="text-[9px] text-slate-550 font-semibold tracking-wider uppercase leading-none mt-0.5">
                          From Commitments Manager
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="flex items-center gap-1">
                        <div className={`w-14 text-center border font-mono text-xs rounded px-1.5 py-1 cursor-not-allowed ${
                          excludeFixedObligations
                            ? "bg-amber-500/10 border-amber-500/30 text-amber-500 line-through"
                            : "bg-white dark:bg-slate-950/90 border-slate-200 dark:border-slate-900 text-slate-805 dark:text-slate-400"
                        }`}>
                          {excludeFixedObligations ? "0.00" : fixedObligationsPct.toFixed(useDecimals ? 2 : 1)}
                        </div>
                        <span className="text-xs text-slate-500 font-mono">%</span>
                      </div>

                      {/* Exclude from Budget Calculation Toggle */}
                      <ToggleSwitch
                        checked={excludeFixedObligations}
                        onChange={toggleExcludeFixedObligations}
                        label="Exclude"
                        size="sm"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1.5">
                    <div className="text-[10px] text-slate-600 dark:text-slate-400 font-mono">
                      Fixed Amount: {excludeFixedObligations ? (
                        <span className="text-amber-500/80 italic font-bold">({currencySymbol} {totalFixedObligations.toLocaleString()} - Excluded from Total)</span>
                      ) : (
                        <strong className="text-amber-600 dark:text-amber-500/95">{currencySymbol} {totalFixedObligations.toLocaleString(undefined, { minimumFractionDigits: useDecimals ? 2 : 0, maximumFractionDigits: useDecimals ? 2 : 0 })}</strong>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setCurrentTab('commitments')}
                      className="bg-white hover:bg-slate-105 dark:bg-[#10141B] dark:hover:bg-[#1C212B] text-slate-850 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 border border-slate-200 dark:border-slate-800 text-[9px] font-bold px-2 py-1.5 rounded cursor-pointer transition flex items-center gap-1 shrink-0"
                    >
                      <CalendarDays className="w-2.5 h-2.5 text-amber-505" /> Edit commitments
                    </button>
                  </div>

                  {/* Passive visual progress bar */}
                  <div className="pt-2">
                    <div className="w-full h-1.5 rounded-full bg-[#0A0B0E] overflow-hidden relative border border-slate-900">
                      <motion.div 
                        className={`h-full rounded-full ${
                          excludeFixedObligations ? "bg-amber-500/30" : "bg-amber-500/90 shadow-[0_0_8px_rgba(245,158,11,0.25)]"
                        }`}
                        ref={null}
                        animate={{ width: `${excludeFixedObligations ? 0 : Math.min(100, fixedObligationsPct)}%` }}
                        transition={{ type: "spring", stiffness: 300, damping: 30 }}
                      />
                    </div>
                  </div>
                </div>

                {/* Savings Goals Locked Entry Card (Read-only, calculated dynamically with exclusion toggle) */}
                <div className={`border rounded-xl p-4 transition-all space-y-3 relative group font-medium ${
                  excludeSavingGoals
                    ? "bg-indigo-500/5 dark:bg-indigo-950/10 border-indigo-500/40 text-slate-400 opacity-70"
                    : "bg-white dark:bg-slate-950/40 border-slate-205 dark:border-slate-900 text-slate-500"
                }`}>
                  <div className="flex justify-between items-center gap-2">
                    <div className="flex items-center gap-1.5 min-w-0 flex-1">
                      <span className={`p-1.5 rounded-md shrink-0 border ${
                        excludeSavingGoals
                          ? "bg-indigo-500/20 text-indigo-400 border-indigo-500/30"
                          : "bg-indigo-400/20 text-indigo-600 dark:bg-indigo-500/25 dark:text-white border-slate-250 dark:border-slate-500"
                      }`}>
                        <Lock className="w-3.5 h-3.5 animate-pulse" />
                      </span>
                      <div className="flex flex-col min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className={`text-xs font-bold truncate leading-tight ${
                            excludeSavingGoals ? "text-indigo-400 line-through" : "text-slate-800 dark:text-slate-300"
                          }`}>
                            Savings Goals
                          </span>
                          {excludeSavingGoals && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase tracking-wider bg-indigo-500/15 text-indigo-400 border border-indigo-500/30 flex items-center gap-1 shrink-0">
                              <EyeOff className="w-2.5 h-2.5" /> Excluded
                            </span>
                          )}
                        </div>
                        <span className="text-[9px] text-slate-550 font-semibold tracking-wider uppercase leading-none mt-0.5">
                          Active Asset Retention Goals
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="flex items-center gap-1">
                        <div className={`w-14 text-center border font-mono text-xs rounded px-1.5 py-1 cursor-not-allowed ${
                          excludeSavingGoals
                            ? "bg-indigo-500/10 border-indigo-500/30 text-indigo-400 line-through"
                            : "bg-white dark:bg-slate-950/90 border-slate-200 dark:border-slate-900 text-slate-805 dark:text-slate-400"
                        }`}>
                          {excludeSavingGoals ? "0.00" : savingGoalsPct.toFixed(useDecimals ? 2 : 1)}
                        </div>
                        <span className="text-xs text-slate-500 font-mono">%</span>
                      </div>

                      {/* Exclude from Budget Calculation Toggle */}
                      <ToggleSwitch
                        checked={excludeSavingGoals}
                        onChange={toggleExcludeSavingGoals}
                        label="Exclude"
                        size="sm"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1.5">
                    <div className="text-[10px] text-slate-600 dark:text-slate-400 font-mono">
                      Locked Amount: {excludeSavingGoals ? (
                        <span className="text-indigo-400/80 italic font-bold">({currencySymbol} {totalSavingGoalsBudget.toLocaleString()} - Excluded from Total)</span>
                      ) : (
                        <strong className="text-indigo-600 dark:text-indigo-400">{currencySymbol} {totalSavingGoalsBudget.toLocaleString(undefined, { minimumFractionDigits: useDecimals ? 2 : 0, maximumFractionDigits: useDecimals ? 2 : 0 })}</strong>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setCurrentTab('commitments')}
                      className="bg-white hover:bg-slate-105 dark:bg-[#10141B] dark:hover:bg-[#1C212B] text-slate-850 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 border border-slate-200 dark:border-slate-800 text-[9px] font-bold px-2 py-1.5 rounded cursor-pointer transition flex items-center gap-1 shrink-0"
                    >
                      <CalendarDays className="w-2.5 h-2.5 text-indigo-550" /> Edit saving goals
                    </button>
                  </div>

                  {/* Passive visual progress bar */}
                  <div className="pt-2">
                    <div className="w-full h-1.5 rounded-full bg-[#0A0B0E] overflow-hidden relative border border-slate-900">
                      <motion.div 
                        className={`h-full rounded-full ${
                          excludeSavingGoals ? "bg-indigo-500/30" : "bg-indigo-500/90 shadow-[0_0_8px_rgba(99,102,241,0.25)]"
                        }`}
                        ref={null}
                        animate={{ width: `${excludeSavingGoals ? 0 : Math.min(100, savingGoalsPct)}%` }}
                        transition={{ type: "spring", stiffness: 300, damping: 30 }}
                      />
                    </div>
                  </div>
                </div>

                {/* Envelope Budgets Locked Entry Card (Read-only, calculated dynamically with exclusion toggle) */}
                <div className={`border rounded-xl p-4 transition-all space-y-3 relative group font-medium col-span-1 md:col-span-2 ${
                  excludeEnvelopeBudgets
                    ? "bg-emerald-500/5 dark:bg-emerald-950/10 border-emerald-500/40 text-slate-400 opacity-70"
                    : "bg-white dark:bg-slate-950/40 border-slate-205 dark:border-slate-900 text-slate-500"
                }`}>
                  <div className="flex justify-between items-center gap-2">
                    <div className="flex items-center gap-1.5 min-w-0 flex-1">
                      <span className={`p-1.5 rounded-md shrink-0 border ${
                        excludeEnvelopeBudgets
                          ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30"
                          : "bg-emerald-400/20 text-emerald-650 dark:bg-emerald-500/25 dark:text-white border-slate-250 dark:border-slate-500"
                      }`}>
                        <Lock className="w-3.5 h-3.5" />
                      </span>
                      <div className="flex flex-col min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className={`text-xs font-bold truncate leading-tight ${
                            excludeEnvelopeBudgets ? "text-emerald-400 line-through" : "text-slate-800 dark:text-slate-300"
                          }`}>
                            Envelope Budgets
                          </span>
                          {excludeEnvelopeBudgets && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase tracking-wider bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex items-center gap-1 shrink-0">
                              <EyeOff className="w-2.5 h-2.5" /> Excluded
                            </span>
                          )}
                        </div>
                        <span className="text-[9px] text-slate-550 font-semibold tracking-wider uppercase leading-none mt-0.5">
                          Active Spending Limit Envelopes
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="flex items-center gap-1">
                        <div className={`w-14 text-center border font-mono text-xs rounded px-1.5 py-1 cursor-not-allowed ${
                          excludeEnvelopeBudgets
                            ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400 line-through"
                            : "bg-white dark:bg-slate-950/90 border-slate-200 dark:border-slate-900 text-slate-805 dark:text-slate-400"
                        }`}>
                          {excludeEnvelopeBudgets ? "0.00" : envelopePct.toFixed(useDecimals ? 2 : 1)}
                        </div>
                        <span className="text-xs text-slate-500 font-mono">%</span>
                      </div>

                      {/* Exclude from Budget Calculation Toggle */}
                      <ToggleSwitch
                        checked={excludeEnvelopeBudgets}
                        onChange={toggleExcludeEnvelopeBudgets}
                        label="Exclude"
                        size="sm"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1.5">
                    <div className="text-[10px] text-slate-600 dark:text-slate-400 font-mono">
                      Locked Amount: {excludeEnvelopeBudgets ? (
                        <span className="text-emerald-400/80 italic font-bold">({currencySymbol} {totalEnvelopeBudget.toLocaleString()} - Excluded from Total)</span>
                      ) : (
                        <strong className="text-emerald-650 dark:text-emerald-400">{currencySymbol} {totalEnvelopeBudget.toLocaleString(undefined, { minimumFractionDigits: useDecimals ? 2 : 0, maximumFractionDigits: useDecimals ? 2 : 0 })}</strong>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setCurrentTab('commitments')}
                      className="bg-white hover:bg-slate-105 dark:bg-[#10141B] dark:hover:bg-[#1C212B] text-slate-850 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 border border-slate-200 dark:border-slate-800 text-[9px] font-bold px-2 py-1.5 rounded cursor-pointer transition flex items-center gap-1 shrink-0"
                    >
                      <CalendarDays className="w-2.5 h-2.5 text-emerald-505" /> Edit envelopes
                    </button>
                  </div>

                  {/* Passive visual progress bar */}
                  <div className="pt-2">
                    <div className="w-full h-1.5 rounded-full bg-[#0A0B0E] overflow-hidden relative border border-slate-900">
                      <motion.div 
                        className={`h-full rounded-full ${
                          excludeEnvelopeBudgets ? "bg-emerald-500/30" : "bg-emerald-500/90 shadow-[0_0_8px_rgba(16,185,129,0.25)]"
                        }`}
                        ref={null}
                        animate={{ width: `${excludeEnvelopeBudgets ? 0 : Math.min(100, envelopePct)}%` }}
                        transition={{ type: "spring", stiffness: 300, damping: 30 }}
                      />
                    </div>
                  </div>
                </div>

                {/* Individual Categories mapped with auto-sorting (excluded categories at the bottom) */}
                {displayRecommendations.map(({ rec, originalIdx }) => {
                  const isLocked = !!lockedCategories[rec.category];
                  const isExcluded = !!excludedCategories[rec.category];
                  return (
                    <div 
                      key={rec.category} 
                      className={`border rounded-xl p-4 transition-all space-y-3 relative group ${
                        isExcluded
                          ? "bg-slate-100/50 dark:bg-slate-950/20 border-slate-300/60 dark:border-slate-800/50 text-slate-400 opacity-60"
                          : isLocked 
                            ? "bg-white dark:bg-slate-950/45 border-slate-150 dark:border-slate-950 text-slate-500 opacity-75" 
                            : "bg-white dark:bg-slate-900/30 border-slate-205 dark:border-slate-800/60 hover:bg-slate-50 dark:hover:bg-slate-900/50 font-medium"
                      }`}
                    >
                      {/* Title and Lock Button & Exclude Toggle */}
                      <div className="flex justify-between items-center gap-2">
                        <div className="flex items-center gap-1.5 min-w-0 flex-1">
                          <button
                            type="button"
                            disabled={isExcluded}
                            onClick={() => setLockedCategories({
                              ...lockedCategories,
                              [rec.category]: !isLocked
                            })}
                            className={`p-1.5 rounded-md transition shrink-0 ${
                              isExcluded
                                ? "bg-slate-200 dark:bg-slate-900 text-slate-400 cursor-not-allowed"
                                : isLocked 
                                  ? "bg-slate-450 dark:bg-slate-500 text-white shadow-sm border border-slate-300 dark:border-slate-500 cursor-pointer" 
                                  : "bg-slate-100 dark:bg-slate-800/50 text-slate-505 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700 font-bold cursor-pointer"
                            }`}
                            title={isExcluded ? "Cannot lock excluded category" : isLocked ? "Unlock category from auto adjustments" : "Lock category weight from auto adjustments"}
                          >
                            {isLocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                          </button>

                          <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                            <span className={`text-xs font-bold truncate ${
                              isExcluded
                                ? "text-slate-400 dark:text-slate-500 line-through"
                                : isLocked ? 'text-slate-400 dark:text-slate-505 line-through' : 'text-slate-800 dark:text-slate-200'
                            }`}>
                              {rec.category}
                            </span>

                            {isExcluded && (
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase tracking-wider bg-slate-500/15 text-slate-400 border border-slate-500/25 flex items-center gap-1 shrink-0">
                                <EyeOff className="w-2.5 h-2.5" /> Excluded
                              </span>
                            )}

                            {/* Edit & Delete Action Row */}
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setModalOpenIdx(originalIdx);
                                  setModalName(rec.category);
                                  setModalPercentage(String(rec.percentage));
                                  setModalAmount(String(rec.amount));
                                }}
                                className="p-1 hover:bg-slate-100 dark:hover:bg-slate-850 text-slate-404 hover:text-slate-655 dark:hover:text-slate-200 rounded cursor-pointer transition"
                                title="Modify Category Details"
                              >
                                <Edit2 className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveCustomCategory(rec.category)}
                                className="p-1 hover:bg-indigo-50 dark:hover:bg-indigo-955/45 text-indigo-500 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 rounded cursor-pointer transition"
                                title="Archive category"
                              >
                                <Archive className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              disabled={isLocked || isExcluded}
                              step={useDecimals ? "0.01" : "1"}
                              value={isExcluded ? 0 : rec.percentage}
                              onChange={(e) => {
                                const newPct = parseFloat(e.target.value) || 0;
                                handlePercentageChange(originalIdx, newPct, {
                                  excludeFixedObligations,
                                  excludeSavingGoals,
                                  excludeEnvelopeBudgets,
                                  excludedCategories
                                });
                              }}
                              className={`w-14 text-center bg-white dark:bg-[#0A0B0E] border font-mono text-xs rounded px-1.5 py-1 focus:outline-none transition-all ${
                                isExcluded
                                  ? "text-slate-400 border-slate-202 dark:border-slate-900 cursor-not-allowed bg-slate-100 dark:bg-slate-900/40 line-through"
                                  : isLocked 
                                    ? "text-slate-400 border-slate-202 dark:border-slate-900 cursor-not-allowed bg-slate-100 dark:bg-slate-900/40" 
                                    : "text-slate-905 dark:text-white border-slate-300 dark:border-slate-700 focus:border-emerald-550/50"
                              }`}
                            />
                            <span className="text-xs text-slate-500 font-mono">%</span>
                          </div>

                          {/* Category Exclusion Toggle Switch */}
                          <ToggleSwitch
                            checked={isExcluded}
                            onChange={() => toggleExcludeCategory(rec.category)}
                            label="Exclude"
                            size="sm"
                          />
                        </div>
                      </div>

                      {/* Decrement and Increment buttons */}
                      <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1.5">
                        <div className="text-[10px] text-slate-500 font-mono">
                          Amount: {isExcluded ? (
                            <span className="text-slate-400 dark:text-slate-500 italic">({currencySymbol} {rec.amount.toLocaleString()} - Excluded)</span>
                          ) : (
                            <strong className={isLocked ? "text-slate-400 dark:text-slate-600" : "text-emerald-605 dark:text-emerald-400 font-bold"}>
                              {currencySymbol} {rec.amount.toLocaleString(undefined, { minimumFractionDigits: useDecimals ? 2 : 0, maximumFractionDigits: useDecimals ? 2 : 0 })}
                            </strong>
                          )}
                        </div>
                        
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={isLocked || isExcluded}
                            onClick={() => handlePercentageChange(originalIdx, rec.percentage - 5, {
                              excludeFixedObligations,
                              excludeSavingGoals,
                              excludeEnvelopeBudgets,
                              excludedCategories
                            })}
                            className="px-2 py-1 bg-white hover:bg-slate-100 dark:bg-[#10141B] dark:hover:bg-[#1C212B] border border-slate-250 dark:border-slate-800 disabled:opacity-30 rounded text-[10px] font-mono font-bold text-slate-700 dark:text-slate-400 cursor-pointer hover:text-slate-900"
                            title="Decrease by 5%"
                          >
                            -5%
                          </button>
                          <button
                            type="button"
                            disabled={isLocked || isExcluded}
                            onClick={() => handlePercentageChange(originalIdx, rec.percentage - 1, {
                              excludeFixedObligations,
                              excludeSavingGoals,
                              excludeEnvelopeBudgets,
                              excludedCategories
                            })}
                            className="px-2.5 py-1 bg-white hover:bg-slate-100 dark:bg-[#10141B] dark:hover:bg-[#1C212B] border border-slate-250 dark:border-slate-800 disabled:opacity-30 rounded text-[10px] font-mono font-extrabold text-slate-705 dark:text-slate-400 cursor-pointer hover:text-slate-900"
                            title="Decrease by 1%"
                          >
                            -1%
                          </button>
                          <button
                            type="button"
                            disabled={isLocked || isExcluded}
                            onClick={() => handlePercentageChange(originalIdx, rec.percentage + 1, {
                              excludeFixedObligations,
                              excludeSavingGoals,
                              excludeEnvelopeBudgets,
                              excludedCategories
                            })}
                            className="px-2.5 py-1 bg-white hover:bg-slate-100 dark:bg-[#10141B] dark:hover:bg-[#1C212B] border border-slate-250 dark:border-slate-800 disabled:opacity-30 rounded text-[10px] font-mono font-extrabold text-slate-705 dark:text-slate-400 cursor-pointer hover:text-slate-900"
                            title="Increase by 1%"
                          >
                            +1%
                          </button>
                          <button
                            type="button"
                            disabled={isLocked || isExcluded}
                            onClick={() => handlePercentageChange(originalIdx, rec.percentage + 5, {
                              excludeFixedObligations,
                              excludeSavingGoals,
                              excludeEnvelopeBudgets,
                              excludedCategories
                            })}
                            className="px-2 py-1 bg-white hover:bg-slate-100 dark:bg-[#10141B] dark:hover:bg-[#1C212B] border border-slate-250 dark:border-slate-800 disabled:opacity-30 rounded text-[10px] font-mono font-bold text-slate-705 dark:text-slate-404 cursor-pointer hover:text-slate-900"
                            title="Increase by 5%"
                          >
                            +5%
                          </button>
                        </div>
                      </div>

                      <div className="pt-2">
                        <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-950 overflow-hidden relative border border-slate-205 dark:border-slate-800/80">
                          <motion.div 
                            className={`h-full rounded-full ${isExcluded ? 'bg-slate-400/30' : isLocked ? 'bg-slate-400' : 'bg-emerald-555 shadow-[0_0_8px_rgba(16,185,129,0.3)]'}`}
                            animate={{ width: `${isExcluded ? 0 : rec.percentage}%` }}
                            transition={{ type: "spring", stiffness: 300, damping: 30 }}
                          />
                        </div>
                      </div>

                      {!isLocked && !isExcluded && (
                        <div className="flex justify-end pt-1">
                          <button
                            type="button"
                            onClick={() => autoBalanceUnlocked(originalIdx, recommendations, {
                              excludeFixedObligations,
                              excludeSavingGoals,
                              excludeEnvelopeBudgets,
                              excludedCategories
                            })}
                            className="text-[9px] text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-500/10 hover:bg-emerald-500/15 border border-emerald-500/20 px-2 py-0.5 rounded cursor-pointer transition flex items-center gap-1"
                            title="Recalculate other unlocked categories such that the sum becomes exactly 100%"
                          >
                            <Scale className="w-2.5 h-2.5" /> Balance others
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Grid utility command bar helpers controls */}
            <div className={dStyle.helperCard}>
              <span className="text-[10px] uppercase tracking-widest font-bold">Quick helpers:</span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const list = recommendations.map(r => 
                      lockedCategories[r.category] || excludedCategories[r.category] ? r : { ...r, percentage: 0, amount: 0 }
                    );
                    autoBalanceUnlocked(undefined, list, {
                      excludeFixedObligations,
                      excludeSavingGoals,
                      excludeEnvelopeBudgets,
                      excludedCategories
                    });
                  }}
                  className={dStyle.helperBtn}
                >
                  <Scale className="w-3 h-3 text-emerald-400" /> Equalize Unlocked
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setLockedCategories({});
                    const list = recommendations.map(r => ({ ...r, percentage: 0, amount: 0 }));
                    autoBalanceUnlocked(undefined, list, {
                      excludeFixedObligations,
                      excludeSavingGoals,
                      excludeEnvelopeBudgets,
                      excludedCategories
                    });
                  }}
                  className={dStyle.helperBtnReset}
                >
                  Reset All Equal
                </button>

                <button
                  type="button"
                  onClick={() => setLockedCategories({})}
                  className={dStyle.helperBtnUnlock}
                >
                  Unlock All
                </button>
              </div>
            </div>

            {/* Total balance safety warning box banner */}
            {(() => {
              const activeRecsPct = recommendations.reduce((sum, r) => (excludedCategories[r.category] ? sum : sum + r.percentage), 0);
              const totalPercent = parseFloat((activeRecsPct + effectiveFixedObligationsPct + effectiveSavingGoalsPct + effectiveEnvelopePct).toFixed(2));
              const isValid = Math.abs(totalPercent - 100) < 0.015;
              const excludedCatCount = Object.values(excludedCategories).filter(Boolean).length;
              return (
                <div className={`p-4 rounded-xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs font-mono font-medium transition-all ${
                  isValid 
                    ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-400 shadow-sm shadow-emerald-500/5" 
                    : "bg-amber-500/10 border-amber-500/40 text-amber-400 shadow-sm shadow-amber-500/5"
                }`}>
                  <div className="flex items-center gap-2">
                    <AlertCircle className={`w-4.5 h-4.5 shrink-0 ${isValid ? "text-emerald-400" : "text-amber-400"}`} />
                    <div>
                      <span className="block font-bold">Allocated Weight Check: {totalPercent.toFixed(useDecimals ? 2 : 1)}%</span>
                      <span className="text-[10px] text-slate-400 block mt-0.5">
                        Categories: {activeRecsPct.toFixed(useDecimals ? 2 : 1)}% {excludedCatCount > 0 ? `(${excludedCatCount} excluded)` : ''} | Fixed: {effectiveFixedObligationsPct.toFixed(useDecimals ? 2 : 1)}% {excludeFixedObligations ? '(Excluded)' : ''} | Savings: {effectiveSavingGoalsPct.toFixed(useDecimals ? 2 : 1)}% {excludeSavingGoals ? '(Excluded)' : ''} | Envelopes: {effectiveEnvelopePct.toFixed(useDecimals ? 2 : 1)}% {excludeEnvelopeBudgets ? '(Excluded)' : ''}
                      </span>
                    </div>
                  </div>
                  
                  {!isValid && (
                    <button
                      type="button"
                      onClick={() => autoBalanceUnlocked(undefined, recommendations, {
                        excludeFixedObligations,
                        excludeSavingGoals,
                        excludeEnvelopeBudgets,
                        excludedCategories
                      })}
                      className="px-3.5 py-1.5 bg-amber-500 text-slate-950 hover:bg-amber-400 font-bold rounded-lg cursor-pointer transition text-[11px] self-end sm:self-center flex items-center gap-1 shrink-0"
                      title="Click to automatically normalize remaining unlocked active categories to make total exactly 100%"
                    >
                      <Scale className="w-3.5 h-3.5" /> Auto Fix to 100%
                    </button>
                  )}

                  {isValid && (
                    <div className="bg-emerald-500/20 text-emerald-300 font-bold text-[10px] uppercase px-2 py-0.5 rounded-lg border border-emerald-500/20 flex items-center gap-1 shrink-0">
                      <Check className="w-3.5 h-3.5" /> balanced
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Save Distribution & Return button placed prominently in the lowest part of the list */}
            <div className="sticky bottom-20 md:bottom-6 left-0 right-0 z-30 pt-4 pb-2">
              <div className={getStickyContainerStyle()}>
                <button
                  type="button"
                  onClick={() => {
                    onSaveBudgetThisMonth();
                    setCurrentTab('dashboard'); // Return directly to active dashboard
                  }}
                  className={`w-full flex items-center justify-center gap-2 font-black text-xs py-3.5 px-4 rounded-xl cursor-pointer transition shadow-md ${
                    theme === 'cozy-pixel'
                      ? 'bg-[#FFF9C4] hover:bg-[#FFF59D] border-2 border-[#4A4A4A] text-[#4A4A4A] uppercase shadow-[3px_3px_0px_#4A4A4A] rounded-none'
                      : theme === 'neubrutalism'
                        ? 'bg-[#F8E14B] hover:bg-[#e2ce44] text-black border-2 border-black uppercase shadow-[3px_3px_0px_0px_#000] rounded-none'
                        : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black'
                  }`}
                >
                  <Check className="w-4 h-4 font-black" />
                  <span>Save Distribution & Return</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modern Category Edit Modal overlay (pop-up dialog) with dynamic two-way binding */}
      <AnimatePresence>
        {modalOpenIdx !== null && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop overlay */}
            <motion.div 
              className="absolute inset-0 bg-black/70 backdrop-blur-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setModalOpenIdx(null)}
            />

            {/* Modal Container */}
            <motion.div 
              className={`w-full max-w-sm relative z-10 overflow-hidden border p-5 sm:p-6 shadow-2xl transition-all duration-300 ${mStyle.container}`}
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              transition={{ type: "spring", duration: 0.35 }}
            >
              {/* Header */}
              <div className={`flex justify-between items-center ${mStyle.headerBorder}`}>
                <h3 className={mStyle.headerText}>
                  <Edit2 className="w-4 h-4 text-emerald-500" />
                  <span>Modify spending sphere</span>
                </h3>
                <button 
                  type="button" 
                  onClick={() => setModalOpenIdx(null)}
                  className="transition cursor-pointer hover:opacity-70 text-slate-400 hover:text-slate-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-4 text-xs font-semibold">
                {/* 1. Category name (input) */}
                <div>
                  <label className={`block mb-1 ${mStyle.label}`}>
                    Sphere Name
                  </label>
                  <input
                    type="text"
                    value={modalName}
                    onChange={(e) => setModalName(e.target.value)}
                    className={mStyle.input}
                  />
                </div>

                {/* 2. Budget amount (currency input) with dynamic two-way binding */}
                <div>
                  <label className={`block mb-1 flex justify-between ${mStyle.label}`}>
                    <span>Budget Amount ({currencySymbol})</span>
                    <span className="text-[9px] lowercase font-mono font-normal opacity-70">(updates weight)</span>
                  </label>
                  <input
                    type="text"
                    value={modalAmount}
                    onChange={(e) => onAmountChangeInModal(e.target.value)}
                    placeholder="e.g. 150"
                    className={mStyle.input}
                  />
                </div>

                {/* 3. Budget percentage (%) with dynamic two-way binding */}
                <div>
                  <label className={`block mb-1 flex justify-between ${mStyle.label}`}>
                    <span>Budget Weight (%)</span>
                    <span className="text-[9px] lowercase font-mono font-normal opacity-70">(updates amount)</span>
                  </label>
                  <input
                    type="text"
                    value={modalPercentage}
                    onChange={(e) => onPercentageChangeInModal(e.target.value)}
                    placeholder="e.g. 5.5"
                    className={mStyle.input}
                  />
                </div>

                <p className={mStyle.warningBox}>
                  Modifying category weights will change your active budget allocation. Hit save below to balance!
                </p>
              </div>

              {/* Footer */}
              <div className={mStyle.footerBorder}>
                <button
                  type="button"
                  onClick={() => setModalOpenIdx(null)}
                  className={mStyle.btnCancel}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveModal}
                  className={mStyle.btnSave}
                >
                  <Check className="w-3.5 h-3.5 font-black" /> Save Changes
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
