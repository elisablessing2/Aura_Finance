import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { CalendarDays, Check, X, Wallet, AlertTriangle, PiggyBank } from "lucide-react";
import { Commitment, FinancialAccount } from "../types";

interface CommitmentAlertModalProps {
  unloggedPastDue: Commitment[];
  accounts: FinancialAccount[];
  currencySymbol: string;
  onResolve: (selectedIds: string[], targetAccountId: string) => void;
  onClose: () => void;
}

// Simple internal status calculator
const calculateDueStrLocal = (c: Commitment): string => {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();
  const todayDate = now.getDate();
  const todayDayOfWeek = now.getDay() === 0 ? 7 : now.getDay();

  if (c.frequency === 'monthly') {
    const dueDay = parseInt(c.dueDate || "1") || 1;
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const cappedDueDay = Math.min(dueDay, daysInMonth);
    
    if (cappedDueDay === todayDate) return "Today";
    if (cappedDueDay === todayDate - 1) return "Yesterday";
    return `on Day ${cappedDueDay} of this month`;
  } else if (c.frequency === 'weekly') {
    const dueDayOfWeek = parseInt(c.dueDate || "1") || 1;
    const diff = dueDayOfWeek - todayDayOfWeek;
    if (diff === 0) return "Today";
    if (diff === -1) return "Yesterday";
    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const targetDay = (todayDayOfWeek + diff + 7) % 7;
    return `on ${days[targetDay === 0 ? 0 : targetDay]}`;
  } else if (c.frequency === 'yearly' && c.dueDate) {
    const parts = c.dueDate.split(/[-/]/);
    if (parts.length >= 2) {
      const dueMonth = parseInt(parts[0], 10) - 1;
      const dueDay = parseInt(parts[1], 10) || 1;
      const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      return `on ${monthNames[dueMonth] || 'Jan'} ${dueDay}`;
    }
  }
  return "recently";
};

