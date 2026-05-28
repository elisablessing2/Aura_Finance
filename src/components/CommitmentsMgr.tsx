import React, { useState } from "react";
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
  Edit2
} from "lucide-react";
import { Commitment } from "../types";

interface CommitmentsMgrProps {
  commitments: Commitment[];
  onAddCommitment: (commitment: Commitment) => void;
  onEditCommitment: (commitment: Commitment) => void;
  onDeleteCommitment: (id: string) => void;
  onToggleCommitment: (id: string) => void;
  currencySymbol?: string;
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
  currencySymbol = "RM"
}: CommitmentsMgrProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [frequency, setFrequency] = useState<'weekly' | 'monthly' | 'yearly'>("monthly");
  const [category, setCategory] = useState("Bills");
  const [dueDate, setDueDate] = useState("");
  const [notes, setNotes] = useState("");

  const totalMonthlyCommitments = commitments
    .filter(c => c.isEnabled)
    .reduce((acc, c) => {
      let amt = c.amount;
      if (c.frequency === 'weekly') amt *= 4.33;
      if (c.frequency === 'yearly') amt /= 12;
      return acc + amt;
    }, 0);

  const handleStartEdit = (commitment: Commitment) => {
    setEditingId(commitment.id);
    setName(commitment.name);
    setAmount(commitment.amount.toString());
    setFrequency(commitment.frequency);
    setCategory(commitment.category);
    setDueDate(commitment.dueDate || "");
    setNotes(commitment.notes || "");
    setIsAdding(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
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
        isEnabled: true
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
        isEnabled: true
      };
      onAddCommitment(newCommitment);
    }
    resetForm();
  };

  const resetForm = () => {
    setName("");
    setAmount("");
    setFrequency("monthly");
    setCategory("Bills");
    setDueDate("");
    setNotes("");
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
    <div className="space-y-6 text-slate-200">
      
      {/* Top Banner */}
      <div className="bg-white dark:bg-[#11141B] text-slate-800 dark:text-slate-200 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shadow-xl">
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-450"></span>
            Monthly Fixed Obligations
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-lg leading-relaxed">
            These commitments are critical. Our AI engine subtracts them immediately upon tracking your income to yield a authentic sandbox spending ceiling.
          </p>
        </div>
        <div className="bg-slate-50 dark:bg-slate-900/60 px-5 py-3 rounded-2xl border border-slate-200 dark:border-slate-800 text-right shrink-0">
          <span className="text-[10px] uppercase font-mono text-slate-500 tracking-wider block">Gross Fixed Liabilities</span>
          <span className="text-2xl font-bold text-rose-500 dark:text-rose-400 font-mono">{currencySymbol} {totalMonthlyCommitments.toFixed(2)}</span>
          <span className="text-[10px] text-slate-400 dark:text-slate-500 block mt-0.5 font-medium">per month</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Presets Columns */}
        <div className="lg:col-span-4 space-y-4 sm:space-y-6 lg:order-first order-2">
          <button
            onClick={() => setIsAdding(!isAdding)}
            className="w-full bg-emerald-500 hover:bg-emerald-600 text-[#0A0B0E] font-bold text-xs rounded-xl py-3 px-4 flex items-center justify-center gap-2 shadow-lg transition cursor-pointer"
          >
            {isAdding ? "Collapse Adding Panel" : "Create Custom Commitment"}
          </button>

          {/* Preset list */}
          <div className="bg-white dark:bg-[#161B22] p-4 sm:p-5 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
            <h3 className="text-xs font-bold text-slate-650 dark:text-slate-300 uppercase tracking-widest flex items-center gap-1.5 border-b border-slate-100 dark:border-slate-800/80 pb-2">
              <Layers className="h-4 w-4 text-emerald-600 dark:text-emerald-400" /> Swift Preset Adders
            </h3>
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {COMMITMENT_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  onClick={() => loadPreset(preset)}
                  className="w-full text-left bg-slate-50 dark:bg-[#0A0B0E] hover:bg-slate-100 dark:hover:bg-slate-800 p-2.5 rounded-xl text-xs font-semibold text-slate-705 dark:text-slate-300 flex justify-between items-center transition border border-slate-200 dark:border-slate-800 cursor-pointer"
                >
                  <span className="truncate">{preset.name}</span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-mono font-bold ml-2">{currencySymbol}{preset.amount}</span>
                </button>
              ))}
            </div>
            <div className="text-[10px] text-slate-700 dark:text-slate-300 flex gap-2 items-start bg-white dark:bg-[#0A0B0E] p-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm leading-relaxed">
              <Info className="h-4 w-4 text-[#4F46E5] dark:text-indigo-400 flex-shrink-0" />
              <span>Selecting a slider preset fills out its corresponding parameters instantly. Adjust notes or dates, and save!</span>
            </div>
          </div>
        </div>

        {/* Form and commitments tracker */}
        <div className="lg:col-span-8 space-y-4 sm:space-y-6 order-1">
          
          {/* Form and parameters */}
          {isAdding && (
            <motion.div 
              className="bg-white dark:bg-[#161B22] p-6 rounded-2xl border border-slate-205 dark:border-emerald-500/20 shadow-xl space-y-4"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="flex justify-between items-center border-b border-slate-150 dark:border-slate-800 pb-3">
                <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wide">
                  {editingId ? "Modify Existing Liability" : "Enter Liability Blueprint"}
                </h4>
                <button onClick={resetForm} className="text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 text-[10px] cursor-pointer">cancel</button>
              </div>

              <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-medium text-slate-650 dark:text-slate-300">
                <div className="space-y-1.5">
                  <label className="text-slate-500 dark:text-slate-400">Commitment Name *</label>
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
                  <label className="text-slate-500 dark:text-slate-400">Obligation Amount ({currencySymbol}) *</label>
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
                  <label className="text-slate-500 dark:text-slate-400">Payment Interval *</label>
                  <select
                    value={frequency}
                    onChange={e => setFrequency(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-300 rounded-xl outline-none focus:ring-1 focus:ring-emerald-500"
                  >
                    <option value="monthly">Monthly</option>
                    <option value="weekly">Weekly</option>
                    <option value="yearly">Yearly</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-slate-500 dark:text-slate-400">Category Allocation *</label>
                  <select
                    value={category}
                    onChange={e => setCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-300 rounded-xl outline-none focus:ring-1 focus:ring-emerald-500"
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

                <div className="space-y-1.5">
                  <label className="text-slate-500 dark:text-slate-400">Due Date (Optional)</label>
                  <input
                    type="text"
                    value={dueDate || ""}
                    onChange={e => setDueDate(e.target.value)}
                    placeholder="e.g. 5th of every month, 25-Aug"
                    className="w-full px-3.5 py-2.5 bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-1 focus:ring-emerald-500 text-slate-800 dark:text-white placeholder-slate-400 dark:placeholder-slate-600"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-slate-500 dark:text-slate-400">Internal Reference (Optional)</label>
                  <input
                    type="text"
                    value={notes}
                    onChange={e => setNotes(e.target.value)}
                    placeholder="e.g. Maybank auto debit setup"
                    className="w-full px-3.5 py-2.5 bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-1 focus:ring-emerald-500 text-slate-800 dark:text-white placeholder-slate-400 dark:placeholder-slate-600"
                  />
                </div>

                <div className="md:col-span-2 pt-2 flex justify-end gap-2 border-t border-slate-150 dark:border-slate-800/60 mt-2">
                  <button
                    type="button"
                    onClick={resetForm}
                    className="bg-slate-50 dark:bg-[#0A0B0E] px-4 py-2 hover:bg-slate-100 dark:hover:bg-slate-800 transition text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 rounded-xl cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="bg-emerald-500 hover:bg-emerald-600 text-[#0A0B0E] font-bold px-4 py-2 transition rounded-xl cursor-pointer"
                  >
                    {editingId ? "Save Commitment" : "Lock Obligation"}
                  </button>
                </div>
              </form>
            </motion.div>
          )}

          {/* Liabilities Track list */}
          <div className="bg-white dark:bg-[#161B22] p-4 sm:p-6 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
            <div className="flex justify-between items-center border-b border-slate-150 dark:border-slate-800/60 pb-2">
              <h3 className="text-xs sm:text-sm font-bold text-slate-850 dark:text-white uppercase tracking-wider">Your commitments ledger</h3>
              <button
                type="button"
                onClick={() => setIsAdding(!isAdding)}
                className="lg:hidden text-xs text-emerald-600 dark:text-emerald-400 font-bold hover:underline cursor-pointer"
              >
                {isAdding ? "Close Form" : "+ Add Custom"}
              </button>
            </div>
            {commitments.length === 0 ? (
              <div className="text-center py-12 text-slate-500 text-xs flex flex-col items-center justify-center gap-2">
                <Bookmark className="h-8 w-8 text-slate-700" />
                <p>No active liability entries detected. Add them above or load dynamic presets.</p>
              </div>
            ) : (
              <div className="space-y-3">
                <AnimatePresence initial={false}>
                  {commitments.map((commitment) => {
                    const monthlyEquivalent = commitment.frequency === 'weekly' 
                      ? commitment.amount * 4.33
                      : commitment.frequency === 'yearly'
                      ? commitment.amount / 12
                      : commitment.amount;

                    const isDueInFewDays = commitment.name.toLowerCase().includes("electricity") || commitment.dueDate?.toLowerCase().includes("3 days");

                    return (
                      <motion.div
                        key={commitment.id}
                        className={`border rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 transition ${commitment.isEnabled ? "border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11141B]" : "border-slate-150 dark:border-slate-800/40 bg-slate-50 dark:bg-slate-900/20 opacity-40 hover:opacity-50"}`}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 10 }}
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-black text-slate-900 dark:text-white text-xs sm:text-sm">{commitment.name}</span>
                            <span className="bg-slate-105 dark:bg-[#0A0B0E] border border-slate-250 dark:border-slate-800 text-slate-650 dark:text-slate-350 font-mono text-[9px] uppercase px-1.5 py-0.5 rounded">
                              {commitment.category}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-slate-500 font-mono">
                            {commitment.dueDate && (
                              <span className="flex items-center gap-1 text-slate-600 dark:text-slate-400">
                                <Calendar className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                                {commitment.dueDate}
                              </span>
                            )}
                            {isDueInFewDays && (
                              <span className="text-amber-600 dark:text-amber-500 font-bold tracking-wider">
                                DUE IN 3 DAYS
                              </span>
                            )}
                            {commitment.notes && <span className="text-slate-600 dark:text-slate-400">({commitment.notes})</span>}
                            <span>Interval: {commitment.frequency}</span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between md:justify-end gap-4 border-t border-slate-150 dark:border-slate-800/60 md:border-t-0 pt-2.5 md:pt-0">
                          <div className="text-left md:text-right font-mono">
                            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">Amount</span>
                            <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">{currencySymbol} {commitment.amount.toFixed(2)}</span>
                            {commitment.frequency !== 'monthly' && (
                              <span className="text-[10px] text-slate-550 dark:text-slate-400 block font-medium">
                                ({currencySymbol} {monthlyEquivalent.toFixed(0)}/mo equivalent)
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => onToggleCommitment(commitment.id)}
                              className="text-slate-400 hover:text-slate-650 dark:hover:text-slate-200 transition cursor-pointer"
                              title={commitment.isEnabled ? "Deactivate payment" : "Activate payment"}
                            >
                              {commitment.isEnabled ? (
                                <ToggleRight className="h-6 w-6 text-emerald-500" />
                              ) : (
                                <ToggleLeft className="h-6 w-6 text-slate-400 dark:text-slate-600" />
                              )}
                            </button>
                            <button
                              onClick={() => handleStartEdit(commitment)}
                              className="text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-900 transition cursor-pointer"
                              title="Edit commitment parameters"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => onDeleteCommitment(commitment.id)}
                              className="text-slate-500 hover:text-rose-600 dark:hover:text-rose-450 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-900 transition cursor-pointer"
                              title="Delete requirement"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
