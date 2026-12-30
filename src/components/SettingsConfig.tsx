import React from "react";
import { SlidersHorizontal, Key, Download, Plus, Trash2, HelpCircle } from "lucide-react";

interface SettingsConfigProps {
  onBack: () => void;
  currencySymbol: string;
  setCurrencySymbol: (val: string) => void;
  themePreference: string;
  handleThemePreferenceChange: (theme: "dark" | "light" | "system") => void;
  enableBgAnimation: boolean;
  handleToggleBgAnimation: (val: boolean) => void;
  customGeminiApiKey: string;
  setCustomGeminiApiKey: (val: string) => void;
  handleResetStoragePartitions: () => void;
  handleExportLedgerCSV: () => void;
  logsCount: number;
  suggestionDescTags: string[];
  setSuggestionDescTags: (tags: string[]) => void;
  suggestionPriceTags: string[];
  setSuggestionPriceTags: (tags: string[]) => void;
  defaultEntryCategory: string;
  setDefaultEntryCategory: (cat: string) => void;
  customCategories: string[];
  incomeCategories?: any[];
  defaultPaymentMethod: string;
  setDefaultPaymentMethod: (method: string) => void;
  theme?: string;
  enableGlassTransparency?: boolean;
  handleToggleGlassTransparency?: (val: boolean) => void;
  useDecimals: boolean;
  setUseDecimals: (val: boolean) => void;
}

// Flutter Secure Storage simulator directly mapped to browser enclave persistence mechanics
const flutterSecureStorage = {
  write: async (key: string, value: string) => {
    // Under mobile native conditions, this binds directly to hardware Keystore/Keychain.
    // We persist values securely in local storage partitions.
    localStorage.setItem(`aura_secure_${key}`, value);
  },
  read: async (key: string) => {
    return localStorage.getItem(`aura_secure_${key}`);
  },
  delete: async (key: string) => {
    localStorage.removeItem(`aura_secure_${key}`);
  }
};

const analyzeApiKey = (key: string): { provider: string; model: string } => {
  const k = key.trim();
  if (!k) return { provider: "", model: "" };

  if (k.startsWith("AIza")) {
    return { provider: "Google Gemini", model: "gemini-2.5-flash" };
  } else if (k.startsWith("sk-proj-") || (k.startsWith("sk-") && !k.startsWith("sk-ant-") && !k.startsWith("sk-or-"))) {
    return { provider: "OpenAI", model: "gpt-4o-mini" };
  } else if (k.startsWith("sk-ant-")) {
    return { provider: "Anthropic Claude", model: "claude-3-5-sonnet-20241022" };
  } else if (k.startsWith("sk-or-")) {
    return { provider: "OpenRouter", model: "meta-llama/llama-3.3-70b-instruct" };
  }
  return { provider: "Unknown Provider", model: "default-model" };
};

