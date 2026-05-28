import React, { useState, useEffect, useRef } from "react";
import { 
  auth, 
  db, 
  OperationType, 
  handleFirestoreError,
  sanitizeForFirestore
} from "./firebase";
import { 
  GoogleAuthProvider, 
  signInWithPopup, 
  signOut, 
  onAuthStateChanged,
  signInAnonymously
} from "firebase/auth";
import { 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  collection, 
  deleteDoc 
} from "firebase/firestore";
import { motion, AnimatePresence } from "motion/react";
import { 
  LayoutDashboard, 
  CalendarDays, 
  History, 
  Sparkles, 
  MessageSquare, 
  Cpu, 
  Check, 
  X, 
  Plus, 
  DollarSign, 
  PlusCircle, 
  ArrowUpRight, 
  ArrowDownRight, 
  Search, 
  SlidersHorizontal,
  FileText,
  Mic,
  MicOff,
  Image as ImageIcon,
  AlertCircle,
  TrendingDown,
  ChevronRight,
  TrendingUp,
  Info,
  Trash2,
  Play,
  Camera,
  Send,
  Lock,
  Unlock,
  RefreshCw,
  Scale,
  Edit2,
  Key,
  Download,
  ArrowUpDown,
  Maximize2,
  Minimize2
} from "lucide-react";

import { 
  IncomeSetup, 
  Commitment, 
  FinanceLog, 
  BudgetRecommendation, 
  ChatMessage, 
  SandboxLogItem,
  TrashLog,
  TrashCommitment
} from "./types";

import BudgetDashboard from "./components/BudgetDashboard";
import CommitmentsMgr from "./components/CommitmentsMgr";
import SmartTools from "./components/SmartTools";

// Preset receipt images to simulate scanning easily
const MOCK_RECEIPT_SAMPLES = [
  {
    name: "Village Grocer MY (RM136.20)",
    description: "Scan groceries receipt itemizing fruits, milk and whole meats",
    text: "Spent RM136.20 at Village Grocer. Bread RM12, Milk RM16.20, Salmon RM108. Payment: Cash.",
    base64: "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", // simple dummy transparent pixel for real API structure
    mimeType: "image/png"
  },
  {
    name: "Starbucks Coffee (RM18.50)",
    description: "Scan coffee receipt containing 1 Nitro Cold Brew",
    text: "Received RM18.50 charge at Starbucks Mont Kiara. Latte and muffin. Card payment.",
    base64: "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    mimeType: "image/png"
  },
  {
    name: "TNB Electricity Bill (RM145.00)",
    description: "Scan utility receipt from Tenaga Nasional Berhad",
    text: "Tenaga Nasional Berhad - Power bill total RM145.00 due on May 28, 2026. Auto-debit via Visa.",
    base64: "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    mimeType: "image/png"
  }
];

// Preset simulated voice audio recordings
const MOCK_VOICE_SAMPLES = [
  {
    phrase: "“Just logged RM25.00 for Grab ride to the train station today”",
    transcript: "Spent RM25 on Grab ride to the train station. Transportation category."
  },
  {
    phrase: "“Finally received my freelance design checkout for RM1200.00”",
    transcript: "Deposited RM1200 as Freelance design project work payment into Maybank account."
  },
  {
    phrase: "“Bought dynamic movie tickets for RM45.00 at TGV cinemas with card”",
    transcript: "Spent RM45.00 on cinemas movie tickets. Lifestyle and Fun category."
  }
];

const INITIAL_INCOME: IncomeSetup = {
  incomeAmount: 4500,
  period: "monthly",
  totalMonthlyIncome: 4500
};

const INITIAL_COMMITMENTS: Commitment[] = [
  { id: '1', name: 'Apartment Rent (KL Residence)', amount: 1200, frequency: 'monthly', category: 'Rent', notes: 'Autodebit Maybank', isEnabled: true },
  { id: '2', name: 'Power electricity bill (TNB)', amount: 145, frequency: 'monthly', category: 'Utilities', notes: 'Due in 3 days', isEnabled: true },
  { id: '3', name: 'Netflix Premium Subscription', amount: 55, frequency: 'monthly', category: 'Subscriptions', notes: 'Autorenew Visa', isEnabled: true },
  { id: '4', name: 'Gym Membership (Fitness Star)', amount: 150, frequency: 'monthly', category: 'Gym / Membership', notes: 'Credit Card', isEnabled: true }
];

const INITIAL_LOGS: FinanceLog[] = [
  { id: 'l1', type: 'income', amount: 4500, category: 'Salaries', description: 'Monthly Tech Salary Credit', date: '2026-05-01', paymentMethod: 'Bank Transfer' },
  { id: 'l2', type: 'expense', amount: 15.00, category: 'Food', description: 'Nasi Lemak & Kopi O Lunch', date: '2026-05-24', paymentMethod: 'Cash' },
  { id: 'l3', type: 'expense', amount: 45.50, category: 'Food', description: 'Dinner at MyTown Mall Mall', date: '2026-05-23', paymentMethod: 'Debit Card' },
  { id: 'l4', type: 'expense', amount: 35.00, category: 'Transportation', description: 'Grab Ride back home from office', date: '2026-05-22', paymentMethod: 'GrabPay' },
  { id: 'l5', type: 'expense', amount: 120.00, category: 'Bills', description: 'Internet broadband monthly payment', date: '2026-05-15', paymentMethod: 'Auto-Debit' },
];

const DEFAULT_RECOMMENDATIONS: BudgetRecommendation[] = [
  { category: 'Savings & Emergency Fund', percentage: 20, amount: 620, description: 'AI recommended 20% to build security blanket' },
  { category: 'Food', percentage: 22, amount: 680, description: 'Sufficient grocery and dynamic lunch buffer' },
  { category: 'Transportation', percentage: 10, amount: 310, description: 'Cover transit and grab travel averages' },
  { category: 'Lifestyle / Fun', percentage: 13, amount: 400, description: 'Fun budget safety cushion' },
  { category: 'Gym / Membership', percentage: 11, amount: 340, description: 'Monthly fitness subscriptions and gym dues' },
  { category: 'Bills', percentage: 24, amount: 752, description: 'Flexible bills of utility and telecoms' }
];

const DEFAULT_COACHING_ADVICE = "Jordan's Focus: We reduced lifestyle spending allocations dynamically based on your fixed liability profile (RM1550). Optimized spending matrix generated. Maintain 20% rate for Emergency Assets safely.";

// Heuristic date math helpers for Trash operations
const getDaysElapsed = (isoString: string) => {
  const diffTime = Math.abs(new Date().getTime() - new Date(isoString).getTime());
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  if (diffDays <= 1) return "Deleted today / yesterday";
  return `Deleted ${diffDays} days ago`;
};

const getExpirationDetails = (isoString: string) => {
  const diffMs = new Date(isoString).getTime() + (14 * 24 * 60 * 60 * 1000) - new Date().getTime();
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return "Expiring soon / pending auto-deletion";
  return `Permanently purges in ${diffDays} days`;
};

