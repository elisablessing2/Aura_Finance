import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Plus, 
  Trash2, 
  ToggleLeft, 
  ToggleRight, 
  Calendar, 
  Bookmark, 
  Info,
  Layers,
  Sparkles,
  DollarSign,
  Edit2,
  Star,
  PlusCircle,
  AlertTriangle,
  RotateCcw,
  Target,
  PiggyBank,
  TrendingUp,
  ChevronDown,
  ChevronUp,
  Mail,
  Receipt,
  Archive,
  X
} from "lucide-react";
import { Commitment, SavingGoal, FinancialAccount, FinanceLog, getNormalizedMonthlyRate } from "../types";

interface CommitmentsMgrProps {
  commitments: Commitment[];
  onAddCommitment: (commitment: Commitment) => void;
  onEditCommitment: (commitment: Commitment) => void;
  onDeleteCommitment: (id: string) => void;
  onToggleCommitment: (id: string) => void;
  onPayCommitment?: (name: string, amount: number, accountId?: string) => void;
  currencySymbol?: string;
  savingGoals: SavingGoal[];
  setSavingGoals: React.Dispatch<React.SetStateAction<SavingGoal[]>>;
  trashSavingGoals: SavingGoal[];
  setTrashSavingGoals: React.Dispatch<React.SetStateAction<SavingGoal[]>>;
  accounts?: FinancialAccount[];
  onAddLogs?: (newLogs: FinanceLog[]) => void;
  useDecimals?: boolean;
  logs?: FinanceLog[];
  selectedMonth?: number;
  selectedYear?: number;
}

const COMMITMENT_PRESETS = [
  { name: "Rent / Mortgage", category: "Rent", amount: 1200, frequency: "monthly" as const },
  { name: "Electricity bill (TNB)", category: "Utilities", amount: 150, frequency: "monthly" as const },
  { name: "Water Bill Syabas", category: "Utilities", amount: 30, frequency: "monthly" as const },
  { name: "Internet Fiber 100Mbps", category: "Bills", amount: 99, frequency: "monthly" as const },
  { name: "Gym Membership", category: "Gym / Membership", amount: 155, frequency: "monthly" as const },
  { name: "Netflix Premium 4K", category: "Subscriptions", amount: 55, frequency: "monthly" as const },
  { name: "Car Instalment", category: "Loan Payments", amount: 550, frequency: "monthly" as const },
  { name: "Credit Card Payment", category: "Credit Cards", amount: 300, frequency: "monthly" as const }
];