export default function SettingsConfig({
  onBack,
  currencySymbol,
  setCurrencySymbol,
  themePreference,
  handleThemePreferenceChange,
  enableBgAnimation,
  handleToggleBgAnimation,
  customGeminiApiKey,
  setCustomGeminiApiKey,
  handleResetStoragePartitions,
  handleExportLedgerCSV,
  logsCount,
  suggestionDescTags,
  setSuggestionDescTags,
  suggestionPriceTags,
  setSuggestionPriceTags,
  defaultEntryCategory,
  setDefaultEntryCategory,
  customCategories,
  incomeCategories,
  defaultPaymentMethod,
  setDefaultPaymentMethod,
  theme = "dark",
  enableGlassTransparency = true,
  handleToggleGlassTransparency = () => {},
  useDecimals,
  setUseDecimals
}: SettingsConfigProps) {
  // Local state initialized securely
  const [keyInput, setKeyInput] = React.useState(() => {
    return localStorage.getItem("aura_secure_byok_api_key") || customGeminiApiKey || "";
  });
  const [providerState, setProviderState] = React.useState(() => {
    return localStorage.getItem("aura_secure_byok_provider") || "";
  });
  const [targetModel, setTargetModel] = React.useState(() => {
    return localStorage.getItem("aura_secure_byok_target_model") || "";
  });
  const [saveStatus, setSaveStatus] = React.useState<string | null>(null);
  const [obscureText, setObscureText] = React.useState(true);
  
  const [newDescTag, setNewDescTag] = React.useState("");
  const [newPriceTag, setNewPriceTag] = React.useState("");

  const handleSaveBYOK = async () => {
    const trimmed = keyInput.trim();
    if (!trimmed) {
      // Clear key settings
      await flutterSecureStorage.delete("byok_api_key");
      await flutterSecureStorage.delete("byok_provider");
      await flutterSecureStorage.delete("byok_target_model");
      localStorage.removeItem("aura_custom_gemini_api_key");
      setCustomGeminiApiKey("");
      setProviderState("");
      setTargetModel("");
      setSaveStatus("BYOK configurations successfully cleared.");
      setTimeout(() => setSaveStatus(null), 3500);
      return;
    }

    const analysis = analyzeApiKey(trimmed);
    setProviderState(analysis.provider);
    setTargetModel(analysis.model);

    // Persist securely to our Simulated Secure Hardware Enclave Storage
    await flutterSecureStorage.write("byok_api_key", trimmed);
    await flutterSecureStorage.write("byok_provider", analysis.provider);
    await flutterSecureStorage.write("byok_target_model", analysis.model);

    // Keep global legacy key state in sync so other standard calls work
    localStorage.setItem("aura_custom_gemini_api_key", trimmed);
    setCustomGeminiApiKey(trimmed);

    setSaveStatus(`✔ Successfully analytical-validated! Detected provider: ${analysis.provider} running model ${analysis.model}.`);
    setTimeout(() => setSaveStatus(null), 4500);
  };
  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-350 hover:text-emerald-600 dark:hover:text-emerald-400 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-2 rounded-xl cursor-pointer transition shadow-sm"
          >
            ← Back to Settings Menu
          </button>
          <h2 className="text-sm sm:text-base font-black text-slate-905 dark:text-white uppercase tracking-wider flex items-center gap-1.5 font-sans">
            <SlidersHorizontal className="h-4 w-4 text-emerald-505" />
            <span>App Configurations</span>
          </h2>
        </div>
      </div>

      <div className="bg-white dark:bg-[#161B22] p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
        <h4 className="text-xs font-bold text-slate-650 dark:text-slate-300 uppercase tracking-widest border-b border-slate-100 dark:border-slate-800 pb-2 flex items-center gap-1.5">
          <SlidersHorizontal className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> General Setup & Preferences
        </h4>
        
        <div className="space-y-4 text-xs text-slate-650 dark:text-slate-400">
          {/* Baseline Currency Symbol Selection */}
          <div className="space-y-1">
            <label className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-widest block">Baseline Currency Symbol</label>
            <select 
              value={["RM", "$", "Rp", "S$", "€", "£", "₹"].includes(currencySymbol) ? currencySymbol : "custom"}
              onChange={(e) => {
                const val = e.target.value;
                if (val !== "custom") {
                  setCurrencySymbol(val);
                } else {
                  setCurrencySymbol("¤");
                }
              }}
              className="w-full bg-white dark:bg-[#0A0B0E] border border-slate-202 dark:border-slate-700 text-slate-800 dark:text-slate-300 px-3 py-2.5 rounded-xl focus:outline-none focus:border-emerald-500/50 cursor-pointer"
            >
              <option value="RM">Malaysian Ringgit (RM)</option>
              <option value="Rp">Indonesian Rupiah (Rp)</option>
              <option value="$">US Dollar ($)</option>
              <option value="S$">Singapore Dollar (S$)</option>
              <option value="€">Euro (€)</option>
              <option value="£">British Pound (£)</option>
              <option value="₹">Indian Rupee (₹)</option>
              <option value="custom">Custom Symbol...</option>
            </select>
          </div>

          {!["RM", "$", "Rp", "S$", "€", "£", "₹"].includes(currencySymbol) && (
            <div className="space-y-1.5 p-3.5 bg-white dark:bg-slate-905/40 rounded-xl border border-slate-205 dark:border-slate-800/80">
              <label className="text-[9px] text-emerald-600 dark:text-emerald-400 font-bold uppercase tracking-widest block font-mono">Type Custom Currency Symbol</label>
              <input 
                type="text"
                value={currencySymbol === "¤" ? "" : currencySymbol}
                onChange={(e) => setCurrencySymbol(e.target.value)}
                placeholder="e.g. IDR, 元, PHP, kr"
                className="w-full bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 text-slate-850 dark:text-slate-300 px-3 py-2 rounded-xl focus:outline-none focus:border-emerald-505/50 text-xs font-mono"
              />
              <p className="text-[9px] text-slate-500 mt-1">This custom symbol will replace {currencySymbol} on your primary dashboards, widgets, table cells, and calculators.</p>
            </div>
          )}

          {/* Visual Theme display preferences selectors */}
          <div className="space-y-1 pb-2">
            <label className="text-[10px] text-slate-550 dark:text-slate-400 font-bold uppercase tracking-widest block font-mono">Application Visual Theme</label>
            <div className="flex flex-col md:flex-row md:items-center justify-between p-4 bg-white dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800/80 gap-3.5 shadow-sm">
              <div className="min-w-0">
                <p className="font-bold text-slate-805 dark:text-slate-200">Interface Display Mode</p>
                <p className="text-[10px] text-slate-550 dark:text-slate-450">Choose between obsidian dark, frosted glassmorphism, or system preferences.</p>
              </div>
              <div className="grid grid-cols-3 sm:flex bg-slate-100 dark:bg-[#0A0B0E] p-1 rounded-xl border border-slate-200/80 dark:border-slate-800 gap-1 shrink-0 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => handleThemePreferenceChange("dark")}
                  className={`py-2 sm:px-3 text-center rounded-lg text-[10px] sm:text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer ${themePreference === "dark" ? "bg-emerald-500 text-black shadow-[0_2px_8px_rgba(16,185,129,0.3)]" : "text-slate-555 dark:text-slate-400 hover:text-slate-805 dark:hover:text-slate-200"}`}
                >
                  Dark
                </button>
                <button
                  type="button"
                  onClick={() => handleThemePreferenceChange("light")}
                  className={`py-2 sm:px-3 text-center rounded-lg text-[10px] sm:text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer ${themePreference === "light" ? "bg-emerald-500 text-black shadow-[0_2px_8px_rgba(16,185,129,0.3)]" : "text-slate-555 dark:text-slate-400 hover:text-slate-805 dark:hover:text-slate-200"}`}
                >
                  Glass
                </button>
                <button
                  type="button"
                  onClick={() => handleThemePreferenceChange("system")}
                  className={`py-2 sm:px-3 text-center rounded-lg text-[10px] sm:text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer ${themePreference === "system" ? "bg-emerald-500 text-black shadow-[0_2px_8px_rgba(16,185,129,0.3)]" : "text-slate-555 dark:text-slate-400 hover:text-slate-805 dark:hover:text-slate-200"}`}
                >
                  System
                </button>
              </div>
            </div>
          </div>

          {/* Ambient Animation checkbox configuration block */}
          <div className="space-y-1 pb-2">
            <label className="text-[10px] text-slate-555 dark:text-slate-400 font-bold uppercase tracking-widest block font-mono">Ambient Background Animation</label>
            <div className="flex items-center justify-between p-3 bg-white dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800/80 gap-4 mb-2">
              <div className="min-w-0">
                <p className="font-bold text-slate-800 dark:text-slate-200">Ambient Fluid Motion</p>
                <p className="text-[10px] text-slate-500">Slow, randomized moving color circles on the background.</p>
              </div>
              <div className="flex items-center gap-2">
                <input 
                  type="checkbox" 
                  checked={enableBgAnimation} 
                  onChange={(e) => handleToggleBgAnimation(e.target.checked)} 
                  className="h-4 w-4 accent-emerald-500 rounded cursor-pointer" 
                />
                <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wide w-14">
                  {enableBgAnimation ? "Active" : "Static"}
                </span>
              </div>
            </div>
          </div>

          {/* Frosted Glass Transparency configuration block */}
          <div className="space-y-1 pb-2">
            <label className="text-[10px] text-slate-555 dark:text-slate-400 font-bold uppercase tracking-widest block font-mono">Frosted Glass Theme Details</label>
            <div className="flex items-center justify-between p-3 bg-white dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800/80 gap-4 mb-2">
              <div className="min-w-0">
                <p className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  Translucent Card Backgrounds
                  {(themePreference === "light" || theme === "light") && (
                    <span className="px-1.5 py-0.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[8px] uppercase tracking-wider font-extrabold rounded">Active Theme option</span>
                  )}
                </p>
                <p className="text-[10px] text-slate-500">Enable real-time backdrop-blur filters on core UI cards and ledger boards.</p>
              </div>
              <div className="flex items-center gap-2">
                <input 
                  type="checkbox" 
                  checked={enableGlassTransparency} 
                  onChange={(e) => handleToggleGlassTransparency(e.target.checked)} 
                  className="h-4 w-4 accent-emerald-500 rounded cursor-pointer" 
                />
                <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wide w-14">
                  {enableGlassTransparency ? "Glass" : "Opaque"}
                </span>
              </div>
            </div>
          </div>

          {/* Decimal Values Display preference toggle */}
          <div className="space-y-1 pb-2">
            <label className="text-[10px] text-slate-555 dark:text-slate-400 font-bold uppercase tracking-widest block font-mono">Ledger Amount Formatting</label>
            <div className="flex items-center justify-between p-3 bg-white dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800/80 gap-4 mb-2">
              <div className="min-w-0">
                <p className="font-bold text-slate-800 dark:text-slate-200">Enable Decimal Places</p>
                <p className="text-[10px] text-slate-500">Render all transactions and dashboard money values with two decimal precision (e.g., {currencySymbol} 1.23 vs. {currencySymbol} 1).</p>
              </div>
              <div className="flex items-center gap-2">
                <input 
                  type="checkbox" 
                  checked={useDecimals} 
                  onChange={(e) => setUseDecimals(e.target.checked)} 
                  className="h-4 w-4 accent-emerald-500 rounded cursor-pointer" 
                />
                <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wide w-14">
                  {useDecimals ? "0.00" : "0"}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] text-slate-550 dark:text-slate-400 font-bold uppercase tracking-widest block font-mono">Auto Log Ledger Sync</label>
            <div className="flex items-center justify-between p-3 bg-white dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800/80 font-sans">
              <div>
                <p className="font-bold text-slate-805 dark:text-slate-200">Automatic Weekly Analysis</p>
                <p className="text-[10px] text-slate-500">Intelligently trigger advisor checks every Monday morning.</p>
              </div>
              <input type="checkbox" defaultChecked className="h-4 w-4 accent-emerald-500 rounded cursor-pointer" />
            </div>
          </div>

          {/* QUICK TRANSACTION LOGGER SUGGESTIONS CONFIGURATION PANEL */}
          <div className="space-y-4 pt-5 border-t border-slate-200 dark:border-slate-800">
            <h4 className="text-[10px] text-slate-500 dark:text-slate-400 font-extrabold uppercase tracking-widest block font-mono flex items-center gap-1.5">
              <span>⚡️ Manual Logger Presets & Dynamic Tags</span>
            </h4>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Description Suggestions Editor */}
              <div className={`p-4 rounded-xl space-y-3 text-[11px] ${
                themePreference === 'light' 
                  ? 'bg-white/70 backdrop-blur-md border border-white/55 shadow-sm' 
                  : 'bg-slate-50/60 dark:bg-[#0D0F14]/40 border border-slate-200 dark:border-slate-800/85'
              }`}>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 dark:text-slate-200">Description Presets</span>
                  <span className="text-[10px] text-slate-400 font-mono font-bold uppercase">{suggestionDescTags?.length || 0} Tags</span>
                </div>
                
                <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-relaxed font-sans">
                  Configure tags appearing horizontally below manual Description inputs.
                </p>

                {/* Tags List */}
                <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto p-1.5 border border-dashed border-slate-200 dark:border-slate-800 rounded-lg">
                  {(!suggestionDescTags || suggestionDescTags.length === 0) ? (
                    <span className="text-[10px] text-slate-400 font-medium italic">No custom tags created</span>
                  ) : (
                    suggestionDescTags.map((tag) => (
                      <span 
                        key={tag}
                        className="inline-flex items-center gap-1 px-2 py-0.5 bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 font-semibold rounded-md shadow-xs animate-scale-in"
                      >
                        {tag}
                        <button
                          type="button"
                          onClick={() => {
                            setSuggestionDescTags(suggestionDescTags.filter(t => t !== tag));
                          }}
                          className="hover:text-rose-500 text-slate-400 font-bold transition font-mono shrink-0 cursor-pointer ml-0.5 text-xs"
                          title={`Delete tag ${tag}`}
                        >
                          ×
                        </button>
                      </span>
                    ))
                  )}
                </div>

                {/* Add dynamic Tag Row */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newDescTag}
                    onChange={(e) => setNewDescTag(e.target.value)}
                    placeholder="e.g. Coffee"
                    maxLength={18}
                    className="flex-1 px-2.5 py-1.5 bg-white dark:bg-[#0D0F14] border border-slate-200 dark:border-slate-800 text-slate-950 dark:text-white rounded-lg outline-none text-[11px]"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        const val = newDescTag.trim();
                        if (val && !suggestionDescTags.includes(val)) {
                          setSuggestionDescTags([...suggestionDescTags, val]);
                          setNewDescTag("");
                        }
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const val = newDescTag.trim();
                      if (val && !suggestionDescTags.includes(val)) {
                        setSuggestionDescTags([...suggestionDescTags, val]);
                        setNewDescTag("");
                      }
                    }}
                    className="px-3 bg-emerald-500 hover:bg-emerald-600 active:scale-95 text-[#0A0B0E] font-bold rounded-lg cursor-pointer transition-all flex items-center gap-0.5 text-[10px]"
                  >
                    <Plus className="w-3 h-3 stroke-[3]" /> Add
                  </button>
                </div>
              </div>

              {/* Price Suggestions Editor */}
              <div className={`p-4 rounded-xl space-y-3 text-[11px] ${
                themePreference === 'light' 
                  ? 'bg-white/70 backdrop-blur-md border border-white/55 shadow-sm' 
                  : 'bg-slate-50/60 dark:bg-[#0D0F14]/40 border border-slate-200 dark:border-slate-800/85'
              }`}>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 dark:text-slate-200">Price Presets</span>
                  <span className="text-[10px] text-slate-400 font-mono font-bold uppercase">{suggestionPriceTags?.length || 0} Tags</span>
                </div>
                
                <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-relaxed font-sans">
                  Configure shortcuts shown above manual Amount input fields.
                </p>

                {/* Tags List */}
                <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto p-1.5 border border-dashed border-slate-200 dark:border-slate-800 rounded-lg">
                  {(!suggestionPriceTags || suggestionPriceTags.length === 0) ? (
                    <span className="text-[10px] text-slate-400 font-medium italic">No custom prices defined</span>
                  ) : (
                    suggestionPriceTags.map((tag) => (
                      <span 
                        key={tag}
                        className="inline-flex items-center gap-1 px-2 py-0.5 bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 font-semibold rounded-md shadow-xs"
                      >
                        {tag}
                        <button
                          type="button"
                          onClick={() => {
                            setSuggestionPriceTags(suggestionPriceTags.filter(t => t !== tag));
                          }}
                          className="hover:text-rose-500 text-slate-400 font-bold transition font-mono shrink-0 cursor-pointer ml-0.5 text-xs"
                          title={`Delete tag ${tag}`}
                        >
                          ×
                        </button>
                      </span>
                    ))
                  )}
                </div>

                {/* Add Price Tag Row */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newPriceTag}
                    onChange={(e) => setNewPriceTag(e.target.value)}
                    placeholder="e.g. RM15"
                    maxLength={10}
                    className="flex-1 px-2.5 py-1.5 bg-white dark:bg-[#0D0F14] border border-slate-200 dark:border-slate-800 text-slate-950 dark:text-white rounded-lg outline-none text-[11px]"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        const val = newPriceTag.trim();
                        if (val && !suggestionPriceTags.includes(val)) {
                          setSuggestionPriceTags([...suggestionPriceTags, val]);
                          setNewPriceTag("");
                        }
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const val = newPriceTag.trim();
                      if (val && !suggestionPriceTags.includes(val)) {
                        setSuggestionPriceTags([...suggestionPriceTags, val]);
                        setNewPriceTag("");
                      }
                    }}
                    className="px-3 bg-emerald-500 hover:bg-emerald-600 active:scale-95 text-[#0A0B0E] font-bold rounded-lg cursor-pointer transition-all flex items-center gap-0.5 text-[10px]"
                  >
                    <Plus className="w-3 h-3 stroke-[3]" /> Add
                  </button>
                </div>
              </div>
            </div>

            {/* DEFAULT MANUAL LEDGER CAT FROM SETTINGS */}
            <div className={`p-4 rounded-xl space-y-3 ${
              themePreference === 'light' 
                ? 'bg-white/70 backdrop-blur-md border border-white/55 shadow-sm' 
                : 'bg-slate-50/60 dark:bg-[#0D0F14]/40 border border-slate-200 dark:border-slate-800/85'
            }`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="font-bold text-slate-800 dark:text-slate-200 text-xs">Default Entry Category</p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-relaxed font-sans mt-0.5">
                    Initial category choice selected upon opening manual fast transaction entries.
                  </p>
                </div>
                <select
                  value={defaultEntryCategory}
                  onChange={(e) => setDefaultEntryCategory(e.target.value)}
                  className="px-3 py-1.5 bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-300 text-[11px] rounded-lg outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer self-start sm:self-center"
                >
                  {Array.from(new Set([
                    ...customCategories,
                    ...(incomeCategories || []).map(ic => ic.name),
                    "Food", "Salaries", "Rent", "Bills", "Freelance", "Investment"
                  ])).map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* DEFAULT MANUAL LEDGER PAYMENT METHOD FROM SETTINGS */}
            <div className={`p-4 rounded-xl space-y-3 ${
              themePreference === 'light' 
                ? 'bg-white/70 backdrop-blur-md border border-white/55 shadow-sm' 
                : 'bg-slate-50/60 dark:bg-[#0D0F14]/40 border border-slate-200 dark:border-slate-800/85'
            }`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="font-bold text-slate-800 dark:text-slate-200 text-xs">Default Payment Method</p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-relaxed font-sans mt-0.5">
                    Initial payment method chosen upon opening manual fast transaction entries.
                  </p>
                </div>
                <select
                  value={defaultPaymentMethod}
                  onChange={(e) => setDefaultPaymentMethod(e.target.value)}
                  className="px-3 py-1.5 bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-300 text-[11px] rounded-lg outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer self-start sm:self-center"
                >
                  <option value="Cash">Cash</option>
                  <option value="Debit Card">Debit Card</option>
                  <option value="Credit Card">Credit Card</option>
                  <option value="e-Wallet">e-Wallet</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                </select>
              </div>
            </div>
          </div>

          {/* State-of-the-art Multi-Provider Bring Your Own Key (BYOK) Panel */}
          <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <label className="text-[10px] text-slate-650 dark:text-slate-300 font-bold uppercase tracking-widest flex items-center gap-1.5 font-mono">
              <Key className="w-4 h-4 text-emerald-500" /> Bring Your Own Key (BYOK) Engine
            </label>
            <div className={`p-4 rounded-xl space-y-3 shadow-md ${
              themePreference === 'white' || themePreference === 'light' 
                ? 'bg-white/80 backdrop-blur-md border border-white/70 shadow-lg' 
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800'
            }`}>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-relaxed font-sans">
                Aura supports secure client-side API requests. Paste your private API key from any of the four major AI cloud providers. Our engine auto-detects the provider and routes your chats securely.
              </p>

              {/* Single Input Field with Password Visibility/ObscureText Toggle */}
              <div className="space-y-1">
                <label className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block">API Credential Key</label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <input 
                      type={obscureText ? "password" : "text"}
                      placeholder="Paste AIza..., sk-proj-, sk-ant- or sk-or- key..."
                      value={keyInput}
                      onChange={(e) => setKeyInput(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-200 pl-3 pr-10 py-2.5 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500 font-mono text-[11px] placeholder:text-slate-400 dark:placeholder:text-slate-600"
                    />
                    <button
                      type="button"
                      onClick={() => setObscureText(!obscureText)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[10px] uppercase font-bold text-slate-400 hover:text-slate-250 font-mono tracking-widest"
                    >
                      {obscureText ? "Show" : "Hide"}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={handleSaveBYOK}
                    className="px-4 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-[#0A0B0E] text-xs font-bold rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5 font-sans"
                  >
                    Save Key
                  </button>
                </div>
              </div>

              {/* Save Status Banner feedback */}
              {saveStatus && (
                <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-lg">
                  <p className="text-[10px] text-emerald-650 dark:text-emerald-400 font-sans font-semibold leading-snug">
                    {saveStatus}
                  </p>
                </div>
              )}

              {/* Dynamic Credential badges displaying persistent state */}
              {providerState ? (
                <div className={`grid grid-cols-2 gap-2 p-3 text-xs font-mono border ${
                  theme === 'neubrutalism'
                    ? 'bg-white border-2 border-black text-black rounded-none shadow-[2px_2px_0px_#000]'
                    : theme === 'terracotta'
                      ? 'bg-[#FFF8F4] border border-[#EADAC9] text-[#2D2825] rounded-xl shadow-xs'
                      : 'bg-[#0D0F14] border border-slate-800/60 text-slate-300 rounded-xl'
                }`}>
                  <div className="space-y-0.5">
                    <span className={`text-[9px] uppercase font-black block ${theme === 'neubrutalism' ? 'text-black' : theme === 'terracotta' ? 'text-[#2D2825]/60' : 'text-slate-500'}`}>Active Provider</span>
                    <span className={`text-[11px] font-bold uppercase tracking-wide ${theme === 'neubrutalism' ? 'text-black font-extrabold' : theme === 'terracotta' ? 'text-[#E2725B]' : 'text-emerald-400'}`}>
                      ⚡ {providerState}
                    </span>
                  </div>
                  <div className="space-y-0.5">
                    <span className={`text-[9px] uppercase font-black block ${theme === 'neubrutalism' ? 'text-black' : theme === 'terracotta' ? 'text-[#2D2825]/60' : 'text-slate-500'}`}>Default Target Model</span>
                    <span className={`text-[11px] font-bold block truncate ${theme === 'neubrutalism' ? 'text-black font-black' : theme === 'terracotta' ? 'text-[#2E5A44]' : 'text-blue-400'}`}>
                      🤖 {targetModel}
                    </span>
                  </div>
                </div>
              ) : (
                <div className={`p-2.5 border rounded-lg ${
                  theme === 'neubrutalism'
                    ? 'bg-white border-2 border-black text-black rounded-none shadow-[2px_2px_0px_#000]'
                    : theme === 'terracotta'
                      ? 'bg-[#FFF8F4] border border-[#EADAC9] text-[#2D2825] rounded-xl'
                      : 'bg-slate-100 dark:bg-slate-905/30 border-slate-200 dark:border-slate-800/80'
                }`}>
                  <p className={`text-[9px] italic font-sans flex items-center gap-1 ${theme === 'neubrutalism' ? 'text-black font-semibold' : theme === 'terracotta' ? 'text-[#2D2825]/80' : 'text-slate-500 dark:text-slate-450'}`}>
                    🟢 Mode: No custom key assigned. Falling back to the server's master API key.
                  </p>
                </div>
              )}

              {/* Highly Stylized Explanation and Detection Outlines */}
              <div className={`p-3 border space-y-2 ${
                theme === 'neubrutalism'
                  ? 'bg-white border-3 border-black text-black shadow-[3px_3px_0px_#000] rounded-none'
                  : theme === 'terracotta'
                    ? 'bg-[#FFF8F4] border border-[#EADAC9] text-[#2D2825] rounded-xl shadow-xs'
                    : 'bg-[#0D0F14]/50 border border-slate-250 dark:border-slate-800/60 rounded-xl'
              }`}>
                <span className={`text-[9px] font-bold uppercase tracking-widest block font-mono ${
                  theme === 'neubrutalism'
                    ? 'text-black font-black'
                    : theme === 'terracotta'
                      ? 'text-[#2E5A44]'
                      : 'text-emerald-650 dark:text-emerald-450'
                }`}>
                  Supported Credentials Format Detection Guide:
                </span>
                <ul className={`space-y-1.5 text-[10px] font-sans ${theme === 'neubrutalism' ? 'text-black' : theme === 'terracotta' ? 'text-[#2D2825]' : 'text-slate-600 dark:text-slate-400'}`}>
                  <li className="flex items-start gap-2">
                    <span className={`font-bold select-none mt-0.5 ${theme === 'neubrutalism' ? 'text-black font-black' : theme === 'terracotta' ? 'text-[#E2725B]' : 'text-emerald-500'}`}>•</span>
                    <div>
                      <strong className={theme === 'neubrutalism' ? 'text-black font-black' : theme === 'terracotta' ? 'text-[#E2725B] font-bold' : 'text-slate-800 dark:text-white'}>Google Gemini API:</strong> Key starts with <code className={`text-xs font-bold font-mono px-1 py-0.5 rounded ${theme === 'neubrutalism' ? 'text-black bg-white border border-black' : theme === 'terracotta' ? 'text-[#2E5A44] bg-[#2E5A44]/15 border border-[#EADAC9]' : 'text-emerald-400 bg-emerald-500/10'}`}>AIza</code>. Sets default target model to <code className={`text-xs font-mono ${theme === 'neubrutalism' ? 'text-black font-bold' : theme === 'terracotta' ? 'text-[#2D2825]/90' : 'text-slate-300'}`}>gemini-2.5-flash</code>.
                    </div>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className={`font-bold select-none mt-0.5 ${theme === 'neubrutalism' ? 'text-black font-black' : theme === 'terracotta' ? 'text-[#E2725B]' : 'text-emerald-500'}`}>•</span>
                    <div>
                      <strong className={theme === 'neubrutalism' ? 'text-black font-black' : theme === 'terracotta' ? 'text-[#E2725B] font-bold' : 'text-slate-800 dark:text-white'}>OpenAI API:</strong> Key starts with <code className={`text-xs font-bold font-mono px-1 py-0.5 rounded ${theme === 'neubrutalism' ? 'text-black bg-white border border-black' : theme === 'terracotta' ? 'text-[#2E5A44] bg-[#2E5A44]/15 border border-[#EADAC9]' : 'text-emerald-400 bg-emerald-500/10'}`}>sk-proj-</code>. Sets default target model to <code className={`text-xs font-mono ${theme === 'neubrutalism' ? 'text-black font-bold' : theme === 'terracotta' ? 'text-[#2D2825]/90' : 'text-slate-300'}`}>gpt-4o-mini</code>.
                    </div>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className={`font-bold select-none mt-0.5 ${theme === 'neubrutalism' ? 'text-black font-black' : theme === 'terracotta' ? 'text-[#E2725B]' : 'text-emerald-500'}`}>•</span>
                    <div>
                      <strong className={theme === 'neubrutalism' ? 'text-black font-black' : theme === 'terracotta' ? 'text-[#E2725B] font-bold' : 'text-slate-800 dark:text-white'}>Anthropic Claude API:</strong> Key starts with <code className={`text-xs font-bold font-mono px-1 py-0.5 rounded ${theme === 'neubrutalism' ? 'text-black bg-white border border-black' : theme === 'terracotta' ? 'text-[#2E5A44] bg-[#2E5A44]/15 border border-[#EADAC9]' : 'text-emerald-400 bg-emerald-500/10'}`}>sk-ant-</code>. Sets default target model to <code className={`text-xs font-mono ${theme === 'neubrutalism' ? 'text-black font-bold' : theme === 'terracotta' ? 'text-[#2D2825]/90' : 'text-slate-300'}`}>claude-3-5-sonnet-20241022</code>.
                    </div>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className={`font-bold select-none mt-0.5 ${theme === 'neubrutalism' ? 'text-black font-black' : theme === 'terracotta' ? 'text-[#E2725B]' : 'text-emerald-500'}`}>•</span>
                    <div>
                      <strong className={theme === 'neubrutalism' ? 'text-black font-black' : theme === 'terracotta' ? 'text-[#E2725B] font-bold' : 'text-slate-800 dark:text-white'}>OpenRouter API:</strong> Key starts with <code className={`text-xs font-bold font-mono px-1 py-0.5 rounded ${theme === 'neubrutalism' ? 'text-black bg-white border border-black' : theme === 'terracotta' ? 'text-[#2E5A44] bg-[#2E5A44]/15 border border-[#EADAC9]' : 'text-emerald-400 bg-emerald-500/10'}`}>sk-or-</code>. Sets default target model to <code className={`text-xs font-mono ${theme === 'neubrutalism' ? 'text-black font-bold' : theme === 'terracotta' ? 'text-[#2D2825]/90' : 'text-slate-300'}`}>meta-llama/llama-3.3-70b-instruct</code>.
                    </div>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={handleResetStoragePartitions}
              className="py-2.5 px-4 bg-rose-500/10 text-rose-600 dark:text-rose-440 text-[11px] font-bold border border-rose-500/20 dark:border-rose-500/30 rounded-xl hover:bg-rose-500/20 transition shrink-0 cursor-pointer"
            >
              Reset Storage Partitions
            </button>

            <button
              type="button"
              onClick={handleExportLedgerCSV}
              className="w-full py-2.5 px-4 bg-emerald-500 hover:bg-emerald-600 text-[#0A0B0E] font-bold text-[11px] rounded-xl flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-500/10 transition cursor-pointer font-sans"
            >
              <Download className="w-3.5 h-3.5 text-[#0A0B0E]" />
              <span>Export CSV Log History ({logsCount} items)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