export default function App() {
  // Main Navigation state
  const [currentTab, setCurrentTab] = useState<'dashboard' | 'commitments' | 'history' | 'coach' | 'quick-log' | 'settings' | 'account'>('dashboard');
  const [settingsSubTab, setSettingsSubTab] = useState<'config' | 'trash'>('config');
  const [isCoachFullScreen, setIsCoachFullScreen] = useState(false);

  // Helper for Navigation Buttons styling (Green with White text for the active tab)
  const getNavButtonClass = (tab: typeof currentTab) => {
    const isActive = currentTab === tab;
    if (isActive) {
      return "w-full flex items-center justify-center lg:justify-between px-2 py-3 lg:px-4 lg:py-3 rounded-xl text-xs font-black tracking-wide transition-all bg-emerald-600 text-white shadow-lg border-l-4 border-emerald-400 shrink-0 select-none cursor-pointer";
    }
    return "w-full flex items-center justify-center lg:justify-between px-2 py-3 lg:px-4 lg:py-3 rounded-xl text-xs font-semibold tracking-wide transition-all text-slate-400 hover:bg-slate-800/40 hover:text-slate-350 hover:text-slate-300 cursor-pointer select-none";
  };

  // Authenticated user state
  const [user, setUser] = useState<{
    id: string;
    name: string;
    email: string;
    picture?: string;
  } | null>(() => {
    const saved = localStorage.getItem("aura_authenticated_user");
    return saved ? JSON.parse(saved) : null;
  });

  const [isSandboxMode, setIsSandboxMode] = useState<boolean>(() => {
    return localStorage.getItem("aura_is_sandbox_mode") === "true";
  });

  const loadLocalGuestData = (guestId: string) => {
    const savedIncome = localStorage.getItem(`aura_user_${guestId}_income_setup`);
    setIncomeSetup(savedIncome ? JSON.parse(savedIncome) : INITIAL_INCOME);

    const savedCurrency = localStorage.getItem(`aura_user_${guestId}_currency_symbol`);
    setCurrencySymbol(savedCurrency ? savedCurrency : "RM");

    const savedCommitments = localStorage.getItem(`aura_user_${guestId}_commitments`);
    setCommitments(savedCommitments ? JSON.parse(savedCommitments) : INITIAL_COMMITMENTS);

    const savedLogs = localStorage.getItem(`aura_user_${guestId}_logs`);
    setLogs(savedLogs ? JSON.parse(savedLogs) : INITIAL_LOGS);

    const savedTrashLogs = localStorage.getItem(`aura_user_${guestId}_trash_logs`);
    setTrashLogs(savedTrashLogs ? JSON.parse(savedTrashLogs) : []);

    const savedTrashCommitments = localStorage.getItem(`aura_user_${guestId}_trash_commitments`);
    setTrashCommitments(savedTrashCommitments ? JSON.parse(savedTrashCommitments) : []);

    const savedCategories = localStorage.getItem(`aura_user_${guestId}_custom_categories`);
    let initialCategories = savedCategories ? JSON.parse(savedCategories) : ["Savings & Emergency Fund", "Food", "Lifestyle / Fun", "Transportation", "Gym / Membership", "Bills"];
    if (Array.isArray(initialCategories)) {
      initialCategories = Array.from(new Set(initialCategories.map((c: string) => c.trim())));
    }
    setCustomCategories(initialCategories);

    const savedRecs = localStorage.getItem(`aura_user_${guestId}_recommendations`);
    let initialRecs = savedRecs ? JSON.parse(savedRecs) : DEFAULT_RECOMMENDATIONS;
    if (Array.isArray(initialRecs)) {
      const seen = new Set<string>();
      initialRecs = initialRecs.filter((item: any) => {
        if (!item || !item.category) return false;
        const norm = item.category.toLowerCase().trim();
        if (seen.has(norm)) return false;
        seen.add(norm);
        return true;
      });
    }
    setRecommendations(initialRecs);

    const savedAdvice = localStorage.getItem(`aura_user_${guestId}_coaching_advice`);
    setCoachingAdvice(savedAdvice ? savedAdvice : DEFAULT_COACHING_ADVICE);

    const savedHistory = localStorage.getItem(`aura_user_${guestId}_chat_history`);
    setChatHistory(savedHistory ? JSON.parse(savedHistory) : [
      { id: "1", sender: "assistant", text: `Hello! I am Jordan, your personal financial coach. I have evaluated your profile. Ask me how to optimize your lifestyle spend or reduce monthly overhead!`, timestamp: new Date().toLocaleTimeString() }
    ]);

    const savedTheme = localStorage.getItem(`aura_user_${guestId}_theme`);
    const savedThemePref = localStorage.getItem(`aura_user_${guestId}_theme_preference`) || (savedTheme === "light" ? "light" : "dark");
    setThemePreference(savedThemePref as any);
    if (savedThemePref === "system") {
      setTheme(window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    } else {
      setTheme(savedThemePref === "light" ? "light" : "dark");
    }
    
    setIsFirebaseLoaded(true);
    setFirebaseSyncing(false);
  };

  const [isFirebaseLoaded, setIsFirebaseLoaded] = useState(false);
  const [firebaseSyncing, setFirebaseSyncing] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // State variables synchronized dynamically to the logged in user
  const [incomeSetup, setIncomeSetup] = useState<IncomeSetup>(INITIAL_INCOME);
  const [commitments, setCommitments] = useState<Commitment[]>(INITIAL_COMMITMENTS);
  const [logs, setLogs] = useState<FinanceLog[]>(INITIAL_LOGS);
  
  // Trash/Deleted assets collections states & tracking systems
  const [trashLogs, setTrashLogs] = useState<TrashLog[]>([]);
  const [trashCommitments, setTrashCommitments] = useState<TrashCommitment[]>([]);
  const prevTrashLogsRef = useRef<TrashLog[]>([]);
  const prevTrashCommitmentsRef = useRef<TrashCommitment[]>([]);
  const [customCategories, setCustomCategories] = useState<string[]>(["Savings & Emergency Fund", "Food", "Lifestyle / Fun", "Transportation", "Gym / Membership", "Bills"]);
  const [recommendations, setRecommendations] = useState<BudgetRecommendation[]>(DEFAULT_RECOMMENDATIONS);
  const [coachingAdvice, setCoachingAdvice] = useState<string>(DEFAULT_COACHING_ADVICE);
  const [currencySymbol, setCurrencySymbol] = useState<string>("RM");
  const [customGeminiApiKey, setCustomGeminiApiKey] = useState<string>(() => {
    return localStorage.getItem("aura_custom_gemini_api_key") || "";
  });
  
  // Theme preference state supporting 'dark', 'light', or 'system'
  const [themePreference, setThemePreference] = useState<'dark' | 'light' | 'system'>(() => {
    const savedPref = localStorage.getItem("aura_theme_preference");
    if (savedPref === "dark" || savedPref === "light" || savedPref === "system") {
      return savedPref as 'dark' | 'light' | 'system';
    }
    const guestTheme = localStorage.getItem("aura_user_guest_theme");
    if (guestTheme === "light") return "light";
    return "dark";
  });

  // Track currently active resolved theme (helps layout check simple 'dark' | 'light')
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  // Sync theme dynamically with preference changes and system preferences
  useEffect(() => {
    if (themePreference !== 'system') {
      setTheme(themePreference);
      return;
    }

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => {
      setTheme(e.matches ? 'dark' : 'light');
    };

    setTheme(mediaQuery.matches ? 'dark' : 'light');
    mediaQuery.addEventListener('change', onChange);
    return () => mediaQuery.removeEventListener('change', onChange);
  }, [themePreference]);

  // Handle manual or automatic theme toggle
  const handleThemePreferenceChange = (newPref: 'dark' | 'light' | 'system') => {
    setThemePreference(newPref);
    localStorage.setItem("aura_theme_preference", newPref);
    
    if (user) {
      localStorage.setItem(`aura_user_${user.id}_theme_preference`, newPref);
      if (!isSandboxMode) {
        setDoc(doc(db, "users", user.id), { themePreference: newPref }, { merge: true })
          .catch(err => handleFirestoreError(err, OperationType.WRITE, `users/${user.id}`));
      }
    }
    
    let resolved: 'dark' | 'light' = 'dark';
    if (newPref === 'system') {
      resolved = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    } else {
      resolved = newPref;
    }
    setTheme(resolved);

    let toastText = "";
    if (newPref === "dark") toastText = "shifted to Midnight Obsidian mode";
    else if (newPref === "light") toastText = "shifted to Frosted Glassmorphic light mode";
    else toastText = "synced dynamically with system device theme preference";
    showToast(`Visual theme ${toastText}`, "success");
  };

  // Sync PWA status bar meta theme & classList dynamically
  useEffect(() => {
    const metaThemeColor = document.querySelector('meta[name="theme-color"]');
    if (metaThemeColor) {
      metaThemeColor.setAttribute('content', theme === 'dark' ? '#101418' : '#F8FAFC');
    }

    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    } else {
      document.documentElement.classList.add('light');
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);
  
  // Ambient background animation toggle
  const [enableBgAnimation, setEnableBgAnimation] = useState<boolean>(() => {
    return localStorage.getItem("aura_bg_animation") !== "false";
  });

  const handleToggleBgAnimation = (val: boolean) => {
    setEnableBgAnimation(val);
    localStorage.setItem("aura_bg_animation", val ? "true" : "false");
    showToast(`Background light animations turned ${val ? "on" : "off"}.`, "info");
  };


  // Custom states for Manual Plan Distribution Customizer
  const [lockedCategories, setLockedCategories] = useState<Record<string, boolean>>({});
  const [autoBalanceOnChange, setAutoBalanceOnChange] = useState<boolean>(true);

  // Compute total monthly fixed obligations (from active commitments) and its percentage representation
  const totalFixedObligations = commitments
    .filter(c => c.isEnabled)
    .reduce((sum, c) => {
      let amt = c.amount;
      if (c.frequency === 'weekly') amt *= 4.33;
      if (c.frequency === 'yearly') amt /= 12;
      return sum + amt;
    }, 0);

  const fixedObligationsPct = incomeSetup.totalMonthlyIncome > 0
    ? parseFloat(((totalFixedObligations / incomeSetup.totalMonthlyIncome) * 100).toFixed(2))
    : 0;

  // Core math engine to auto balance remaining categories to keep total exactly 100%
  const autoBalanceUnlocked = (targetIdx?: number, optionalList?: BudgetRecommendation[]) => {
    let listToProcess = optionalList ? [...optionalList] : [...recommendations];
    
    // Evaluate locked items and targets
    let scaleList = listToProcess.map((r, i) => ({
      index: i,
      category: r.category,
      percentage: r.percentage,
      isLocked: !!lockedCategories[r.category] || (targetIdx !== undefined && i === targetIdx)
    }));
    
    let lockedSum = scaleList
      .filter(x => x.isLocked)
      .reduce((sum, x) => sum + x.percentage, 0);
      
    let unlockedItems = scaleList.filter(x => !x.isLocked);
    
    // If all items are considered locked, treat none of them as locked except the targetIdx
    if (unlockedItems.length === 0) {
      scaleList = listToProcess.map((r, i) => ({
        index: i,
        category: r.category,
        percentage: r.percentage,
        isLocked: (targetIdx !== undefined && i === targetIdx)
      }));
      lockedSum = scaleList
        .filter(x => x.isLocked)
        .reduce((sum, x) => sum + x.percentage, 0);
      unlockedItems = scaleList.filter(x => !x.isLocked);
    }
    
    // Still empty? (e.g., listToProcess is empty or only holds edited item)
    if (unlockedItems.length === 0) {
      let updated = [...listToProcess];
      if (updated.length > 0) {
        const remainingPct = Math.max(0, parseFloat((100 - fixedObligationsPct).toFixed(2)));
        updated[0] = {
          ...updated[0],
          percentage: remainingPct,
          amount: parseFloat(((remainingPct / 100) * incomeSetup.totalMonthlyIncome).toFixed(2))
        };
        setRecommendations(updated);
      } else {
        setRecommendations([]);
      }
      return;
    }
    
    const poolToDistribute = parseFloat((100 - fixedObligationsPct - lockedSum).toFixed(2));
    let updated = [...listToProcess];
    
    if (poolToDistribute <= 0) {
      // If locked categories + fixed obligations exceed or equal 100%, unlocked items get 0%
      unlockedItems.forEach(item => {
        updated[item.index] = {
          ...updated[item.index],
          percentage: 0,
          amount: 0
        };
      });
      
      // Scale down locked items proportionally to fit the remaining budget space
      const totalAllocated = updated.reduce((sum, r) => sum + r.percentage, 0) + fixedObligationsPct;
      if (totalAllocated > 100) {
        const remainingSpace = Math.max(0, 100 - fixedObligationsPct);
        const recsAllocatedSum = updated.reduce((sum, r) => sum + r.percentage, 0);
        const scaleFactor = recsAllocatedSum > 0 ? (remainingSpace / recsAllocatedSum) : 0;
        updated = updated.map(r => {
          const newPct = parseFloat((r.percentage * scaleFactor).toFixed(2));
          return {
            ...r,
            percentage: newPct,
            amount: parseFloat(((newPct / 100) * incomeSetup.totalMonthlyIncome).toFixed(2))
          };
        });
      }
    } else {
      const currentUnlockedSum = unlockedItems.reduce((sum, x) => sum + x.percentage, 0);
      
      if (currentUnlockedSum > 0) {
        // Distribute proportionally based on previous weights
        unlockedItems.forEach((item) => {
          const share = (item.percentage / currentUnlockedSum) * poolToDistribute;
          const roundedShare = parseFloat(share.toFixed(2));
          updated[item.index] = {
            ...updated[item.index],
            percentage: roundedShare,
            amount: parseFloat(((roundedShare / 100) * incomeSetup.totalMonthlyIncome).toFixed(2))
          };
        });
      } else {
        // If all unlocked were 0%, distribute evenly
        const share = poolToDistribute / unlockedItems.length;
        const roundedShare = parseFloat(share.toFixed(2));
        unlockedItems.forEach((item) => {
          updated[item.index] = {
            ...updated[item.index],
            percentage: roundedShare,
            amount: parseFloat(((roundedShare / 100) * incomeSetup.totalMonthlyIncome).toFixed(2))
          };
        });
      }
    }
    
    // FINE-TUNE SUM PRECISELY TO EXACTLY 100.00% TO BUST ANY ROUNDING ERRORS
    const totalAllocated = parseFloat((updated.reduce((sum, r) => sum + r.percentage, 0) + fixedObligationsPct).toFixed(2));
    const remainingDiff = parseFloat((100 - totalAllocated).toFixed(2));
    
    if (Math.abs(remainingDiff) > 0.001) {
      const firstUnlocked = unlockedItems.find(x => !x.isLocked) || unlockedItems[0];
      if (firstUnlocked) {
        const adjustedPct = Math.max(0, updated[firstUnlocked.index].percentage + remainingDiff);
        const finalPct = parseFloat(adjustedPct.toFixed(2));
        updated[firstUnlocked.index] = {
          ...updated[firstUnlocked.index],
          percentage: finalPct,
          amount: parseFloat(((finalPct / 100) * incomeSetup.totalMonthlyIncome).toFixed(2))
        };
      }
    }
    
    setRecommendations(updated);
  };

  const handlePercentageChange = (idx: number, newPctRaw: number) => {
    const list = [...recommendations];
    const rec = list[idx];
    if (lockedCategories[rec.category]) return; // locked category cannot be edited manually
    
    // Clamp between 0 and 100
    let newPct = parseFloat(Math.max(0, Math.min(100, newPctRaw)).toFixed(2)) || 0;
    
    // Limit newPct so that sum of other locked categories + fixedObligationsPct + current edit doesn't exceed 100
    const sumOfOtherLocked = recommendations
      .filter((r, i) => i !== idx && !!lockedCategories[r.category])
      .reduce((sum, r) => sum + r.percentage, 0);
      
    newPct = Math.max(0, Math.min(newPct, parseFloat((100 - sumOfOtherLocked - fixedObligationsPct).toFixed(2))));
    
    list[idx] = {
      ...rec,
      percentage: newPct,
      amount: parseFloat(((newPct / 100) * incomeSetup.totalMonthlyIncome).toFixed(2))
    };
    
    if (autoBalanceOnChange) {
      autoBalanceUnlocked(idx, list);
    } else {
      setRecommendations(list);
    }
  };
  
  // Voice recording & Multimodal attachment states
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [voiceRecognition, setVoiceRecognition] = useState<any>(null);
  const [attachments, setAttachments] = useState<{ name: string; mimeType: string; base64: string }[]>([]);
  const [searchEnabled, setSearchEnabled] = useState(true);

  // AI Chat state
  const [chatInput, setChatInput] = useState("");
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [isCoachLoading, setIsCoachLoading] = useState(false);

  // Quick Log Parser State
  const [quickLogText, setQuickLogText] = useState("");
  const [isScanning, setIsScanning] = useState(false);
  const [activeVoicePrompt, setActiveVoicePrompt] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [scannedFilesList, setScannedFilesList] = useState<File[]>([]);
  const [sandboxLogs, setSandboxLogs] = useState<SandboxLogItem[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);

  // --- Quick Scanner Browser Camera ---
  const [scannerCameraActive, setScannerCameraActive] = useState(false);
  const [scannerStream, setScannerStream] = useState<MediaStream | null>(null);
  const [scannerScanStatus, setScannerScanStatus] = useState<string | null>(null);
  const scannerVideoRef = React.useRef<HTMLVideoElement | null>(null);
  const scannerCanvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const scannerSpeechRef = React.useRef<any>(null);

  // Log History Page State: Search & Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [filterMonth, setFilterMonth] = useState("");
  const [filterYear, setFilterYear] = useState("");
  const [filterDate, setFilterDate] = useState("");
  const [sortBy, setSortBy] = useState<"newest" | "oldest">("newest");
  const [showFilters, setShowFilters] = useState(false);
  const [filterType, setFilterType] = useState<"all" | "income" | "expense">("all");
  const [filterCategory, setFilterCategory] = useState("all");

  // Editing state for Logs Ledger
  const [editingLog, setEditingLog] = useState<FinanceLog | null>(null);

  // Manual fastlogger overlay on Dashboard
  const [showFastLogForm, setShowFastLogForm] = useState(false);
  const [fastLogAmount, setFastLogAmount] = useState("");
  const [fastLogType, setFastLogType] = useState<'income' | 'expense'>('expense');
  const [fastLogCat, setFastLogCat] = useState("Food");
  const [fastLogDesc, setFastLogDesc] = useState("");
  const [fastLogMethod, setFastLogMethod] = useState("Cash");

  const [isGeneratingAI, setIsGeneratingAI] = useState(false);

  // Custom non-blocking modal, toast and alert states
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "info" } | null>(null);
  const [confirmModal, setConfirmModal] = useState<{ isOpen: boolean; title: string; message: string; onConfirm: () => void } | null>(null);
  const [showCoachPrivacyAlert, setShowCoachPrivacyAlert] = useState(true);
  const [showSearchGroundBar, setShowSearchGroundBar] = useState(true);

  const showToast = (message: string, type: "success" | "error" | "info" = "info") => {
    setToast({ message, type });
  };


  // Simple pure client JWT decoding helper for Google Sign In Credential Response
  const parseJwt = (token: string) => {
    try {
      const base64Url = token.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
          return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
      }).join(''));
      return JSON.parse(jsonPayload);
    } catch (e) {
      return null;
    }
  };

  // Firebase Google Popup Sign-in Handler
  const handleFirebaseGoogleLogin = async () => {
    setAuthError(null);
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    try {
      await signInWithPopup(auth, provider);
    } catch (err: any) {
      console.error("Firebase Sign-In popup failed or got blocked: ", err);
      setAuthError(err?.message || "Google Sign-In failed. Please try again.");
    }
  };

  // Launch client-side offline sandbox mode
  const handleLaunchLocalSandbox = () => {
    setAuthError(null);
    setIsFirebaseLoaded(false);
    
    // Generate/retrieve Sandbox UUID
    let guestId = localStorage.getItem("aura_sandbox_uuid");
    if (!guestId) {
      guestId = "guest_" + Math.random().toString(36).substring(2, 11) + "_" + Date.now().toString(36);
      localStorage.setItem("aura_sandbox_uuid", guestId);
    }
    
    const mockUser = {
      id: guestId,
      name: "Guest Explorer",
      email: "local.sandbox@aura.internal",
      picture: ""
    };
    
    setIsSandboxMode(true);
    localStorage.setItem("aura_is_sandbox_mode", "true");
    setUser(mockUser);
    localStorage.setItem("aura_authenticated_user", JSON.stringify(mockUser));
    
    // Load sandbox data
    loadLocalGuestData(guestId);
    setIsFirebaseLoaded(true);
  };

  const prevLogsRef = useRef<FinanceLog[]>(INITIAL_LOGS);
  const prevCommitmentsRef = useRef<Commitment[]>(INITIAL_COMMITMENTS);
  const prevRecsRef = useRef<BudgetRecommendation[]>(DEFAULT_RECOMMENDATIONS);

  // Auto-dismiss custom toast messages after 4 seconds
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => {
        setToast(null);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  // listen to Auth state changes and sync
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        setFirebaseSyncing(true);
        setIsFirebaseLoaded(false);
        setIsSandboxMode(false);
        localStorage.setItem("aura_is_sandbox_mode", "false");
        try {
          const userId = firebaseUser.uid;
          const userDocRef = doc(db, "users", userId);
          // Step 1: getDoc on users/{userId}
          console.log("[Aura Init] Step 1: getDoc userDocRef");
          let userDoc;
          try {
            userDoc = await getDoc(userDocRef);
            console.log("[Aura Init] Step 1 Success: userDoc exists =", userDoc.exists());
          } catch (e: any) {
            console.error("[Aura Init] Step 1 Failed:", e);
            handleFirestoreError(e, OperationType.GET, `users/${userId}`);
          }

          let fetchedIncome = INITIAL_INCOME;
          let fetchedCommitments = INITIAL_COMMITMENTS;
          let fetchedLogs = INITIAL_LOGS;
          let fetchedTrashLogs: TrashLog[] = [];
          let fetchedTrashCommitments: TrashCommitment[] = [];
          let fetchedCategories = ["Savings & Emergency Fund", "Food", "Lifestyle / Fun", "Transportation", "Gym / Membership", "Bills"];
          let fetchedRecs = DEFAULT_RECOMMENDATIONS;
          let fetchedAdvice = DEFAULT_COACHING_ADVICE;
          let fetchedCurrencySymbol = "RM";
          let fetchedTheme: 'dark' | 'light' = 'dark';
          let fetchedThemePref: 'dark' | 'light' | 'system' = 'dark';
          let fetchedHistory = [
            { id: "1", sender: "assistant" as const, text: `Hello! I am Jordan, your personal financial coach. I have evaluated your profile. Ask me how to optimize your lifestyle spend or reduce monthly overhead!`, timestamp: new Date().toLocaleTimeString() }
          ];

          if (userDoc.exists()) {
            const userData = userDoc.data();
            if (userData.incomeSetup) fetchedIncome = userData.incomeSetup;
            if (userData.customCategories) fetchedCategories = userData.customCategories;
            if (userData.coachingAdvice) fetchedAdvice = userData.coachingAdvice;
            if (userData.chatHistory) fetchedHistory = userData.chatHistory;
            if (userData.currencySymbol) fetchedCurrencySymbol = userData.currencySymbol;
            if (userData.theme === 'light' || userData.theme === 'dark') fetchedTheme = userData.theme;
            if (userData.themePreference === 'light' || userData.themePreference === 'dark' || userData.themePreference === 'system') {
              fetchedThemePref = userData.themePreference;
            } else {
              fetchedThemePref = fetchedTheme === 'light' ? 'light' : 'dark';
            }

            // Step 2a: Fetch transactions
            console.log("[Aura Init] Step 2a: Fetch transactions");
            try {
              const txSnapshot = await getDocs(collection(db, "users", userId, "transactions"));
              if (!txSnapshot.empty) {
                const items: FinanceLog[] = [];
                txSnapshot.forEach(docSnap => {
                  const docData = docSnap.data();
                  items.push({
                    id: String(docData.id || docSnap.id),
                    type: docData.type === 'income' || docData.type === 'expense' ? docData.type : 'expense',
                    amount: Number(docData.amount) || 0,
                    category: String(docData.category || "Uncategorized"),
                    description: docData.description ? String(docData.description) : "",
                    date: String(docData.date || ""),
                    paymentMethod: docData.paymentMethod ? String(docData.paymentMethod) : "Cash"
                  });
                });
                fetchedLogs = items;
              }
              console.log("[Aura Init] Step 2a Success:Fetched logs count =", fetchedLogs.length);
            } catch (e: any) {
              console.error("[Aura Init] Step 2a Failed:", e);
              handleFirestoreError(e, OperationType.GET, `users/${userId}/transactions`);
            }

            // Step 2b: Fetch commitments
            console.log("[Aura Init] Step 2b: Fetch commitments");
            try {
              const commSnapshot = await getDocs(collection(db, "users", userId, "commitments"));
              if (!commSnapshot.empty) {
                const items: Commitment[] = [];
                commSnapshot.forEach(docSnap => {
                  const docData = docSnap.data();
                  items.push({
                    id: String(docData.id || docSnap.id),
                    name: String(docData.name || ""),
                    amount: Number(docData.amount) || 0,
                    dueDate: docData.dueDate ? String(docData.dueDate) : undefined,
                    frequency: docData.frequency === 'weekly' || docData.frequency === 'yearly' || docData.frequency === 'monthly' ? docData.frequency : 'monthly',
                    category: String(docData.category || "Bills"),
                    notes: docData.notes ? String(docData.notes) : undefined,
                    isEnabled: docData.isEnabled !== false
                  });
                });
                fetchedCommitments = items;
              }
              console.log("[Aura Init] Step 2b Success:Fetched commitments count =", fetchedCommitments.length);
            } catch (e: any) {
              console.error("[Aura Init] Step 2b Failed:", e);
              handleFirestoreError(e, OperationType.GET, `users/${userId}/commitments`);
            }

            // Step 2c: Fetch plan_distributions
            console.log("[Aura Init] Step 2c: Fetch plan_distributions");
            try {
              const recSnapshot = await getDocs(collection(db, "users", userId, "plan_distributions"));
              if (!recSnapshot.empty) {
                const items: BudgetRecommendation[] = [];
                recSnapshot.forEach(docSnap => {
                  const docData = docSnap.data();
                  items.push({
                    category: String(docData.category || ""),
                    percentage: Number(docData.percentage) || 0,
                    amount: Number(docData.amount) || 0,
                    description: docData.description ? String(docData.description) : ""
                  });
                });
                fetchedRecs = items;
              }
              console.log("[Aura Init] Step 2c Success:Fetched recs count =", fetchedRecs.length);
            } catch (e: any) {
              console.error("[Aura Init] Step 2c Failed:", e);
              handleFirestoreError(e, OperationType.GET, `users/${userId}/plan_distributions`);
            }

            // Step 2d: Fetch trash transactions
            console.log("[Aura Init] Step 2d: Fetch trash transactions");
            try {
              const trashTxSnapshot = await getDocs(collection(db, "users", userId, "trash_transactions"));
              if (!trashTxSnapshot.empty) {
                const items: TrashLog[] = [];
                trashTxSnapshot.forEach(docSnap => {
                  const docData = docSnap.data();
                  items.push({
                    id: String(docData.id || docSnap.id),
                    type: docData.type === 'income' || docData.type === 'expense' ? docData.type : 'expense',
                    amount: Number(docData.amount) || 0,
                    category: String(docData.category || "Uncategorized"),
                    description: docData.description ? String(docData.description) : "",
                    date: String(docData.date || ""),
                    paymentMethod: docData.paymentMethod ? String(docData.paymentMethod) : "Cash",
                    deletedAt: String(docData.deletedAt || new Date().toISOString())
                  });
                });
                fetchedTrashLogs = items;
              }
              console.log("[Aura Init] Step 2d Success:Fetched trash transactions count =", fetchedTrashLogs.length);
            } catch (e: any) {
              console.error("[Aura Init] Step 2d Failed:", e);
              handleFirestoreError(e, OperationType.GET, `users/${userId}/trash_transactions`);
            }

            // Step 2e: Fetch trash commitments
            console.log("[Aura Init] Step 2e: Fetch trash commitments");
            try {
              const trashCommSnapshot = await getDocs(collection(db, "users", userId, "trash_commitments"));
              if (!trashCommSnapshot.empty) {
                const items: TrashCommitment[] = [];
                trashCommSnapshot.forEach(docSnap => {
                  const docData = docSnap.data();
                  items.push({
                    id: String(docData.id || docSnap.id),
                    name: String(docData.name || ""),
                    amount: Number(docData.amount) || 0,
                    dueDate: docData.dueDate ? String(docData.dueDate) : undefined,
                    frequency: docData.frequency === 'weekly' || docData.frequency === 'yearly' || docData.frequency === 'monthly' ? docData.frequency : 'monthly',
                    category: String(docData.category || "Bills"),
                    notes: docData.notes ? String(docData.notes) : undefined,
                    isEnabled: docData.isEnabled !== false,
                    deletedAt: String(docData.deletedAt || new Date().toISOString())
                  });
                });
                fetchedTrashCommitments = items;
              }
              console.log("[Aura Init] Step 2e Success:Fetched trash commitments count =", fetchedTrashCommitments.length);
            } catch (e: any) {
              console.error("[Aura Init] Step 2e Failed:", e);
              handleFirestoreError(e, OperationType.GET, `users/${userId}/trash_commitments`);
            }
          } else {
            // New Firebase user creation
            console.log("[Aura Init] Step 3: Creating user doc");
            const newUserDoc = {
              uid: userId,
              email: firebaseUser.email || `anonymous_${userId}@aura-finance.com`,
              name: firebaseUser.displayName || "Anonymous Aura User",
              picture: firebaseUser.photoURL || "",
              incomeSetup: fetchedIncome,
              customCategories: fetchedCategories,
              coachingAdvice: fetchedAdvice,
              chatHistory: fetchedHistory,
              currencySymbol: fetchedCurrencySymbol,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            };
            try {
              await setDoc(userDocRef, sanitizeForFirestore(newUserDoc));
              console.log("[Aura Init] Step 3 Success:Created user doc");
            } catch (e: any) {
              console.error("[Aura Init] Step 3 Failed:", e);
              handleFirestoreError(e, OperationType.WRITE, `users/${userId}`);
            }

            // Populate trans
            console.log("[Aura Init] Step 3a: Populating initial transactions");
            try {
              for (const item of fetchedLogs) {
                await setDoc(doc(db, "users", userId, "transactions", item.id), sanitizeForFirestore({
                  ...item,
                  ownerId: userId,
                  createdAt: new Date().toISOString()
                }));
              }
              console.log("[Aura Init] Step 3a Success:Populated transactions");
            } catch (e: any) {
              console.error("[Aura Init] Step 3a Failed:", e);
              handleFirestoreError(e, OperationType.WRITE, `users/${userId}/transactions`);
            }

            // Populate commitments
            console.log("[Aura Init] Step 3b: Populating initial commitments");
            try {
              for (const item of fetchedCommitments) {
                await setDoc(doc(db, "users", userId, "commitments", item.id), sanitizeForFirestore({
                  ...item,
                  ownerId: userId,
                  createdAt: new Date().toISOString()
                }));
              }
              console.log("[Aura Init] Step 3b Success:Populated commitments");
            } catch (e: any) {
              console.error("[Aura Init] Step 3b Failed:", e);
              handleFirestoreError(e, OperationType.WRITE, `users/${userId}/commitments`);
            }

            // Populate plan_distributions
            console.log("[Aura Init] Step 3c: Populating initial plan_distributions");
            try {
              for (const item of fetchedRecs) {
                const docId = item.category.replace(/[^a-zA-Z0-9_\-]+/g, '_');
                await setDoc(doc(db, "users", userId, "plan_distributions", docId), sanitizeForFirestore({
                  category: item.category,
                  ownerId: userId,
                  percentage: item.percentage,
                  amount: item.amount,
                  description: item.description || "",
                  createdAt: new Date().toISOString()
                }));
              }
              console.log("[Aura Init] Step 3c Success:Populated recommendations");
            } catch (e: any) {
              console.error("[Aura Init] Step 3c Failed:", e);
              handleFirestoreError(e, OperationType.WRITE, `users/${userId}/plan_distributions`);
            }
          }

          // Populate local React state
          setIncomeSetup(fetchedIncome);
          setCommitments(fetchedCommitments);
          setLogs(fetchedLogs);
          setTrashLogs(fetchedTrashLogs);
          setTrashCommitments(fetchedTrashCommitments);
          setCustomCategories(fetchedCategories);
          setRecommendations(fetchedRecs);
          setCoachingAdvice(fetchedAdvice);
          setChatHistory(fetchedHistory);
          setCurrencySymbol(fetchedCurrencySymbol);
          setTheme(fetchedTheme);
          setThemePreference(fetchedThemePref);

          const localSession = {
            id: userId,
            name: firebaseUser.displayName || "Anonymous Aura User",
            email: firebaseUser.email || `anonymous_${userId}@aura-finance.com`,
            picture: firebaseUser.photoURL || ""
          };
          setUser(localSession);
          localStorage.setItem("aura_authenticated_user", JSON.stringify(localSession));

          // Set differential tracking states
          prevLogsRef.current = fetchedLogs;
          prevCommitmentsRef.current = fetchedCommitments;
          prevRecsRef.current = fetchedRecs;
          prevTrashLogsRef.current = fetchedTrashLogs;
          prevTrashCommitmentsRef.current = fetchedTrashCommitments;

        } catch (error) {
          console.error("Firebase initial loading sequence failed: ", error);
        } finally {
          setIsFirebaseLoaded(true);
          setFirebaseSyncing(false);
        }
      } else {
        // Logged out / guest fallback
        const isSandbox = localStorage.getItem("aura_is_sandbox_mode") === "true";
        if (isSandbox) {
          const guestId = localStorage.getItem("aura_sandbox_uuid") || "guest_default";
          const mockUser = {
            id: guestId,
            name: "Guest Explorer",
            email: "local.sandbox@aura.internal",
            picture: ""
          };
          setUser(mockUser);
          setIsSandboxMode(true);
          loadLocalGuestData(guestId);
          setIsFirebaseLoaded(true);
          setFirebaseSyncing(false);
        } else {
          const guestId = "guest";
          loadLocalGuestData(guestId);
          setUser(null);
          localStorage.removeItem("aura_authenticated_user");
          setIsFirebaseLoaded(true);
          setFirebaseSyncing(false);
        }
      }
    });

    return () => unsubscribe();
  }, []);

  // Sync preference state partitions to user specific local storage backup & Firestore
  useEffect(() => {
    if (user) {
      localStorage.setItem(`aura_user_${user.id}_income_setup`, JSON.stringify(incomeSetup));
      localStorage.setItem(`aura_user_${user.id}_custom_categories`, JSON.stringify(customCategories));
      localStorage.setItem(`aura_user_${user.id}_coaching_advice`, coachingAdvice);
      localStorage.setItem(`aura_user_${user.id}_chat_history`, JSON.stringify(chatHistory));
      localStorage.setItem(`aura_user_${user.id}_currency_symbol`, currencySymbol);
      localStorage.setItem(`aura_user_${user.id}_theme`, theme);
      localStorage.setItem(`aura_user_${user.id}_theme_preference`, themePreference);

      if (isFirebaseLoaded && !isSandboxMode) {
        setDoc(doc(db, "users", user.id), sanitizeForFirestore({
          uid: user.id,
          email: user.email,
          name: user.name,
          picture: user.picture || "",
          incomeSetup,
          customCategories,
          coachingAdvice,
          chatHistory,
          currencySymbol,
          theme,
          themePreference,
          updatedAt: new Date().toISOString()
        }), { merge: true })
        .catch(err => handleFirestoreError(err, OperationType.WRITE, `users/${user.id}`));
      }
    } else {
      localStorage.setItem("aura_user_guest_income_setup", JSON.stringify(incomeSetup));
      localStorage.setItem("aura_user_guest_custom_categories", JSON.stringify(customCategories));
      localStorage.setItem("aura_user_guest_coaching_advice", coachingAdvice);
      localStorage.setItem("aura_user_guest_chat_history", JSON.stringify(chatHistory));
      localStorage.setItem("aura_user_guest_currency_symbol", currencySymbol);
      localStorage.setItem("aura_user_guest_theme", theme);
      localStorage.setItem("aura_theme_preference", themePreference);
    }
  }, [incomeSetup, customCategories, coachingAdvice, chatHistory, currencySymbol, theme, themePreference, user, isFirebaseLoaded]);

  // Support exiting full screen mode via the Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isCoachFullScreen) {
        setIsCoachFullScreen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isCoachFullScreen]);

  // Sync transactions differential
  useEffect(() => {
    if (user) {
      localStorage.setItem(`aura_user_${user.id}_logs`, JSON.stringify(logs));

      if (isFirebaseLoaded && !isSandboxMode) {
        const prevLogs = prevLogsRef.current;
        
        // Find added or updated logs
        for (const log of logs) {
          const prev = prevLogs.find(l => l.id === log.id);
          if (!prev || JSON.stringify(prev) !== JSON.stringify(log)) {
            const logRef = doc(db, "users", user.id, "transactions", log.id);
            setDoc(logRef, sanitizeForFirestore({
              ...log,
              ownerId: user.id,
              createdAt: prev?.date || new Date().toISOString(),
              updatedAt: new Date().toISOString()
            })).catch(err => handleFirestoreError(err, OperationType.WRITE, `users/${user.id}/transactions/${log.id}`));
          }
        }
        
        // Find deleted logs
        for (const prev of prevLogs) {
          if (!logs.some(l => l.id === prev.id)) {
            const logRef = doc(db, "users", user.id, "transactions", prev.id);
            deleteDoc(logRef).catch(err => handleFirestoreError(err, OperationType.DELETE, `users/${user.id}/transactions/${prev.id}`));
          }
        }
        
        prevLogsRef.current = logs;
      }
    } else {
      localStorage.setItem("aura_user_guest_logs", JSON.stringify(logs));
    }
  }, [logs, user, isFirebaseLoaded]);

  // Sync commitments differential
  useEffect(() => {
    if (user) {
      localStorage.setItem(`aura_user_${user.id}_commitments`, JSON.stringify(commitments));

      if (isFirebaseLoaded && !isSandboxMode) {
        const prevComms = prevCommitmentsRef.current;
        
        // Find added or modified
        for (const comm of commitments) {
          const prev = prevComms.find(c => c.id === comm.id);
          if (!prev || JSON.stringify(prev) !== JSON.stringify(comm)) {
            const commRef = doc(db, "users", user.id, "commitments", comm.id);
            setDoc(commRef, sanitizeForFirestore({
              ...comm,
              ownerId: user.id,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            })).catch(err => handleFirestoreError(err, OperationType.WRITE, `users/${user.id}/commitments/${comm.id}`));
          }
        }
        
        // Find deleted
        for (const prev of prevComms) {
          if (!commitments.some(c => c.id === prev.id)) {
            const commRef = doc(db, "users", user.id, "commitments", prev.id);
            deleteDoc(commRef).catch(err => handleFirestoreError(err, OperationType.DELETE, `users/${user.id}/commitments/${prev.id}`));
          }
        }
        
        prevCommitmentsRef.current = commitments;
      }
    } else {
      localStorage.setItem("aura_user_guest_commitments", JSON.stringify(commitments));
    }
  }, [commitments, user, isFirebaseLoaded]);

  // Sync trash transactions differential
  useEffect(() => {
    if (user) {
      localStorage.setItem(`aura_user_${user.id}_trash_logs`, JSON.stringify(trashLogs));

      if (isFirebaseLoaded && !isSandboxMode) {
        const prevTrashLogs = prevTrashLogsRef.current;
        
        // Find added or modified
        for (const trashLog of trashLogs) {
          const prev = prevTrashLogs.find(l => l.id === trashLog.id);
          if (!prev || JSON.stringify(prev) !== JSON.stringify(trashLog)) {
            const trashLogRef = doc(db, "users", user.id, "trash_transactions", trashLog.id);
            setDoc(trashLogRef, sanitizeForFirestore({
              ...trashLog,
              ownerId: user.id
            })).catch(err => handleFirestoreError(err, OperationType.WRITE, `users/${user.id}/trash_transactions/${trashLog.id}`));
          }
        }
        
        // Find deleted
        for (const prev of prevTrashLogs) {
          if (!trashLogs.some(l => l.id === prev.id)) {
            const trashLogRef = doc(db, "users", user.id, "trash_transactions", prev.id);
            deleteDoc(trashLogRef).catch(err => handleFirestoreError(err, OperationType.DELETE, `users/${user.id}/trash_transactions/${prev.id}`));
          }
        }
        
        prevTrashLogsRef.current = trashLogs;
      }
    } else {
      localStorage.setItem("aura_user_guest_trash_logs", JSON.stringify(trashLogs));
    }
  }, [trashLogs, user, isFirebaseLoaded]);

  // Sync trash commitments differential
  useEffect(() => {
    if (user) {
      localStorage.setItem(`aura_user_${user.id}_trash_commitments`, JSON.stringify(trashCommitments));

      if (isFirebaseLoaded && !isSandboxMode) {
        const prevTrashComms = prevTrashCommitmentsRef.current;
        
        // Find added or modified
        for (const trashComm of trashCommitments) {
          const prev = prevTrashComms.find(c => c.id === trashComm.id);
          if (!prev || JSON.stringify(prev) !== JSON.stringify(trashComm)) {
            const trashCommRef = doc(db, "users", user.id, "trash_commitments", trashComm.id);
            setDoc(trashCommRef, sanitizeForFirestore({
              ...trashComm,
              ownerId: user.id
            })).catch(err => handleFirestoreError(err, OperationType.WRITE, `users/${user.id}/trash_commitments/${trashComm.id}`));
          }
        }
        
        // Find deleted
        for (const prev of prevTrashComms) {
          if (!trashCommitments.some(c => c.id === prev.id)) {
            const trashCommRef = doc(db, "users", user.id, "trash_commitments", prev.id);
            deleteDoc(trashCommRef).catch(err => handleFirestoreError(err, OperationType.DELETE, `users/${user.id}/trash_commitments/${prev.id}`));
          }
        }
        
        prevTrashCommitmentsRef.current = trashCommitments;
      }
    } else {
      localStorage.setItem("aura_user_guest_trash_commitments", JSON.stringify(trashCommitments));
    }
  }, [trashCommitments, user, isFirebaseLoaded]);

  // Background routine: Trigger server-side trash cleanup on load to delete items >14 days old (2 weeks)
  useEffect(() => {
    const runTrashAutoCleanup = async () => {
      if (!isFirebaseLoaded) return;
      
      try {
        const response = await fetch("/api/trash/cleanup", {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            trashLogs,
            trashCommitments
          })
        });
        
        if (response.ok) {
          const data = await response.json();
          if (data.success) {
            if (data.purgedLogsCount > 0) {
              setTrashLogs(data.cleanTrashLogs);
            }
            if (data.purgedCommitmentsCount > 0) {
              setTrashCommitments(data.cleanTrashCommitments);
            }
            if (data.purgedLogsCount > 0 || data.purgedCommitmentsCount > 0) {
              setToast({
                message: `Auto-cleanup routine completed: Permanently deleted ${data.purgedLogsCount} log transactions and ${data.purgedCommitmentsCount} commitments exceeding 14 days in Trash.`,
                type: "info"
              });
            }
          }
        }
      } catch (err) {
        console.warn("Server-side trash cleanup failed, running client-side routine fallback:", err);
        const now = Date.now();
        const TWO_WEEKS_MS = 14 * 24 * 60 * 60 * 1000;
        
        const cleanLogs = trashLogs.filter(item => {
          if (!item.deletedAt) return false;
          return (now - new Date(item.deletedAt).getTime()) < TWO_WEEKS_MS;
        });

        const cleanCommitments = trashCommitments.filter(item => {
          if (!item.deletedAt) return false;
          return (now - new Date(item.deletedAt).getTime()) < TWO_WEEKS_MS;
        });

        if (cleanLogs.length !== trashLogs.length) {
          setTrashLogs(cleanLogs);
        }
        if (cleanCommitments.length !== trashCommitments.length) {
          setTrashCommitments(cleanCommitments);
        }
      }
    };
    
    const timeout = setTimeout(runTrashAutoCleanup, 1500);
    return () => clearTimeout(timeout);
  }, [isFirebaseLoaded]);

  // Sync plan distributions differential
  useEffect(() => {
    if (user) {
      localStorage.setItem(`aura_user_${user.id}_recommendations`, JSON.stringify(recommendations));

      if (isFirebaseLoaded && !isSandboxMode) {
        const prevRecs = prevRecsRef.current;
        
        // Find added or modified
        for (const rec of recommendations) {
          const prev = prevRecs.find(r => r.category === rec.category);
          if (!prev || JSON.stringify(prev) !== JSON.stringify(rec)) {
            const docId = rec.category.replace(/[^a-zA-Z0-9_\-]+/g, '_');
            const recRef = doc(db, "users", user.id, "plan_distributions", docId);
            setDoc(recRef, sanitizeForFirestore({
              category: rec.category,
              ownerId: user.id,
              percentage: rec.percentage,
              amount: rec.amount,
              description: rec.description || "",
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            })).catch(err => handleFirestoreError(err, OperationType.WRITE, `users/${user.id}/plan_distributions/${docId}`));
          }
        }
        
        // Find deleted
        for (const prev of prevRecs) {
          if (!recommendations.some(r => r.category === prev.category)) {
            const docId = prev.category.replace(/[^a-zA-Z0-9_\-]+/g, '_');
            const recRef = doc(db, "users", user.id, "plan_distributions", docId);
            deleteDoc(recRef).catch(err => handleFirestoreError(err, OperationType.DELETE, `users/${user.id}/plan_distributions/${docId}`));
          }
        }
        
        prevRecsRef.current = recommendations;
      }
    } else {
      localStorage.setItem("aura_user_guest_recommendations", JSON.stringify(recommendations));
    }
  }, [recommendations, user, isFirebaseLoaded]);

  const handleAddCustomCategory = (cat: string) => {
    const trimmedCat = cat.trim();
    if (!trimmedCat) return;
    if (!customCategories.some(c => c.toLowerCase() === trimmedCat.toLowerCase())) {
      setCustomCategories([...customCategories, trimmedCat]);
      
      // Also add to recommendations if not present so it shows on Manual Plan Distribution Customizer and home dashboard
      if (!recommendations.some(r => r.category.toLowerCase() === trimmedCat.toLowerCase())) {
        const newRec: BudgetRecommendation = {
          category: trimmedCat,
          percentage: 0,
          amount: 0,
          description: `Spending allocation for ${trimmedCat}`
        };
        setRecommendations([...recommendations, newRec]);
      }
    }
  };

  const handleRemoveCustomCategory = (cat: string) => {
    setCustomCategories(customCategories.filter(c => c !== cat));

    // Also remove from recommendations and automatically redistribute its percentage to maintain exactly 100% total
    if (recommendations.some(r => r.category === cat)) {
      const remainingRecs = recommendations.filter(r => r.category !== cat);
      autoBalanceUnlocked(undefined, remainingRecs);
    }
  };

  // --- TRASH & RETENTION HANDLERS ---
  const handleDeleteLog = (logToDelete: FinanceLog) => {
    const trashedLog: TrashLog = {
      ...logToDelete,
      deletedAt: new Date().toISOString()
    };

    setTrashLogs(prev => {
      const isAtCapacity = prev.length >= 10;
      if (isAtCapacity) {
        // FIFO logic: Permanently delete the oldest trash item in this category (transactions)
        const sorted = [...prev].sort((a, b) => new Date(a.deletedAt).getTime() - new Date(b.deletedAt).getTime());
        const oldestId = sorted[0].id;
        const filtered = prev.filter(l => l.id !== oldestId);
        return [...filtered, trashedLog];
      }
      return [...prev, trashedLog];
    });

    // Strip it from active state
    setLogs(prev => prev.filter(l => l.id !== logToDelete.id));

    setToast({
      message: `"${logToDelete.description}" moved to Settings Trash. Expiring in 14 days.`,
      type: "info"
    });
  };

  const handleDeleteCommitment = (commitmentId: string) => {
    const commToDelete = commitments.find(c => c.id === commitmentId);
    if (!commToDelete) return;

    const trashedCommitment: TrashCommitment = {
      ...commToDelete,
      deletedAt: new Date().toISOString()
    };

    setTrashCommitments(prev => {
      const isAtCapacity = prev.length >= 5;
      if (isAtCapacity) {
        // FIFO logic: Permanently delete the oldest trash commitment to make room
        const sorted = [...prev].sort((a, b) => new Date(a.deletedAt).getTime() - new Date(b.deletedAt).getTime());
        const oldestId = sorted[0].id;
        const filtered = prev.filter(c => c.id !== oldestId);
        return [...filtered, trashedCommitment];
      }
      return [...prev, trashedCommitment];
    });

    // Remove from active state
    setCommitments(prev => prev.filter(c => c.id !== commitmentId));

    setToast({
      message: `"${commToDelete.name}" moved to Settings Trash. Expiring in 14 days.`,
      type: "info"
    });
  };

  const handleRestoreLog = (trashedLog: TrashLog) => {
    // Reconstruct and restore active log transaction
    const { deletedAt, ...activeLog } = trashedLog;
    setLogs(prev => [activeLog, ...prev]);

    // Strip from trash
    setTrashLogs(prev => prev.filter(l => l.id !== trashedLog.id));

    setToast({
      message: `Restored: "${trashedLog.description}" has been successfully added back!`,
      type: "success"
    });
  };

  const handleRestoreCommitment = (trashedComm: TrashCommitment) => {
    // Reconstruct and restore active commitment
    const { deletedAt, ...activeComm } = trashedComm;
    setCommitments(prev => [...prev, activeComm]);

    // Strip from trash
    setTrashCommitments(prev => prev.filter(c => c.id !== trashedComm.id));

    setToast({
      message: `Restored: "${trashedComm.name}" has been successfully added back!`,
      type: "success"
    });
  };

  const handleDeleteLogPermanently = (logId: string) => {
    setTrashLogs(prev => prev.filter(l => l.id !== logId));
    setToast({
      message: "Transaction log permanently deleted from database.",
      type: "info"
    });
  };

  const handleDeleteCommitmentPermanently = (commId: string) => {
    setTrashCommitments(prev => prev.filter(c => c.id !== commId));
    setToast({
      message: "Fixed commitment permanently deleted from database.",
      type: "info"
    });
  };

  const handleEmptyTrash = () => {
    setTrashLogs([]);
    setTrashCommitments([]);
    setToast({
      message: "Aura Trash cleared. All items deleted permanently.",
      type: "success"
    });
  };

  const [editingCategoryIdx, setEditingCategoryIdx] = useState<number | null>(null);
  const [editingCategoryInput, setEditingCategoryInput] = useState<string>("");

  const handleRenameCategory = (oldName: string, newName: string) => {
    const trimmedNew = newName.trim();
    if (!trimmedNew || trimmedNew === oldName) return;
    
    // Update customCategories
    setCustomCategories(customCategories.map(cat => cat === oldName ? trimmedNew : cat));

    // Update recommendations
    setRecommendations(recommendations.map(r => r.category === oldName ? { ...r, category: trimmedNew } : r));

    // Update logs categories to match
    setLogs(logs.map(log => log.category === oldName ? { ...log, category: trimmedNew } : log));

    // Update lockedCategories map keys
    if (lockedCategories[oldName] !== undefined) {
      const updatedLocked = { ...lockedCategories };
      updatedLocked[trimmedNew] = updatedLocked[oldName];
      delete updatedLocked[oldName];
      setLockedCategories(updatedLocked);
    }
  };

  /**
   * Action: Generate AI Budget Recommendation
   */
  const handleGenerateAIRecommendations = async () => {
    setIsGeneratingAI(true);
    try {
      const response = await fetch("/api/ai/budget-recommendation", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "x-session-id": user ? user.id : "guest",
          ...(customGeminiApiKey ? { "x-user-api-key": customGeminiApiKey } : {})
        },
        body: JSON.stringify({
          incomeAmount: incomeSetup.incomeAmount,
          period: incomeSetup.period,
          totalMonthlyIncome: incomeSetup.totalMonthlyIncome,
          commitments: commitments,
          customCategories: customCategories
        })
      });

      if (!response.ok) {
        throw new Error("Unable to parse current AI budget parameters.");
      }

      const data = await response.json();
      if (data.categories) {
        setRecommendations(data.categories);
      }
      if (data.coachingAdvice) {
        setCoachingAdvice(data.coachingAdvice);
      }
    } catch (err: any) {
      console.error(err);
      // fallback warning in case API fails
      setCoachingAdvice("Notice: Unable to reach Gemini, applied temporary static safety ratios. Please confirm that your Gemini API core credential is live.");
    } finally {
      setIsGeneratingAI(false);
    }
  };

  // Voice speech-to-text input recognition
  const toggleVoiceRecording = () => {
    const SpeechComp = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechComp) {
      showToast("Speech recognition isn't supported in this browser environment. Try using Chrome or Safari.", "error");
      return;
    }

    if (isRecordingVoice) {
      if (voiceRecognition) {
        voiceRecognition.stop();
      }
      setIsRecordingVoice(false);
    } else {
      try {
        const req = new SpeechComp();
        req.continuous = false;
        req.interimResults = false;
        req.lang = "en-US";

        req.onstart = () => {
          setIsRecordingVoice(true);
        };

        req.onresult = (e: any) => {
          const trans = e.results[0][0].transcript;
          if (trans) {
            setChatInput(prev => prev ? `${prev} ${trans}` : trans);
          }
        };

        req.onerror = () => {
          setIsRecordingVoice(false);
        };

        req.onend = () => {
          setIsRecordingVoice(false);
        };

        req.start();
        setVoiceRecognition(req);
      } catch (err) {
        console.error("STT error:", err);
        setIsRecordingVoice(false);
      }
    }
  };

  // Process and convert attachments uploads to base64
  const handleAttachmentUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      Array.from(files).forEach((file: any) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          setAttachments(prev => [
            ...prev,
            {
              name: file.name,
              mimeType: file.type || "application/octet-stream",
              base64: reader.result as string
            }
          ]);
        };
        reader.readAsDataURL(file);
      });
      // clear the file input target
      e.target.value = "";
    }
  };

  // Robust Clipboard helper for sandboxed iframe environments
  const copyToClipboardRobust = (text: string): Promise<boolean> => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text)
        .then(() => true)
        .catch(() => {
          return copyTextFallback(text);
        });
    } else {
      return Promise.resolve(copyTextFallback(text));
    }
  };

  const copyTextFallback = (text: string): boolean => {
    try {
      const textArea = document.createElement("textarea");
      textArea.value = text;
      textArea.style.position = "fixed";
      textArea.style.top = "0";
      textArea.style.left = "0";
      textArea.style.width = "2em";
      textArea.style.height = "2em";
      textArea.style.padding = "0";
      textArea.style.border = "none";
      textArea.style.outline = "none";
      textArea.style.boxShadow = "none";
      textArea.style.background = "transparent";
      textArea.style.opacity = "0";
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      const successful = document.execCommand('copy');
      document.body.removeChild(textArea);
      return !!successful;
    } catch (err) {
      console.error("Robust copy helper failed", err);
      return false;
    }
  };

  // Conversation helpers - Goal 5 Requirement
  const handleCopyFullChatTranscript = () => {
    if (chatHistory.length === 0) {
      showToast("No messages to copy. Speak with Jordan first!", "error");
      return;
    }
    const txt = chatHistory.map(m => `[${m.timestamp}] ${m.sender === 'user' ? 'You' : 'Jordan (AI Coach)'}: ${m.text}`).join("\n\n");
    copyToClipboardRobust(txt).then((success) => {
      if (success) {
        showToast("Chat transcript copied to clipboard!", "success");
      } else {
        showToast("Copy restricted. Try highlighting text instead.", "error");
      }
    });
  };

  const handleResetChatHistory = () => {
    setConfirmModal({
      isOpen: true,
      title: "Clear Chat History",
      message: "Are you sure you want to reset your conversation logs with Jordan? This clears current session chat history.",
      onConfirm: () => {
        setChatHistory([]);
        showToast("Conversation cleared successfully.", "success");
      }
    });
  };

  const handleResetStoragePartitions = () => {
    setConfirmModal({
      isOpen: true,
      title: "Reset Local Storage?",
      message: "This will restore system defaults and completely wipe all user local state partitions data (including logged receipts and goals). This action cannot be undone.",
      onConfirm: () => {
        const guestId = "guest";
        const targetId = user ? user.id : guestId;
        localStorage.removeItem(`aura_user_${targetId}_income_setup`);
        localStorage.removeItem(`aura_user_${targetId}_commitments`);
        localStorage.removeItem(`aura_user_${targetId}_logs`);
        localStorage.removeItem(`aura_user_${targetId}_custom_categories`);
        localStorage.removeItem(`aura_user_${targetId}_recommendations`);
        localStorage.removeItem(`aura_user_${targetId}_chat_history`);
        localStorage.removeItem(`aura_user_${targetId}_currency_symbol`);

        // Clean guest fallback too in all instances
        localStorage.removeItem("aura_user_guest_income_setup");
        localStorage.removeItem("aura_user_guest_commitments");
        localStorage.removeItem("aura_user_guest_logs");
        localStorage.removeItem("aura_user_guest_custom_categories");
        localStorage.removeItem("aura_user_guest_recommendations");
        localStorage.removeItem("aura_user_guest_chat_history");
        localStorage.removeItem("aura_user_guest_currency_symbol");

        showToast("All storage partitions successfully wiped. Reloading UI...", "success");
        setTimeout(() => {
          window.location.reload();
        }, 1500);
      }
    });
  };

  /**
   * Action: Send Message to AI Financial Coach Chatbot
   */
  const handleSendChatMessage = async (msgText: string) => {
    if (!msgText.trim() && attachments.length === 0) return;
    const userMsg: ChatMessage = {
      id: Math.random().toString(),
      sender: "user",
      text: msgText || `Shared ${attachments.length} attachment file(s).`,
      timestamp: new Date().toLocaleTimeString()
    };

    const updatedHistory = [...chatHistory, userMsg];
    setChatHistory(updatedHistory);
    setChatInput("");
    setIsCoachLoading(true);

    // Save and clear local attachments capture state
    const currentAttachments = [...attachments];
    setAttachments([]);

    try {
      // Calculate active metrics to send as smart context
      const totalCommitmentsVal = commitments
        .filter(c => c.isEnabled)
        .reduce((sum, c) => {
          let amt = c.amount;
          if (c.frequency === 'weekly') amt *= 4.33;
          if (c.frequency === 'yearly') amt /= 12;
          return sum + amt;
        }, 0);

      const response = await fetch("/api/ai/coach", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "x-session-id": user ? user.id : "guest",
          ...(customGeminiApiKey ? { "x-user-api-key": customGeminiApiKey } : {})
        },
        body: JSON.stringify({
          message: msgText || "Summarize the attached files and images context.",
          chatHistory: updatedHistory,
          attachments: currentAttachments,
          searchEnabled: searchEnabled,
          financialContext: {
            totalMonthlyIncome: incomeSetup.totalMonthlyIncome,
            totalCommitments: totalCommitmentsVal,
            disposableIncome: incomeSetup.totalMonthlyIncome - totalCommitmentsVal,
            recentLogs: logs.slice(-5),
            budgetAllocations: recommendations
          }
        })
      });

      if (!response.ok) {
        throw new Error("Failure talking to coach service");
      }

      const resData = await response.json();
      const assistantMsg: ChatMessage = {
        id: Math.random().toString(),
        sender: "assistant",
        text: resData.reply || "No reply",
        timestamp: new Date().toLocaleTimeString(),
        citations: resData.citations || []
      };

      setChatHistory(prev => [...prev, assistantMsg]);
    } catch (err: any) {
      console.error(err);
      setChatHistory(prev => [...prev, {
        id: Math.random().toString(),
        sender: "assistant",
        text: "I am having minor trouble connecting to my central neural modules. Let's look over your commitments and try refreshing once in a while!",
        timestamp: new Date().toLocaleTimeString()
      }]);
    } finally {
      setIsCoachLoading(false);
    }
  };

  /**
   * Action: Quick Parse using AI
   */
  const handleQuickLogAIParse = async (payload: { text?: string; image?: { base64: string; mimeType: string } }) => {
    setIsScanning(true);
    setParseError(null);
    try {
      const response = await fetch("/api/ai/quick-log", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "x-session-id": user ? user.id : "guest",
          ...(customGeminiApiKey ? { "x-user-api-key": customGeminiApiKey } : {})
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        throw new Error("Unable to parse specified quick transaction data.");
      }

      const resData = await response.json();
      if (resData.logs && Array.isArray(resData.logs)) {
        const itemSandbox: SandboxLogItem[] = resData.logs.map((item: any, idx: number) => ({
          ...item,
          id: Math.random().toString(),
          isSelected: true
        }));
        setSandboxLogs([...sandboxLogs, ...itemSandbox]);
        setQuickLogText("");
      } else {
        throw new Error("No transactions extracted by AI engine.");
      }
    } catch (err: any) {
      console.error(err);
      setParseError(err.message || "Failed to scan transaction items.");
    } finally {
      setIsScanning(false);
      setActiveVoicePrompt(null);
    }
  };

  // Convert uploaded receipt photo to base64
  const handleReceiptPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64Str = reader.result?.toString().split(',')[1] || "";
        handleQuickLogAIParse({
          image: {
            base64: base64Str,
            mimeType: file.type || "image/png"
          },
          text: `Reading file: ${file.name}`
        });
      };
      reader.readAsDataURL(file);
    }
  };

  // Toggle Speech STT for the AI budget scanner (transcribes dynamically and auto-parses when complete)
  const toggleScannerVoiceRecording = () => {
    const SpeechComp = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechComp) {
      setParseError("Speech recognition isn't supported in this browser environment. Try using Chrome or Safari, or key in your transactions manually.");
      return;
    }

    if (isRecording) {
      if (scannerSpeechRef.current) {
        scannerSpeechRef.current.stop();
      }
      setIsRecording(false);
    } else {
      try {
        const req = new SpeechComp();
        req.continuous = false;
        req.interimResults = true;
        req.lang = "en-US";

        let completedText = "";

        req.onstart = () => {
          setIsRecording(true);
          setParseError(null);
        };

        req.onresult = (e: any) => {
          const trans = e.results[0][0].transcript;
          if (trans) {
            completedText = trans;
            setQuickLogText(trans);
          }
        };

        req.onerror = (err: any) => {
          console.error("Scanner Speech recognition error:", err);
          setIsRecording(false);
        };

        req.onend = () => {
          setIsRecording(false);
          if (completedText.trim()) {
            handleQuickLogAIParse({ text: completedText });
          }
        };

        req.start();
        scannerSpeechRef.current = req;
      } catch (err) {
        console.error("STT recorder setup error:", err);
        setIsRecording(false);
      }
    }
  };

  // Continuous backup effect ensuring stream binding whenever camera element mounts on DOM
  useEffect(() => {
    if (scannerCameraActive && scannerStream && scannerVideoRef.current) {
      scannerVideoRef.current.srcObject = scannerStream;
      scannerVideoRef.current.play().catch(err => console.warn("Video play from backup effect failed:", err));
    }
  }, [scannerCameraActive, scannerStream]);

  // Start Quick Scan camera directly from browser
  const startScannerCamera = async () => {
    try {
      setScannerCameraActive(true);
      setScannerScanStatus("Initializing device camera...");
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" }
      });
      setScannerStream(stream);

      // 1. Direct Bind Attempt (if already mounted)
      if (scannerVideoRef.current) {
        scannerVideoRef.current.srcObject = stream;
        scannerVideoRef.current.play().catch(err => console.warn(err));
      }

      // 2. Delayed DOM Mount Bind Attempt (React transition time allowance)
      setTimeout(() => {
        if (scannerVideoRef.current) {
          scannerVideoRef.current.srcObject = stream;
          scannerVideoRef.current.play().catch(err => console.warn("Delayed camera playback failed:", err));
        }
      }, 100);

      setScannerScanStatus(null);
    } catch (err: any) {
      console.error("Camera permissions error:", err);
      setScannerScanStatus("Failed to access device camera. Please check browser permissions.");
      setScannerCameraActive(false);
    }
  };

  // Close Quick Scan camera stream
  const stopScannerCamera = () => {
    if (scannerStream) {
      scannerStream.getTracks().forEach(track => track.stop());
      setScannerStream(null);
    }
    setScannerCameraActive(false);
  };

  // Capture frame from local browser camera
  const captureScannerPhoto = () => {
    if (scannerVideoRef.current && scannerCanvasRef.current) {
      const video = scannerVideoRef.current;
      const canvas = scannerCanvasRef.current;
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/png");
        const base64Str = dataUrl.split(',')[1] || "";
        
        handleQuickLogAIParse({
          image: {
            base64: base64Str,
            mimeType: "image/png"
          },
          text: `Camera snap capture`
        });
        
        stopScannerCamera();
      }
    }
  };

  // Stop active camera session when tab switches
  useEffect(() => {
    if (scannerStream) {
      scannerStream.getTracks().forEach(track => track.stop());
      setScannerStream(null);
      setScannerCameraActive(false);
    }
  }, [currentTab]);

  /**
   * Action: Save approved sandbox scan items to actual database logs list
   */
  const handleConfirmAndSaveSandbox = () => {
    const selectedLogs = sandboxLogs.filter(item => item.isSelected);
    if (selectedLogs.length === 0) return;

    const formattedApproved: FinanceLog[] = selectedLogs.map(item => ({
      id: Math.random().toString(),
      type: item.type,
      amount: item.amount,
      category: item.category,
      description: item.description,
      date: item.date || new Date().toISOString().split('T')[0],
      paymentMethod: item.paymentMethod || "Cash"
    }));

    setLogs([...logs, ...formattedApproved]);
    // remove correct items
    setSandboxLogs(sandboxLogs.filter(item => !item.isSelected));
  };

  // Export logs to CSV - Goal 5 Requirement
  const handleExportLedgerCSV = () => {
    if (logs.length === 0) {
      showToast("Your transaction ledger is empty. Try logging a few records first.", "error");
      return;
    }
    const headers = ["Index ID", "Amount", "Currency", "Type", "Category", "Description", "UTC Timestamp", "Payment Method"];
    const csvRows = [
      headers.join(","),
      ...logs.map((log, idx) => {
        const sanitizedDesc = (log.description || "").replace(/"/g, '""');
        return [
          log.id || `LOG-${idx}`,
          log.amount,
          currencySymbol,
          log.type,
          log.category,
          `"${sanitizedDesc}"`,
          log.date,
          log.paymentMethod || "Other"
        ].join(",");
      })
    ];
    const csvContent = "\uFEFF" + csvRows.join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Aura_Finance_Ledger_Export_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Add a manual single log directly
  const handleAddManualLog = (e: React.FormEvent) => {
    e.preventDefault();
    const amountVal = parseFloat(fastLogAmount);
    if (!amountVal) return;

    const newLog: FinanceLog = {
      id: Math.random().toString(),
      type: fastLogType,
      amount: amountVal,
      category: fastLogCat,
      description: fastLogDesc || `${fastLogType === 'income' ? 'Income' : 'Expense'} Log`,
      date: new Date().toISOString().split('T')[0],
      paymentMethod: fastLogMethod
    };

    setLogs([newLog, ...logs]);
    setFastLogAmount("");
    setFastLogDesc("");
    setFastLogMethod("Cash");
    setShowFastLogForm(false);
  };

  // Filter and display history logs
  const filteredLogs = logs.filter(log => {
    const matchesSearch = log.description.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          log.category.toLowerCase().includes(searchTerm.toLowerCase());

    // Safe split matching to avoid timezone offset mismatches
    let logYear = "";
    let logMonth = "";
    let logDayStr = "";
    if (log.date) {
      const parts = log.date.split("-");
      if (parts.length === 3) {
        logYear = parts[0];
        logMonth = parseInt(parts[1], 10).toString();
        logDayStr = log.date; // e.g. "2026-05-27"
      } else {
        const dateObj = new Date(log.date);
        if (!isNaN(dateObj.getTime())) {
          logYear = dateObj.getFullYear().toString();
          logMonth = (dateObj.getMonth() + 1).toString();
          logDayStr = log.date;
        }
      }
    }

    const matchesMonth = filterMonth ? logMonth === filterMonth : true;
    const matchesYear = filterYear ? logYear === filterYear : true;
    const matchesDate = filterDate ? logDayStr === filterDate : true;
    const matchesType = filterType === "all" ? true : log.type === filterType;
    const matchesCategory = filterCategory === "all" ? true : log.category.toLowerCase().trim() === filterCategory.toLowerCase().trim();

    return matchesSearch && matchesMonth && matchesYear && matchesDate && matchesType && matchesCategory;
  });

  const sortedAndFilteredLogs = [...filteredLogs].sort((a, b) => {
    const timeA = new Date(a.date || 0).getTime() || 0;
    const timeB = new Date(b.date || 0).getTime() || 0;
    return sortBy === "newest" ? timeB - timeA : timeA - timeB;
  });

  // Calculate dynamic stats
  const totalIncomeLogsSum = filteredLogs.filter(l => l.type === 'income').reduce((acc, l) => acc + l.amount, 0);
  const totalExpenseLogsSum = filteredLogs.filter(l => l.type === 'expense').reduce((acc, l) => acc + l.amount, 0);

  if (!isFirebaseLoaded) {
    return (
      <div className="bg-[#0A0B0E] text-slate-200 min-h-screen flex flex-col items-center justify-center p-4 relative overflow-hidden font-sans pb-16">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[320px] h-[320px] bg-emerald-500/5 rounded-full blur-[120px] pointer-events-none"></div>
        <div className="text-center relative z-10 space-y-4">
          <div className="flex justify-center">
            <div className="w-12 h-12 bg-[#11141B] border border-slate-800 rounded-2xl flex items-center justify-center shadow-2xl relative">
              <RefreshCw className="w-5 h-5 text-emerald-400 animate-spin" />
            </div>
          </div>
          <div className="space-y-1">
            <h2 className="text-sm font-bold text-white tracking-tight">Aura Secure Synchronizer</h2>
            <p className="text-[9px] text-emerald-400/80 font-mono tracking-widest uppercase">Connecting to row-level isolated firestore...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="bg-[#0A0B0E] text-slate-200 min-h-screen flex items-center justify-center p-4 relative overflow-hidden font-sans">
        {/* Glow orbs */}
        <div className="absolute top-1/4 left-1/4 w-[320px] h-[320px] bg-emerald-500/10 rounded-full blur-[100px] pointer-events-none"></div>
        <div className="absolute bottom-1/4 right-1/4 w-[320px] h-[320px] bg-indigo-500/10 rounded-full blur-[100px] pointer-events-none"></div>

        <div className="w-full max-w-md bg-[#11141B] border border-slate-800 p-8 rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.8)] text-center relative z-10 space-y-6">
          <div className="flex justify-center">
            <div className="w-14 h-14 bg-emerald-500 rounded-2xl flex items-center justify-center shadow-[0_0_25px_rgba(16,185,129,0.35)]">
              <Cpu className="w-7 h-7 text-black animate-pulse" />
            </div>
          </div>

          <div>
            <h1 className="text-2xl font-black text-white tracking-tight leading-none">AURA FINANCE</h1>
            <p className="text-[10px] text-emerald-400 font-mono font-bold tracking-widest uppercase mt-1.5">Intelligent Assistant Suite & Coach</p>
            <p className="text-xs text-slate-450 mt-4 leading-relaxed px-2">
              Welcome to the premier, full-stack, row-level isolated personal budgeting and advisor tool. Connect securely with your Google Account.
            </p>
          </div>

          {authError && (
            <div className="bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs text-left p-3.5 rounded-xl space-y-1">
              <span className="font-bold text-rose-400 text-[10px] tracking-wide uppercase font-mono">
                System configuration notice
              </span>
              <p className="leading-relaxed font-sans">{authError}</p>
            </div>
          )}

          <div className="pt-2 space-y-4">
            {/* Native Google Pop-Up Sign-In trigger */}
            <button
              onClick={handleFirebaseGoogleLogin}
              className="w-full py-3 px-4 bg-white hover:bg-neutral-100 active:scale-98 transition text-neutral-800 font-bold text-sm rounded-xl flex items-center justify-center gap-3 shadow-md border border-neutral-300 cursor-pointer"
            >
              <svg className="w-5 h-5 flex-shrink-0" viewBox="0 0 24 24" fill="none">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22c-.23-.62-.35-1.28-.35-1.62z" fill="#FBBC05"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
              </svg>
              <span>Connect Google Account</span>
            </button>

            <div className="text-slate-500 text-[10px] p-1 font-mono uppercase tracking-wider">or high-speed sandbox mode</div>

            {/* Custom High-Visibility Sandbox Mode Disclosure Alert */}
            <div className="bg-amber-500/10 border border-amber-500/20 text-amber-200 text-xs text-left p-4 rounded-xl space-y-1.5 shadow-inner">
              <span className="font-bold text-amber-400 text-[10px] tracking-wide uppercase font-mono flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 bg-amber-405 rounded-full animate-ping"></span>
                Security Sandbox Disclaimer
              </span>
              <p className="leading-relaxed font-sans text-[11px] opacity-90">
                Notice: Sandbox Mode is intended for feature demonstration only. Your data is stored strictly inside this device's browser memory and will not be backed up or synced to the cloud. To save your data safely online, please Sign in with Google.
              </p>
            </div>

            <button
              onClick={handleLaunchLocalSandbox}
              className="w-full py-3 px-4 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 active:scale-98 transition text-slate-950 font-bold text-xs rounded-xl flex items-center justify-center gap-2 shadow-lg cursor-pointer"
            >
              <Cpu className="w-4 h-4 text-slate-950" />
              <span>Launch Local Sandbox Session</span>
            </button>
          </div>

          <div className="border-t border-slate-800/80 pt-4 flex justify-between items-center text-[10px] text-slate-500 font-mono">
            <span>Secured Session Encryption</span>
            <span>RLS Isolate: Active</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#0A0B0E] text-slate-200 min-h-screen flex overflow-hidden font-sans relative">
      
      {/* Ambient background glowing circles for premium glassmorphism */}
      {enableBgAnimation ? (
        <>
          <motion.div 
            className="absolute top-[-5%] left-[10%] w-[400px] h-[400px] rounded-full bg-emerald-400/22 dark:bg-emerald-555/15 blur-[100px] pointer-events-none z-0 transform-gpu will-change-transform"
            animate={{
              x: [0, 60, -30, 40, 0],
              y: [0, -40, 50, -30, 0],
            }}
            transition={{
              duration: 22,
              repeat: Infinity,
              ease: "easeInOut"
            }}
          />
          <motion.div 
            className="absolute top-[35%] right-[-5%] w-[450px] h-[450px] rounded-full bg-indigo-455/22 dark:bg-indigo-500/15 blur-[110px] pointer-events-none z-0 transform-gpu will-change-transform"
            animate={{
              x: [0, -50, 40, -30, 0],
              y: [0, 60, -40, 50, 0],
            }}
            transition={{
              duration: 28,
              repeat: Infinity,
              ease: "easeInOut"
            }}
          />
          <motion.div 
            className="absolute bottom-[-5%] left-[20%] w-[380px] h-[380px] rounded-full bg-purple-400/20 dark:bg-purple-500/12 blur-[90px] pointer-events-none z-0 transform-gpu will-change-transform"
            animate={{
              x: [0, 40, -50, 30, 0],
              y: [0, 40, -30, -50, 0],
            }}
            transition={{
              duration: 25,
              repeat: Infinity,
              ease: "easeInOut"
            }}
          />
        </>
      ) : (
        <>
          <div className="absolute top-[-5%] left-[10%] w-[400px] h-[400px] rounded-full bg-emerald-400/20 dark:bg-emerald-500/12 blur-[100px] pointer-events-none z-0" />
          <div className="absolute top-[35%] right-[-5%] w-[450px] h-[450px] rounded-full bg-indigo-400/20 dark:bg-indigo-500/12 blur-[110px] pointer-events-none z-0" />
          <div className="absolute bottom-[-5%] left-[20%] w-[380px] h-[380px] rounded-full bg-purple-400/18 dark:bg-purple-500/10 blur-[90px] pointer-events-none z-0" />
        </>
      )}

      {/* Sidebar Navigation */}
      <nav id="app-sidebar" className="bg-[#11141B] border-r border-slate-800 hidden md:flex flex-col items-center lg:items-stretch p-4 lg:p-6 flex-shrink-0 transition-all duration-300 w-20 lg:w-64">
        <div className="flex items-center gap-3 mb-10 justify-center lg:justify-start cursor-default w-full">
          <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center shrink-0 shadow-[0_0_15px_rgba(16,185,129,0.3)]">
            <Cpu className="w-5 h-5 text-black" />
          </div>
          <div className="hidden lg:block min-w-0">
            <span className="text-lg font-bold tracking-tight text-white block leading-tight">Aura Finance</span>
            <span className="text-[10px] text-emerald-400 font-mono font-bold tracking-wider uppercase block">AI Assistant Suite</span>
          </div>
        </div>
        
        {/* Navigation list */}
        <div className="space-y-1.5 flex-1 w-full">
          <button 
            id="tab-dashboard-btn"
            onClick={() => setCurrentTab('dashboard')}
            className={getNavButtonClass('dashboard')}
          >
            <div className="flex items-center gap-3">
              <LayoutDashboard className={`w-4.5 h-4.5 shrink-0 ${currentTab === 'dashboard' ? 'text-white' : 'text-slate-400'}`} />
              <span className="hidden lg:inline">Dashboard Overview</span>
            </div>
            {currentTab === 'dashboard' && <span className="w-1.5 h-1.5 rounded-full bg-white hidden lg:inline"></span>}
          </button>

          <button 
            id="tab-commitments-btn"
            onClick={() => setCurrentTab('commitments')}
            className={getNavButtonClass('commitments')}
          >
            <div className="flex items-center gap-3">
              <CalendarDays className={`w-4.5 h-4.5 shrink-0 ${currentTab === 'commitments' ? 'text-white' : 'text-slate-400'}`} />
              <span className="hidden lg:inline">Commitments</span>
            </div>
            {currentTab === 'commitments' && <span className="w-1.5 h-1.5 rounded-full bg-white hidden lg:inline"></span>}
          </button>

          <button 
            id="tab-history-btn"
            onClick={() => setCurrentTab('history')}
            className={getNavButtonClass('history')}
          >
            <div className="flex items-center gap-3">
              <History className={`w-4.5 h-4.5 shrink-0 ${currentTab === 'history' ? 'text-white' : 'text-slate-400'}`} />
              <span className="hidden lg:inline">Logs Ledger</span>
            </div>
            {currentTab === 'history' && <span className="w-1.5 h-1.5 rounded-full bg-white hidden lg:inline"></span>}
          </button>

          <button 
            id="tab-quicklog-btn"
            onClick={() => setCurrentTab('quick-log')}
            className={getNavButtonClass('quick-log')}
          >
            <div className="flex items-center gap-3">
              <Sparkles className={`w-4.5 h-4.5 shrink-0 ${currentTab === 'quick-log' ? 'text-white' : 'text-slate-400'}`} />
              <span className="hidden lg:inline">AI Quick Scanner</span>
            </div>
            {sandboxLogs.length > 0 ? (
              <span className="bg-white text-[#0A0B0E] text-[9px] font-bold px-1.5 py-0.5 rounded-full block animate-bounce hidden lg:block">{sandboxLogs.length}</span>
            ) : currentTab === 'quick-log' ? (
              <span className="w-1.5 h-1.5 rounded-full bg-white hidden lg:inline"></span>
            ) : null}
          </button>

          <button 
            id="tab-coach-btn"
            onClick={() => setCurrentTab('coach')}
            className={getNavButtonClass('coach')}
          >
            <div className="flex items-center gap-3">
              <MessageSquare className={`w-4.5 h-4.5 shrink-0 ${currentTab === 'coach' ? 'text-white' : 'text-slate-400'}`} />
              <span className="hidden lg:inline">AI Coach Chat</span>
            </div>
            {currentTab === 'coach' && <span className="w-1.5 h-1.5 rounded-full bg-white hidden lg:inline"></span>}
          </button>

          <button 
            id="tab-settings-btn"
            onClick={() => setCurrentTab('settings')}
            className={getNavButtonClass('settings')}
          >
            <div className="flex items-center gap-3">
              <SlidersHorizontal className={`w-4.5 h-4.5 shrink-0 ${currentTab === 'settings' ? 'text-white' : 'text-slate-400'}`} />
              <span className="hidden lg:inline">App Settings</span>
            </div>
            {currentTab === 'settings' && <span className="w-1.5 h-1.5 rounded-full bg-white hidden lg:inline"></span>}
          </button>

          <button 
            id="tab-account-btn"
            onClick={() => setCurrentTab('account')}
            className={getNavButtonClass('account')}
          >
            <div className="flex items-center gap-3">
              <Cpu className={`w-4.5 h-4.5 shrink-0 ${currentTab === 'account' ? 'text-white' : 'text-slate-400'}`} />
              <span className="hidden lg:inline">Account Profile</span>
            </div>
            {currentTab === 'account' && <span className="w-1.5 h-1.5 rounded-full bg-white hidden lg:inline"></span>}
          </button>
        </div>

        {/* Dynamic Coach Tips foot panel */}
        <div className="mt-auto w-full">
          {/* Desktop full view */}
          <div className="hidden lg:block p-4 bg-slate-900/30 rounded-2xl border border-slate-800/80 shadow-md">
            <p className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest flex items-center gap-1 mb-2">
              <Sparkles className="w-3.5 h-3.5" /> Advisor Note
            </p>
            <p className="text-xs leading-relaxed text-slate-400 italic">
              "Your fixed overhead makes up {((commitments.filter(c => c.isEnabled).reduce((acc, c) => acc + (c.frequency === 'weekly' ? c.amount * 4.33 : c.frequency === 'yearly' ? c.amount / 12 : c.amount), 0) / (incomeSetup.totalMonthlyIncome || 1)) * 100).toFixed(0)}% of earnings. Build a 3-month savings safety cushion soon."
            </p>
          </div>
          {/* Tablet icon-only hover popover view */}
          <div className="hidden md:flex lg:hidden justify-center p-2 relative group cursor-pointer text-emerald-400 hover:text-emerald-300">
            <Sparkles className="w-5 h-5 animate-pulse" />
            <div className="absolute left-16 bottom-2 hidden group-hover:block bg-[#11141B] text-slate-200 border border-slate-800 rounded-xl p-3 w-56 text-xs shadow-xl z-50">
              <p className="font-bold text-[10px] uppercase text-emerald-400 mb-1">Advisor Note</p>
              <p className="italic text-slate-400 leading-normal mb-0">
                "Your fixed overhead makes up {((commitments.filter(c => c.isEnabled).reduce((acc, c) => acc + (c.frequency === 'weekly' ? c.amount * 4.33 : c.frequency === 'yearly' ? c.amount / 12 : c.amount), 0) / (incomeSetup.totalMonthlyIncome || 1)) * 100).toFixed(0)}% of earnings. Build a 3-month savings safety cushion soon."
              </p>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content Space */}
      <main className="flex-1 flex flex-col min-h-screen overflow-y-auto">
        
        {/* Header Block */}
        <header className="h-16 sm:h-20 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between px-4 sm:px-8 bg-white dark:bg-[#0D0F14] flex-shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {/* Mobile branding */}
            <div className="flex items-center gap-2 md:hidden mr-1.5">
              <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center shrink-0 shadow-[0_0_10px_rgba(16,185,129,0.2)]">
                <Cpu className="w-4 h-4 text-black" />
              </div>
              <span className="text-sm font-extrabold tracking-tight text-slate-950 dark:text-white capitalize truncate">{currentTab === 'quick-log' ? 'scanner' : currentTab}</span>
            </div>
            
            {/* Title */}
            <div className="hidden md:block">
              <h1 className="text-xl font-extrabold text-slate-950 dark:text-white capitalize flex items-center gap-2">
                {currentTab === 'quick-log' ? 'AI Smart Quick Scanner' : `${currentTab} Strategy`}
              </h1>
              <p className="text-xs text-slate-500">Live AI Banking Sandbox Platform • May 2026 Strategy Overview</p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-4 flex-shrink-0">
            {/* Quick Record Action pill */}
            <button
              onClick={() => setCurrentTab('quick-log')}
              className="px-3 py-1.5 bg-slate-800/80 hover:bg-slate-800 text-xs border border-slate-700/60 rounded-xl hidden md:flex items-center gap-2 text-slate-300 transition"
            >
              <Mic className="w-3.5 h-3.5 text-emerald-400" />
              <span>Voice Scan</span>
            </button>

            {/* Quick manual log triggers */}
            <button
              onClick={() => setShowFastLogForm(!showFastLogForm)}
              className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-[10px] sm:text-xs px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-xl flex items-center gap-1 sm:gap-1.5 shadow-[0_0_10px_rgba(16,185,129,0.3)] cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> <span className="hidden sm:inline">Add Transaction</span><span className="sm:hidden">Add</span>
            </button>

            {/* Settings Quick Access Cog */}
            <button
              onClick={() => setCurrentTab('settings')}
              className={`h-8 w-8 sm:h-10 sm:w-10 rounded-lg sm:rounded-xl border flex items-center justify-center transition cursor-pointer ${
                currentTab === 'settings' 
                  ? 'bg-emerald-500/10 border-emerald-500/85 text-emerald-400' 
                  : 'bg-slate-800/80 border-slate-700/60 text-slate-400 hover:text-slate-200'
              }`}
              title="Settings & Preferences"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>

            {/* User Profile avatar */}
            <button
              onClick={() => setCurrentTab('account')}
              className="h-8 w-8 sm:h-10 sm:w-10 rounded-lg sm:rounded-xl bg-emerald-400/10 hover:bg-emerald-400/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 text-xs sm:text-sm font-bold uppercase transition cursor-pointer overflow-hidden" 
              title={user.email}
            >
              {user.picture ? (
                <img src={user.picture} alt="Avatar" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              ) : (
                <span>{user.name ? user.name.split(" ").map((n: string) => n[0]).join("").slice(0, 2) : "EB"}</span>
              )}
            </button>
          </div>
        </header>

        {/* App layout wrappers and panels */}
        <div className="p-3 sm:p-5 lg:p-8 flex-1 pb-24 lg:pb-8">
          
          {/* Form Fast Logger Dialogue Box Overlay */}
          <AnimatePresence>
            {showFastLogForm && (
              <motion.div 
                className="bg-[#161B22] border-2 border-emerald-500/30 rounded-2xl p-6 mb-6 shadow-2xl relative"
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                <button 
                  onClick={() => setShowFastLogForm(false)}
                  className="absolute right-4 top-4 text-slate-500 hover:text-slate-300"
                >
                  <X className="w-5 h-5" />
                </button>
                <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider mb-4 border-b border-slate-800 pb-2 flex items-center gap-1">
                  <Plus className="w-4.5 h-4.5 text-emerald-400" /> Manually Ledger Transaction
                </h3>
                
                <form onSubmit={handleAddManualLog} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs font-semibold text-slate-300">
                  <div className="space-y-1">
                    <label>Amount ({currencySymbol}) *</label>
                    <input 
                      type="number" 
                      step="any"
                      required
                      value={fastLogAmount}
                      onChange={e => setFastLogAmount(e.target.value)}
                      placeholder="e.g. 18.50"
                      className="w-full px-3 py-2 bg-[#0A0B0E] border border-slate-700 text-white rounded-lg outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>
                  
                  <div className="space-y-1">
                    <label>Type *</label>
                    <select
                      value={fastLogType}
                      onChange={e => setFastLogType(e.target.value as any)}
                      className="w-full px-3 py-2 bg-[#0A0B0E] border border-slate-700 text-slate-300 rounded-lg outline-none"
                    >
                      <option value="expense">Expense Log</option>
                      <option value="income">Income Credit</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label>Category *</label>
                    <select
                      value={fastLogCat}
                      onChange={e => setFastLogCat(e.target.value)}
                      className="w-full px-3 py-2 bg-[#0A0B0E] border border-slate-700 text-slate-300 rounded-lg outline-none"
                    >
                      {customCategories.map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                      <option value="Salaries">Salary & Work Payments</option>
                      <option value="Rent">Rent / Mortgage</option>
                      <option value="Bills">Telecom & Utilities</option>
                      <option value="Freelance">Freelance/Side Works</option>
                      <option value="Investment">Savings/Investment</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label>Description & Retailer *</label>
                    <input 
                      type="text" 
                      required
                      value={fastLogDesc}
                      onChange={e => setFastLogDesc(e.target.value)}
                      placeholder="e.g. Starbucks Latte / Freelance job"
                      className="w-full px-3 py-2 bg-[#0A0B0E] border border-slate-700 text-white rounded-lg outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>

                  <div className="sm:col-span-2 lg:col-span-4 flex justify-end gap-2 border-t border-slate-800 pt-3 mt-1">
                    <button 
                      type="button" 
                      onClick={() => setShowFastLogForm(false)}
                      className="px-4 py-2 bg-white text-slate-800 border border-slate-200 dark:border-transparent dark:bg-slate-800 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs rounded-xl transition shadow-sm cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit" 
                      className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-[#0A0B0E] font-bold text-xs rounded-xl shadow-lg"
                    >
                      Log Transaction
                    </button>
                  </div>
                </form>
              </motion.div>
            )}
          </AnimatePresence>

          {/* RENDERING ACTIVE TABS */}
          {currentTab === 'dashboard' && (
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }}
              className="space-y-6"
            >
              {/* Core Dashboard UI */}
              <BudgetDashboard 
                incomeSetup={incomeSetup}
                commitments={commitments}
                logs={logs}
                recommendations={recommendations}
                onUpdateIncome={(inc) => setIncomeSetup(inc)}
                onGenerateAIRecommendations={handleGenerateAIRecommendations}
                isGeneratingAI={isGeneratingAI}
                coachingAdvice={coachingAdvice}
                customCategories={customCategories}
                onAddCustomCategory={handleAddCustomCategory}
                currencySymbol={currencySymbol}
              />

              {/* Recent Transaction Mini Table in Dashboard */}
              <div className="bg-[#161B22] p-6 rounded-2xl border border-slate-800 shadow-xl space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider">Fast Sandbox Ledger Log</h3>
                  <button 
                    onClick={() => setCurrentTab('history')}
                    className="text-xs text-emerald-400 hover:underline font-bold"
                  >
                    Manage / History
                  </button>
                </div>
                {logs.length === 0 ? (
                  <p className="text-xs text-slate-500">No transactions recorded yet in this layout.</p>
                ) : (
                  <div className="space-y-2 max-h-72 overflow-y-auto">
                    {logs.slice(0, 5).map(log => (
                      <div key={log.id} className="bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 p-3.5 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs transition hover:border-slate-300 dark:hover:border-slate-700 shadow-sm">
                        <div className="flex items-start gap-3 sm:items-center min-w-0">
                          <div className={`p-2 rounded-xl shrink-0 ${log.type === 'income' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'bg-rose-500/10 text-rose-500'}`}>
                            {log.type === 'income' ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-slate-800 dark:text-slate-200 break-words line-clamp-2 sm:line-clamp-none">{log.description}</p>
                            <span className="text-[10px] text-slate-500 font-mono italic uppercase block mt-0.5">{log.category} • {log.date}</span>
                          </div>
                        </div>
                        <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center font-mono border-t border-slate-800/40 sm:border-t-0 pt-2 sm:pt-0 w-full sm:w-auto">
                          <span className="sm:hidden text-[10px] text-slate-500 uppercase font-bold tracking-wider">Amount:</span>
                          <div className="text-right flex flex-row sm:flex-col items-center sm:items-end gap-2 sm:gap-0">
                            <span className={`font-bold block ${log.type === 'income' ? 'text-emerald-400' : 'text-rose-400'}`}>
                              {log.type === 'income' ? '+' : '-'} {currencySymbol} {log.amount.toFixed(2)}
                            </span>
                            <span className="text-[9px] text-slate-500 block">({log.paymentMethod || 'Cash'})</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {currentTab === 'commitments' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <CommitmentsMgr 
                commitments={commitments}
                onAddCommitment={(newC) => setCommitments([...commitments, newC])}
                onEditCommitment={(editedC) => setCommitments(commitments.map(c => c.id === editedC.id ? editedC : c))}
                onDeleteCommitment={handleDeleteCommitment}
                onToggleCommitment={(id) => setCommitments(commitments.map(c => c.id === id ? { ...c, isEnabled: !c.isEnabled } : c))}
                currencySymbol={currencySymbol}
              />
            </motion.div>
          )}

          {/* Tab: Log History Library */}
          {currentTab === 'history' && (
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }}
              className="space-y-6"
            >
              {/* Header Overview Card inside Logs Library - Optimized high-density responsive layout */}
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2 sm:gap-4 font-medium">
                <div className="col-span-1 p-3 sm:p-4 bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 rounded-xl sm:rounded-2xl shadow-xl flex flex-row items-center justify-between gap-1.5">
                  <div className="min-w-0">
                    <span className="text-[10px] sm:text-[10px] uppercase font-mono text-slate-500 block truncate">Revenue</span>
                    <p className="text-base xs:text-lg sm:text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400 mt-1 sm:mt-0.5 truncate">{currencySymbol} {totalIncomeLogsSum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                  </div>
                  <div className="p-1.5 sm:p-2 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-lg shrink-0"><TrendingUp className="w-4 h-4" /></div>
                </div>
                <div className="col-span-1 p-3 sm:p-4 bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 rounded-xl sm:rounded-2xl shadow-xl flex flex-row items-center justify-between gap-1.5">
                  <div className="min-w-0">
                    <span className="text-[10px] sm:text-[10px] uppercase font-mono text-slate-500 block truncate">Spending</span>
                    <p className="text-base xs:text-lg sm:text-2xl font-bold tracking-tight text-rose-600 dark:text-rose-400 mt-1 sm:mt-0.5 truncate">{currencySymbol} {totalExpenseLogsSum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                  </div>
                  <div className="p-1.5 sm:p-2 bg-rose-500/10 text-rose-600 dark:text-rose-400 rounded-lg shrink-0"><TrendingDown className="w-3.5 h-3.5" /></div>
                </div>
                <div className="col-span-2 md:col-span-1 p-3 sm:p-4 bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 rounded-xl sm:rounded-2xl shadow-xl flex items-center justify-between gap-1.5">
                  <div className="flex flex-row items-center justify-between flex-1 md:flex-col md:items-start md:justify-start min-w-0 gap-2">
                    <span className="text-[10px] uppercase font-mono text-slate-500 block truncate">Logs Count</span>
                    <p className="text-base xs:text-lg sm:text-2xl font-bold tracking-tight text-indigo-600 dark:text-indigo-400 md:mt-1 truncate">{filteredLogs.length} items</p>
                  </div>
                  
                  {/* Mobile-only sorting trigger placed on the right side of Logs Count card */}
                  <div className="flex md:hidden items-center shrink-0 ml-1">
                    <button
                      type="button"
                      onClick={() => {
                        const nextSort = sortBy === 'newest' ? 'oldest' : 'newest';
                        setSortBy(nextSort);
                        showToast(`Display changed: ${nextSort === "newest" ? "Newest" : "Oldest"} first`, "info");
                      }}
                      className="px-2.5 py-1.5 bg-slate-50 dark:bg-[#0a0b0e] border border-slate-200 dark:border-slate-705 text-slate-700 dark:text-slate-300 hover:text-emerald-500 rounded-xl transition flex items-center gap-1 cursor-pointer active:scale-95"
                      title={sortBy === 'newest' ? "Sorting: Newest First" : "Sorting: Oldest First"}
                    >
                      <ArrowUpDown className="w-3.5 h-3.5 text-emerald-500" />
                      <span className="text-[10px] font-mono font-bold uppercase tracking-wide">
                        {sortBy === 'newest' ? 'Newest' : 'Oldest'}
                      </span>
                    </button>
                  </div>

                  <div className="p-1.5 sm:p-2 bg-indigo-505/10 text-indigo-600 dark:text-indigo-400 rounded-lg shrink-0 hidden sm:block"><History className="w-3.5 h-3.5" /></div>
                </div>
              </div>

              {/* Filtering Control Bar */}
              <div className="bg-white dark:bg-[#161B22] p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-4 font-medium">
                <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
                  {/* Search box & Collapse toggle in inline row */}
                  <div className="flex items-center gap-2 w-full md:w-auto flex-1 max-w-xl">
                    <div className="relative flex-1 min-w-0">
                      <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400 dark:text-slate-500" />
                      <input 
                        type="text" 
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                        placeholder="Search description, category..."
                        className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white rounded-xl placeholder-slate-400 dark:placeholder-slate-600 focus:ring-1 focus:ring-emerald-500 outline-none"
                      />
                    </div>
                    <button
                      onClick={() => setShowFilters(!showFilters)}
                      className={`px-3 py-2 border rounded-xl flex items-center gap-1.5 text-xs font-semibold select-none transition shrink-0 cursor-pointer ${showFilters ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400' : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'}`}
                      title="Adjust filters and sorting"
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Filters</span>
                      {((filterMonth ? 1 : 0) + (filterYear ? 1 : 0) + (filterDate ? 1 : 0) + (filterType !== 'all' ? 1 : 0) + (filterCategory !== 'all' ? 1 : 0)) > 0 && (
                        <span className="bg-emerald-500 text-black font-bold rounded-full w-4.5 h-4.5 text-[9px] flex items-center justify-center">
                          {((filterMonth ? 1 : 0) + (filterYear ? 1 : 0) + (filterDate ? 1 : 0) + (filterType !== 'all' ? 1 : 0) + (filterCategory !== 'all' ? 1 : 0))}
                        </span>
                      )}
                    </button>
                  </div>

                  {/* Desktop Quick Sort Toggle Button Option (md and above) */}
                  <div className="hidden md:flex items-center gap-2 shrink-0 justify-end">
                    <span className="text-[10px] text-slate-400 dark:text-slate-500 uppercase font-bold tracking-wider">Display:</span>
                    <button
                      type="button"
                      onClick={() => {
                        const nextSort = sortBy === 'newest' ? 'oldest' : 'newest';
                        setSortBy(nextSort);
                        showToast(`Display changed: ${nextSort === "newest" ? "Newest" : "Oldest"} first`, "info");
                      }}
                       className="px-3 py-2 bg-slate-50 dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 hover:border-emerald-500/40 text-slate-600 dark:text-slate-350 hover:text-slate-900 dark:hover:text-white text-xs rounded-xl transition flex items-center gap-1.5 cursor-pointer select-none active:scale-95"
                       title={sortBy === 'newest' ? "Sorting: Newest First" : "Sorting: Oldest First"}
                     >
                       <ArrowUpDown className="w-3.5 h-3.5 text-emerald-550 dark:text-emerald-400 shrink-0" />
                       <span className="font-semibold">{sortBy === 'newest' ? 'Newest Entries First' : 'Oldest Entries First'}</span>
                     </button>
                   </div>
                 </div>
 
                 {/* Collapsible Filters Drawer */}
                 {showFilters && (
                   <motion.div
                     initial={{ opacity: 0, height: 0 }}
                     animate={{ opacity: 1, height: "auto" }}
                     className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-3 border-t border-slate-200 dark:border-slate-800/60"
                   >
                    {/* Log Type Selection */}
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Log Type</label>
                      <select
                        value={filterType}
                        onChange={e => setFilterType(e.target.value as any)}
                        className="px-3 py-2 bg-slate-50 dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 text-slate-750 dark:text-slate-300 text-xs rounded-xl outline-none cursor-pointer"
                      >
                        <option value="all">All Logs Types</option>
                        <option value="income">Income Only</option>
                        <option value="expense">Expense Only</option>
                      </select>
                    </div>

                    {/* Category Selection */}
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Spending Sphere</label>
                      <select
                        value={filterCategory}
                        onChange={e => setFilterCategory(e.target.value)}
                        className="px-3 py-2 bg-slate-50 dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 text-slate-750 dark:text-slate-300 text-xs rounded-xl outline-none cursor-pointer"
                      >
                        <option value="all">All Spending Spheres</option>
                        {customCategories.map(cat => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                        <option value="Salaries">Salaries</option>
                        <option value="Freelance">Freelance</option>
                        <option value="Bills">Bills</option>
                      </select>
                    </div>

                    {/* Month Selection */}
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Specific Month</label>
                      <select
                        value={filterMonth}
                        onChange={e => setFilterMonth(e.target.value)}
                        className="px-3 py-2 bg-slate-50 dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 text-slate-750 dark:text-slate-300 text-xs rounded-xl outline-none cursor-pointer"
                      >
                        <option value="">All Months</option>
                        <option value="1">January</option>
                        <option value="2">February</option>
                        <option value="3">March</option>
                        <option value="4">April</option>
                        <option value="5">May</option>
                        <option value="6">June</option>
                        <option value="7">July</option>
                        <option value="8">August</option>
                        <option value="9">September</option>
                        <option value="10">October</option>
                        <option value="11">November</option>
                        <option value="12">December</option>
                      </select>
                    </div>

                    {/* Year Selection */}
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Specific Year</label>
                      <select
                        value={filterYear}
                        onChange={e => setFilterYear(e.target.value)}
                        className="px-3 py-2 bg-slate-50 dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 text-slate-750 dark:text-slate-355 text-xs rounded-xl outline-none cursor-pointer"
                      >
                        <option value="">All Years</option>
                        <option value="2024">2024</option>
                        <option value="2025">2025</option>
                        <option value="2026">2026</option>
                        <option value="2027">2027</option>
                        <option value="2028">2028</option>
                        <option value="2029">2029</option>
                        <option value="2030">2030</option>
                      </select>
                    </div>

                    {/* Specific Date input */}
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Calendar Date</label>
                      <div className="flex gap-1 font-medium">
                        <input
                          type="date"
                          value={filterDate}
                          onChange={e => setFilterDate(e.target.value)}
                          className="px-3 py-1.5 bg-slate-50 dark:bg-[#0A0B0E] border border-slate-205 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs rounded-xl outline-none w-full cursor-pointer"
                        />
                        {filterDate && (
                          <button
                            type="button"
                            onClick={() => setFilterDate("")}
                            className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:text-rose-600 px-2 rounded-lg text-xs cursor-pointer"
                            title="Clear date"
                          >
                            ×
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="sm:col-span-2 lg:col-span-5 flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800/40">
                      <button
                        onClick={() => {
                          setSearchTerm("");
                          setFilterMonth("");
                          setFilterYear("");
                          setFilterDate("");
                          setFilterType("all");
                          setFilterCategory("all");
                        }}
                        className="text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white text-xs border border-slate-200 dark:border-slate-700 px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A0B0E] hover:bg-slate-100 dark:hover:bg-slate-800 transition font-medium cursor-pointer"
                      >
                        Reset All Parameters
                      </button>
                    </div>
                  </motion.div>
                )}
              </div>

              {/* Transactions list Grid */}
              <div className="bg-white dark:bg-[#161B22] p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-3 font-medium">
                <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-3">
                  <h3 className="text-xs font-bold text-slate-900 dark:text-slate-300 uppercase tracking-widest">Logged Transaction Registry</h3>
                  <span className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">Displaying {sortedAndFilteredLogs.length} matching entries</span>
                </div>

                {sortedAndFilteredLogs.length === 0 ? (
                  <div className="text-center py-16 text-slate-500 space-y-2">
                    <History className="h-8 w-8 text-slate-700 mx-auto" />
                    <p className="text-xs font-semibold">No transactions found matching specified constraints.</p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {sortedAndFilteredLogs.map(log => (
                      <div key={log.id} className="bg-white dark:bg-slate-900/60 border border-slate-205 dark:border-slate-800 p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sm:gap-4 text-xs transition hover:border-slate-350 dark:hover:border-slate-755 hover:bg-slate-50 dark:hover:bg-slate-900/90 shadow-sm">
                        <div className="flex items-start gap-3 sm:items-center min-w-0 flex-1">
                          <div className={`p-2.5 rounded-xl shrink-0 ${log.type === 'income' ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-rose-500/15 text-rose-500'}`}>
                            {log.type === 'income' ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="font-bold text-slate-800 dark:text-slate-100 break-words">{log.description}</p>
                              <span className="bg-slate-50 dark:bg-[#0A0B0E] text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 uppercase font-mono text-[9px] px-1.5 py-0.5 rounded shrink-0">
                                {log.category}
                              </span>
                            </div>
                            <span className="text-[10px] text-slate-500 block mt-1 font-mono leading-tight">
                              Date Ledger: {log.date} <span className="mx-1">•</span> Mechanism: {log.paymentMethod || "Cash"}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-4 border-t border-slate-800/40 sm:border-t-0 pt-2.5 sm:pt-0 w-full sm:w-auto">
                          <div className="sm:text-right flex flex-row sm:flex-col items-center sm:items-end gap-1.5 sm:gap-0 font-mono">
                            <span className="sm:hidden text-[10px] text-slate-500 uppercase font-bold tracking-wider">Amount:</span>
                            <span className={`font-mono text-sm font-bold ${log.type === 'income' ? 'text-emerald-400' : 'text-rose-400'}`}>
                              {log.type === 'income' ? '+' : '-'} {currencySymbol} {log.amount.toFixed(2)}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => setEditingLog(log)}
                              className="p-1.5 text-slate-500 hover:text-emerald-400 hover:bg-slate-950/60 transition rounded-lg cursor-pointer"
                              title="Edit this item"
                            >
                              <SlidersHorizontal className="w-3.5 h-3.5 text-slate-350 hover:text-emerald-400" />
                            </button>
                            <button
                              onClick={() => handleDeleteLog(log)}
                              className="p-1.5 text-slate-500 hover:text-rose-400 hover:bg-slate-950/60 transition rounded-lg cursor-pointer"
                              title="Delete this item"
                            >
                              <Trash2 className="w-3.5 h-3.5 text-slate-400 hover:text-rose-450" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* Tab: AI Coach Page */}
          {currentTab === 'coach' && (
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }}
              className="space-y-6 animate-none"
            >
              <div className={isCoachFullScreen ? "" : "grid grid-cols-1 lg:grid-cols-12 gap-6"}>
                {/* Left Chat Window */}
                <div className={isCoachFullScreen 
                  ? "fixed inset-0 z-[999] bg-white dark:bg-[#0E1117] flex flex-col h-screen w-screen overflow-hidden" 
                  : "lg:col-span-8 bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl flex flex-col h-[560px] overflow-hidden"
                }>
                  {/* Chat header banner */}
                  <div className="p-4 bg-white dark:bg-[#11141B] border-b border-slate-150 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
                    <div className={`flex flex-1 flex-col sm:flex-row sm:items-center justify-between gap-3 ${isCoachFullScreen ? "max-w-4xl mx-auto w-full" : ""}`}>
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/15 border border-emerald-505/20 dark:border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                          <Cpu className="w-5 h-5 animate-pulse" />
                        </div>
                        <div>
                          <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider block">Jordan (Finance AI Coach)</h3>
                          <div className="flex items-center gap-1.5 text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 block animate-ping"></span>
                            <span>Ready to assist on {currencySymbol}{(incomeSetup.totalMonthlyIncome - commitments.reduce((sum, c) => sum + (c.isEnabled ? c.amount : 0), 0)).toFixed(0)} disposable income limit</span>
                          </div>
                        </div>
                      </div>

                      {/* Chat Head Controls Row - Shown on desktop/tablet, hidden on mobile */}
                      <div className="flex items-center gap-2 self-end sm:self-auto flex-wrap">
                        <button
                          type="button"
                          onClick={() => setIsCoachFullScreen(!isCoachFullScreen)}
                          className="hidden sm:flex py-1.5 px-2.5 bg-emerald-500/15 hover:bg-emerald-500 dark:bg-emerald-500/10 dark:hover:bg-emerald-500 hover:text-black hover:dark:text-black text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-[10px] font-bold rounded-lg transition flex items-center gap-1.5 cursor-pointer shadow-sm"
                          title={isCoachFullScreen ? "Minimize View (Escape Full Screen)" : "Expand Full Screen"}
                        >
                          {isCoachFullScreen ? (
                            <>
                              <Minimize2 className="w-3.5 h-3.5" />
                              <span>Minimize</span>
                            </>
                          ) : (
                            <>
                              <Maximize2 className="w-3.5 h-3.5 animate-pulse" />
                              <span>Full Screen</span>
                            </>
                          )}
                        </button>
                        <button
                          onClick={handleCopyFullChatTranscript}
                          className="hidden sm:flex py-1.5 px-2.5 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-705 lg:dark:text-slate-400 hover:text-emerald-650 dark:hover:text-emerald-400 border border-slate-200 dark:border-slate-800 text-[10px] font-bold rounded-lg transition flex items-center gap-1 cursor-pointer"
                          title="Copy conversation transcript to clipboard"
                        >
                          <Download className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                          <span>Copy Transcript</span>
                        </button>
                        <button
                          onClick={handleResetChatHistory}
                          className="hidden sm:flex py-1.5 px-2.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/20 text-[10px] font-bold rounded-lg transition flex items-center gap-1 cursor-pointer"
                          title="Wipe conversation logs"
                        >
                          <Trash2 className="w-3 h-3 flex-shrink-0 text-rose-600 dark:text-rose-400" />
                          <span>Clear History</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Privacy Alert Bar - Goal 5 Requirement (Dismissible) */}
                  {showCoachPrivacyAlert && (
                    <div className="bg-amber-500/5 border-b border-amber-500/20 px-4 py-2 flex items-center justify-between gap-2 text-[9px] sm:text-[10px] text-amber-500 shrink-0">
                      <div className={`flex flex-1 items-center justify-between gap-2 ${isCoachFullScreen ? "max-w-4xl mx-auto w-full" : ""}`}>
                        <div className="flex items-center gap-2">
                          <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                          <span><strong>Privacy Alert:</strong> Conversation details are securely updated via Cloud Gemini endpoints. Avoid inputting live credit cards, PIN codes, or passwords.</span>
                        </div>
                        <button
                          onClick={() => setShowCoachPrivacyAlert(false)}
                          className="text-amber-550 hover:text-amber-400 font-bold text-xs shrink-0 cursor-pointer p-0.5"
                          title="Dismiss alert"
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Live Message Stream */}
                  <div className="flex-1 p-6 overflow-y-auto space-y-4 font-normal text-xs leading-relaxed">
                    <div className={isCoachFullScreen ? "max-w-4xl mx-auto w-full space-y-4" : "space-y-4"}>
                      {chatHistory.map((msg) => (
                        <div 
                          key={msg.id}
                          className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                        >
                          <div className={`max-w-[80%] rounded-2xl p-4 shadow-md ${
                            msg.sender === 'user' 
                              ? 'bg-emerald-500/10 dark:bg-[#11141B] border border-emerald-500/20 dark:border-emerald-500/30 text-emerald-950 dark:text-emerald-100 rounded-tr-none' 
                              : 'bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 text-slate-850 dark:text-slate-200 rounded-tl-none'
                          }`}>
                            <p className="whitespace-pre-line leading-relaxed">{msg.text}</p>
                            
                            {/* Grounding Citations rendering */}
                            {msg.citations && msg.citations.length > 0 && (
                              <div className="mt-3 pt-2 text-[10px] text-emerald-600 dark:text-emerald-400 border-t border-slate-200 dark:border-slate-700/40 space-y-1.5 leading-tight">
                                <p className="font-bold flex items-center gap-1 text-slate-500 dark:text-slate-404">
                                  <Sparkles className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> Real-Time Search Grounded References:
                                </p>
                                <div className="grid grid-cols-1 gap-1">
                                  {msg.citations.map((cit, cIdx) => (
                                    <a 
                                      key={cIdx} 
                                      href={cit.uri} 
                                      target="_blank" 
                                      rel="noopener noreferrer"
                                      className="hover:text-emerald-500 dark:hover:text-emerald-300 underline flex items-center gap-1 text-emerald-600 dark:text-emerald-500/90 leading-tight"
                                      referrerPolicy="no-referrer"
                                    >
                                      [{cIdx + 1}] {cit.title}
                                    </a>
                                  ))}
                                </div>
                              </div>
                            )}

                            <span className="text-[9px] text-slate-400 dark:text-slate-500 block mt-2 text-right font-mono">{msg.timestamp}</span>
                          </div>
                        </div>
                      ))}

                      {isCoachLoading && (
                        <div className="flex justify-start">
                          <div className="bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 rounded-2xl p-4 text-slate-600 dark:text-slate-404 flex items-center gap-2">
                            <div className="flex gap-1">
                              <span className="w-2 h-2 bg-emerald-500 dark:bg-emerald-400 rounded-full animate-bounce"></span>
                              <span className="w-2 h-2 bg-emerald-500 dark:bg-emerald-400 rounded-full animate-bounce [animation-delay:0.2s]"></span>
                              <span className="w-2 h-2 bg-emerald-500 dark:bg-emerald-400 rounded-full animate-bounce [animation-delay:0.4s]"></span>
                            </div>
                            <span className="font-medium">Jordan is querying web modules & weights...</span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Search Grounding status row & Uploaded preview list */}
                  {showSearchGroundBar && (
                    <div className="px-4 py-2 bg-white dark:bg-[#0E1117] border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 text-[11px] text-slate-600 dark:text-slate-404 shrink-0">
                      <div className={`flex flex-1 items-center justify-between gap-4 ${isCoachFullScreen ? "max-w-4xl mx-auto w-full" : ""}`}>
                        <div className="flex flex-wrap gap-4 items-center">
                          <label className="flex items-center gap-2 cursor-pointer select-none">
                            <input 
                              type="checkbox" 
                              checked={searchEnabled} 
                              onChange={e => setSearchEnabled(e.target.checked)} 
                              className="accent-emerald-500 rounded h-3.5 w-3.5"
                            />
                            <span className="flex items-center gap-1 font-bold text-emerald-600 dark:text-emerald-400 text-[10px] sm:text-[11px]">
                              🔍 Ground Coach responses with Google Search browsing
                            </span>
                          </label>
                          
                          {attachments.length > 0 && (
                            <div className="flex gap-1.5 flex-wrap">
                              {attachments.map((file, fIdx) => (
                                <span key={fIdx} className="bg-slate-800 border border-slate-700/65 rounded px-2 py-0.5 text-[9px] text-slate-200 flex items-center gap-1">
                                  <span className="truncate max-w-[80px]">{file.name}</span>
                                  <button 
                                    onClick={() => setAttachments(prev => prev.filter((_, idx) => idx !== fIdx))} 
                                    className="text-rose-400 text-[11px] hover:text-rose-650 font-bold ml-0.5 cursor-pointer"
                                    title="Remove attachment"
                                  >
                                    ×
                                  </button>
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                        <button
                          onClick={() => setShowSearchGroundBar(false)}
                          className="text-slate-505 hover:text-slate-350 font-bold text-xs shrink-0 cursor-pointer p-0.5"
                          title="Dismiss notice"
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Input box toolbar panel */}
                  <div className="p-3 sm:p-4 bg-white dark:bg-[#11141B] border-t border-slate-150 dark:border-slate-800 shrink-0">
                    <div className={`flex flex-col sm:flex-row gap-2 sm:items-center ${isCoachFullScreen ? "max-w-4xl mx-auto w-full" : ""}`}>
                      <div className="flex-1 flex gap-2 items-center">
                        {/* Hidden input file carrier */}
                        <input 
                          type="file" 
                          id="chat-file-carrier" 
                          multiple 
                          onChange={handleAttachmentUpload} 
                          className="hidden" 
                        />

                        <button
                          onClick={() => document.getElementById("chat-file-carrier")?.click()}
                          className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-755 text-slate-500 dark:text-slate-404 hover:text-emerald-605 dark:hover:text-emerald-400 transition rounded-xl cursor-pointer flex-shrink-0"
                          title="Upload receipts, pdf, or pictures context"
                        >
                          <Plus className="w-4 h-4" />
                        </button>

                        <input 
                          type="text" 
                          value={chatInput}
                          onChange={e => setChatInput(e.target.value)}
                          onKeyDown={e => e.key === 'Enter' && handleSendChatMessage(chatInput)}
                          placeholder="Ask Jordan: Analyze my commitments..."
                          className="flex-1 min-w-0 px-3.5 py-3 bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 text-slate-850 dark:text-white text-xs rounded-xl outline-none focus:ring-1 focus:ring-emerald-500 placeholder-slate-400 dark:placeholder-slate-600"
                          disabled={isCoachLoading}
                        />
                      </div>

                      <div className="flex gap-2 items-center justify-end sm:justify-start">
                        {/* Mobile-only Full Screen toggle button on the left of the Speak button */}
                        <button
                          type="button"
                          onClick={() => setIsCoachFullScreen(!isCoachFullScreen)}
                          className="flex sm:hidden p-3 border rounded-xl transition cursor-pointer bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-755 text-emerald-600 dark:text-emerald-400 items-center justify-center gap-1.5 font-bold"
                          title={isCoachFullScreen ? "Minimize View (Escape)" : "Full Screen View"}
                        >
                          {isCoachFullScreen ? <Minimize2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> : <Maximize2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />}
                          <span className="text-[10px] font-bold">{isCoachFullScreen ? "Minimize" : "Full Screen"}</span>
                        </button>

                        {/* Microphone voice-to-text recording indicator */}
                        <button
                          onClick={toggleVoiceRecording}
                          className={`p-3 border rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5 ${
                            isRecordingVoice 
                              ? 'bg-rose-500/10 border-rose-500 text-rose-500 animate-pulse' 
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-755 text-slate-500 dark:text-slate-405 hover:text-emerald-600 dark:hover:text-emerald-400'
                          }`}
                          title="Speak query (Voice-to-text STT)"
                        >
                          {isRecordingVoice ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4 text-slate-500 hover:text-emerald-500" />}
                          <span className="sm:hidden text-[10px] font-bold">{isRecordingVoice ? "Recording" : "Speak"}</span>
                        </button>

                        <button 
                          onClick={() => handleSendChatMessage(chatInput)}
                          disabled={isCoachLoading}
                          className="px-4.5 py-3 bg-emerald-500 hover:bg-emerald-600 text-black font-extrabold text-xs rounded-xl transition shadow-lg shrink-0 disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1.5"
                        >
                          <Send className="w-3.5 h-3.5 text-black" />
                          <span>Send</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Mobile-only controls below input area */}
                  <div className="flex md:hidden items-center justify-between gap-2 p-3 bg-white dark:bg-[#0E1117] border-t border-slate-150 dark:border-slate-800 shrink-0">
                    <button
                      onClick={handleCopyFullChatTranscript}
                      className="flex-1 py-2 px-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-605 dark:text-slate-404 text-[10px] font-bold rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
                      title="Copy conversation transcript"
                    >
                      <Download className="w-3.5 h-3.5 text-emerald-650 dark:text-emerald-400" />
                      <span>Copy Transcript</span>
                    </button>
                    <button
                      onClick={handleResetChatHistory}
                      className="flex-1 py-2 px-3 bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-450 border border-rose-500/20 dark:border-rose-500/25 text-[10px] font-bold rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
                      title="Clear History"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-rose-500 dark:text-rose-400 flex-shrink-0" />
                      <span>Clear History</span>
                    </button>
                  </div>
                </div>

                {/* Right Sidebar Hints & Tips */}
                {!isCoachFullScreen && (
                  <div className="lg:col-span-4 space-y-6 animate-none">
                    {/* Prompt templates builder */}
                    <div className="bg-white dark:bg-[#161B22] p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
                      <h4 className="text-xs font-bold text-slate-500 dark:text-slate-300 uppercase tracking-widest border-b border-slate-100 dark:border-slate-800 pb-2">Coach Topics Shortcut</h4>
                      <div className="space-y-2">
                        <button 
                          onClick={() => handleSendChatMessage("How can I save more money this month with RM4500 income?")}
                          className="w-full text-left p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-650 dark:text-slate-400 hover:text-emerald-605 dark:hover:text-emerald-300 hover:border-emerald-500/20 hover:bg-slate-50 dark:hover:bg-slate-850/60 transition cursor-pointer"
                        >
                          "How can I save more money?"
                        </button>
                        <button 
                          onClick={() => handleSendChatMessage("Do I overspend on food based on my logged expenses?")}
                          className="w-full text-left p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-650 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-300 hover:border-emerald-500/20 hover:bg-slate-50 dark:hover:bg-slate-850/60 transition cursor-pointer"
                        >
                          "Am I overspending on food?"
                        </button>
                        <button 
                          onClick={() => handleSendChatMessage("What is my safe emergency fund amount based on commitments?")}
                          className="w-full text-left p-3 bg-white dark:bg-slate-900 border border-[#e2e8f0] dark:border-slate-800 rounded-xl text-xs text-slate-650 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-300 hover:border-emerald-500/20 hover:bg-slate-50 dark:hover:bg-slate-850/60 transition cursor-pointer"
                        >
                          "What emergency fund amount should I have?"
                        </button>
                        <button 
                          onClick={() => handleSendChatMessage("How do I reduce premium subscriptions expenses?")}
                          className="w-full text-left p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-650 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-300 hover:border-emerald-500/20 hover:bg-slate-50 dark:hover:bg-slate-850/60 transition cursor-pointer"
                        >
                          "How do I reduce subscription costs?"
                        </button>
                      </div>
                    </div>

                    {/* Productivity tip list */}
                    <div className="bg-white dark:bg-[#161B22] p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
                      <h4 className="text-xs font-bold text-slate-500 dark:text-slate-300 uppercase tracking-widest border-b border-slate-105 dark:border-slate-800 pb-2">Financial Productivity Tips</h4>
                      <div className="space-y-3.5 text-xs text-slate-600 dark:text-slate-400">
                        <div className="flex gap-2.5 items-start">
                          <div className="h-5 w-5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-mono font-bold shrink-0">1</div>
                          <p className="leading-relaxed"><strong className="text-slate-800 dark:text-slate-200">The 50/30/20 Rule:</strong> 50% for Needs (or Commitments), 30% for Wants, and 20% directly channeled into Savings and Emergency funds immediately.</p>
                        </div>
                        <div className="flex gap-2.5 items-start">
                          <div className="h-5 w-5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-mono font-bold shrink-0">2</div>
                          <p className="leading-relaxed"><strong className="text-slate-800 dark:text-slate-200">Audit your subscriptions:</strong> Double-check disabled commitments panel toggles. Do not pay for fitness star gym if you jog outdoors.</p>
                        </div>
                        <div className="flex gap-2.5 items-start">
                          <div className="h-5 w-5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-mono font-bold shrink-0">3</div>
                          <p className="leading-relaxed"><strong className="text-slate-800 dark:text-slate-200">Track real cash:</strong> Use the AI text box scanner to prompt and parse minor cash spends frequently. Keep logs accurate.</p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* SMART UTILITIES & SPLIT BILLS SECTION BELOW COACH CARD */}
              <div className="mt-8">
                <SmartTools customCategories={customCategories} onAddLogs={(newLogs) => setLogs([...logs, ...newLogs])} currencySymbol={currencySymbol} />
              </div>

            </motion.div>
          )}

          {/* Tab: AI Smart Parser View */}
          {currentTab === 'quick-log' && (
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }}
              className="space-y-6"
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                
                {/* Inputs: Scan text description, mic button, and file upload */}
                <div className="lg:col-span-7 bg-[#161B22] p-6 rounded-2xl border border-slate-800 shadow-xl space-y-6">
                  <div>
                    <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-emerald-400" /> AI Auto-Extraction Core
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">Use the active camera directly, dictate via microphone, upload files, or type statements. Logs are parsed instantly with Gemini.</p>
                  </div>

                  {/* DIRECT SCANNER UTILITIES (Camera, Mic, File upload) */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {/* Direct Camera Button */}
                    <button
                      onClick={() => {
                        if (scannerCameraActive) {
                          stopScannerCamera();
                        } else {
                          startScannerCamera();
                        }
                      }}
                      className={`p-4 text-center rounded-xl border transition flex flex-col items-center justify-center gap-2 cursor-pointer ${
                        scannerCameraActive 
                          ? "bg-rose-500/10 border-rose-500 text-rose-400 font-bold" 
                          : "bg-emerald-500/5 hover:bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
                      }`}
                    >
                      <Camera className={`w-6 h-6 ${scannerCameraActive ? "animate-bounce" : ""}`} />
                      <div className="text-xs font-bold uppercase tracking-wider">Device Camera</div>
                      <div className="text-[10px] text-slate-500">Live snap receipts</div>
                    </button>

                    {/* Speech Microphone Button */}
                    <button
                      onClick={toggleScannerVoiceRecording}
                      className={`p-4 text-center rounded-xl border transition flex flex-col items-center justify-center gap-2 cursor-pointer ${
                        isRecording 
                          ? "bg-rose-500/10 border-rose-500 text-rose-400 animate-pulse" 
                          : "bg-indigo-500/5 hover:bg-indigo-500/10 border-indigo-500/20 text-indigo-400"
                      }`}
                    >
                      <Mic className="w-6 h-6" />
                      <div className="text-xs font-bold uppercase tracking-wider">Dictate Speech</div>
                      <div className="text-[10px] text-slate-500">{isRecording ? "Listening (Tap to Stop)..." : "Use Microphone Voice"}</div>
                    </button>

                    {/* File Upload Selector */}
                    <label className="p-4 text-center rounded-xl border bg-slate-900 border-slate-800 hover:bg-slate-850 hover:border-slate-700 transition flex flex-col items-center justify-center gap-2 cursor-pointer">
                      <ImageIcon className="w-6 h-6 text-slate-400" />
                      <div className="text-xs font-bold text-slate-300 uppercase tracking-wider">Upload Option</div>
                      <div className="text-[10px] text-slate-500">Select png/jpg form</div>
                      <input 
                        type="file" 
                        accept="image/*" 
                        onChange={handleReceiptPhotoUpload} 
                        className="hidden" 
                      />
                    </label>
                  </div>

                  {/* Active Browser Camera Lens Viewfinder */}
                  {scannerCameraActive && (
                    <div className="p-4 bg-slate-900/80 border border-emerald-500/40 rounded-xl space-y-3 shadow-inner relative overflow-hidden">
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-bold text-emerald-400 font-mono tracking-widest uppercase flex items-center gap-1.5 animate-pulse">
                          <span className="w-2 h-2 rounded-full bg-emerald-500"></span> Live Camera Active
                        </span>
                        <button 
                          onClick={stopScannerCamera}
                          className="text-[10px] bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white px-2 py-0.5 rounded transition font-bold"
                        >
                          Cancel Camera (×)
                        </button>
                      </div>

                      {scannerScanStatus && (
                        <p className="text-[10px] text-slate-405 italic underline font-mono">{scannerScanStatus}</p>
                      )}

                      <div className="relative border border-slate-800 bg-black aspect-video rounded-lg overflow-hidden flex items-center justify-center">
                        <video 
                          ref={scannerVideoRef} 
                          playsInline 
                          muted 
                          className="w-full h-full object-cover"
                        />
                        <canvas ref={scannerCanvasRef} className="hidden" />
                      </div>

                      <button
                        onClick={captureScannerPhoto}
                        className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-600 text-black font-extrabold text-xs rounded-xl flex items-center justify-center gap-1.5 transition shadow"
                      >
                        <Camera className="w-4 h-4 text-black" />
                        Capture & Extract Receipt via AI
                      </button>
                    </div>
                  )}

                  {/* Manual Typing Log Field */}
                  <div className="space-y-2 pt-2">
                    <label className="text-xs font-bold text-slate-300 block">Or Write Text Log Statement manually</label>
                    <textarea 
                      value={quickLogText}
                      onChange={e => setQuickLogText(e.target.value)}
                      rows={3}
                      placeholder="e.g. 'Spent RM25.00 on ramen for lunch and RM45.00 on fuel. Also got RM1200 salary pay from Freelance work yesterday'"
                      className="w-full bg-[#0A0B0E] text-slate-200 border border-slate-700 rounded-xl p-3 text-xs font-medium focus:ring-1 focus:ring-emerald-500 placeholder-slate-600 outline-none resize-none"
                    />
                    <div className="flex justify-end">
                      <button
                        onClick={() => handleQuickLogAIParse({ text: quickLogText })}
                        disabled={isScanning || !quickLogText.trim()}
                        className="bg-emerald-500 hover:bg-emerald-600 text-black font-bold text-xs px-4 py-2 rounded-xl transition disabled:opacity-50 shadow"
                      >
                        {isScanning ? "AI Executing..." : "Parse Text Log with AI"}
                      </button>
                    </div>
                  </div>

                  {/* Compact Simulation Presets Section */}
                  <div className="pt-4 border-t border-slate-850 space-y-2">
                    <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                      <Info className="w-3.5 h-3.5 text-indigo-400" /> Instant Simulation Badges (No files required)
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {MOCK_RECEIPT_SAMPLES.map(sample => (
                        <button
                          key={sample.name}
                          onClick={() => handleQuickLogAIParse({ text: sample.text, image: { base64: sample.base64, mimeType: sample.mimeType } })}
                          disabled={isScanning}
                          className="py-1 px-2.5 bg-slate-900 border border-slate-805 hover:border-emerald-500/30 text-left rounded-lg transition cursor-pointer flex items-center gap-1.5 text-[10px] text-slate-300"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                          <span className="font-semibold">{sample.name}</span>
                        </button>
                      ))}

                      {MOCK_VOICE_SAMPLES.map((voice, idx) => (
                        <button
                          key={idx}
                          onClick={() => handleQuickLogAIParse({ text: voice.transcript })}
                          disabled={isScanning}
                          className="py-1 px-2.5 bg-slate-900 border border-slate-805 hover:border-indigo-500/30 text-left rounded-lg transition cursor-pointer flex items-center gap-1.5 text-[10px] text-slate-350 italic"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span>
                          <span>{voice.phrase}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {parseError && (
                    <div className="p-3 bg-rose-950/30 border border-rose-800 text-rose-300 rounded-xl text-xs flex gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
                      <div>
                        <span className="font-bold">Scan Error Details:</span>
                        <p className="text-[11px] leading-tight text-rose-350">{parseError}</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Right Panel: Sandbox preview cards */}
                <div className="lg:col-span-5 bg-[#161B22] p-6 rounded-2xl border border-slate-800 shadow-xl flex flex-col h-[580px]">
                  <div className="border-b border-slate-800 pb-3 mb-4 flex justify-between items-center">
                    <div>
                      <h3 className="text-xs font-bold text-white uppercase tracking-wider">Scanned Sandbox Preview</h3>
                      <p className="text-[10px] text-slate-500">Edit or check items prior to committing them to history.</p>
                    </div>
                    {sandboxLogs.length > 0 && (
                      <button
                        onClick={() => setSandboxLogs([])}
                        className="text-[10px] text-slate-500 hover:text-rose-400"
                      >
                        Clear All
                      </button>
                    )}
                  </div>

                  <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                    {sandboxLogs.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center text-slate-600 space-y-2 py-20">
                        <Sparkles className="h-10 w-10 text-slate-800 animate-pulse" />
                        <p className="text-xs text-center font-medium max-w-xs">No sandbox preview items extracted yet. Run text parsing or tap simulated presets on the left panel.</p>
                      </div>
                    ) : (
                      sandboxLogs.map((item) => (
                        <div 
                          key={item.id}
                          className={`p-3.5 border rounded-xl bg-slate-900/60 shadow transition ${item.isSelected ? "border-emerald-500/30" : "border-slate-800 opacity-60"}`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <input 
                              type="checkbox" 
                              checked={item.isSelected}
                              onChange={() => setSandboxLogs(sandboxLogs.map(t => t.id === item.id ? { ...t, isSelected: !t.isSelected } : t))}
                              className="mt-1 h-3.5 w-3.5 rounded bg-slate-950 border-slate-700 text-emerald-500 focus:ring-emerald-500 scale-105"
                            />
                            
                            <div className="flex-1 space-y-2 px-1 text-xs">
                              {/* Editable merchant text */}
                              <input 
                                type="text"
                                value={item.description}
                                onChange={e => setSandboxLogs(sandboxLogs.map(t => t.id === item.id ? { ...t, description: e.target.value } : t))}
                                className="w-full bg-slate-950/80 border border-slate-800 px-2 py-1 rounded text-xs text-white"
                              />

                              <div className="grid grid-cols-2 gap-2">
                                {/* Editable Amount value */}
                                <div>
                                  <label className="text-[9px] uppercase text-slate-500 block">Amount ({currencySymbol})</label>
                                  <input 
                                    type="number"
                                    step="any"
                                    value={item.amount}
                                    onChange={e => setSandboxLogs(sandboxLogs.map(t => t.id === item.id ? { ...t, amount: parseFloat(e.target.value) || 0 } : t))}
                                    className="w-full bg-slate-950/80 border border-slate-800 px-2 py-1 rounded text-xs text-emerald-450 font-bold"
                                  />
                                </div>

                                {/* Category selector */}
                                <div>
                                  <label className="text-[9px] uppercase text-slate-500 block">Spherical Sphere</label>
                                  <select
                                    value={item.category}
                                    onChange={e => setSandboxLogs(sandboxLogs.map(t => t.id === item.id ? { ...t, category: e.target.value } : t))}
                                    className="w-full bg-slate-950/80 border border-slate-800 px-2 py-1 rounded text-[10px] text-slate-300"
                                  >
                                    {customCategories.map(cat => (
                                      <option key={cat} value={cat}>{cat}</option>
                                    ))}
                                    <option value="Salaries">Salaries</option>
                                    <option value="Freelance">Freelance</option>
                                    <option value="Bills">Bills</option>
                                  </select>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {sandboxLogs.length > 0 && (
                    <div className="pt-3 border-t border-slate-800 mt-3 space-y-2">
                      <button
                        onClick={handleConfirmAndSaveSandbox}
                        className="w-full bg-emerald-500 hover:bg-emerald-600 text-black font-bold text-xs py-3 rounded-xl transition shadow-lg flex items-center justify-center gap-1.5"
                      >
                        <Check className="w-4 h-4" /> Save Approved item logs ({sandboxLogs.filter(s => s.isSelected).length})
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {/* Tab: Account Isolation */}
          {currentTab === 'account' && (
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }}
              className="max-w-xl mx-auto space-y-6"
            >
              <div className="bg-[#161B22] border border-slate-800 rounded-2xl p-6 md:p-8 text-center space-y-5 shadow-xl">
                <div className="flex justify-center select-none">
                  {user.picture ? (
                    <img 
                      src={user.picture} 
                      alt="Verified User Avatar" 
                      className="w-20 h-20 rounded-full border-2 border-emerald-500 shadow-md"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-20 h-20 bg-emerald-500/10 border border-emerald-500/40 text-emerald-400 font-black text-xl flex items-center justify-center rounded-3xl shrink-0 uppercase">
                      {user.name ? user.name.slice(0, 2) : "EB"}
                    </div>
                  )}
                </div>

                <div className="space-y-1">
                  <h3 className="text-lg font-bold text-white">{user.name}</h3>
                  <p className="text-xs text-slate-500 font-mono">{user.email}</p>
                  {isSandboxMode ? (
                    <span className="inline-block mt-2 bg-amber-500/15 text-amber-500 border border-amber-500/30 rounded-full text-[9px] font-mono px-3 py-0.5 font-semibold">
                      Offline Local Sandbox Mode
                    </span>
                  ) : (
                    <span className="inline-block mt-2 bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 rounded-full text-[9px] font-mono px-3 py-0.5 font-semibold">
                      Google Identity Verified Auth
                    </span>
                  )}
                </div>

                <div className="pt-4 border-t border-slate-800 text-left text-xs text-slate-450 space-y-2">
                  <div className="flex justify-between font-mono text-[11px]">
                    <span>Google ID:</span>
                    <span className="text-slate-300">{user.id}</span>
                  </div>
                  <div className="flex justify-between font-mono text-[11px]">
                    <span>Data Partition Key:</span>
                    <span className="text-emerald-400">aura_user_{user.id}_*</span>
                  </div>
                  <div className="flex justify-between font-mono text-[11px]">
                    <span>Isolation State:</span>
                    <span className="text-emerald-400 font-bold">Locked & Enforced</span>
                  </div>
                </div>

                <div className="pt-4">
                  <button
                    onClick={async () => {
                      try {
                        setIsFirebaseLoaded(false);
                        setIsSandboxMode(false);
                        localStorage.setItem("aura_is_sandbox_mode", "false");
                        localStorage.removeItem("aura_authenticated_user");
                        
                        if (auth.currentUser) {
                          await signOut(auth);
                        } else {
                          // Local logout cleanup since there is no firebase user
                          loadLocalGuestData("guest");
                          setUser(null);
                          setIsFirebaseLoaded(true);
                        }
                        setCurrentTab("dashboard");
                      } catch (err) {
                        console.error("Firebase Sign-out failed: ", err);
                        setUser(null);
                        setCurrentTab("dashboard");
                        setIsFirebaseLoaded(true);
                      }
                    }}
                    className="w-full bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 font-bold text-xs py-3 rounded-xl border border-rose-500/20 transition cursor-pointer"
                  >
                    Disengage & Log Out Securely
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {/* Tab: Configurations API (Settings) */}
          {currentTab === 'settings' && (
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }}
              className="space-y-6"
            >
              {/* Settings Sub-navigation Bar */}
              <div className="flex border-b border-slate-205 dark:border-slate-800/80 pb-1.5 gap-4">
                <button
                  type="button"
                  onClick={() => setSettingsSubTab('config')}
                  className={`px-4 py-2 text-xs font-bold uppercase tracking-wider transition-all border-b-2 cursor-pointer ${
                    settingsSubTab === 'config'
                      ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400 font-extrabold'
                      : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
                  }`}
                >
                  General configurations
                </button>
                <button
                  type="button"
                  onClick={() => setSettingsSubTab('trash')}
                  className={`px-4 py-2 text-xs font-bold uppercase tracking-wider transition-all border-b-2 cursor-pointer flex items-center gap-1.5 relative ${
                    settingsSubTab === 'trash'
                      ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400 font-extrabold'
                      : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
                  }`}
                >
                  <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                  <span>Aura Recycling Bin</span>
                  {(trashLogs.length > 0 || trashCommitments.length > 0) && (
                    <span className="bg-rose-500 text-white font-mono text-[9px] px-1.5 py-0.5 rounded-full font-bold animate-pulse leading-none shrink-0">
                      {trashLogs.length + trashCommitments.length}
                    </span>
                  )}
                </button>
              </div>

              {settingsSubTab === 'config' ? (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                
                {/* General App Configurations */}
                <div className="bg-white dark:bg-[#161B22] p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
                  <h4 className="text-xs font-bold text-slate-650 dark:text-slate-300 uppercase tracking-widest border-b border-slate-100 dark:border-slate-800 pb-2 flex items-center gap-1.5">
                    <SlidersHorizontal className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> App Configurations & Preferences
                  </h4>
                  
                  <div className="space-y-4 text-xs text-slate-600 dark:text-slate-400">
                      <div className="space-y-3">
                        <div className="space-y-1">
                          <label className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-widest">Baseline Currency Symbol</label>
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
                            className="w-full bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-300 px-3 py-2.5 rounded-xl focus:outline-none focus:border-emerald-500/50 cursor-pointer"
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
                          <div className="space-y-1.5 p-3.5 bg-white dark:bg-slate-900/40 rounded-xl border border-slate-205 dark:border-slate-800/80">
                            <label className="text-[9px] text-emerald-600 dark:text-emerald-400 font-bold uppercase tracking-widest block font-mono">Type Custom Currency Symbol</label>
                            <input 
                              type="text"
                              value={currencySymbol === "¤" ? "" : currencySymbol}
                              onChange={(e) => setCurrencySymbol(e.target.value)}
                              placeholder="e.g. IDR, 元, PHP, kr"
                              className="w-full bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 text-slate-855 dark:text-slate-300 px-3 py-2 rounded-xl focus:outline-none focus:border-emerald-500/50 text-xs font-mono"
                            />
                            <p className="text-[9px] text-slate-500 mt-1">This custom symbol will replace RM on your primary dashboards, widgets, table cells, and calculators.</p>
                          </div>
                        )}
                      </div>

                      <div className="space-y-1 pb-2">
                        <label className="text-[10px] text-slate-550 dark:text-slate-400 font-bold uppercase tracking-widest font-mono">Application Visual Theme</label>
                        <div className="flex flex-col md:flex-row md:items-center justify-between p-4 bg-white dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800/80 gap-3.5 shadow-sm">
                          <div className="min-w-0">
                            <p className="font-bold text-slate-805 dark:text-slate-200">Interface Display Mode</p>
                            <p className="text-[10px] text-slate-550 dark:text-slate-400 dynamic-lead">Choose between obsidian dark, frosted glassmorphism, or system preferences.</p>
                          </div>
                          <div className="grid grid-cols-3 sm:flex bg-slate-100 dark:bg-[#0A0B0E] p-1 rounded-xl border border-slate-200/80 dark:border-slate-800 gap-1 shrink-0 w-full sm:w-auto">
                            <button
                              type="button"
                              onClick={() => handleThemePreferenceChange("dark")}
                              className={`py-2 sm:px-3 text-center rounded-lg text-[10px] sm:text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer ${themePreference === "dark" ? "bg-emerald-500 text-black shadow-[0_2px_8px_rgba(16,185,129,0.3)]" : "text-slate-550 dark:text-slate-400 hover:text-slate-805 dark:hover:text-slate-200"}`}
                            >
                              Dark Mode
                            </button>
                            <button
                              type="button"
                              onClick={() => handleThemePreferenceChange("light")}
                              className={`py-2 sm:px-3 text-center rounded-lg text-[10px] sm:text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer ${themePreference === "light" ? "bg-emerald-500 text-black shadow-[0_2px_8px_rgba(16,185,129,0.3)]" : "text-slate-550 dark:text-slate-400 hover:text-slate-805 dark:hover:text-slate-200"}`}
                            >
                              Frosted Glass
                            </button>
                            <button
                              type="button"
                              onClick={() => handleThemePreferenceChange("system")}
                              className={`py-2 sm:px-3 text-center rounded-lg text-[10px] sm:text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer ${themePreference === "system" ? "bg-emerald-500 text-black shadow-[0_2px_8px_rgba(16,185,129,0.3)]" : "text-slate-550 dark:text-slate-400 hover:text-slate-805 dark:hover:text-slate-200"}`}
                            >
                              System Mode
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-1 pb-2">
                      <label className="text-[10px] text-slate-555 dark:text-slate-400 font-bold uppercase tracking-widest font-mono">Ambient Background & UX Tools</label>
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

                    <div className="space-y-1">
                      <label className="text-[10px] text-slate-550 dark:text-slate-400 font-bold uppercase tracking-widest font-mono">Auto Log Sandbox Sync</label>
                      <div className="flex items-center justify-between p-3 bg-white dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800/80">
                        <div>
                          <p className="font-bold text-slate-805 dark:text-slate-200">Automatic Weekly Analysis</p>
                          <p className="text-[10px] text-slate-500">Intelligently trigger advisor checks every Monday morning.</p>
                        </div>
                        <input type="checkbox" defaultChecked className="h-4 w-4 accent-emerald-500 rounded cursor-pointer" />
                      </div>
                    </div>

                    {/* Bring Your Own Key (BYOK) Logic */}
                    <div className="space-y-2 pt-4 border-t border-slate-200 dark:border-slate-800">
                      <label className="text-[10px] text-slate-650 dark:text-slate-300 font-bold uppercase tracking-widest flex items-center gap-1.5">
                        <Key className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> Bring Your Own Key (BYOK)
                      </label>
                      <div className="p-3 bg-white dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800/80 space-y-2.5">
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-relaxed">
                          Paste your personal Gemini API Key below to bypass standard server-wide quota rate ceilings. Your key is stored securely inside your local browser storage.
                        </p>
                        <div className="flex gap-2 text-xs">
                          <input 
                            type="password"
                            placeholder="AIzaSy..."
                            value={customGeminiApiKey}
                            onChange={(e) => {
                              const val = e.target.value;
                              setCustomGeminiApiKey(val);
                              if (val.trim()) {
                                localStorage.setItem("aura_custom_gemini_api_key", val.trim());
                              } else {
                                localStorage.removeItem("aura_custom_gemini_api_key");
                              }
                            }}
                            className="flex-1 bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 text-slate-850 dark:text-slate-250 px-3 py-2 rounded-xl focus:outline-none focus:border-emerald-500/50 text-xs font-mono"
                          />
                          {customGeminiApiKey && (
                            <button
                              onClick={() => {
                                setCustomGeminiApiKey("");
                                localStorage.removeItem("aura_custom_gemini_api_key");
                              }}
                              className="text-[10px] text-rose-500 hover:text-rose-600 dark:text-rose-450 dark:hover:text-rose-300 px-2 font-semibold cursor-pointer"
                            >
                              Clear
                            </button>
                          )}
                        </div>
                        {customGeminiApiKey ? (
                          <p className="text-[9px] text-emerald-600 dark:text-emerald-400 font-medium">
                            ✔ Active: Custom key detected. Running calls directly on your personal rate quotas.
                          </p>
                        ) : (
                          <p className="text-[9px] text-slate-500">
                            ⓘ Inactive: Falling back to server master API keys.
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row gap-3">
                      <button
                        onClick={handleResetStoragePartitions}
                        className="py-2.5 px-4 bg-rose-500/10 text-rose-600 dark:text-rose-400 text-[11px] font-bold border border-rose-500/20 dark:border-rose-500/30 rounded-xl hover:bg-rose-500/20 transition shrink-0 cursor-pointer"
                      >
                        Reset Storage Partitions
                      </button>

                      <button
                        onClick={handleExportLedgerCSV}
                        className="w-full py-2.5 px-4 bg-emerald-500 hover:bg-emerald-600 text-[#0A0B0E] font-bold text-[11px] rounded-xl flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-500/10 transition cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5 text-[#0A0B0E]" />
                        <span>Export CSV Log History ({logs.length} items)</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Dynamic Category Management */}
                <div className="bg-white dark:bg-[#161B22] p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
                  <h4 className="text-xs font-bold text-slate-650 dark:text-slate-300 uppercase tracking-widest border-b border-slate-100 dark:border-slate-800 pb-2 flex items-center gap-1.5">
                    <Plus className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> Dynamic Category Management
                  </h4>

                  <div className="space-y-3 font-medium">
                    <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-bold">Add New Spending Spheres</span>
                    <form 
                      onSubmit={(e) => {
                        e.preventDefault();
                        const val = (e.currentTarget.elements.namedItem("catName") as HTMLInputElement).value;
                        if(val.trim()) {
                          handleAddCustomCategory(val.trim());
                          e.currentTarget.reset();
                        }
                      }}
                      className="flex gap-2"
                    >
                      <input
                        type="text"
                        name="catName"
                        placeholder="e.g. Subscriptions / Investments"
                        className="flex-1 bg-white dark:bg-[#0A0B0E] border border-slate-205 dark:border-slate-700 text-xs text-slate-850 dark:text-white rounded-xl px-3 py-2.5 focus:outline-none"
                      />
                      <button type="submit" className="bg-emerald-500 hover:bg-emerald-600 text-[#0A0B0E] font-bold text-xs py-2 px-4 rounded-xl cursor-pointer">
                        Add Sphere
                      </button>
                    </form>

                    <span className="text-[10px] text-slate-500 uppercase tracking-wider block pt-2 font-bold">Active Categories Configuration list</span>
                    <div className="grid grid-cols-2 gap-2 max-h-[160px] overflow-y-auto pr-1">
                      {customCategories.map(cat => (
                        <div key={cat} className="flex justify-between items-center text-xs p-2 bg-white dark:bg-slate-900/65 rounded-xl border border-slate-200 dark:border-slate-800/80">
                          <span className="font-semibold text-slate-700 dark:text-slate-200 truncate">{cat}</span>
                          <button
                            onClick={() => {
                              handleRemoveCustomCategory(cat);
                            }}
                            className="text-rose-500 hover:text-rose-700 dark:text-rose-400 dark:hover:text-rose-600 text-[14px] font-bold px-1.5 cursor-pointer"
                            title="Delete this spending category"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Slider / Weights Selector - Manual Plan Distribution! */}
              <div className="bg-white dark:bg-[#161B22] p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-slate-200 uppercase tracking-widest flex items-center gap-1.5">
                      <SlidersHorizontal className="w-4 h-4 text-emerald-500 dark:text-emerald-400" /> Manual Plan Distribution Customizer
                    </h4>
                    <span className="text-[10px] text-slate-550 dark:text-slate-505 mt-0.5 block">Configure allocation shares of your {currencySymbol} {incomeSetup.totalMonthlyIncome.toLocaleString()} monthly income</span>
                  </div>
                  
                  {/* Global Auto-Balance Toggle */}
                  <div className="flex items-center gap-2 bg-white dark:bg-slate-900/60 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 self-start sm:self-center">
                    <span className="text-[10px] text-slate-600 dark:text-slate-400 font-bold uppercase tracking-wider">Instant Auto-Balance:</span>
                    <button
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

                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  Adjust allocation shares below. Turn on <strong className="text-emerald-600 dark:text-emerald-400">Instant Auto-Balance</strong> to let other categories adapt dynamically, or lock categories to keep them fixed.
                </p>

                {/* Categories Grid list */}
                {recommendations.length === 0 ? (
                  <div className="bg-slate-950/10 border border-dashed border-slate-200 dark:border-slate-800 p-8 rounded-2xl text-center space-y-4">
                    <div className="mx-auto w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800/40 flex items-center justify-center text-slate-400">
                      <SlidersHorizontal className="w-5 h-5 text-amber-500" />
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
                    {/* Monthly Fixed Obligations Entry Card (Read-only, calculated dynamically) */}
                    <div className="border rounded-xl p-4 bg-white dark:bg-slate-950/40 border-slate-200 dark:border-slate-900 transition-all space-y-3 relative group text-slate-500 font-medium">
                      <div className="flex justify-between items-center gap-2">
                        <div className="flex items-center gap-1.5 min-w-0 flex-1">
                          <span className="p-1.5 rounded-md bg-slate-400/20 text-slate-600 dark:bg-slate-500/25 dark:text-white shrink-0 border border-slate-250 dark:border-slate-500">
                            <Lock className="w-3.5 h-3.5" />
                          </span>
                          <div className="flex flex-col min-w-0">
                            <span className="text-xs font-bold text-slate-800 dark:text-slate-300 truncate leading-tight">
                              Monthly Fixed Obligations
                            </span>
                            <span className="text-[9px] text-slate-500 font-semibold tracking-wider uppercase leading-none mt-0.5">
                              From Commitments Manager
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <div className="w-14 text-center bg-white dark:bg-slate-950/90 border border-slate-200 dark:border-slate-900 font-mono text-xs rounded px-1.5 py-1 text-slate-800 dark:text-slate-400 cursor-not-allowed">
                            {fixedObligationsPct.toFixed(1)}
                          </div>
                          <span className="text-xs text-slate-500 font-mono">%</span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1.5">
                        <div className="text-[10px] text-slate-600 dark:text-slate-400 font-mono">
                          Fixed Amount: <strong className="text-amber-600 dark:text-amber-500/95">{currencySymbol} {totalFixedObligations.toLocaleString(undefined, { maximumFractionDigits: 0 })}</strong>
                        </div>
                        <button
                          onClick={() => setCurrentTab('commitments')}
                          className="bg-white hover:bg-slate-100 dark:bg-[#10141B] dark:hover:bg-[#1C212B] text-slate-850 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 border border-slate-200 dark:border-slate-800 text-[9px] font-bold px-2 py-1 rounded cursor-pointer transition flex items-center gap-1 shrink-0"
                        >
                          <CalendarDays className="w-2.5 h-2.5 text-amber-500" /> Edit on commitments page
                        </button>
                      </div>

                      {/* Passive visual progress bar */}
                      <div className="pt-2">
                        <div className="w-full h-1.5 rounded-full bg-[#0A0B0E] overflow-hidden relative border border-slate-900">
                          <motion.div 
                            className="h-full rounded-full bg-amber-500/90 shadow-[0_0_8px_rgba(245,158,11,0.25)]"
                            animate={{ width: `${Math.min(100, fixedObligationsPct)}%` }}
                            transition={{ type: "spring", stiffness: 300, damping: 30 }}
                          />
                        </div>
                      </div>
                    </div>

                    {recommendations.map((rec, idx) => {
                      const isLocked = !!lockedCategories[rec.category];
                      const isRenaming = editingCategoryIdx === idx;
                      return (
                        <div 
                          key={rec.category} 
                          className={`border rounded-xl p-4 transition-all space-y-3 relative group ${
                            isLocked 
                              ? "bg-white dark:bg-slate-950/45 border-slate-150 dark:border-slate-950 text-slate-500 opacity-75" 
                              : "bg-white dark:bg-slate-900/30 border-slate-205 dark:border-slate-800/60 hover:bg-slate-50 dark:hover:bg-slate-900/50 font-medium"
                          }`}
                        >
                          {/* Title and Lock Button */}
                          <div className="flex justify-between items-center gap-2">
                            <div className="flex items-center gap-1.5 min-w-0 flex-1">
                              <button
                                onClick={() => setLockedCategories({
                                  ...lockedCategories,
                                  [rec.category]: !isLocked
                                })}
                                className={`p-1.5 rounded-md cursor-pointer transition shrink-0 ${
                                  isLocked 
                                    ? "bg-slate-400 dark:bg-slate-500 text-white shadow-sm border border-slate-300 dark:border-slate-500" 
                                    : "bg-slate-100 dark:bg-slate-800/50 text-slate-505 dark:text-slate-404 hover:text-slate-800 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-705 font-bold animate-none"
                                }`}
                                title={isLocked ? "Unlock category from auto adjustments" : "Lock category weight from auto adjustments"}
                              >
                                {isLocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                              </button>

                              {isRenaming ? (
                                <div className="flex items-center gap-1 min-w-0 flex-1">
                                  <input 
                                    type="text"
                                    value={editingCategoryInput}
                                    onChange={(e) => setEditingCategoryInput(e.target.value)}
                                    className="bg-white dark:bg-[#0A0B0E] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-bold text-xs rounded px-1.5 py-1 focus:outline-none focus:border-emerald-500 w-full min-w-[100px]"
                                    autoFocus
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        handleRenameCategory(rec.category, editingCategoryInput);
                                        setEditingCategoryIdx(null);
                                      } else if (e.key === 'Escape') {
                                        setEditingCategoryIdx(null);
                                      }
                                    }}
                                  />
                                  <button
                                    onClick={() => {
                                      handleRenameCategory(rec.category, editingCategoryInput);
                                      setEditingCategoryIdx(null);
                                    }}
                                    className="p-1 text-emerald-600 dark:text-emerald-400 hover:text-emerald-500 bg-emerald-500/10 rounded cursor-pointer shrink-0"
                                    title="Save name"
                                  >
                                    <Check className="w-3 h-3" />
                                  </button>
                                  <button
                                    onClick={() => setEditingCategoryIdx(null)}
                                    className="p-1 text-slate-500 hover:text-slate-700 bg-slate-100 dark:bg-slate-800 rounded cursor-pointer shrink-0"
                                    title="Cancel"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </div>
                              ) : (
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <span className={`text-xs font-bold truncate ${isLocked ? 'text-slate-400 dark:text-slate-500 line-through' : 'text-slate-800 dark:text-slate-200'}`}>
                                    {rec.category}
                                  </span>
                                  {/* Edit & Delete Action Row - Clean layout buttons inside the card */}
                                  <div className="flex items-center gap-1 shrink-0">
                                    <button
                                      onClick={() => {
                                        setEditingCategoryIdx(idx);
                                        setEditingCategoryInput(rec.category);
                                      }}
                                      className="p-1 hover:bg-slate-100 dark:hover:bg-slate-850 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded cursor-pointer transition"
                                      title="Rename category"
                                    >
                                      <Edit2 className="w-3 h-3" />
                                    </button>
                                    <button
                                      onClick={() => handleRemoveCustomCategory(rec.category)}
                                      className="p-1 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-500 dark:text-rose-400 hover:text-rose-600 dark:hover:text-rose-300 rounded cursor-pointer transition"
                                      title="Remove category"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <input
                                type="number"
                                disabled={isLocked}
                                value={rec.percentage}
                                onChange={(e) => {
                                  const newPct = parseFloat(e.target.value) || 0;
                                  handlePercentageChange(idx, newPct);
                                }}
                                className={`w-14 text-center bg-white dark:bg-[#0A0B0E] border font-mono text-xs rounded px-1.5 py-1 focus:outline-none transition-all ${
                                  isLocked 
                                    ? "text-slate-400 border-slate-200 dark:border-slate-900 cursor-not-allowed bg-slate-100 dark:bg-slate-900/40" 
                                    : "text-slate-905 dark:text-white border-slate-300 dark:border-slate-700 focus:border-emerald-550/50"
                                }`}
                              />
                              <span className="text-xs text-slate-505 font-mono">%</span>
                            </div>
                          </div>

                          {/* Custom touch-friendly Button Increments (+/-) - Replaces finicky sliders on mobile */}
                          <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1.5">
                            <div className="text-[10px] text-slate-500 font-mono">
                              Amount: <strong className={isLocked ? "text-slate-404 dark:text-slate-600" : "text-emerald-600 dark:text-emerald-400 font-bold"}>{currencySymbol} {rec.amount.toLocaleString(undefined, { maximumFractionDigits: 0 })}</strong>
                            </div>
                            
                            {/* Decrement and Increment buttons */}
                            <div className="flex items-center gap-1">
                              <button
                                disabled={isLocked}
                                onClick={() => handlePercentageChange(idx, rec.percentage - 5)}
                                className="px-2 py-1 bg-white hover:bg-slate-100 dark:bg-[#10141B] dark:hover:bg-[#1C212B] border border-slate-200 dark:border-slate-800 disabled:opacity-30 rounded text-[10px] font-mono font-bold text-slate-700 dark:text-slate-400 cursor-pointer hover:text-slate-900 dark:hover:text-slate-200"
                                title="Decrease by 5%"
                              >
                                -5%
                              </button>
                              <button
                                disabled={isLocked}
                                onClick={() => handlePercentageChange(idx, rec.percentage - 1)}
                                className="px-2.5 py-1 bg-white hover:bg-slate-100 dark:bg-[#10141B] dark:hover:bg-[#1C212B] border border-slate-200 dark:border-slate-800 disabled:opacity-30 rounded text-[10px] font-mono font-extrabold text-slate-700 dark:text-slate-400 cursor-pointer hover:text-slate-900 dark:hover:text-slate-200"
                                title="Decrease by 1%"
                              >
                                -1%
                              </button>
                              <button
                                disabled={isLocked}
                                onClick={() => handlePercentageChange(idx, rec.percentage + 1)}
                                className="px-2.5 py-1 bg-white hover:bg-slate-100 dark:bg-[#10141B] dark:hover:bg-[#1C212B] border border-slate-200 dark:border-slate-800 disabled:opacity-30 rounded text-[10px] font-mono font-extrabold text-slate-700 dark:text-slate-400 cursor-pointer hover:text-slate-900 dark:hover:text-slate-200"
                                title="Increase by 1%"
                              >
                                +1%
                              </button>
                              <button
                                disabled={isLocked}
                                onClick={() => handlePercentageChange(idx, rec.percentage + 5)}
                                className="px-2 py-1 bg-white hover:bg-slate-100 dark:bg-[#10141B] dark:hover:bg-[#1C212B] border border-slate-200 dark:border-slate-800 disabled:opacity-30 rounded text-[10px] font-mono font-bold text-slate-700 dark:text-slate-400 cursor-pointer hover:text-slate-900 dark:hover:text-slate-200"
                                title="Increase by 5%"
                              >
                                +5%
                              </button>
                            </div>
                          </div>

                          {/* Passive visual progress bar - completely avoids accidental touch slides on thumb area */}
                          <div className="pt-2">
                            <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-955 overflow-hidden relative border border-slate-200 dark:border-slate-800/80">
                              <motion.div 
                                className={`h-full rounded-full ${isLocked ? 'bg-slate-400' : 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.3)]'}`}
                                animate={{ width: `${rec.percentage}%` }}
                                transition={{ type: "spring", stiffness: 300, damping: 30 }}
                              />
                            </div>
                          </div>

                          {/* Individual single-row balance helper button */}
                          {!isLocked && (
                            <div className="flex justify-end pt-1">
                              <button
                                onClick={() => autoBalanceUnlocked(idx)}
                                className="text-[9px] text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-500/10 hover:bg-emerald-500/15 border border-emerald-500/20 px-2 py-0.5 rounded cursor-pointer transition flex items-center gap-1"
                                title="Recalculate other unlocked categories such that the sum becomes exactly 100%"
                              >
                                <Scale className="w-2.5 h-2.5" /> Balance others to 100%
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Grid utility commands bar */}
                <div className="bg-slate-950/40 p-3.5 rounded-xl border border-slate-850 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <span className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Quick helpers:</span>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => {
                        // Set all unlocked to 0 first, then let autoBalanceUnlocked distribute evenly and fine-tune!
                        const list = recommendations.map(r => 
                          lockedCategories[r.category] ? r : { ...r, percentage: 0, amount: 0 }
                        );
                        autoBalanceUnlocked(undefined, list);
                      }}
                      className="px-2.5 py-1.5 bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 font-extrabold rounded-lg hover:text-slate-100 cursor-pointer transition flex items-center gap-1 shrink-0"
                    >
                      <Scale className="w-3 h-3 text-emerald-400" /> Equalize Unlocked
                    </button>

                    <button
                      onClick={() => {
                        // Unlock all and reset evenly
                        setLockedCategories({});
                        const list = recommendations.map(r => ({ ...r, percentage: 0, amount: 0 }));
                        autoBalanceUnlocked(undefined, list);
                      }}
                      className="px-2.5 py-1.5 bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 font-extrabold rounded-lg hover:text-slate-100 cursor-pointer transition shrink-0"
                    >
                      Reset All Equal (100% Total)
                    </button>

                    <button
                      onClick={() => {
                        setRecommendations(DEFAULT_RECOMMENDATIONS);
                        setLockedCategories({});
                      }}
                      className="px-2.5 py-1.5 bg-slate-900 border border-slate-850 hover:border-slate-700 hover:text-emerald-300 text-emerald-400 font-extrabold rounded-lg cursor-pointer transition shrink-0 flex items-center gap-1"
                    >
                      <RefreshCw className="w-3 h-3" /> Reset AI Defaults
                    </button>

                    <button
                      onClick={() => setLockedCategories({})}
                      className="px-2.5 py-1.5 bg-slate-900 border border-slate-850 hover:border-slate-700 text-slate-400 font-extrabold rounded-lg cursor-pointer transition shrink-0"
                    >
                      Unlock All
                    </button>
                  </div>
                </div>

                {/* Total check warning box banner - dynamic indicator layout */}
                {(() => {
                  const sumOfRecs = recommendations.reduce((sum, r) => sum + r.percentage, 0);
                  const totalPercent = parseFloat((sumOfRecs + fixedObligationsPct).toFixed(2));
                  const isValid = Math.abs(totalPercent - 100) < 0.015;
                  return (
                    <div className={`p-4 rounded-xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs font-mono font-medium transition-all ${
                      isValid 
                        ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-400 shadow-sm shadow-emerald-500/5" 
                        : "bg-amber-500/10 border-amber-500/40 text-amber-400 shadow-sm shadow-amber-500/5"
                    }`}>
                      <div className="flex items-center gap-2">
                        <AlertCircle className={`w-4.5 h-4.5 shrink-0 ${isValid ? "text-emerald-400" : "text-amber-400"}`} />
                        <div>
                          <span className="block font-bold">Allocated Weight Check: {totalPercent}% (Categories {sumOfRecs.toFixed(1)}% + Fixed Obligations {fixedObligationsPct.toFixed(1)}%)</span>
                          <span className="text-[10px] text-slate-400">Total must equal exactly 100% (including fixed obligations) to maintain budget integrity.</span>
                        </div>
                      </div>
                      
                      {!isValid && (
                        <button
                          onClick={() => autoBalanceUnlocked()}
                          className="px-3.5 py-1.5 bg-amber-500 text-slate-950 hover:bg-amber-400 font-bold rounded-lg cursor-pointer transition text-[11px] self-end sm:self-center flex items-center gap-1"
                          title="Click to automatically normalize remaining unlocked categories to make total exactly 100%"
                        >
                          <Scale className="w-3.5 h-3.5" /> Auto Fix Sum to 100%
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
              </div>
            </div>
            ) : (
                <div className="space-y-6">
                  {/* Trash Page Overview Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    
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
                      <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-[#0A0B0E] overflow-hidden relative border border-slate-200 dark:border-slate-800/80">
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

                    {/* Clear actions card */}
                    <div className="bg-white dark:bg-[#161B22] p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl flex flex-col justify-between gap-4">
                      <div className="space-y-1">
                        <p className="text-xs font-extrabold text-slate-850 dark:text-slate-300 uppercase tracking-widest">Global Action Center</p>
                        <p className="text-[10px] text-slate-500 leading-tight">Instantly wipe all recycling bin resources. This operation is non-reversible.</p>
                      </div>
                      <div>
                        <button
                          type="button"
                          disabled={trashLogs.length === 0 && trashCommitments.length === 0}
                          onClick={handleEmptyTrash}
                          className="w-full py-2.5 px-4 bg-rose-500 text-white hover:bg-rose-600 border border-transparent text-xs font-black rounded-xl transition cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed text-center flex items-center justify-center gap-1.5 shadow-md shadow-rose-500/10"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Empty Trash Permanently</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Warning Notice Box with Sandbox Context info */}
                  <div className="p-4 bg-amber-500/5 dark:bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-500 text-xs leading-relaxed font-medium">
                    <p className="font-bold flex items-center gap-1.5 mb-1 text-amber-600 dark:text-amber-400">
                      <AlertCircle className="w-4 h-4 shrink-0 text-amber-500" />
                      <span>Notice on Deletion & Storage Isolation</span>
                    </p>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-normal">
                      All deleted records are quarantined for up to <strong>14 days (2 weeks)</strong>. Our automatic background cleanup routine runs dynamically on load to permanently purge items older than 2 weeks. Restoring an item returns the record to your ledger, instantly resolving recalculations.
                      {isSandboxMode ? (
                        <span> Since you are operating in a <strong>Local Sandbox</strong>, your trash collections are stored strictly within this browser's local sandbox memory. Authenticate with a Google Account to secure data safely online.</span>
                      ) : (
                        <span> Since you are logged in, your trash collections are safely synchronized to Cloud Firestore storage.</span>
                      )}
                    </p>
                  </div>

                  {/* Main section lists */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    
                    {/* Deleted Transactions Card List */}
                    <div className="bg-white dark:bg-[#161B22] p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
                      <h4 className="text-xs font-bold text-slate-650 dark:text-slate-300 uppercase tracking-widest border-b border-slate-100 dark:border-slate-800 pb-2 flex items-center justify-between">
                        <span>Recycling Bin (Transactions)</span>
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
                                  <div className={`p-2 rounded-xl text-xs shrink-0 ${item.type === 'income' ? 'bg-emerald-500/15 text-emerald-500' : 'bg-rose-500/15 text-rose-500'}`}>
                                    {item.type === 'income' ? '+' : '-'}
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <p className="font-extrabold text-slate-800 dark:text-slate-200 break-words">{item.description}</p>
                                      <span className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 text-[9px] px-1.5 py-0.5 rounded font-mono uppercase font-bold">{item.category}</span>
                                    </div>
                                    <span className="text-[9px] font-mono text-slate-505 block mt-1">
                                      Mechanism: {item.paymentMethod || "Cash"} • Origin Date: {item.date}
                                    </span>
                                  </div>
                                  <div className="text-right shrink-0">
                                    <p className={`font-mono font-bold text-sm ${item.type === 'income' ? 'text-emerald-500' : 'text-rose-500'}`}>
                                      {item.type === 'income' ? '+' : '-'} {currencySymbol} {item.amount.toFixed(2)}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 dark:border-slate-800/60 pt-2 font-mono text-[9px] font-semibold">
                                  <div className="text-slate-500 flex flex-col pr-1">
                                    <span>📅 {elapsed}</span>
                                    <span className="text-amber-500 font-bold mt-0.5">{purgesIn}</span>
                                  </div>
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => handleRestoreLog(item)}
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
                      <h4 className="text-xs font-bold text-slate-650 dark:text-slate-300 uppercase tracking-widest border-b border-slate-100 dark:border-slate-800 pb-2 flex items-center justify-between">
                        <span>Recycling Bin (Commitments)</span>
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
                              <div key={item.id} className="bg-slate-50/55 dark:bg-[#0A0B0E]/65 p-4 rounded-xl border border-slate-200 dark:border-slate-850 flex flex-col justify-between gap-3 text-xs shadow-sm hover:border-slate-300 dark:hover:border-slate-800 transition">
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
                                    <span className="text-[9px] font-mono text-slate-505 block mt-1">
                                      Frequency: <span className="uppercase text-slate-600 dark:text-slate-400 font-bold">{item.frequency}</span> • Standard Due: {item.dueDate ? `Day ${item.dueDate}` : "Not scheduled"}
                                    </span>
                                  </div>
                                  <div className="text-right shrink-0 font-mono">
                                    <p className="font-bold text-rose-500">
                                      - {currencySymbol} {item.amount.toFixed(2)}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 dark:border-slate-800/60 pt-2 font-mono text-[9px] font-semibold">
                                  <div className="text-slate-500 flex flex-col pr-1">
                                    <span>📅 {elapsed}</span>
                                    <span className="text-amber-500 font-bold mt-0.5">{purgesIn}</span>
                                  </div>
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => handleRestoreCommitment(item)}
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
                  </div>
                </div>
              )}

            </motion.div>
          )}

          {/* Transaction Edit Dialog Modal Overlay */}
          {editingLog && (
            <div className="fixed inset-0 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 z-50">
              <div className="w-full max-w-md bg-[#161B22] border border-slate-850 rounded-2xl p-6 shadow-2xl space-y-4">
                <div className="flex justify-between items-center border-b border-slate-800 pb-3">
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider">Edit Transaction Registry</h3>
                  <button onClick={() => setEditingLog(null)} className="text-slate-405 hover:text-white cursor-pointer">
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-3.5 text-xs text-slate-300">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Log Type</label>
                      <select
                        value={editingLog.type}
                        onChange={e => setEditingLog({ ...editingLog, type: e.target.value as 'income' | 'expense' })}
                        className="w-full bg-[#0A0B0E] border border-slate-700 rounded-xl px-3 py-2 text-slate-100 focus:outline-none"
                      >
                        <option value="income">Income (+)</option>
                        <option value="expense">Expense (-)</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Amount ({currencySymbol})</label>
                      <input
                        type="number"
                        value={editingLog.amount}
                        onChange={e => setEditingLog({ ...editingLog, amount: parseFloat(e.target.value) || 0 })}
                        className="w-full bg-[#0A0B0E] border border-slate-700 rounded-xl px-3 py-2 text-white outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Description Log</label>
                    <input
                      type="text"
                      value={editingLog.description}
                      onChange={e => setEditingLog({ ...editingLog, description: e.target.value })}
                      className="w-full bg-[#0A0B0E] border border-slate-700 rounded-xl px-3 py-2 text-white outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Sphere Category</label>
                      <select
                        value={editingLog.category}
                        onChange={e => setEditingLog({ ...editingLog, category: e.target.value })}
                        className="w-full bg-[#0A0B0E] border border-slate-700 rounded-xl px-3 py-2 text-slate-100 focus:outline-none"
                      >
                        {customCategories.map(cat => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                        <option value="Salaries">Salaries</option>
                        <option value="Freelance">Freelance</option>
                        <option value="Bills">Bills</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Transaction Date</label>
                      <input
                        type="date"
                        value={editingLog.date}
                        onChange={e => setEditingLog({ ...editingLog, date: e.target.value })}
                        className="w-full bg-[#0A0B0E] border border-slate-700 rounded-xl px-2.5 py-1.5 text-white outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Method of Payment</label>
                    <input
                      type="text"
                      value={editingLog.paymentMethod || ""}
                      onChange={e => setEditingLog({ ...editingLog, paymentMethod: e.target.value })}
                      placeholder="Cash / Debit Card / e-Wallet"
                      className="w-full bg-[#0A0B0E] border border-slate-700 rounded-xl px-3 py-2 text-white outline-none"
                    />
                  </div>
                </div>

                <div className="pt-3 flex gap-2">
                  <button
                    onClick={() => {
                      setLogs(logs.map(l => l.id === editingLog.id ? editingLog : l));
                      setEditingLog(null);
                    }}
                    className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-black font-bold text-xs py-2.5 rounded-xl transition cursor-pointer"
                  >
                    Save Log Details
                  </button>
                  <button
                    onClick={() => setEditingLog(null)}
                    className="px-4 bg-slate-800 text-slate-300 text-xs rounded-xl hover:bg-slate-700 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}

        </div>
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-[#11141B]/95 backdrop-blur-md z-40 border-t border-slate-800/80 px-2 flex justify-around items-center shadow-[0_-5px_20px_rgba(0,0,0,0.6)]">
        <button 
          onClick={() => setCurrentTab('dashboard')}
          className={`flex flex-col items-center justify-center p-1 rounded-xl transition cursor-pointer ${currentTab === 'dashboard' ? 'text-emerald-400 font-bold' : 'text-slate-400'}`}
        >
          <LayoutDashboard className="w-4.5 h-4.5" />
          <span className="text-[9px] mt-1 font-semibold tracking-wider uppercase">Home</span>
        </button>

        <button 
          onClick={() => setCurrentTab('commitments')}
          className={`flex flex-col items-center justify-center p-1 rounded-xl transition cursor-pointer ${currentTab === 'commitments' ? 'text-emerald-400 font-bold' : 'text-slate-400'}`}
        >
          <CalendarDays className="w-4.5 h-4.5" />
          <span className="text-[9px] mt-1 font-semibold tracking-wider uppercase">Fixed</span>
        </button>

        <button 
          onClick={() => setCurrentTab('quick-log')}
          className="flex flex-col items-center justify-center p-1 rounded-xl transition relative cursor-pointer"
        >
          <div className="bg-emerald-500 text-black p-2.5 rounded-full -mt-7 border-4 border-[#0A0B0E] shadow-[0_0_15px_rgba(16,185,129,0.35)] transition transform active:scale-95">
            <Sparkles className="w-4.5 h-4.5" />
          </div>
          <span className="text-[9px] mt-1 font-bold tracking-wider uppercase text-emerald-400">AI Scan</span>
          {sandboxLogs.length > 0 && (
            <span className="absolute top-0 right-1 bg-rose-500 text-white font-mono font-bold text-[8px] h-3.5 w-3.5 rounded-full flex items-center justify-center">{sandboxLogs.length}</span>
          )}
        </button>

        <button 
          onClick={() => setCurrentTab('history')}
          className={`flex flex-col items-center justify-center p-1 rounded-xl transition cursor-pointer ${currentTab === 'history' ? 'text-emerald-400 font-bold' : 'text-slate-400'}`}
        >
          <History className="w-4.5 h-4.5" />
          <span className="text-[9px] mt-1 font-semibold tracking-wider uppercase">Ledger</span>
        </button>

        <button 
          onClick={() => setCurrentTab('coach')}
          className={`flex flex-col items-center justify-center p-1 rounded-xl transition cursor-pointer ${currentTab === 'coach' ? 'text-emerald-400 font-bold' : 'text-slate-400'}`}
        >
          <MessageSquare className="w-4.5 h-4.5" />
          <span className="text-[9px] mt-1 font-semibold tracking-wider uppercase">Coach</span>
        </button>

      </div>

      {/* Toast Notification HUD */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-20 right-4 sm:right-6 bg-[#161B22] border border-slate-700/80 p-3.5 rounded-xl shadow-2xl flex items-center gap-3 z-50 max-w-sm"
          >
            <div className={`p-1.5 rounded-lg shrink-0 ${toast.type === 'success' ? 'bg-emerald-500/10 text-emerald-400' : toast.type === 'error' ? 'bg-rose-500/10 text-rose-400' : 'bg-blue-500/10 text-blue-400'}`}>
              {toast.type === 'success' && <Check className="w-4 h-4" />}
              {toast.type === 'error' && <X className="w-4 h-4" />}
              {toast.type === 'info' && <Info className="w-4 h-4" />}
            </div>
            <p className="text-xs text-slate-200 leading-normal flex-1 pr-1 font-semibold">{toast.message}</p>
            <button 
              onClick={() => setToast(null)} 
              className="text-slate-500 hover:text-slate-350 font-bold text-xs shrink-0 cursor-pointer"
            >
              ×
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Confirmation Dialog Modal Box */}
      <AnimatePresence>
        {confirmModal && confirmModal.isOpen && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 z-50">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[#161B22] border border-slate-800 rounded-2xl p-5 w-full max-w-md shadow-2xl space-y-4"
            >
              <div>
                <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider">{confirmModal.title}</h4>
                <p className="text-xs text-slate-400 mt-2 leading-relaxed">{confirmModal.message}</p>
              </div>
              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  onClick={() => setConfirmModal(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    confirmModal.onConfirm();
                    setConfirmModal(null);
                  }}
                  className="px-4 py-2 bg-rose-500 hover:bg-rose-600 text-white text-xs font-semibold rounded-xl transition cursor-pointer"
                >
                  Proceed
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