export default function CommitmentsMgr({
  commitments,
  onAddCommitment,
  onEditCommitment,
  onDeleteCommitment,
  onToggleCommitment,
  onPayCommitment,
  currencySymbol = "RM",
  savingGoals,
  setSavingGoals,
  trashSavingGoals,
  setTrashSavingGoals,
  accounts = [],
  onAddLogs,
  useDecimals = true,
  logs = [],
  selectedMonth = new Date().getMonth(),
  selectedYear = new Date().getFullYear()
}: CommitmentsMgrProps) {
  // --- TOP ZONE STATE ---
  const [activeSubTab, setActiveSubTab] = useState<'commitments' | 'savings'>('savings'); // Defaulting to 'savings' (Saving Goals) if no pin exists
  const [pinnedTab, setPinnedTab] = useState<'commitments' | 'savings' | null>(null);

  // --- MIDDLE ZONE STATE ---
  const [apiWorks, setApiWorks] = useState(true);
  const [userToggledManual, setUserToggledManual] = useState(false);
  const [isWidgetCollapsed, setIsWidgetCollapsed] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem("aura_widget_collapsed");
      return saved ? JSON.parse(saved) : false;
    } catch {
      return false;
    }
  });
  const isFallbackActive = !apiWorks || userToggledManual;

  useEffect(() => {
    try {
      localStorage.setItem("aura_widget_collapsed", JSON.stringify(isWidgetCollapsed));
    } catch (e) {
      console.warn("Failed to save widget collapsed state:", e);
    }
  }, [isWidgetCollapsed]);

  // --- RESPONSIVE STATE ---
  const [isMobileGrid, setIsMobileGrid] = useState(false);

  // Modals / Inputs
  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingGoal | null>(null);
  const [goalTitle, setGoalTitle] = useState("");
  const [goalTarget, setGoalTarget] = useState("");
  const [goalCurrent, setGoalCurrent] = useState("");

  const [isAddFundsModalOpen, setIsAddFundsModalOpen] = useState(false);
  const [selectedGoalForFunds, setSelectedGoalForFunds] = useState<SavingGoal | null>(null);
  const [fundAmountToAdd, setFundAmountToAdd] = useState("");
  const [isTransferContextActive, setIsTransferContextActive] = useState(false);
  const [transferSourceAccountId, setTransferSourceAccountId] = useState("primary-wallet");
  const [transferDestAccountId, setTransferDestAccountId] = useState("none");
  const [fundsActionType, setFundsActionType] = useState<'none' | 'income' | 'transfer' | 'expense'>('income');
  const [showAdvancedFunds, setShowAdvancedFunds] = useState(false);

  // --- COMMITMENT FORM STATE ---
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [frequency, setFrequency] = useState<'weekly' | 'monthly' | 'yearly'>("monthly");
  const [category, setCategory] = useState("Bills");
  const [dueDate, setDueDate] = useState("");
  const [notes, setNotes] = useState("");
  const [commitmentAccountId, setCommitmentAccountId] = useState<string>("none");

  // --- SAVING GOALS EXTRA FORM STATE ---
  const [goalAccountId, setGoalAccountId] = useState<string>("none");
  const [goalTreatment, setGoalTreatment] = useState<'savings' | 'history'>("savings");
  const [goalIsMonthly, setGoalIsMonthly] = useState<boolean>(false);

  // Determine mobile width < 600px
  useEffect(() => {
    const handleResize = () => {
      setIsMobileGrid(window.innerWidth < 650);
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Load pinned default home screen on boot up
  useEffect(() => {
    // Read pinned tab
    const storedPin = localStorage.getItem("aura_pinned_dashboard_tab") as 'commitments' | 'savings' | null;
    if (storedPin === 'commitments' || storedPin === 'savings') {
      setPinnedTab(storedPin);
      setActiveSubTab(storedPin);
    } else {
      setActiveSubTab('savings'); // Defaults to "Saving Goals"
    }
  }, []);

  // Verify backend API connection health
  useEffect(() => {
    let isMounted = true;
    const verifyBackendStatus = async () => {
      try {
        const res = await fetch("/api/currency/rates");
        if (isMounted) {
          setApiWorks(res.ok);
        }
      } catch (err) {
        if (isMounted) {
          setApiWorks(false);
        }
      }
    };
    verifyBackendStatus();
    return () => {
      isMounted = false;
    };
  }, []);

  // Reset manual state toggle when tab is changed
  useEffect(() => {
    setUserToggledManual(false);
    setIsWidgetCollapsed(false);
  }, [activeSubTab]);

  // Parse yearly due date helper (MM-DD format)
  const parseYearlyDueDate = (dueDateStr: string) => {
    if (!dueDateStr) return { month: "01", day: "01" };
    const parts = dueDateStr.split(/[-/]/);
    if (parts.length >= 2) {
      const m = Math.min(12, Math.max(1, parseInt(parts[0], 10) || 1));
      const d = Math.min(31, Math.max(1, parseInt(parts[1], 10) || 1));
      return {
        month: String(m).padStart(2, "0"),
        day: String(d).padStart(2, "0")
      };
    }
    const singleNum = parseInt(dueDateStr, 10);
    if (!isNaN(singleNum) && singleNum >= 1 && singleNum <= 31) {
      return { month: "01", day: String(singleNum).padStart(2, "0") };
    }
    return { month: "01", day: "01" };
  };

  // Whenever frequency changes, auto-populate or format an appropriate default dueDate
  useEffect(() => {
    if (isAdding) {
      if (!dueDate) {
        if (frequency === 'monthly' || frequency === 'weekly') {
          setDueDate("1");
        } else if (frequency === 'yearly') {
          setDueDate("01-01");
        }
      } else {
        if (frequency === 'yearly' && !dueDate.includes("-")) {
          const dayNum = parseInt(dueDate, 10);
          const dayStr = (!isNaN(dayNum) && dayNum >= 1 && dayNum <= 31) ? String(dayNum).padStart(2, "0") : "01";
          setDueDate(`01-${dayStr}`);
        } else if (frequency !== 'yearly' && dueDate.includes("-")) {
          const { day } = parseYearlyDueDate(dueDate);
          setDueDate(String(parseInt(day, 10)));
        }
      }
    }
  }, [frequency, isAdding]);

  // Save changes helpers
  const persistSavingGoals = (goals: SavingGoal[]) => {
    setSavingGoals(goals);
  };

  const getAccountCurrentBalance = (account: FinancialAccount) => {
    const accountLogs = logs.filter(log => {
      if (log.type === "transfer") {
        return log.from_account_id === account.id || log.to_account_id === account.id;
      }
      const logAccId = log.account_id || "primary-wallet";
      return logAccId === account.id;
    });

    const netChange = accountLogs.reduce((sum, log) => {
      if (log.type === "transfer") {
        if (log.from_account_id === account.id) {
          return sum - log.amount;
        } else if (log.to_account_id === account.id) {
          return sum + log.amount;
        }
        return sum;
      }
      if (log.type === "income") {
        return sum + log.amount;
      } else {
        return sum - log.amount;
      }
    }, 0);

    return account.initialBalance + netChange;
  };

  const persistTrashSavingGoals = (trash: SavingGoal[]) => {
    setTrashSavingGoals(trash);
  };

  const getGoalMonthlyAdded = (goal: SavingGoal) => {
    return logs
      .filter(l => {
        if (!l.date) return false;
        const parts = l.date.split("-");
        if (parts.length < 2) return false;
        const logYear = parseInt(parts[0], 10);
        const logMonth = parseInt(parts[1], 10) - 1; // 0-based
        if (logYear !== selectedYear || logMonth !== selectedMonth) return false;

        const desc = l.description?.toLowerCase() || "";
        const titleStr = goal.title.toLowerCase();
        const isMatch = l.saving_goal_id === goal.id || desc.includes(titleStr);
        
        return isMatch && (
          l.category === 'Savings Addition (Income)' || 
          l.category === 'Savings Transfer' || 
          l.category === 'Savings Goal Expense'
        );
      })
      .reduce((sum, l) => sum + l.amount, 0);
  };

  const archiveGoal = (goal: SavingGoal) => {
    const updated = savingGoals.map(g => g.id === goal.id ? { ...g, isArchived: true } : g);
    persistSavingGoals(updated);
  };

  // --- TOP ZONE PIN LOGIC ---
  const togglePinCurrentTab = () => {
    if (pinnedTab === activeSubTab) {
      localStorage.removeItem("aura_pinned_dashboard_tab");
      setPinnedTab(null);
    } else {
      localStorage.setItem("aura_pinned_dashboard_tab", activeSubTab);
      setPinnedTab(activeSubTab);
    }
  };

  // --- SAVING GOALS FORM ACTION ---
  const handleOpenAddGoal = () => {
    setEditingGoal(null);
    setGoalTitle("");
    setGoalTarget("");
    setGoalCurrent("0");
    setGoalAccountId("none");
    setGoalTreatment("savings");
    setGoalIsMonthly(false);
    setIsGoalModalOpen(true);
  };

  const handleOpenEditGoal = (goal: SavingGoal) => {
    setEditingGoal(goal);
    setGoalTitle(goal.title);
    setGoalTarget(goal.targetAmount.toString());
    setGoalCurrent(goal.currentAmount.toString());
    setGoalAccountId(goal.account_id || "none");
    setGoalTreatment(goal.saving_treatment || "savings");
    setGoalIsMonthly(!!goal.isMonthly);
    setIsGoalModalOpen(true);
  };

  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalTitle || !goalTarget) return;

    const targetNum = Math.max(1, parseFloat(goalTarget) || 0);
    const currentNum = Math.max(0, parseFloat(goalCurrent) || 0);

    let updatedList;
    if (editingGoal) {
      updatedList = savingGoals.map(g => g.id === editingGoal.id ? { 
        ...g, 
        title: goalTitle, 
        targetAmount: targetNum, 
        currentAmount: Math.min(targetNum, currentNum),
        account_id: goalAccountId !== "none" ? goalAccountId : undefined,
        saving_treatment: goalAccountId !== "none" ? goalTreatment : undefined,
        isMonthly: goalIsMonthly
      } : g);
    } else {
      const newGoal: SavingGoal = {
        id: "goal_" + Math.random().toString(36).substring(2, 9),
        title: goalTitle,
        targetAmount: targetNum,
        currentAmount: Math.min(targetNum, currentNum),
        account_id: goalAccountId !== "none" ? goalAccountId : undefined,
        saving_treatment: goalAccountId !== "none" ? goalTreatment : undefined,
        isMonthly: goalIsMonthly
      };
      updatedList = [...savingGoals, newGoal];
    }
    persistSavingGoals(updatedList);
    setIsGoalModalOpen(false);
  };

  // --- ADD FUNDS ACTION ---
  const handleOpenAddFunds = (goal: SavingGoal) => {
    setSelectedGoalForFunds(goal);
    setFundAmountToAdd("");
    setIsTransferContextActive(true); // Always let transfer/fields be visible and directly selectable

    // Load or resolve Destination Wallet
    const savedDest = localStorage.getItem(`aura_last_add_dest_${goal.id}`) || goal.account_id || (accounts?.[0]?.id || "primary-wallet");
    setTransferDestAccountId(savedDest);

    // Load or resolve Source Wallet (must make sure it differs if possible)
    const savedSource = localStorage.getItem(`aura_last_add_source_${goal.id}`) || localStorage.getItem(`aura_last_add_source_global`);
    if (savedSource && accounts?.some(a => a.id === savedSource)) {
      setTransferSourceAccountId(savedSource);
    } else {
      const sourceWallet = accounts?.find(a => a.id !== savedDest)?.id || accounts?.[0]?.id || "primary-wallet";
      setTransferSourceAccountId(sourceWallet);
    }

    // Load or resolve Action Type
    let defaultAction: 'none' | 'income' | 'transfer' | 'expense' = 'transfer';
    const savedPref = localStorage.getItem(`aura_last_add_action_${goal.id}`);
    if (savedPref === 'transfer' || savedPref === 'income' || savedPref === 'expense' || savedPref === 'none') {
      defaultAction = savedPref as any;
    } else {
      if (!goal.account_id || goal.account_id === 'none') {
        defaultAction = 'none';
      } else if (goal.saving_treatment === 'history') {
        defaultAction = 'expense';
      } else {
        defaultAction = 'transfer';
      }
    }
    setFundsActionType(defaultAction);
    setIsAddFundsModalOpen(true);
  };

  const handleAddFundsSubmitCustom = (
    actionType: 'none' | 'income' | 'transfer' | 'expense',
    customSourceId?: string,
    customDestId?: string
  ) => {
    if (!selectedGoalForFunds || !fundAmountToAdd) return;

    const addVal = parseFloat(fundAmountToAdd) || 0;
    if (addVal <= 0) return;

    // Use current year and month for logging transactions
    const today = new Date();
    const logDateDay = today.getFullYear() === selectedYear && today.getMonth() === selectedMonth ? today.getDate() : 15;
    const dateStr = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}-${String(logDateDay).padStart(2, '0')}`;

    // Persist preferred options in localStorage for instant reloading with this goal
    localStorage.setItem(`aura_last_add_action_${selectedGoalForFunds.id}`, actionType);
    if (customSourceId) {
      localStorage.setItem(`aura_last_add_source_${selectedGoalForFunds.id}`, customSourceId);
      localStorage.setItem(`aura_last_add_source_global`, customSourceId);
    }
    if (customDestId) {
      localStorage.setItem(`aura_last_add_dest_${selectedGoalForFunds.id}`, customDestId);
    }

    // 1. Log transaction to target wallet
    const goalWalletId = actionType === 'none' ? 'none' : (customDestId || selectedGoalForFunds.account_id);
    const isWalletAssigned = goalWalletId && goalWalletId !== 'none';

    if (onAddLogs) {
      if (actionType === 'income' || actionType === 'none' || !isWalletAssigned) {
        const newLog: FinanceLog = {
          id: Math.random().toString(),
          type: 'income',
          amount: addVal,
          category: 'Savings Addition (Income)',
          description: `Funds added to goal: "${selectedGoalForFunds.title}"`,
          date: dateStr,
          account_id: isWalletAssigned ? goalWalletId : undefined,
          paymentMethod: 'Cash',
          saving_goal_id: selectedGoalForFunds.id
        };
        onAddLogs([newLog]);
      } else if (actionType === 'transfer') {
        const finalSourceValue = customSourceId || "primary-wallet";
        
        const newLog: FinanceLog = {
          id: Math.random().toString(),
          type: 'transfer',
          amount: addVal,
          category: 'Savings Transfer',
          description: `Transfer to goal: "${selectedGoalForFunds.title}"`,
          date: dateStr,
          from_account_id: finalSourceValue,
          to_account_id: goalWalletId,
          account_id: goalWalletId,
          paymentMethod: 'Cash',
          saving_goal_id: selectedGoalForFunds.id
        };
        onAddLogs([newLog]);
      } else if (actionType === 'expense') {
        const newLog: FinanceLog = {
          id: Math.random().toString(),
          type: 'expense',
          amount: addVal,
          category: 'Savings Goal Expense',
          description: `Fund addition recorded as expense for goal: "${selectedGoalForFunds.title}"`,
          date: dateStr,
          account_id: goalWalletId,
          paymentMethod: 'Cash',
          saving_goal_id: selectedGoalForFunds.id
        };
        onAddLogs([newLog]);
      }
    }

    // 2. Increment Saving Log Goal and update properties permanently on the goal
    const updated = savingGoals.map(g => {
      if (g.id === selectedGoalForFunds.id) {
        const nextAmt = Math.min(g.targetAmount, g.currentAmount + addVal);
        const nextAccountId = actionType === 'none' ? 'none' : (customDestId || g.account_id);
        const nextTreatment: 'savings' | 'history' | undefined = actionType === 'expense' ? 'history' : (actionType === 'none' ? undefined : 'savings');
        return { 
          ...g, 
          currentAmount: nextAmt, 
          account_id: nextAccountId !== 'none' ? nextAccountId : undefined,
          saving_treatment: nextTreatment
        };
      }
      return g;
    });

    persistSavingGoals(updated);
    setIsAddFundsModalOpen(false);
    setSelectedGoalForFunds(null);
  };

  const handleAddFundsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGoalForFunds) return;
    handleAddFundsSubmitCustom(fundsActionType, transferSourceAccountId, transferDestAccountId);
  };

  // --- FIXED-CAP TRASH SOFT-DELETE LOGIC ---
  const deleteLog = (log: SavingGoal) => {
    const updatedGoals = savingGoals.filter(g => g.id !== log.id);
    persistSavingGoals(updatedGoals);

    const softDeletedItem: SavingGoal = {
      ...log,
      isDeleted: true,
      deletedAt: new Date().toISOString()
    };

    let updatedTrash = [...trashSavingGoals];
    if (updatedTrash.length >= 5) {
      // FIFO limit hit: dump oldest (index 0)
      const removed = updatedTrash.shift();
      console.log(`FIFO limit hit! Permanent dropping of oldest trash entry: ${removed?.title}`);
    }
    updatedTrash.push(softDeletedItem);
    persistTrashSavingGoals(updatedTrash);
  };

  // NOTE: Routine to wipe the trash entirely every 2 weeks of the month:
  /*
  const routineWipeTrash = () => {
    const now = new Date();
    // Wipe trash if day of month is 14 or 28 (representing every 2 weeks)
    if (now.getDate() === 14 || now.getDate() === 28) {
      setTrashSavingGoals([]);
      localStorage.setItem("aura_trash_saving_goals", JSON.stringify([]));
      console.log("Aura automatic routine Trash wipe completely completed.");
    }
  }
  */

  const restoreGoal = (goal: SavingGoal) => {
    const updatedTrash = trashSavingGoals.filter(g => g.id !== goal.id);
    persistTrashSavingGoals(updatedTrash);

    const restored: SavingGoal = {
      id: goal.id,
      title: goal.title,
      currentAmount: goal.currentAmount,
      targetAmount: goal.targetAmount
    };
    persistSavingGoals([...savingGoals, restored]);
  };

  const purgeTrashPermanently = () => {
    persistTrashSavingGoals([]);
  };

  // --- CALCULATE OBLIGATION MATHEMATICS ---
  const totalMonthlyCommitments = commitments
    .filter(c => c.isEnabled)
    .reduce((acc, c) => acc + getNormalizedMonthlyRate(c.amount, c.frequency), 0);

  // Calculate totals for Non-AI Math Widget
  const activeSavingGoals = savingGoals.filter(g => !g.isArchived);
  const totalTargetSaving = activeSavingGoals.reduce((sum, g) => sum + g.targetAmount, 0);
  const totalCurrentSaving = activeSavingGoals.reduce((sum, g) => sum + g.currentAmount, 0);
  const aggregatePercentage = totalTargetSaving > 0 ? Math.round((totalCurrentSaving / totalTargetSaving) * 100) : 0;

  // --- COMMITMENT ACTIONS ---
  const handleStartEdit = (commitment: Commitment) => {
    setEditingId(commitment.id);
    setName(commitment.name);
    setAmount(commitment.amount.toString());
    setFrequency(commitment.frequency);
    setCategory(commitment.category);
    setDueDate(commitment.dueDate || "");
    setNotes(commitment.notes || "");
    setCommitmentAccountId(commitment.account_id || "none");
    setIsAdding(true);
  };

  const handleCommitmentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !amount) return;

    if (editingId) {
      const updatedCommitment: Commitment = {
        id: editingId,
        name,
        amount: parseFloat(amount) || 0,
        frequency,
        category,
        dueDate: dueDate || undefined,
        notes: notes || undefined,
        isEnabled: true,
        account_id: commitmentAccountId !== "none" ? commitmentAccountId : undefined
      };
      onEditCommitment(updatedCommitment);
    } else {
      const newCommitment: Commitment = {
        id: crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 9),
        name,
        amount: parseFloat(amount) || 0,
        frequency,
        category,
        dueDate: dueDate || undefined,
        notes: notes || undefined,
        isEnabled: true,
        account_id: commitmentAccountId !== "none" ? commitmentAccountId : undefined
      };
      onAddCommitment(newCommitment);
    }
    resetCommitmentForm();
  };

  const resetCommitmentForm = () => {
    setName("");
    setAmount("");
    setFrequency("monthly");
    setCategory("Bills");
    setDueDate("");
    setNotes("");
    setCommitmentAccountId("none");
    setEditingId(null);
    setIsAdding(false);
  };

  const loadPreset = (preset: typeof COMMITMENT_PRESETS[0]) => {
    setName(preset.name);
    setCategory(preset.category);
    setAmount(preset.amount.toString());
    setFrequency(preset.frequency);
    setEditingId(null);
    setIsAdding(true);
  };

  return (
    <div className="space-y-6 text-slate-800 dark:text-slate-200">
      
      {/* 1. TOP ZONE (Header Toggle Row) */}
      <div id="commitments-header-toggle-zone" className="flex flex-col sm:flex-row gap-4 items-center justify-between bg-white/45 dark:bg-[#11141B]/45 p-4 rounded-2xl border border-slate-200 dark:border-slate-800/80 shadow-xl backdrop-blur-md">
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div id="commitments-subtab-toggle-card" className="flex flex-1 sm:flex-initial bg-slate-100 dark:bg-slate-900/85 p-1.5 rounded-xl border border-slate-200/50 dark:border-slate-800/60 max-w-md shrink-0">
            <button
              onClick={() => setActiveSubTab('commitments')}
              className={`flex-1 text-center py-2 px-4 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeSubTab === 'commitments'
                  ? "bg-emerald-500 text-slate-950 shadow-md scale-[1.02]"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              Fixed Bills
            </button>
            <button
              onClick={() => setActiveSubTab('savings')}
              className={`flex-1 text-center py-2 px-4 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeSubTab === 'savings'
                  ? "bg-emerald-500 text-slate-950 shadow-md scale-[1.02]"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              Savings & Envelopes
            </button>
          </div>

          {/* Pin Home Tab Star Button - Side-by-side containing flex even on mobile */}
          <button
            onClick={togglePinCurrentTab}
            type="button"
            title={pinnedTab === activeSubTab ? "Unpin Default Home Screen" : "Pin current page as default on login"}
            className={`p-2.5 rounded-xl border transition-all cursor-pointer active:scale-95 flex items-center justify-center shrink-0 ${
              pinnedTab === activeSubTab
                ? "bg-amber-500/15 border-amber-500 text-amber-500 shadow-amber-500/5 shadow-md"
                : "bg-slate-100 dark:bg-[#161B22] border-slate-200 dark:border-slate-850 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
            }`}
          >
            <Star className={`h-4 w-4 ${pinnedTab === activeSubTab ? 'fill-amber-500 text-amber-500' : ''}`} />
          </button>
        </div>
      </div>

      {/* 2. MIDDLE ZONE (Context-Aware Smart Hero Widget with automatic API verification and click toggling with Collapsing for Mobile Minimalism) */}
      <AnimatePresence mode="wait">
        {activeSubTab === 'savings' ? (
          // --- SAVING GOALS WIDGETS ---
          !isFallbackActive ? (
            <motion.div
              key="ai-hero-savings"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.2 }}
              onClick={() => setUserToggledManual(true)}
              className="relative overflow-hidden p-6 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xl space-y-4 cursor-pointer group hover:border-emerald-500/50 dark:hover:border-emerald-400/40 transition-all duration-300 select-none bg-white/75 dark:bg-slate-900/60 backdrop-blur-xl"
            >
              {/* Glassmorphic Ambient Mesh Glows */}
              <div className="absolute -right-16 -top-16 w-44 h-44 bg-emerald-500/10 dark:bg-emerald-500/20 rounded-full blur-3xl group-hover:bg-emerald-400/25 pointer-events-none transition-all duration-500" />
              <div className="absolute -left-16 -bottom-16 w-44 h-44 bg-teal-500/10 dark:bg-teal-500/15 rounded-full blur-3xl pointer-events-none" />

              <div className="relative z-10 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-ping"></span>
                  <span className="text-[10px] uppercase font-mono text-emerald-600 dark:text-emerald-300 font-bold tracking-widest truncate">Aura Saving Oracle Active</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {!isMobileGrid && (
                    <span className="text-[9px] font-mono text-slate-500 dark:text-slate-400 group-hover:text-slate-700 dark:group-hover:text-emerald-300 transition-all">Click card to switch view</span>
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsWidgetCollapsed(!isWidgetCollapsed);
                    }}
                    className="flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-450 font-mono font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-950 dark:hover:bg-slate-900 border border-slate-205 dark:border-slate-800 px-2.5 py-1 rounded-lg cursor-pointer transition duration-150"
                  >
                    <span>{isWidgetCollapsed ? "Expand" : "Collapse"}</span>
                    {isWidgetCollapsed ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {!isWidgetCollapsed ? (
                <>
                  <h3 className="relative z-10 text-base sm:text-lg font-black text-slate-900 dark:text-white leading-snug tracking-tight">
                    "Capital accumulates where compounding compounders gather."
                  </h3>

                  <p className="relative z-10 text-xs text-slate-700 dark:text-slate-200 leading-relaxed max-w-3xl">
                    Your goals list spans <strong className="text-emerald-600 dark:text-emerald-450 font-extrabold">{savingGoals.length}</strong> active target logs, with <strong className="text-emerald-600 dark:text-emerald-450 font-extrabold">{currencySymbol}{totalCurrentSaving.toLocaleString()}</strong> already secured.
                    Optimizing monthly regular commitments of <strong className="text-emerald-600 dark:text-emerald-450 font-extrabold">{currencySymbol}{totalMonthlyCommitments.toFixed(0)}</strong> can unlock higher leverage for compounding. Click to view math sheet!
                  </p>
                </>
              ) : (
                <div className="text-xs font-bold text-emerald-650 dark:text-emerald-400 font-mono mt-1">
                  Saved: {currencySymbol}{totalCurrentSaving.toLocaleString()} across {savingGoals.length} accounts ({aggregatePercentage}% complete)
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="fallback-math-savings"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.2 }}
              onClick={() => setUserToggledManual(false)}
              className="relative overflow-hidden p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-4 cursor-pointer group hover:border-emerald-500/50 dark:hover:border-emerald-400/40 transition-all duration-300 select-none bg-white/75 dark:bg-slate-900/60 backdrop-blur-xl"
            >
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                  <TrendingUp className="h-4.5 w-4.5 shrink-0" />
                  <span className="text-[10px] uppercase font-mono font-bold tracking-widest truncate">Unified Savings Balance Sheet</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {!isMobileGrid && (
                    apiWorks ? (
                      <span className="text-[9px] font-mono text-slate-500 dark:text-slate-400 group-hover:text-slate-700 dark:group-hover:text-emerald-300 transition-all">Click card for AI analysis</span>
                    ) : (
                      <span className="text-[9px] font-mono text-amber-700 dark:text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20 hidden sm:inline-block">API Offline (Local Stats)</span>
                    )
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsWidgetCollapsed(!isWidgetCollapsed);
                    }}
                    className="flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-450 font-mono font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-950 dark:hover:bg-slate-900 border border-slate-200 dark:border-slate-800 px-2.5 py-1 rounded-lg cursor-pointer transition duration-150"
                  >
                    <span>{isWidgetCollapsed ? "Expand" : "Collapse"}</span>
                    {isWidgetCollapsed ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {!isWidgetCollapsed ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-4 bg-slate-50/70 dark:bg-slate-950/40 rounded-xl border border-slate-150 dark:border-slate-800">
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-extrabold tracking-wider font-mono">Gross Target Aggregate</span>
                    <p className="text-xl font-extrabold text-slate-900 dark:text-slate-100 mt-1">{currencySymbol}{totalTargetSaving.toLocaleString()}</p>
                  </div>
                  <div className="p-4 bg-slate-50/70 dark:bg-slate-950/40 rounded-xl border border-slate-150 dark:border-slate-800">
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-extrabold tracking-wider font-mono">Total Capital Saved</span>
                    <p className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">{currencySymbol}{totalCurrentSaving.toLocaleString()}</p>
                  </div>
                  <div className="p-4 bg-slate-50/70 dark:bg-slate-950/40 rounded-xl border border-slate-150 dark:border-slate-800">
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-extrabold tracking-wider font-mono">Unified Speed Ratio</span>
                    <p className="text-xl font-extrabold text-teal-605 dark:text-teal-400 mt-1">{aggregatePercentage}% completed</p>
                  </div>
                </div>
              ) : (
                <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400 font-mono mt-1">
                  Total Saved: {currencySymbol}{totalCurrentSaving.toLocaleString()} of {currencySymbol}{totalTargetSaving.toLocaleString()} Target
                </div>
              )}
            </motion.div>
          )
        ) : (
          // --- FIXED BILLS WIDGETS ---
          !isFallbackActive ? (
            <motion.div
              key="ai-hero-commitments"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.2 }}
              onClick={() => setUserToggledManual(true)}
              className="relative overflow-hidden p-6 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xl space-y-4 cursor-pointer group hover:border-emerald-500/50 dark:hover:border-emerald-400/40 transition-all duration-300 select-none bg-white/75 dark:bg-slate-900/60 backdrop-blur-xl"
            >
              {/* Glassmorphic Ambient Mesh Glows */}
              <div className="absolute -right-16 -top-16 w-44 h-44 bg-teal-500/10 dark:bg-teal-500/15 rounded-full blur-3xl group-hover:bg-teal-400/25 pointer-events-none transition-all duration-500" />
              <div className="absolute -left-16 -bottom-16 w-44 h-44 bg-emerald-500/10 dark:bg-emerald-500/20 rounded-full blur-3xl pointer-events-none" />

              <div className="relative z-10 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-ping"></span>
                  <span className="text-[10px] uppercase font-mono text-emerald-600 dark:text-emerald-300 font-bold tracking-widest">Aura Commitment Analyzer</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {!isMobileGrid && (
                    <span className="text-[9px] font-mono text-slate-500 dark:text-slate-400 group-hover:text-slate-700 dark:group-hover:text-emerald-300 transition-all">Click card to switch view</span>
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsWidgetCollapsed(!isWidgetCollapsed);
                    }}
                    className="flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-400 hover:text-emerald-555 font-mono font-bold bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-2.5 py-1 rounded-lg cursor-pointer transition duration-150 animate-none"
                  >
                    <span>{isWidgetCollapsed ? "Expand" : "Collapse"}</span>
                    {isWidgetCollapsed ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {!isWidgetCollapsed ? (
                <>
                  <h3 className="relative z-10 text-base sm:text-lg font-black text-slate-900 dark:text-white leading-snug tracking-tight">
                    Total Monthly Liability: {currencySymbol}{totalMonthlyCommitments.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </h3>

                  <p className="relative z-10 text-xs text-slate-700 dark:text-slate-200 leading-relaxed max-w-3xl">
                    Your fixed bills comprise recurring subscriptions (e.g., Netflix, fitness memberships, internet utility providers) and regular obligations. 
                    Tracking constant monthly liabilities allows you to safely lock down your required baseline outflow. Protecting these regular expenditures secures your discretionary budgets.
                  </p>
                </>
              ) : (
                <div className="text-xs font-bold text-emerald-650 dark:text-emerald-400 font-mono mt-1">
                  Monthly Liability: {currencySymbol}{totalMonthlyCommitments.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ({commitments.filter(c => c.isEnabled).length} active)
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="fallback-math-commitments"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.2 }}
              onClick={() => setUserToggledManual(false)}
              className="relative overflow-hidden p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-4 cursor-pointer group hover:border-emerald-500/50 dark:hover:border-emerald-400/40 transition-all duration-300 select-none bg-white/75 dark:bg-slate-900/60 backdrop-blur-xl"
            >
              <div className="flex items-center justify-between gap-4 font-mono">
                <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-mono">
                  <Calendar className="h-4.5 w-4.5 shrink-0" />
                  <span className="text-[10px] uppercase font-mono font-bold tracking-widest truncate">Fixed Bill Ledger Breakdown</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {!isMobileGrid && (
                    apiWorks ? (
                      <span className="text-[9px] font-mono text-slate-500 dark:text-slate-400 group-hover:text-slate-700 dark:group-hover:text-emerald-300 transition-all">Click card for AI analysis</span>
                    ) : (
                      <span className="text-[9px] font-mono text-amber-705 dark:text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20 hidden sm:inline-block">API Offline (Local Stats)</span>
                    )
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsWidgetCollapsed(!isWidgetCollapsed);
                    }}
                    className="flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-400 hover:text-emerald-555 font-mono font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-95 border border-slate-200 dark:border-slate-800 px-2.5 py-1 rounded-lg cursor-pointer transition duration-150"
                  >
                    <span>{isWidgetCollapsed ? "Expand" : "Collapse"}</span>
                    {isWidgetCollapsed ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {!isWidgetCollapsed ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-4 bg-slate-50/70 dark:bg-slate-950/40 rounded-xl border border-slate-150 dark:border-slate-800">
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-extrabold tracking-wider font-mono">Active Subscriptions</span>
                    <p className="text-xl font-extrabold text-slate-900 dark:text-slate-100 mt-1 whitespace-nowrap">
                      {commitments.filter(c => c.isEnabled).length} active bills
                    </p>
                  </div>
                  <div className="p-4 bg-slate-50/70 dark:bg-slate-950/40 rounded-xl border border-slate-150 dark:border-slate-800">
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-extrabold tracking-wider font-mono">Monthly Outflow Equivalent</span>
                    <p className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">{currencySymbol}{totalMonthlyCommitments.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                  </div>
                  <div className="p-4 bg-slate-50/70 dark:bg-slate-950/40 rounded-xl border border-slate-150 dark:border-slate-800">
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-extrabold tracking-wider font-mono">Annualized Outflow Projection</span>
                    <p className="text-xl font-extrabold text-teal-605 dark:text-teal-400 mt-1">{currencySymbol}{(totalMonthlyCommitments * 12).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/yr</p>
                  </div>
                </div>
              ) : (
                <div className="text-xs font-bold text-emerald-605 dark:text-emerald-400 font-mono mt-1">
                  Active Bills: {commitments.filter(c => c.isEnabled).length} with {currencySymbol}{totalMonthlyCommitments.toLocaleString(undefined, { minimumFractionDigits: 2 })}/mo Equivalent
                </div>
              )}
            </motion.div>
          )
        )}
      </AnimatePresence>

      {/* --- CONTENT SEGMENT SWITCHER --- */}
      {activeSubTab === 'commitments' ? (
        // RENDER MONTHLY RECURRING FIXED BILLS LIST 
        <div className="space-y-6">
          {/* Action Header bar with Add Button & Presets */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white/50 dark:bg-[#161B22]/50 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl backdrop-blur-md">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Receipt className="w-4 h-4 text-emerald-500" />
                <span>Fixed Bills & Recurring Commitments</span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Manage your regular bill obligations, subscriptions, and recurring overheads.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                resetCommitmentForm();
                setIsAdding(true);
              }}
              className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-600 active:scale-95 text-slate-950 font-extrabold text-xs rounded-xl flex items-center gap-1.5 transition-all shadow-lg cursor-pointer shrink-0 w-full sm:w-auto justify-center"
            >
              <Plus className="h-4.5 w-4.5" />
              <span>Add New Commitment</span>
            </button>
          </div>

          {/* Quick Presets Bar */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs no-scrollbar">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 shrink-0">Quick Presets:</span>
            {COMMITMENT_PRESETS.map((preset, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => loadPreset(preset)}
                className="px-2.5 py-1 bg-white/70 dark:bg-[#161B22] hover:bg-emerald-500/10 hover:border-emerald-500/40 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 rounded-lg text-[11px] font-medium transition shrink-0 cursor-pointer flex items-center gap-1"
              >
                <Plus className="w-3 h-3 text-emerald-500" />
                <span>{preset.name} ({currencySymbol}{preset.amount})</span>
              </button>
            ))}
          </div>

          {/* Commitments Modal Form */}
          <AnimatePresence>
            {isAdding && (
              <div 
                className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm overflow-y-auto"
                onClick={(e) => {
                  if (e.target === e.currentTarget) resetCommitmentForm();
                }}
              >
                <motion.div 
                  className="bg-white dark:bg-[#161B22] p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 max-w-lg w-full my-8 max-h-[90vh] overflow-y-auto"
                  initial={{ opacity: 0, scale: 0.95, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 10 }}
                  transition={{ duration: 0.2 }}
                >
                  <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-3">
                    <h4 className="text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-wide flex items-center gap-2">
                      <Receipt className="w-4 h-4 text-emerald-500" />
                      <span>{editingId ? "Modify Existing Liability Ledger" : "Enter Liability Blueprint Parameters"}</span>
                    </h4>
                    <button 
                      type="button"
                      onClick={resetCommitmentForm} 
                      className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 rounded-lg transition cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <form onSubmit={handleCommitmentSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-medium text-slate-650 dark:text-slate-300">
                    <div className="space-y-1.5 font-sans md:col-span-2">
                      <label className="text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[9px]">Commitment Title *</label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={e => setName(e.target.value)}
                        placeholder="e.g. TNB Home Electricity"
                        className="w-full px-3.5 py-2.5 bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-1 focus:ring-emerald-500 text-slate-800 dark:text-white placeholder-slate-400 dark:placeholder-slate-600"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[9px]">Amt Value ({currencySymbol}) *</label>
                      <input
                        type="number"
                        step="any"
                        required
                        value={amount}
                        onChange={e => setAmount(e.target.value)}
                        placeholder="e.g. 150.00"
                        className="w-full px-3.5 py-2.5 bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-1 focus:ring-emerald-500 text-slate-800 dark:text-white placeholder-slate-400 dark:placeholder-slate-600"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[9px]">Interval Cycle *</label>
                      <select
                        value={frequency}
                        onChange={e => setFrequency(e.target.value as any)}
                        className="w-full px-3.5 py-2.5 bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-300 rounded-xl outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
                      >
                        <option value="monthly">Monthly</option>
                        <option value="weekly">Weekly</option>
                        <option value="yearly">Yearly</option>
                      </select>
                    </div>

                    <div className="space-y-1.5 md:col-span-2">
                      <label className="text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[9px]">Classification Sphere *</label>
                      <select
                        value={category}
                        onChange={e => setCategory(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-300 rounded-xl outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
                      >
                        <option value="Rent">Rent / Mortgage</option>
                        <option value="Utilities">Utilities (Water, Power, Gas)</option>
                        <option value="Bills">Telecom & Internet</option>
                        <option value="Subscriptions">Streaming & Subscriptions</option>
                        <option value="Gym / Membership">Wellness & Gym</option>
                        <option value="Loan Payments">Loan Repayments</option>
                        <option value="Credit Cards">Credit Cards</option>
                        <option value="Custom">Custom / Other</option>
                      </select>
                    </div>

                    <div className="space-y-1.5 font-sans md:col-span-2">
                      <label className="text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[9px]">
                        {frequency === 'weekly' 
                          ? 'Due Day of Week *' 
                          : frequency === 'yearly' 
                            ? 'Due Date (Month & Day) *' 
                            : 'Due Day of Month (1 - 31) *'}
                      </label>
                      {frequency === 'weekly' ? (
                        <select
                          value={dueDate}
                          onChange={e => setDueDate(e.target.value)}
                          className="w-full px-3.5 py-2.5 bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-300 rounded-xl outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer font-bold"
                        >
                          <option value="1">Monday</option>
                          <option value="2">Tuesday</option>
                          <option value="3">Wednesday</option>
                          <option value="4">Thursday</option>
                          <option value="5">Friday</option>
                          <option value="6">Saturday</option>
                          <option value="7">Sunday</option>
                        </select>
                      ) : frequency === 'yearly' ? (
                        (() => {
                          const { month, day } = parseYearlyDueDate(dueDate);
                          return (
                            <div className="space-y-2">
                              <div className="grid grid-cols-2 gap-3">
                                <div>
                                  <label className="text-[9px] text-slate-500 dark:text-slate-400 font-semibold block mb-1">Month</label>
                                  <select
                                    value={month}
                                    onChange={e => setDueDate(`${e.target.value}-${day}`)}
                                    className="w-full px-3.5 py-2.5 bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-300 rounded-xl outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer font-bold text-xs"
                                  >
                                    <option value="01">January</option>
                                    <option value="02">February</option>
                                    <option value="03">March</option>
                                    <option value="04">April</option>
                                    <option value="05">May</option>
                                    <option value="06">June</option>
                                    <option value="07">July</option>
                                    <option value="08">August</option>
                                    <option value="09">September</option>
                                    <option value="10">October</option>
                                    <option value="11">November</option>
                                    <option value="12">December</option>
                                  </select>
                                </div>
                                <div>
                                  <label className="text-[9px] text-slate-500 dark:text-slate-400 font-semibold block mb-1">Day of Month</label>
                                  <input
                                    type="number"
                                    min="1"
                                    max="31"
                                    required
                                    value={parseInt(day, 10)}
                                    onChange={e => {
                                      const val = Math.min(31, Math.max(1, parseInt(e.target.value, 10) || 1));
                                      const newDay = String(val).padStart(2, "0");
                                      setDueDate(`${month}-${newDay}`);
                                    }}
                                    placeholder="e.g. 15"
                                    className="w-full px-3.5 py-2.5 bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-1 focus:ring-emerald-500 text-slate-800 dark:text-white font-bold text-xs"
                                  />
                                </div>
                              </div>
                              <div className="flex flex-wrap gap-1.5 pt-1">
                                {[1, 5, 10, 15, 25, 28].map((dayNum) => {
                                  const dayStr = String(dayNum).padStart(2, "0");
                                  const isActive = day === dayStr;
                                  return (
                                    <button
                                      type="button"
                                      key={dayNum}
                                      onClick={() => setDueDate(`${month}-${dayStr}`)}
                                      className={`text-[9px] px-2 py-0.5 rounded-lg border transition cursor-pointer select-none font-bold ${
                                        isActive
                                          ? "bg-emerald-500/15 border-emerald-500 text-emerald-600 dark:text-emerald-400"
                                          : "bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-550 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700"
                                      }`}
                                    >
                                      {dayNum === 1 ? "1st" : dayNum === 28 ? "28th (End)" : `${dayNum}th`}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })()
                      ) : (
                        <div className="space-y-2">
                          <input
                            type="number"
                            min="1"
                            max="31"
                            required
                            value={dueDate}
                            onChange={e => setDueDate(e.target.value)}
                            placeholder="e.g. 5"
                            className="w-full px-3.5 py-2.5 bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-1 focus:ring-emerald-500 text-slate-800 dark:text-white font-bold"
                          />
                          
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {[1, 5, 10, 15, 25, 28].map((dayNum) => {
                              const label = dayNum === 1 ? "1st" : dayNum === 28 ? "28th (End)" : `${dayNum}th`;
                              const isActive = dueDate === String(dayNum);
                              return (
                                <button
                                  type="button"
                                  key={dayNum}
                                  onClick={() => setDueDate(String(dayNum))}
                                  className={`text-[9px] px-2 py-0.5 rounded-lg border transition cursor-pointer select-none font-bold ${
                                    isActive
                                      ? "bg-emerald-500/15 border-emerald-500 text-emerald-600 dark:text-emerald-400"
                                      : "bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-550 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700"
                                  }`}
                                >
                                  {label}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="space-y-1.5 md:col-span-2">
                      <label className="text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[9px]">Billing Account / Assigned Wallet</label>
                      <select
                        value={commitmentAccountId}
                        onChange={e => setCommitmentAccountId(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-705 text-slate-800 dark:text-slate-300 rounded-xl outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
                      >
                        <option value="none">None (Fallback to default display / star wallet)</option>
                        {accounts.map(acc => (
                          <option key={acc.id} value={acc.id}>{acc.name}</option>
                        ))}
                      </select>
                    </div>

                    <div className="md:col-span-2 pt-3 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800 mt-2">
                      <button
                        type="button"
                        onClick={resetCommitmentForm}
                        className="bg-slate-100 dark:bg-[#0A0B0E] px-4 py-2 hover:bg-slate-200 dark:hover:bg-slate-800 transition text-slate-650 dark:text-slate-400 border border-slate-200 dark:border-slate-800 rounded-xl cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold px-4 py-2 transition rounded-xl cursor-pointer shadow-lg"
                      >
                        {editingId ? "Save Commitment Changes" : "Lock Obligation"}
                      </button>
                    </div>
                  </form>
                </motion.div>
              </div>
            )}
          </AnimatePresence>

          {/* Commitments Ledger list */}
          {commitments.length === 0 ? (
            <div className="text-center py-16 bg-white dark:bg-[#161B22] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-3">
              <Bookmark className="h-12 w-12 mx-auto text-slate-400/80" />
              <div className="space-y-1">
                <h4 className="text-slate-850 dark:text-white font-bold text-sm">No Active Liabilities Configured</h4>
                <p className="text-xs text-slate-550 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">
                  Start setting up your regular bills, subscriptions or debt repayments to manage overheads securely.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {commitments.map((c) => {
                const monthlyEquivalent = getNormalizedMonthlyRate(c.amount, c.frequency);

                return (
                  <div
                    key={c.id}
                    className={`p-5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all shadow-xl hover:border-slate-350 dark:hover:border-slate-700 ${
                      c.isEnabled
                        ? "bg-white dark:bg-[#161B22] border-slate-200 dark:border-slate-800 text-slate-805 dark:text-white"
                        : "bg-slate-50/50 dark:bg-slate-900/10 border-slate-150 dark:border-slate-850 opacity-40 hover:opacity-60"
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 dark:text-white text-xs sm:text-sm">{c.name}</span>
                        <span className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-650 dark:text-emerald-400 text-[8px] uppercase font-mono px-2 py-0.5 rounded-lg font-bold">
                          {c.category}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] text-slate-450 dark:text-slate-400 font-mono italic">Interval: {c.frequency}</span>
                        {c.dueDate && (
                          <span className="bg-amber-500/10 border border-amber-500/20 text-amber-650 dark:text-amber-400 text-[8px] uppercase font-mono px-2 py-0.5 rounded-lg font-bold">
                            Due: {
                              c.frequency === 'weekly' 
                                ? (['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][parseInt(c.dueDate) - 1] || 'Monday')
                                : c.frequency === 'yearly'
                                  ? (() => {
                                      const parts = c.dueDate.split(/[-/]/);
                                      if (parts.length >= 2) {
                                        const m = parseInt(parts[0], 10) - 1;
                                        const d = parseInt(parts[1], 10);
                                        const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
                                        return `${monthNames[m] || 'Jan'} ${d}`;
                                      }
                                      return `Day ${c.dueDate}`;
                                    })()
                                  : `Day ${c.dueDate}`
                            }
                          </span>
                        )}
                        {c.account_id && c.account_id !== "none" ? (
                          <span className="bg-indigo-500/10 border border-indigo-500/20 text-indigo-650 dark:text-indigo-400 text-[8px] uppercase font-mono px-2 py-0.5 rounded-lg font-bold">
                            Wallet: {accounts.find(a => a.id === c.account_id)?.name || "Primary Wallet"}
                          </span>
                        ) : (
                          <span className="bg-slate-500/10 border border-slate-500/20 text-slate-500 text-[8px] uppercase font-mono px-2 py-0.5 rounded-lg font-bold">
                            Wallet: Default Star fallback
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-5 border-t border-slate-150 dark:border-slate-800/80 sm:border-0 pt-2.5 sm:pt-0">
                      <div className="font-mono text-left sm:text-right">
                        <span className="text-slate-900 dark:text-white font-bold text-xs sm:text-sm">{currencySymbol} {c.amount.toFixed(2)}</span>
                        {c.frequency !== 'monthly' && (
                          <span className="text-[9px] text-slate-455 block">({currencySymbol} {monthlyEquivalent.toFixed(0)}/mo eq)</span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap">
                        {c.isEnabled && onPayCommitment && (
                          <button
                            type="button"
                            onClick={() => onPayCommitment(c.name, c.amount, c.account_id)}
                            className="px-3.5 py-1.5 bg-emerald-500 hover:bg-emerald-650 active:scale-95 text-slate-950 text-[10px] font-extrabold rounded-xl shadow-md transition-all cursor-pointer flex items-center justify-center gap-1 leading-none mr-1 select-none font-sans"
                          >
                            Pay
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onToggleCommitment(c.id)}
                          className="text-slate-400 hover:text-emerald-500 transition cursor-pointer"
                        >
                          {c.isEnabled ? (
                            <ToggleRight className="h-6 w-6 text-emerald-555" />
                          ) : (
                            <ToggleLeft className="h-6 w-6 text-slate-400 dark:text-slate-700" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStartEdit(c)}
                          className="p-2 text-slate-500 hover:text-emerald-450 bg-white/30 dark:bg-[#11141B] hover:bg-white/60 dark:hover:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer transition-all flex items-center justify-center shrink-0"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteCommitment(c.id)}
                          className="p-2 text-slate-500 hover:text-rose-455 bg-white/30 dark:bg-[#11141B] hover:bg-rose-500/10 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer transition-all flex items-center justify-center shrink-0"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        // RENDER SAVING GOALS TRACKER SECTION WITH COMPLETE FLUTTER-ALIGNED SCHEMES
        <div className="space-y-6">
          
          {/* 3. ACTION ZONE (+ Add New Goal Button) */}
          <div className="flex justify-start">
            <button
              onClick={handleOpenAddGoal}
              className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-extrabold text-xs rounded-xl flex items-center gap-1.5 transition-all shadow-lg cursor-pointer w-full sm:w-auto sm:max-w-[210px] active:scale-95 text-center justify-center shrink-0"
            >
              <Mail className="h-4.5 w-4.5" />
              <span>Add New Goal</span>
            </button>
          </div>

          {/* 4. LOG ENTRIES ZONE (Main Content grid vs list scrollable based on isMobileGrid) */}
          {activeSavingGoals.length === 0 ? (
            <div className="text-center py-16 bg-white dark:bg-[#161B22] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-3">
              <PiggyBank className="h-12 w-12 mx-auto text-slate-400/80 animate-bounce" />
              <div className="space-y-1">
                <h4 className="text-slate-850 dark:text-white font-bold text-sm">No Active Saving Log Entries Configured</h4>
                <p className="text-xs text-slate-550 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">
                  Start mapping your financial benchmarks and budget goals. Saving money yields massive compound growth!
                </p>
              </div>
            </div>
          ) : (
            <div className={isMobileGrid ? "space-y-4" : "grid grid-cols-1 md:grid-cols-2 gap-4"}>
              {activeSavingGoals.map((g) => {
                const monthlySaved = getGoalMonthlyAdded(g);
                const isExpenseBudget = g.saving_treatment === 'history';
                
                // If isMonthly reset mode, evaluate ratio on monthly contributions rather than total cumulative
                const displayCurrent = g.isMonthly ? monthlySaved : g.currentAmount;
                const ratio = g.targetAmount > 0 ? (displayCurrent / g.targetAmount) : 0;
                const percentage = Math.round(ratio * 100);

                const isFullyMet = displayCurrent >= g.targetAmount;

                return (
                  <motion.div
                    key={g.id}
                    layoutId={g.id}
                    className="p-5 bg-white dark:bg-[#161B22] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-4 transition-all hover:border-slate-350 dark:hover:border-slate-700 flex flex-col justify-between"
                  >
                    {/* Header line of log card */}
                    <div className="flex items-start justify-between gap-2">
                       <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h4 className="font-bold text-slate-900 dark:text-white text-xs sm:text-sm line-clamp-1 truncate">{g.title}</h4>
                          <span className={`text-[8.5px] px-1.5 py-0.5 rounded-md font-extrabold uppercase font-mono border ${
                            isExpenseBudget 
                              ? "bg-amber-500/10 border-amber-500/20 text-amber-500" 
                              : "bg-emerald-500/10 border-emerald-500/20 text-emerald-505"
                          }`}>
                            {isExpenseBudget ? "Budget Envelope" : "Savings Goal"}
                          </span>
                          {g.isMonthly && (
                            <span className="bg-blue-500/15 border border-blue-550/25 text-blue-600 dark:text-blue-400 text-[8px] font-black uppercase font-mono px-1.5 py-0.5 rounded">
                              Monthly Tracked
                            </span>
                          )}
                        </div>
                        <div className="flex flex-col gap-0.5">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[10.5px] text-slate-850 dark:text-slate-300 font-mono font-extrabold">
                              {g.isMonthly ? (
                                <span>This Month: {currencySymbol}{monthlySaved.toLocaleString()} / {currencySymbol}{g.targetAmount.toLocaleString()}</span>
                              ) : (
                                <span>Saved: {currencySymbol}{g.currentAmount.toLocaleString()} / {currencySymbol}{g.targetAmount.toLocaleString()}</span>
                              )}
                            </span>
                            {g.account_id && g.account_id !== "none" ? (
                              <span className="bg-indigo-500/10 border border-indigo-500/20 text-indigo-650 dark:text-indigo-400 text-[8px] uppercase font-mono px-1.5 py-0.5 rounded font-bold" title={`Mode: ${g.saving_treatment}`}>
                                Wallet: {accounts.find(a => a.id === g.account_id)?.name || "Savings Wallet"}
                              </span>
                            ) : (
                              <span className="bg-slate-550/10 border border-slate-500/20 text-slate-555 text-[8px] uppercase font-mono px-1.5 py-0.5 rounded font-bold">
                                No Wallet Link
                              </span>
                            )}
                          </div>
                          
                          {/* Secondary metric helper */}
                          <div className="text-[9.5px] text-slate-500 dark:text-slate-400 font-sans italic">
                            {g.isMonthly ? (
                              <span>Lifetime Cumulative Balance: {currencySymbol}{g.currentAmount.toLocaleString()}</span>
                            ) : (
                              monthlySaved > 0 && <span>+{currencySymbol}{monthlySaved.toLocaleString()} added this month</span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className={`rounded-lg px-2.5 py-1 text-[10px] font-bold font-mono ${
                        isExpenseBudget
                          ? "bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400"
                          : "bg-emerald-500/10 border border-emerald-500/20 text-emerald-655 dark:text-emerald-400"
                      }`}>
                        {percentage}%
                      </div>
                    </div>

                    {/* Progress tracker indicator bar */}
                    <div className="w-full relative bg-slate-100 dark:bg-slate-950 rounded-full h-2.5 overflow-hidden border border-slate-200/40 dark:border-slate-850">
                      <div 
                        className={`h-full rounded-full transition-all duration-500 bg-gradient-to-r ${
                          isExpenseBudget
                            ? "from-amber-600 to-orange-400"
                            : "from-emerald-600 to-teal-400"
                        }`}
                        style={{ width: `${Math.min(100, Math.max(0, percentage))}%` }}
                      ></div>
                    </div>

                    {/* Action buttons list */}
                    <div className="flex items-center gap-1.5 pt-1 border-t border-slate-150 dark:border-slate-800/80">
                      {/* Add Funds Button */}
                      <button
                        type="button"
                        onClick={() => handleOpenAddFunds(g)}
                        className={`flex-1 py-1.5 px-3 hover:text-black bg-white/30 dark:bg-slate-900 border rounded-xl text-[10px] font-bold transition flex items-center justify-center gap-1 cursor-pointer ${
                          isExpenseBudget
                            ? "hover:bg-amber-500 text-amber-650 dark:text-amber-400 border-amber-500/30"
                            : "hover:bg-emerald-500 text-emerald-655 dark:text-emerald-400 border-emerald-500/30"
                        }`}
                      >
                        <Plus className="h-3 w-3" /> {isExpenseBudget ? "Fund Envelope" : "Add Funds"}
                      </button>

                      {/* Manual Archive Button */}
                      <button
                        type="button"
                        onClick={() => archiveGoal(g)}
                        title="Archive envelope & goal"
                        className={`p-2 rounded-xl border text-slate-500 hover:bg-indigo-550/15 cursor-pointer transition-all flex items-center justify-center shrink-0 ${
                          isFullyMet 
                            ? "bg-indigo-500/10 border-indigo-500/40 text-indigo-500 animate-pulse" 
                            : "bg-white/30 dark:bg-[#11141B] border-slate-200 dark:border-slate-800 hover:text-indigo-400"
                        }`}
                      >
                        <Archive className="h-3.5 w-3.5" />
                      </button>
                      
                      {/* Edit Goal Button */}
                      <button
                        type="button"
                        onClick={() => handleOpenEditGoal(g)}
                        title="Edit Saving Log"
                        className="p-2 bg-white/30 dark:bg-[#11141B] hover:bg-white/60 dark:hover:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-500 hover:text-emerald-450 cursor-pointer transition-all flex items-center justify-center shrink-0"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>

                      {/* Delete Goal Button */}
                      <button
                        type="button"
                        onClick={() => deleteLog(g)}
                        title="Delete Goal Log"
                        className="p-2 bg-white/30 dark:bg-[#11141B] hover:bg-rose-500/10 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-500 hover:text-rose-455 cursor-pointer transition-all flex items-center justify-center shrink-0"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* --- ADD/EDIT GOAL BOTTOM FORM MODAL DIALOG --- */}
      {isGoalModalOpen && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50 backdrop-blur-sm animate-fade-in">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-full max-w-sm bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-2xl text-slate-800 dark:text-slate-200 space-y-4"
          >
            <div className="flex items-center gap-2 text-emerald-500">
              <Target className="h-5 w-5" />
              <h4 className="font-extrabold text-sm uppercase tracking-wider">
                {editingGoal 
                  ? (editingGoal.saving_treatment === 'history' ? "Edit Budget Envelope" : "Edit Saving Goal") 
                  : (goalTreatment === 'history' ? "Create Budget Envelope" : "Create Saving Goal")
                }
              </h4>
            </div>

            <form onSubmit={handleSaveGoal} className="space-y-4 text-xs font-semibold">
              <div className="space-y-1">
                <label className="text-slate-505 uppercase text-[9px] font-bold">
                  {goalTreatment === 'history' ? "Envelope / Budget Name *" : "Goal / Asset Target Name *"}
                </label>
                <input
                  type="text"
                  required
                  placeholder={goalTreatment === 'history' ? "e.g. Cooking & Groceries, Coffee Envelope" : "e.g. Kyoto Family Escape"}
                  value={goalTitle}
                  onChange={(e) => setGoalTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-705 text-slate-850 dark:text-white rounded-xl focus:ring-1 focus:ring-emerald-500 outline-none"
                />
              </div>

              {/* Type Selector Pill Toggle */}
              <div className="space-y-1">
                <label className="text-slate-550 dark:text-slate-400 uppercase text-[9px] font-bold">Goal Frequency</label>
                <div className="grid grid-cols-2 p-1 bg-slate-100 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setGoalIsMonthly(false)}
                    className={`py-1.5 text-center text-[10px] font-black uppercase rounded-lg transition-all cursor-pointer ${
                      !goalIsMonthly
                        ? "bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-sm border border-slate-200 dark:border-slate-700 font-bold"
                        : "text-slate-500 dark:text-slate-400 hover:text-slate-850 dark:hover:text-slate-205"
                    }`}
                  >
                    One-Time Goal
                  </button>
                  <button
                    type="button"
                    onClick={() => setGoalIsMonthly(true)}
                    className={`py-1.5 text-center text-[10px] font-black uppercase rounded-lg transition-all cursor-pointer ${
                      goalIsMonthly
                        ? "bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-sm border border-slate-200 dark:border-slate-700 font-bold"
                        : "text-slate-500 dark:text-slate-400 hover:text-slate-850 dark:hover:text-slate-205"
                    }`}
                  >
                    Monthly Goal
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-slate-505 uppercase text-[9px] font-bold">
                    {goalTreatment === 'history' ? "Saving Goal *" : "Target Goal Amount *"} ({currencySymbol})
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    required
                    value={goalTarget}
                    onChange={(e) => setGoalTarget(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-705 text-slate-850 dark:text-white rounded-xl focus:ring-1 focus:ring-emerald-500 outline-none font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-slate-505 uppercase text-[9px] font-bold">
                    {goalTreatment === 'history' ? "Amount Funded *" : "Amount Saved *"} ({currencySymbol})
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    required
                    value={goalCurrent}
                    onChange={(e) => setGoalCurrent(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-705 text-slate-850 dark:text-white rounded-xl focus:ring-1 focus:ring-emerald-500 outline-none font-mono"
                  />
                </div>
              </div>

              {/* Associated Wallet Selector */}
              <div className="space-y-1">
                <label className="text-slate-505 uppercase text-[9px] font-bold">Associated Wallet Account</label>
                <select
                  value={goalAccountId}
                  onChange={(e) => setGoalAccountId(e.target.value)}
                  disabled={!!editingGoal}
                  className={`w-full px-3.5 py-2.5 border text-slate-850 dark:text-white rounded-xl focus:ring-1 focus:ring-emerald-500 outline-none ${
                    editingGoal 
                      ? "opacity-60 cursor-not-allowed bg-slate-100 dark:bg-slate-800/80 border-slate-200 dark:border-slate-800" 
                      : "bg-slate-50 dark:bg-[#0A0B0E] border-slate-200 dark:border-slate-705"
                  }`}
                >
                  <option value="none">None (No history log recording)</option>
                  {accounts.map(acc => (
                    <option key={acc.id} value={acc.id}>{acc.name}</option>
                  ))}
                </select>
                {editingGoal && (
                  <p className="text-[9px] text-slate-500 dark:text-slate-400 font-sans italic mt-0.5">
                    * Wallet relation is locked once the goal/envelope has been created.
                  </p>
                )}
                {goalAccountId === "none" && !editingGoal && (
                  <p className="text-[10px] text-amber-600 dark:text-amber-400 mt-1 font-sans">
                    ⚠️ Transaction will not be recorded in the history/ledger page.
                  </p>
                )}
              </div>

              {/* Treatment Options (only visible if wallet selected) */}
              {goalAccountId !== "none" && (
                <div className={`space-y-2 p-3 rounded-xl border ${editingGoal ? "opacity-70 bg-slate-100/50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800" : "bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800"}`}>
                  <span className="text-[9px] text-slate-500 uppercase font-bold block">Assigned Wallet Treatment Mode</span>
                  
                  <div className="flex flex-col gap-2.5">
                    <label className={`flex items-start gap-2.5 select-none ${editingGoal ? "cursor-not-allowed" : "cursor-pointer"}`}>
                      <input
                        type="radio"
                        name="saving_treatment"
                        value="savings"
                        checked={goalTreatment === "savings"}
                        onChange={() => !editingGoal && setGoalTreatment("savings")}
                        disabled={!!editingGoal}
                        className="mt-1 accent-emerald-500 cursor-pointer"
                      />
                      <div className="flex flex-col">
                        <span className="text-slate-800 dark:text-white text-xs font-bold font-sans">Savings Goal (Asset Retention)</span>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 leading-normal font-sans">
                          Build up your savings over time. Any money added here is kept safe as an asset you own. <span className="font-semibold block mt-0.5 text-[9px] text-emerald-500/90 dark:text-emerald-400/90">Best for: emergency funds, big purchases, a new gadget, or investments.</span>
                        </span>
                      </div>
                    </label>

                    <label className={`flex items-start gap-2.5 select-none border-t border-slate-205 dark:border-slate-800 pt-2.5 ${editingGoal ? "cursor-not-allowed" : "cursor-pointer"}`}>
                      <input
                        type="radio"
                        name="saving_treatment"
                        value="history"
                        checked={goalTreatment === "history"}
                        onChange={() => !editingGoal && setGoalTreatment("history")}
                        disabled={!!editingGoal}
                        className="mt-1 accent-emerald-500 cursor-pointer"
                      />
                      <div className="flex flex-col">
                        <span className="text-slate-800 dark:text-white text-xs font-bold font-sans">Envelope Budget (Outward Spending)</span>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 leading-normal font-sans">
                          Track a spending limit for specific expenses. Adding money here reduces your main wallet balance, treating it as spent or saved elsewhere (like putting physical cash into real envelopes). <span className="font-semibold block mt-0.5 text-[9px] text-emerald-500/90 dark:text-emerald-400/90">Best for: monthly bills, groceries, or tracking a budget limit.</span>
                        </span>
                      </div>
                    </label>
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-805">
                <button
                  type="button"
                  onClick={() => setIsGoalModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-55 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-500 text-slate-950 hover:bg-emerald-600 font-bold rounded-xl shadow-lg cursor-pointer"
                >
                  {editingGoal 
                    ? (editingGoal.saving_treatment === 'history' ? "Save Envelope" : "Save Goal") 
                    : (goalTreatment === 'history' ? "Create Envelope" : "Create Goal")
                  }
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* --- ADD FUNDS EXPAND PANEL MODAL --- */}
      {isAddFundsModalOpen && selectedGoalForFunds && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50 backdrop-blur-sm animate-fade-in">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-full max-w-sm bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-2xl text-slate-800 dark:text-slate-200 space-y-4"
          >
            <div className="flex items-center gap-2 text-teal-400">
              <PiggyBank className="h-5 w-5" />
              <h4 className="font-extrabold text-xs uppercase tracking-wider">Acquire Funds / Inject Capital</h4>
            </div>

            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                You are adding capital into the log goal: <strong className="text-slate-700 dark:text-emerald-100">"{selectedGoalForFunds.title}"</strong>. 
                Currently saved amount: {currencySymbol} {selectedGoalForFunds.currentAmount.toLocaleString()} of {currencySymbol} {selectedGoalForFunds.targetAmount.toLocaleString()}.
              </p>
            </div>

            <form onSubmit={handleAddFundsSubmit} className="space-y-4 text-xs font-semibold">
              <div className="space-y-1.5">
                <label className="text-slate-500 uppercase text-[9px] font-bold">Deposit Funds Value ({currencySymbol}) *</label>
                <input
                  type="number"
                  min="0.01"
                  step="any"
                  autoFocus
                  required
                  placeholder="e.g. 500"
                  value={fundAmountToAdd}
                  onChange={(e) => setFundAmountToAdd(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-705 text-slate-850 dark:text-white rounded-xl focus:ring-1 focus:ring-emerald-500 outline-none font-mono font-bold"
                />
              </div>

               {/* SIMPLIFIED DYNAMIC WALLET CHOICER WITH ADVANCED OVERRIDES */}
              {!showAdvancedFunds ? (
                <div className="bg-slate-50 dark:bg-[#0A0B0E] p-3 rounded-2xl border border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <span className="text-[8px] uppercase tracking-wider font-extrabold text-slate-500 block">Recommended logging pathway</span>
                    <span className="text-xs font-bold text-slate-800 dark:text-emerald-400">
                      {fundsActionType === 'transfer' ? "💸 Internal Transfer" :
                       fundsActionType === 'income' ? "💰 Income Inflow" :
                       fundsActionType === 'expense' ? "📉 Expense Logging" :
                       "🧩 Balance increment only"}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAdvancedFunds(true)}
                    className="px-2.5 py-1 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-650 dark:text-emerald-400 text-[10px] uppercase font-mono rounded-lg font-extrabold select-none transition"
                  >
                    Advanced ⚙️
                  </button>
                </div>
              ) : (
                <div className="space-y-3 p-3.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-1.5">
                    <label className="text-[#64748B] dark:text-[#94A3B8] uppercase text-[9px] font-bold block">Advanced Transaction Settings</label>
                    <button
                      type="button"
                      onClick={() => setShowAdvancedFunds(false)}
                      className="text-[9px] text-[#64748B] hover:text-emerald-500 font-bold hover:underline select-none"
                    >
                      Hide ✖
                    </button>
                  </div>
                  <select
                    value={fundsActionType}
                    onChange={(e) => setFundsActionType(e.target.value as any)}
                    className="w-full px-3 py-2 bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-800 text-slate-855 dark:text-white rounded-xl focus:ring-1 focus:ring-emerald-500 outline-none font-medium text-xs cursor-pointer"
                  >
                    <option value="transfer">💸 Internal Wallet Transfer (From Source to Destination)</option>
                    <option value="income">💰 External Inflow / Income (No reduction from another Wallet)</option>
                    <option value="expense">📉 Record Expense (Charges directly against Destination Wallet)</option>
                    <option value="none">🧩 Simple Number Log (Only increments target, no ledger logs)</option>
                  </select>
                </div>
              )}

              {/* DYNAMIC WALLET CHOOSRERS VISIBLE DIRECTLY */}
              {fundsActionType === 'transfer' ? (
                <div className="p-4 bg-blue-50/50 dark:bg-blue-950/10 border border-blue-150 dark:border-blue-900/30 rounded-2xl space-y-3 font-sans">
                  <span className="text-[10px] uppercase tracking-widest font-extrabold text-blue-600 dark:text-blue-400 block mb-1">
                    💸 Internal Savings Transfer Setup
                  </span>
                  
                  {/* Source Account Dropdown */}
                  <div className="space-y-1">
                    <label className="text-slate-500 dark:text-slate-400 uppercase text-[9px] font-bold block">
                      Source Wallet (From)
                    </label>
                    <select
                      value={transferSourceAccountId}
                      onChange={(e) => {
                        const val = e.target.value;
                        setTransferSourceAccountId(val);
                        if (transferDestAccountId === val) {
                          const fallback = accounts.find((a) => a.id !== val)?.id || "";
                          setTransferDestAccountId(fallback);
                        }
                      }}
                      className="w-full px-3 py-2 bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-800 text-slate-850 dark:text-white rounded-xl focus:ring-1 focus:ring-emerald-500 outline-none font-medium text-xs cursor-pointer"
                    >
                      {accounts.map((acc) => (
                        <option key={acc.id} value={acc.id}>
                          💰 {acc.name} ({currencySymbol}{getAccountCurrentBalance(acc).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Flow Directional Separator */}
                  <div className="flex justify-center -my-1 text-blue-500 dark:text-blue-400">
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-0.5 rounded-full shadow-sm">
                      <svg className="w-3.5 h-3.5 transform rotate-90" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                      </svg>
                    </div>
                  </div>

                  {/* Destination Account Dropdown */}
                  <div className="space-y-1">
                    <label className="text-slate-505 dark:text-slate-400 uppercase text-[9px] font-bold block">
                      Destination Wallet (To)
                    </label>
                    <select
                      value={transferDestAccountId}
                      onChange={(e) => setTransferDestAccountId(e.target.value)}
                      className="w-full px-3 py-2 bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-800 text-slate-850 dark:text-white rounded-xl focus:ring-1 focus:ring-emerald-500 outline-none font-medium text-xs cursor-pointer"
                    >
                      {accounts.filter((acc) => acc.id !== transferSourceAccountId).map((acc) => (
                        <option key={acc.id} value={acc.id}>
                          🎯 {acc.name} ({currencySymbol}{getAccountCurrentBalance(acc).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ) : (fundsActionType === 'income' || fundsActionType === 'expense') ? (
                <div className="p-3.5 bg-emerald-50/25 dark:bg-emerald-950/5 border border-emerald-150/30 dark:border-emerald-900/10 rounded-2xl space-y-1 font-sans">
                  <label className="text-slate-550 dark:text-slate-400 uppercase text-[9px] font-bold block">
                    Target Wallet Account ({fundsActionType === 'income' ? 'Inflow Destination' : 'At / Charge Expense'})
                  </label>
                  <select
                    value={transferDestAccountId}
                    onChange={(e) => setTransferDestAccountId(e.target.value)}
                    className="w-full px-3 py-2 bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-800 text-slate-850 dark:text-white rounded-xl focus:ring-1 focus:ring-emerald-500 outline-none font-medium text-xs cursor-pointer"
                  >
                    {accounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        🎯 {acc.name} ({currencySymbol}{getAccountCurrentBalance(acc).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })})
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="p-3 bg-amber-50/20 dark:bg-amber-950/10 border border-amber-300/20 rounded-xl space-y-1 font-sans">
                  <span className="text-[9px] uppercase tracking-wider font-bold text-amber-600 dark:text-amber-400 block">🧩 Simple Value Tracking Mode</span>
                  <p className="text-[10px] text-slate-500 leading-tight">
                    This deposit will directly increment the saved progress on this goal card only. No wallet historical transactions or balance adjustments will be recorded.
                  </p>
                </div>
              )}

              <div className="flex flex-col sm:flex-row justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddFundsModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-55 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>

                {fundsActionType === 'transfer' ? (
                  <button
                    type="submit"
                    disabled={!fundAmountToAdd || parseFloat(fundAmountToAdd) <= 0}
                    className="px-4 py-2 bg-blue-500 text-white hover:bg-blue-600 font-bold rounded-xl shadow-lg cursor-pointer disabled:opacity-50"
                  >
                    Confirm Transfer
                  </button>
                ) : fundsActionType === 'income' ? (
                  <button
                    type="submit"
                    disabled={!fundAmountToAdd || parseFloat(fundAmountToAdd) <= 0}
                    className="px-4 py-2 bg-emerald-500 text-slate-950 hover:bg-emerald-600 font-bold rounded-xl shadow-lg cursor-pointer disabled:opacity-50"
                  >
                    Add Fund as Income
                  </button>
                ) : fundsActionType === 'expense' ? (
                  <button
                    type="submit"
                    disabled={!fundAmountToAdd || parseFloat(fundAmountToAdd) <= 0}
                    className="px-4 py-2 bg-rose-500 text-white hover:bg-rose-600 font-bold rounded-xl shadow-lg cursor-pointer disabled:opacity-50"
                  >
                    Add Fund as Expense
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={!fundAmountToAdd || parseFloat(fundAmountToAdd) <= 0}
                    className="px-4 py-2 bg-slate-500 text-white hover:bg-slate-600 font-bold rounded-xl shadow-lg cursor-pointer disabled:opacity-50"
                  >
                    Confirm Simple Add
                  </button>
                )}
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
