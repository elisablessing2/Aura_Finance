import React from "react";
import { Check, Trash2, AlertCircle } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { TrashLog, TrashCommitment, SavingGoal, FinancialAccount } from '../types';

interface SettingsTrashProps {
  onBack: () => void;
  trashLogs: TrashLog[];
  trashCommitments: TrashCommitment[];
  trashSavingGoals: SavingGoal[];
  currencySymbol: string;
  isSandboxMode: boolean;
  handleEmptyTrash: () => void;
  getDaysElapsed: (iso: string) => string;
  getExpirationDetails: (iso: string) => string;
  handleRestoreLog: (item: TrashLog) => void;
  handleDeleteLogPermanently: (id: string) => void;
  handleRestoreCommitment: (item: TrashCommitment) => void;
  handleDeleteCommitmentPermanently: (id: string) => void;
  handleRestoreSavingGoal: (item: SavingGoal) => void;
  handleDeleteSavingGoalPermanently: (id: string) => void;
  accounts: FinancialAccount[];
}

export default function SettingsTrash({
  onBack,
  trashLogs,
  trashCommitments,
  trashSavingGoals,
  currencySymbol,
  isSandboxMode,
  handleEmptyTrash,
  getDaysElapsed,
  getExpirationDetails,
  handleRestoreLog,
  handleDeleteLogPermanently,
  handleRestoreCommitment,
  handleDeleteCommitmentPermanently,
  handleRestoreSavingGoal,
  handleDeleteSavingGoalPermanently,
  accounts
}: SettingsTrashProps) {
  const [itemToRepair, setItemToRepair] = React.useState<{
    type: 'log' | 'commitment' | 'goal';
    item: any;
  } | null>(null);
  const [selectedWalletId, setSelectedWalletId] = React.useState<string>("");

  React.useEffect(() => {
    if (accounts && accounts.length > 0 && !selectedWalletId) {
      setSelectedWalletId(accounts[0].id);
    }
  }, [accounts, selectedWalletId]);

  const triggerRestoreLog = (item: TrashLog) => {
    if (item.account_id && !accounts.some(a => a.id === item.account_id)) {
      setItemToRepair({ type: 'log', item });
      if (accounts.length > 0) setSelectedWalletId(accounts[0].id);
    } else {
      handleRestoreLog(item);
    }
  };

  const triggerRestoreCommitment = (item: TrashCommitment) => {
    if (item.account_id && !accounts.some(a => a.id === item.account_id)) {
      setItemToRepair({ type: 'commitment', item });
      if (accounts.length > 0) setSelectedWalletId(accounts[0].id);
    } else {
      handleRestoreCommitment(item);
    }
  };

  const triggerRestoreSavingGoal = (item: SavingGoal) => {
    if (item.account_id && !accounts.some(a => a.id === item.account_id)) {
      setItemToRepair({ type: 'goal', item });
      if (accounts.length > 0) setSelectedWalletId(accounts[0].id);
    } else {
      handleRestoreSavingGoal(item);
    }
  };

  const handleRepairConfirm = () => {
    if (!itemToRepair) return;
    const repairedItem = { ...itemToRepair.item, account_id: selectedWalletId };
    
    if (itemToRepair.type === 'log') {
      handleRestoreLog(repairedItem);
    } else if (itemToRepair.type === 'commitment') {
      handleRestoreCommitment(repairedItem);
    } else {
      handleRestoreSavingGoal(repairedItem);
    }
    
    setItemToRepair(null);
  };
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1.5 text-[11px] font-bold text-slate-605 dark:text-slate-350 hover:text-emerald-600 dark:hover:text-emerald-400 bg-slate-100 dark:bg-slate-900 border border-slate-205 dark:border-slate-800 px-3 py-2 rounded-xl cursor-pointer transition shadow-sm"
          >
            ← Back to Settings Menu
          </button>
          <h2 className="text-sm sm:text-base font-black text-slate-905 dark:text-white uppercase tracking-wider flex items-center gap-1.5 font-sans">
            <Trash2 className="h-4 w-4 text-rose-500" />
            <span>Aura Recycling Bin</span>
          </h2>
        </div>
      </div>

      {/* Trash Page Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          
          {/* Log Transactions utilization capacity card */}
          <div className="bg-white dark:bg-[#161B22] p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest block font-mono">Deleted Transactions</span>
              <span className={`font-mono text-xs font-black px-2 py-0.5 rounded-full ${trashLogs.length >= 10 ? 'bg-rose-500/15 text-rose-500 border border-rose-500/20' : 'bg-slate-100 dark:bg-[#0A0B0E] text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800'}`}>
                {trashLogs.length} / 10 utilized
              </span>
            </div>
            <div className="space-y-1">
              <p className="text-lg font-black text-slate-800 dark:text-slate-200 font-mono">{trashLogs.length >= 10 ? "At Full Capacity" : `${10 - trashLogs.length} slots free`}</p>
              <p className="text-[10px] text-slate-500 leading-tight">Can hold max 10 transactions. Restoring immediately recovers records in active views.</p>
            </div>
            <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-[#0A0B0E] overflow-hidden relative border border-slate-203 dark:border-slate-800/80">
              <div 
                className={`h-full rounded-full transition-all duration-300 ${trashLogs.length >= 8 ? 'bg-rose-500 shadow-[0_0_8px_rgba(239,68,68,0.4)]' : 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.3)]'}`}
                style={{ width: `${(trashLogs.length / 10) * 100}%` }}
              />
            </div>
          </div>

          {/* Commitments utilization capacity card */}
          <div className="bg-white dark:bg-[#161B22] p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest block font-mono">Deleted Commitments</span>
              <span className={`font-mono text-xs font-black px-2 py-0.5 rounded-full ${trashCommitments.length >= 5 ? 'bg-rose-500/15 text-rose-500 border border-rose-500/20' : 'bg-slate-100 dark:bg-[#0A0B0E] text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800'}`}>
                {trashCommitments.length} / 5 utilized
              </span>
            </div>
            <div className="space-y-1">
              <p className="text-lg font-black text-slate-800 dark:text-slate-200 font-mono">{trashCommitments.length >= 5 ? "At Full Capacity" : `${5 - trashCommitments.length} slots free`}</p>
              <p className="text-[10px] text-slate-500 leading-tight">Can hold max 5 monthly fixed commitments. Prevents uncalculated loss of records.</p>
            </div>
            <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-[#0A0B0E] overflow-hidden relative border border-slate-200 dark:border-slate-800/80">
              <div 
                className={`h-full rounded-full transition-all duration-300 ${trashCommitments.length >= 4 ? 'bg-rose-500 shadow-[0_0_8px_rgba(239,68,68,0.4)]' : 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.3)]'}`}
                style={{ width: `${(trashCommitments.length / 5) * 100}%` }}
              />
            </div>
          </div>

          {/* Saving Goals utilization capacity card */}
          <div className="bg-white dark:bg-[#161B22] p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest block font-mono">Deleted Goals</span>
              <span className={`font-mono text-xs font-black px-2 py-0.5 rounded-full ${trashSavingGoals.length >= 5 ? 'bg-rose-500/15 text-rose-500 border border-rose-500/20' : 'bg-slate-100 dark:bg-[#0A0B0E] text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800'}`}>
                {trashSavingGoals.length} / 5 utilized
              </span>
            </div>
            <div className="space-y-1">
              <p className="text-lg font-black text-slate-800 dark:text-slate-200 font-mono">{trashSavingGoals.length >= 5 ? "At Full Capacity" : `${5 - trashSavingGoals.length} slots free`}</p>
              <p className="text-[10px] text-slate-500 leading-tight">Can hold up to 5 soft-deleted saving target bench logs.</p>
            </div>
            <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-[#0A0B0E] overflow-hidden relative border border-slate-202 dark:border-slate-800/80">
              <div 
                className={`h-full rounded-full transition-all duration-300 ${trashSavingGoals.length >= 4 ? 'bg-rose-500 shadow-[0_0_8px_rgba(239,68,68,0.4)]' : 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.3)]'}`}
                style={{ width: `${(trashSavingGoals.length / 5) * 100}%` }}
              />
            </div>
          </div>

          {/* Clear actions card */}
          <div className="bg-white dark:bg-[#161B22] p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl flex flex-col justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-extrabold text-slate-855 dark:text-slate-300 uppercase tracking-widest block leading-none">Global Action Center</p>
              <p className="text-[10px] text-slate-500 leading-tight">Instantly wipe all recycling bin resources. This operation is non-reversible.</p>
            </div>
            <div>
              <button
                type="button"
                disabled={trashLogs.length === 0 && trashCommitments.length === 0 && trashSavingGoals.length === 0}
                onClick={handleEmptyTrash}
                className="w-full py-2.5 px-4 bg-rose-500 text-white hover:bg-rose-600 border border-transparent text-xs font-black rounded-xl transition cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed text-center flex items-center justify-center gap-1.5 shadow-md shadow-rose-500/10"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Empty Trash PermanentlyCenter</span>
              </button>
            </div>
          </div>
      </div>

      {/* Warning Notice Box with Sandbox Context info */}
      <div className="p-4 bg-amber-500/5 dark:bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-550 text-xs leading-relaxed font-medium">
        <p className="font-bold flex items-center gap-1.5 mb-1 text-amber-600 dark:text-amber-400">
          <AlertCircle className="w-4 h-4 shrink-0 text-amber-500" />
          <span>Notice on Deletion & Storage Isolation</span>
        </p>
        <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-normal">
          All deleted records are quarantined for up to <strong>14 days (2 weeks)</strong>. Our automatic background cleanup routine runs dynamically on load to permanently purge items older than 2 weeks. Restoring an item returns the record to your ledger, instantly resolving recalculations.
          {isSandboxMode ? (
            <span> Since you are operating in a <strong>Local Offline Mode</strong>, your trash collections are stored strictly within this browser's local memory. Authenticate with a Google Account to secure data safely online.</span>
          ) : (
            <span> Since you are logged in, your trash collections are safely synchronized to Cloud Firestore storage.</span>
          )}
        </p>
      </div>

      {/* Main section lists */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        
        {/* Deleted Transactions Card List */}
        <div className="bg-white dark:bg-[#161B22] p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
          <h4 className="text-xs font-bold text-slate-655 dark:text-slate-300 uppercase tracking-widest border-b border-slate-100 dark:border-slate-800 pb-2 flex items-center justify-between">
            <span>Transactions Tab</span>
            <span className="text-[10px] text-slate-500 font-mono">Limit: 10 max</span>
          </h4>
          
          {trashLogs.length === 0 ? (
            <div className="py-12 text-center text-slate-400 space-y-2">
              <Check className="w-8 h-8 text-emerald-400 mx-auto animate-pulse" />
              <p className="text-xs font-bold text-slate-700 dark:text-slate-350">Transaction Trash is Empty</p>
              <p className="text-[10px] text-slate-500 max-w-[240px] mx-auto">No deleted transaction records found. Items deleted from your Ledger will appear here safely.</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1">
              {trashLogs.map(item => {
                const elapsed = getDaysElapsed(item.deletedAt);
                const purgesIn = getExpirationDetails(item.deletedAt);
                return (
                  <div key={item.id} className="bg-slate-50/50 dark:bg-[#0A0B0E]/65 p-4 rounded-xl border border-slate-200 dark:border-slate-850 flex flex-col justify-between gap-3 text-xs shadow-sm hover:border-slate-300 dark:hover:border-slate-800 transition">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div className={`p-2 rounded-xl text-xs shrink-0 font-bold ${item.type === 'income' ? 'bg-emerald-500/15 text-emerald-500' : item.type === 'transfer' ? 'bg-violet-500/15 text-violet-500' : 'bg-rose-500/15 text-rose-500'}`}>
                        {item.type === 'income' ? '+' : item.type === 'transfer' ? '🔄' : '-'}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="font-extrabold text-slate-800 dark:text-slate-200 break-words">{item.description}</p>
                          <span className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 text-[9px] px-1.5 py-0.5 rounded font-mono uppercase font-bold">{item.category}</span>
                        </div>
                        <span className="text-[9px] font-mono text-slate-550 block mt-1">
                          Mechanism: {item.paymentMethod || "Cash"} • Origin Date: {item.date}
                        </span>
                      </div>
                      <div className="text-right shrink-0">
                        <p className={`font-mono font-bold text-sm ${item.type === 'income' ? 'text-emerald-505' : item.type === 'transfer' ? 'text-violet-500' : 'text-rose-500'}`}>
                          {item.type === 'income' ? '+' : item.type === 'transfer' ? '🔄' : '-'} {currencySymbol} {item.amount.toFixed(2)}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-202 dark:border-slate-800/60 pt-2 font-mono text-[9px] font-semibold">
                      <div className="text-slate-505 flex flex-col pr-1">
                        <span>📅 {elapsed}</span>
                        <span className="text-amber-500 font-bold mt-0.5">{purgesIn}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => triggerRestoreLog(item)}
                          className="py-1 px-3 bg-emerald-500 hover:bg-emerald-600 text-[#0A0B0E] font-black rounded-lg cursor-pointer transition uppercase tracking-wider text-[9px]"
                        >
                          Restore
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteLogPermanently(item.id)}
                          className="py-1 px-3 bg-rose-500/10 hover:bg-rose-500 hover:text-white text-rose-500 font-bold rounded-lg border border-rose-500/20 cursor-pointer transition uppercase tracking-wider text-[9px]"
                        >
                          Force Purge
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Deleted Fixed Commitments Card List */}
        <div className="bg-white dark:bg-[#161B22] p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
          <h4 className="text-xs font-bold text-slate-655 dark:text-slate-300 uppercase tracking-widest border-b border-slate-100 dark:border-slate-800 pb-2 flex items-center justify-between">
            <span>Commitments Tab</span>
            <span className="text-[10px] text-slate-500 font-mono">Limit: 5 max</span>
          </h4>
          
          {trashCommitments.length === 0 ? (
            <div className="py-12 text-center text-slate-400 space-y-2">
              <Check className="w-8 h-8 text-emerald-400 mx-auto animate-pulse" />
              <p className="text-xs font-bold text-slate-700 dark:text-slate-350">Commitment Trash is Empty</p>
              <p className="text-[10px] text-slate-500 max-w-[240px] mx-auto">No deleted commitments found. Items deleted from active bills/overhead will appear here safely.</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1">
              {trashCommitments.map(item => {
                const elapsed = getDaysElapsed(item.deletedAt);
                const purgesIn = getExpirationDetails(item.deletedAt);
                return (
                  <div key={item.id} className="bg-slate-50/55 dark:bg-[#0A0B0E]/65 p-4 rounded-xl border border-slate-200 dark:border-slate-850 flex flex-col justify-between gap-3 text-xs shadow-sm hover:border-slate-300 dark:hover:border-slate-805 transition">
                    <div className="flex items-start justify-between gap-2.5 min-w-0">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="font-extrabold text-slate-805 dark:text-slate-200 break-words">{item.name}</p>
                          <span className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 text-[9px] px-1.5 py-0.5 rounded font-mono uppercase font-bold">{item.category}</span>
                        </div>
                        {item.notes && (
                          <p className="text-[9px] font-sans text-slate-400 italic mt-1 pb-0.5 truncate max-w-full">
                            Notes: "{item.notes}"
                          </p>
                        )}
                        <span className="text-[9px] font-mono text-slate-550 block mt-1">
                          Frequency: <span className="uppercase text-slate-600 dark:text-slate-400 font-bold">{item.frequency}</span> • Standard Due: {item.dueDate ? `Day ${item.dueDate}` : "Not scheduled"}
                        </span>
                      </div>
                      <div className="text-right shrink-0 font-mono">
                        <p className="font-bold text-rose-555">
                          - {currencySymbol} {item.amount.toFixed(2)}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-202 dark:border-slate-800/60 pt-2 font-mono text-[9px] font-semibold">
                      <div className="text-slate-500 flex flex-col pr-1">
                        <span>📅 {elapsed}</span>
                        <span className="text-amber-505 font-bold mt-0.5">{purgesIn}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => triggerRestoreCommitment(item)}
                          className="py-1 px-3 bg-emerald-500 hover:bg-emerald-600 text-[#0A0B0E] font-black rounded-lg cursor-pointer transition uppercase tracking-wider text-[9px]"
                        >
                          Restore
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCommitmentPermanently(item.id)}
                          className="py-1 px-3 bg-rose-500/10 hover:bg-rose-500 hover:text-white text-rose-500 font-bold rounded-lg border border-rose-500/20 cursor-pointer transition uppercase tracking-wider text-[9px]"
                        >
                          Force Purge
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Deleted Saving Goals Card List */}
        <div className="bg-white dark:bg-[#161B22] p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
          <h4 className="text-xs font-bold text-slate-655 dark:text-slate-300 uppercase tracking-widest border-b border-slate-100 dark:border-slate-800 pb-2 flex items-center justify-between">
            <span>Saving Goals Tab</span>
            <span className="text-[10px] text-slate-500 font-mono">Limit: 5 max</span>
          </h4>
          
          {trashSavingGoals.length === 0 ? (
            <div className="py-12 text-center text-slate-400 space-y-2">
              <Check className="w-8 h-8 text-emerald-400 mx-auto animate-pulse" />
              <p className="text-xs font-bold text-slate-705 dark:text-slate-355">Saving Goals Trash is Empty</p>
              <p className="text-[10px] text-slate-500 max-w-[240px] mx-auto">No deleted saving goals found. Items deleted from active savings will appear here safely.</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1">
              {trashSavingGoals.map(item => {
                const ratio = item.targetAmount > 0 ? (item.currentAmount / item.targetAmount) : 0;
                const percentage = Math.round(ratio * 100);
                const elapsed = getDaysElapsed(item.deletedAt);
                const purgesIn = getExpirationDetails(item.deletedAt);
                return (
                  <div key={item.id} className="bg-slate-50/55 dark:bg-[#0A0B0E]/65 p-4 rounded-xl border border-slate-200 dark:border-slate-850 flex flex-col justify-between gap-3 text-xs shadow-sm hover:border-slate-300 dark:hover:border-slate-800 transition">
                    <div className="flex items-start justify-between gap-2.5 min-w-0">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="font-extrabold text-slate-805 dark:text-slate-200 break-words line-clamp-1 truncate">{item.title}</p>
                          <span className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-650 dark:text-emerald-400 text-[10px] px-1.5 py-0.5 rounded font-mono font-bold">{percentage}%</span>
                        </div>
                        <span className="text-[9px] font-mono text-slate-550 block mt-1">
                          {currencySymbol}{item.currentAmount.toLocaleString()} of {currencySymbol}{item.targetAmount.toLocaleString()} saved
                        </span>
                      </div>
                      <div className="text-right shrink-0 font-mono">
                        <p className="font-bold text-slate-555">
                          {percentage}% saved
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-202 dark:border-slate-800/60 pt-2 font-mono text-[9px] font-semibold">
                      <div className="text-slate-505 flex flex-col pr-1">
                        <span>📅 {elapsed}</span>
                        <span className="text-amber-505 font-bold mt-0.5">{purgesIn}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => triggerRestoreSavingGoal(item)}
                          className="py-1 px-3 bg-emerald-500 hover:bg-emerald-600 text-[#0A0B0E] font-black rounded-lg cursor-pointer transition uppercase tracking-wider text-[9px]"
                        >
                          Restore
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSavingGoalPermanently(item.id)}
                          className="py-1 px-3 bg-rose-500/10 hover:bg-rose-500 hover:text-white text-rose-555 font-bold rounded-lg border border-rose-500/20 cursor-pointer transition uppercase tracking-wider text-[9px]"
                        >
                          Force Purge
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
      
      {/* Self-Repair Account-Reconnection Modal overlay (Fix 5) */}
      <AnimatePresence>
        {itemToRepair && (
          <div className="fixed inset-0 bg-black/75 flex items-center justify-center p-4 z-50 backdrop-blur-md animate-fade-in">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-sm bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-2xl text-slate-850 dark:text-slate-200 space-y-4 font-sans"
            >
              <div className="flex items-start gap-2.5">
                <div className="p-2 bg-amber-500/10 text-amber-500 rounded-xl shrink-0">
                  <AlertCircle className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="font-extrabold text-sm text-slate-900 dark:text-white leading-snug">Parent Wallet Deleted!</h4>
                  <p className="text-[10.5px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed font-semibold">
                    The item you are restoring refers to a wallet that no longer exists in your workspace. Select an active wallet to safely re-anchor this record:
                  </p>
                </div>
              </div>

              {/* Item Details card */}
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-black/20 text-[11px] font-mono border border-slate-200/50 dark:border-slate-800 text-slate-650 dark:text-slate-300">
                <div className="font-bold text-slate-950 dark:text-white mb-1 truncate">
                  📋 {itemToRepair.type === 'log' ? itemToRepair.item.description : itemToRepair.type === 'commitment' ? itemToRepair.item.name : itemToRepair.item.title}
                </div>
                <div>Type: <span className="font-bold text-indigo-500 dark:text-indigo-400 capitalize">{itemToRepair.type}</span></div>
                <div>Value: <span className="font-bold text-emerald-500">{currencySymbol}{itemToRepair.item.amount?.toFixed(2) || (itemToRepair.item.targetAmount?.toFixed(2))}</span></div>
              </div>

              {/* Select dropdown container */}
              <div className="space-y-1">
                <label className="text-[9.5px] uppercase font-bold text-slate-400 tracking-wider">Select active destination wallet:</label>
                <select
                  value={selectedWalletId}
                  onChange={e => setSelectedWalletId(e.target.value)}
                  className="w-full px-3 py-2 bg-white dark:bg-[#0A0B0E] border border-slate-205 dark:border-slate-800 text-slate-855 dark:text-white rounded-xl focus:ring-1 focus:ring-emerald-500 outline-none font-bold text-xs cursor-pointer shadow-sm"
                >
                  {accounts.map(acc => (
                    <option key={acc.id} value={acc.id}>
                      💰 {acc.name} ({currencySymbol}{acc.initialBalance.toFixed(0)})
                    </option>
                  ))}
                  {accounts.length === 0 && (
                    <option value="">No Active Wallets Found</option>
                  )}
                </select>
              </div>

              {/* Confirm Actions row */}
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setItemToRepair(null)}
                  className="flex-1 px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-slate-650 dark:text-slate-400 text-xs font-bold rounded-xl cursor-pointer transition uppercase"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!selectedWalletId}
                  onClick={handleRepairConfirm}
                  className="flex-1 px-4 py-2 bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-200 dark:disabled:bg-slate-800 text-slate-950 font-black text-xs rounded-xl cursor-pointer transition uppercase"
                >
                  Restore & Bind
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
