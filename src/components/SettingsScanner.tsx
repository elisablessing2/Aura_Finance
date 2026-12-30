import React from "react";
import { Sliders, Check, Eye, HelpCircle, Wallet, ArrowRightLeft, TrendingUp, TrendingDown, RefreshCw } from "lucide-react";

interface FinancialAccount {
  id: string;
  name: string;
  icon: string;
  color: string;
  notes?: string;
  initialBalance: number;
}

interface SettingsScannerProps {
  onBack: () => void;
  accounts: FinancialAccount[];
  scannerDefaultSourceAccountId: string;
  scannerDefaultDestinationAccountId: string;
  scannerDefaultIncomeAccountId: string;
  scannerDefaultExpenseAccountId: string;
  onSavePreferences: (updates: {
    scannerDefaultSourceAccountId: string;
    scannerDefaultDestinationAccountId: string;
    scannerDefaultIncomeAccountId: string;
    scannerDefaultExpenseAccountId: string;
  }) => Promise<void> | void;
  theme?: string;
}

export default function SettingsScanner({
  onBack,
  accounts,
  scannerDefaultSourceAccountId,
  scannerDefaultDestinationAccountId,
  scannerDefaultIncomeAccountId,
  scannerDefaultExpenseAccountId,
  onSavePreferences,
  theme = "dark"
}: SettingsScannerProps) {
  const [sourceAcc, setSourceAcc] = React.useState(scannerDefaultSourceAccountId);
  const [destAcc, setDestAcc] = React.useState(scannerDefaultDestinationAccountId);
  const [incomeAcc, setIncomeAcc] = React.useState(scannerDefaultIncomeAccountId);
  const [expenseAcc, setExpenseAcc] = React.useState(scannerDefaultExpenseAccountId);
  const [isSaving, setIsSaving] = React.useState(false);
  const [saveSuccess, setSaveSuccess] = React.useState(false);

  // Auto-init if empty
  React.useEffect(() => {
    if (accounts.length > 0) {
      if (!sourceAcc) setSourceAcc(accounts[1]?.id || accounts[0]?.id || "");
      if (!destAcc) setDestAcc(accounts[0]?.id || "");
      if (!incomeAcc) setIncomeAcc(accounts[0]?.id || "");
      if (!expenseAcc) setExpenseAcc(accounts[0]?.id || "");
    }
  }, [accounts, sourceAcc, destAcc, incomeAcc, expenseAcc]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveSuccess(false);
    try {
      await onSavePreferences({
        scannerDefaultSourceAccountId: sourceAcc,
        scannerDefaultDestinationAccountId: destAcc,
        scannerDefaultIncomeAccountId: incomeAcc,
        scannerDefaultExpenseAccountId: expenseAcc
      });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      console.error("Save scanner preferences failed:", err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div id="settings-scanner-container" className="space-y-6 max-w-3xl mx-auto font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            id="scanner-settings-back-btn"
            onClick={onBack}
            className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-350 hover:text-emerald-600 dark:hover:text-emerald-400 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-2 rounded-xl cursor-pointer transition shadow-sm"
          >
            ← Back to Settings Menu
          </button>
          <div className="h-5 w-[1px] bg-slate-200 dark:bg-slate-800 hidden sm:block" />
          <h1 className="text-sm font-bold text-slate-800 dark:text-white uppercase tracking-wider font-mono flex items-center gap-2">
            <Sliders className="w-4 h-4 text-emerald-500" />
            <span>AI Scanner & Auto-Defaults</span>
          </h1>
        </div>
      </div>

      <div className="bg-slate-50 dark:bg-slate-900/30 p-4 rounded-xl border border-slate-205 dark:border-slate-800/80">
        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
          Fine-tune how your voice recordings, text prompts, and parsed receipt image extractions map into your financial accounts.
          Custom default preferences are stored in the cloud synchronized database, allowing you to access identical AI rules across desktop and mobile browsers.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-5">
        {/* Section: Transfers Default Wallet mapping config */}
        <div className="p-5 bg-white dark:bg-[#161B22]/40 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-md space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
            <ArrowRightLeft className="w-5 h-5 text-indigo-500 shrink-0" />
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200 font-mono">Transfer Accounts Preference</h3>
              <p className="text-[10px] text-slate-500">Configure default wallets when AI scanner recognizes fund movements.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="transfer-source-id" className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider font-mono flex items-center gap-1.5">
                <span>Default Source Account (From)</span>
                <HelpCircle className="w-3 h-3 text-slate-400 cursor-help" title="Origin wallet for transfers recognized by receipt scanner" />
              </label>
              <select
                id="transfer-source-id"
                value={sourceAcc}
                onChange={(e) => setSourceAcc(e.target.value)}
                className="w-full bg-slate-50 dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-300 px-3 py-2 rounded-xl focus:outline-none focus:border-indigo-550 text-xs font-semibold"
              >
                {accounts.map(acc => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="transfer-dest-id" className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider font-mono flex items-center gap-1.5">
                <span>Default Destination Account (To)</span>
                <HelpCircle className="w-3 h-3 text-slate-400 cursor-help" title="Recipient wallet for transfers recognized by receipt scanner" />
              </label>
              <select
                id="transfer-dest-id"
                value={destAcc}
                onChange={(e) => setDestAcc(e.target.value)}
                className="w-full bg-slate-50 dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-300 px-3 py-2 rounded-xl focus:outline-none focus:border-indigo-550 text-xs font-semibold"
              >
                {accounts.map(acc => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Section: Income and Expense Default Wallet mapping Config */}
        <div className="p-5 bg-white dark:bg-[#161B22]/40 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-md space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
            <Wallet className="w-5 h-5 text-emerald-500 shrink-0" />
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200 font-mono">Standard Transaction Default Accounts</h3>
              <p className="text-[10px] text-slate-500">Configure default wallets for simple cashflow records scanned.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="income-default-id" className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider font-mono flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
                <span>Default Income Account</span>
              </label>
              <select
                id="income-default-id"
                value={incomeAcc}
                onChange={(e) => setIncomeAcc(e.target.value)}
                className="w-full bg-slate-50 dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-300 px-3 py-2 rounded-xl focus:outline-none focus:border-emerald-550 text-xs font-semibold"
              >
                {accounts.map(acc => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="expense-default-id" className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider font-mono flex items-center gap-1.5">
                <TrendingDown className="w-3.5 h-3.5 text-rose-500" />
                <span>Default Expense Account</span>
              </label>
              <select
                id="expense-default-id"
                value={expenseAcc}
                onChange={(e) => setExpenseAcc(e.target.value)}
                className="w-full bg-slate-50 dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-300 px-3 py-2 rounded-xl focus:outline-none focus:border-rose-550 text-xs font-semibold"
              >
                {accounts.map(acc => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Action: Save Preference settings */}
        <div className="flex items-center justify-between gap-4 p-4 border-t border-slate-200 dark:border-slate-800 pt-5">
          <p className="text-[11px] text-slate-500 max-w-sm">
            Tapping "Apply Changes" will synchronize this layout directly to your safe online profile database.
          </p>

          <button
            type="submit"
            disabled={isSaving}
            className="flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-black font-bold uppercase text-[11px] px-6 py-2.5 rounded-xl cursor-pointer transition shadow hover:shadow-emerald-500/10"
          >
            {isSaving ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Applying...</span>
              </>
            ) : (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Apply Changes</span>
              </>
            )}
          </button>
        </div>

        {saveSuccess && (
          <div className="p-3 bg-emerald-500/15 border border-emerald-500/25 rounded-xl text-center text-xs font-bold text-emerald-600 dark:text-emerald-400 animate-fadeIn">
            ✓ Preferences synchronized successfully to your persistent online Firestore profile!
          </div>
        )}
      </form>
    </div>
  );
}