export default function CommitmentAlertModal({
  unloggedPastDue,
  accounts,
  currencySymbol,
  onResolve,
  onClose
}: CommitmentAlertModalProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>(() => unloggedPastDue.map(c => c.id));
  const [selectedAccountId, setSelectedAccountId] = useState("primary-wallet");

  const toggleSelect = (id: string) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const toggleAll = () => {
    if (selectedIds.length === unloggedPastDue.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(unloggedPastDue.map(c => c.id));
    }
  };

  const handleAction = () => {
    onResolve(selectedIds, selectedAccountId);
  };

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50 backdrop-blur-sm animate-fade-in">
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="w-full max-w-md bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-2xl text-slate-850 dark:text-slate-200 space-y-4 font-sans"
      >
        {/* Header decoration */}
        <div className="flex items-start gap-3 border-b border-slate-100 dark:border-slate-805 pb-3">
          <div className="p-2.5 bg-amber-500/10 text-amber-500 dark:text-amber-400 rounded-xl leading-none">
            <AlertTriangle className="h-5 w-5 animate-bounce" />
          </div>
          <div className="space-y-0.5">
            <h4 className="font-extrabold text-[#111827] dark:text-white text-sm sm:text-base tracking-tight leading-tight">
              Unresolved Overheads Tracker
            </h4>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 tracking-wider uppercase font-bold">
              Automated recurrence scheduler
            </p>
          </div>
        </div>

        {/* Informational description */}
        <p className="text-xs text-slate-550 dark:text-slate-400 leading-relaxed font-semibold">
          We detected <strong className="text-emerald-500 dark:text-emerald-400">{unloggedPastDue.length}</strong> active obligations due recently that haven't been logged to your financial history for the current period yet.
        </p>

        {/* Scrollable obligation container list */}
        <div className="max-h-48 overflow-y-auto space-y-2 border border-slate-150 dark:border-slate-800 rounded-xl p-2 bg-slate-50/50 dark:bg-[#0E1117] pr-1.5 shadow-inner">
          <div className="flex justify-between items-center text-[9px] text-slate-400 font-bold px-1 uppercase tracking-wider mb-1">
            <span>Liability obligations ({unloggedPastDue.length})</span>
            <button
              onClick={toggleAll}
              type="button"
              className="text-emerald-500 hover:underline hover:text-emerald-600 transition uppercase"
            >
              {selectedIds.length === unloggedPastDue.length ? "Deselect All" : "Select All"}
            </button>
          </div>

          {unloggedPastDue.map(c => {
            const isChecked = selectedIds.includes(c.id);
            const dueWhen = calculateDueStrLocal(c);
            return (
              <div
                key={c.id}
                onClick={() => toggleSelect(c.id)}
                className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer select-none transition-all ${
                  isChecked
                    ? "bg-emerald-50/20 dark:bg-emerald-950/5 border-emerald-500/30 dark:border-emerald-500/20 text-[#1a3321] dark:text-emerald-100"
                    : "bg-white dark:bg-[#161B22] border-slate-201 dark:border-slate-805 text-slate-700 dark:text-slate-400 opacity-60 hover:opacity-90"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`h-4 w-4 rounded-md border flex items-center justify-center transition-all ${
                      isChecked
                        ? "bg-emerald-500 border-emerald-500 text-white"
                        : "border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F14]"
                    }`}
                  >
                    {isChecked && <Check className="h-3 w-3 stroke-[3]" />}
                  </div>
                  <div className="space-y-0.5 text-left">
                    <span className="font-bold text-xs block truncate max-w-[180px] leading-snug">
                      {c.name}
                    </span>
                    <span className="text-[9px] text-slate-500 dark:text-slate-450 uppercase tracking-wide font-bold">
                      Frequency: {c.frequency} (Due <span className="text-amber-600 dark:text-amber-400">{dueWhen}</span>)
                    </span>
                  </div>
                </div>

                <span className="font-mono text-xs font-black self-center text-slate-800 dark:text-white">
                  {currencySymbol} {c.amount.toFixed(2)}
                </span>
              </div>
            );
          })}
        </div>

        {/* Associated billing wallet picker */}
        <div className="space-y-1.5 p-3.5 bg-slate-50 dark:bg-[#0E1117] border border-slate-205 dark:border-slate-800 rounded-2xl">
          <label className="text-slate-505 dark:text-slate-400 uppercase text-[9px] font-bold block">
            Charge transaction output to wallet:
          </label>
          <div className="flex gap-2 items-center">
            <div className="p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-emerald-500">
              <Wallet className="h-4 w-4" />
            </div>
            <select
              value={selectedAccountId}
              onChange={e => setSelectedAccountId(e.target.value)}
              className="flex-1 px-3 py-2 bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-800 text-slate-850 dark:text-white rounded-xl focus:ring-1 focus:ring-emerald-500 outline-none font-bold text-xs cursor-pointer"
            >
              {accounts.map(acc => (
                <option key={acc.id} value={acc.id}>
                  💰 {acc.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Interactive buttons */}
        <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-slate-100 dark:border-slate-805">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 px-4 py-2.5 border border-slate-200 dark:border-slate-705 text-slate-550 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-900 text-xs font-bold rounded-xl cursor-pointer transition uppercase"
          >
            Dismiss Obligations
          </button>
          <button
            type="button"
            disabled={selectedIds.length === 0}
            onClick={handleAction}
            className="flex-1 px-4 py-2.5 bg-emerald-500 hover:bg-emerald-650 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 text-[#090D11] font-extrabold text-xs rounded-xl cursor-pointer transition uppercase tracking-wider shadow-md shadow-emerald-500/10 select-none flex items-center justify-center gap-1 leading-none"
          >
            Log Selected ({selectedIds.length})
          </button>
        </div>
      </motion.div>
    </div>
  );
}
