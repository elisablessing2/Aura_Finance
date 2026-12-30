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
  Archive,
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
  Minimize2,
  ChevronDown,
  ChevronUp,
  Calculator,
  ExternalLink,
  Coins,
  Users,
  Layers,
  Activity,
  Grid,
  CreditCard,
  PiggyBank,
  Wallet,
  Star,
  Loader2,
  PieChart
} from "lucide-react";

import { 
  IncomeSetup, 
  Commitment, 
  FinanceLog, 
  BudgetRecommendation, 
  ChatMessage, 
  SandboxLogItem,
  TrashLog,
  TrashCommitment,
  SavingGoal,
  FinancialAccount,
  getNormalizedMonthlyRate
} from "./types";

import BudgetDashboard from "./components/BudgetDashboard";
import { SummaryPage } from "./components/SummaryPage";
import { MatrixPage } from "./components/MatrixPage";
import { AccountsPage } from "./components/AccountsPage";
import CommitmentsMgr from "./components/CommitmentsMgr";
import SmartTools from "./components/SmartTools";
import SettingsConfig from "./components/SettingsConfig";
import SettingsScanner from "./components/SettingsScanner";
import CalculatorModal from "./components/CalculatorModal";
import SettingsDistribution from "./components/SettingsDistribution";
import SettingsTrash from "./components/SettingsTrash";
import PremiumThemeMgr from "./components/PremiumThemeMgr";
import RenderMessageText from "./components/RenderMessageText";
import CommitmentAlertModal from "./components/CommitmentAlertModal";
import { CategoryHub } from "./components/CategoryHub";
import type { IncomeCategory } from "./components/CategoryHub";
import { BudgetingPlanner } from "./components/BudgetingPlanner";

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

const DEFAULT_ACCOUNTS = (createdAt?: string): FinancialAccount[] => [
  {
    id: "primary-wallet",
    name: "Primary Wallet",
    icon: "Wallet",
    color: "emerald-500",
    notes: "Default active account for general transactions",
    initialBalance: 0,
    createdAt: createdAt || new Date().toISOString()
  },
  {
    id: "savings-account",
    name: "Savings Account",
    icon: "PiggyBank",
    color: "blue-500",
    notes: "Savings and emergency reserve",
    initialBalance: 0,
    createdAt: createdAt || new Date().toISOString()
  }
];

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

// For safety purposes don't show the full email account, only show several word (initial and ends) and the others need to be ambiguous (hide with *)
const maskEmail = (email: string | undefined | null): string => {
  if (!email) return "";
  const parts = email.split("@");
  if (parts.length !== 2) return email;
  const local = parts[0];
  const domain = parts[1];
  
  let maskedLocal = "";
  if (local.length <= 4) {
    maskedLocal = local[0] + "*".repeat(local.length - 1);
  } else {
    maskedLocal = local.slice(0, 3) + "*".repeat(Math.max(1, local.length - 5)) + local.slice(-2);
  }
  
  const domainParts = domain.split(".");
  let maskedDomain = domain;
  if (domainParts.length >= 2) {
    const domainName = domainParts[0];
    const extension = domainParts.slice(1).join(".");
    let maskedDomName = "";
    if (domainName.length <= 3) {
      maskedDomName = domainName[0] + "*".repeat(domainName.length - 1);
    } else {
      maskedDomName = domainName[0] + "*".repeat(Math.max(1, domainName.length - 2)) + domainName.slice(-1);
    }
    maskedDomain = `${maskedDomName}.${extension}`;
  }
  
  return `${maskedLocal}@${maskedDomain}`;
};

const getAccountPageStyles = (theme: string) => {
  switch (theme) {
    case 'neubrutalism':
      return {
        container: "bg-white border-3 border-black text-black shadow-[4px_4px_0px_0px_#000] rounded-none p-6 md:p-8 text-center space-y-5",
        avatar: "w-20 h-20 border-3 border-black shadow-[2px_2px_0px_0px_#000] rounded-none mx-auto",
        avatarFallback: "w-20 h-20 bg-[#F8E14B] border-3 border-black text-black font-black text-xl flex items-center justify-center rounded-none shadow-[2px_2px_0px_0px_#000] mx-auto",
        titleText: "text-black text-lg font-black",
        subtextText: "text-black/80 font-mono font-bold",
        badge: "bg-[#F8E14B] border-2 border-black text-black rounded-none text-[9px] font-mono px-3 py-0.5 font-bold shadow-[2px_2px_0px_0px_#000] inline-block mt-2",
        badgeWarn: "bg-rose-450 border-2 border-black text-black rounded-none text-[9px] font-mono px-3 py-0.5 font-bold shadow-[2px_2px_0px_0px_#000] inline-block mt-2",
        detailBorder: "pt-4 border-t-2 border-black text-left text-xs space-y-2",
        label: "text-black font-black",
        valueIn: "text-emerald-700 font-extrabold font-mono",
        valueOut: "text-rose-700 font-extrabold font-mono",
        logOutBtn: "w-full bg-[#ef4444] hover:bg-[#dc2626] text-black font-black text-xs py-3 rounded-none border-2 border-black shadow-[2px_2px_0px_0px_#000] transition cursor-pointer"
      };
    case 'cozy-pixel':
      return {
        container: "bg-white border-2 border-[#4A4A4A] text-[#4A4A4A] rounded-none p-6 md:p-8 text-center space-y-5",
        avatar: "w-20 h-20 border-2 border-[#4A4A4A] rounded-none mx-auto",
        avatarFallback: "w-20 h-20 bg-[#D4BFFF] border-2 border-[#4A4A4A] text-[#4A4A4A] font-black text-xl flex items-center justify-center rounded-none mx-auto",
        titleText: "text-[#4A4A4A] text-lg font-extrabold",
        subtextText: "text-[#4A4A4A]/70 font-mono font-medium",
        badge: "bg-[#D4BFFF] border border-[#4A4A4A] text-purple-950 rounded-none text-[9px] font-mono px-3 py-0.5 font-bold inline-block mt-2",
        badgeWarn: "bg-rose-100 border border-[#4A4A4A] text-rose-800 rounded-none text-[9px] font-mono px-3 py-0.5 font-bold inline-block mt-2",
        detailBorder: "pt-4 border-t border-[#4A4A4A]/20 text-left text-xs space-y-2",
        label: "text-[#4A4A4A] font-bold",
        valueIn: "text-emerald-600 font-bold font-mono",
        valueOut: "text-[#4A4A4A] font-bold font-mono",
        logOutBtn: "w-full bg-rose-205 hover:bg-rose-300 text-rose-900 font-bold text-xs py-3 rounded-none border-2 border-[#4A4A4A] transition cursor-pointer"
      };
    case 'terracotta':
      return {
        container: "bg-[#FCF5EB] border border-[#EADAC9] text-[#2D2825] rounded-2xl p-6 md:p-8 text-center space-y-5 shadow-md",
        avatar: "w-20 h-20 border border-[#EADAC9] rounded-2xl shadow-sm mx-auto",
        avatarFallback: "w-20 h-20 bg-[#E2725B] border border-[#EADAC9] text-white font-extrabold text-xl flex items-center justify-center rounded-2xl mx-auto",
        titleText: "text-[#2D2825] text-lg font-black",
        subtextText: "text-[#2D2825]/70 font-mono font-medium",
        badge: "bg-[#FCF2EA] border border-[#EADAC9] text-[#2D2825] rounded-full text-[9px] font-mono px-3 py-0.5 font-semibold inline-block mt-2",
        badgeWarn: "bg-rose-50 border border-rose-200 text-rose-700 rounded-full text-[9px] font-mono px-3 py-0.5 font-semibold inline-block mt-2",
        detailBorder: "pt-4 border-t border-[#EADAC9]/50 text-left text-xs space-y-2",
        label: "text-[#2D2825] font-semibold",
        valueIn: "text-[#E2725B] font-bold font-mono",
        valueOut: "text-[#2D2825] font-bold font-mono",
        logOutBtn: "w-full bg-[#E2725B] hover:bg-[#d0614a] text-white font-extrabold text-xs py-3 rounded-xl border border-[#E2725B]/20 transition cursor-pointer shadow-sm"
      };
    case 'vivid-ledger':
      return {
        container: "bg-white border border-indigo-100/80 text-slate-900 rounded-2xl p-6 md:p-8 text-center space-y-5 shadow-md",
        avatar: "w-20 h-20 border border-slate-202 rounded-2xl mx-auto",
        avatarFallback: "w-20 h-20 bg-indigo-50 border border-indigo-100 text-[#6366F1] font-black text-xl flex items-center justify-center rounded-2xl mx-auto",
        titleText: "text-slate-900 text-lg font-extrabold",
        subtextText: "text-slate-500 font-mono font-medium",
        badge: "bg-indigo-50 border border-indigo-100 text-[#6a42f6] rounded-full text-[9px] font-mono px-3 py-0.5 font-semibold inline-block mt-2",
        badgeWarn: "bg-rose-50 border border-rose-100 text-rose-750 rounded-full text-[9px] font-mono px-3 py-0.5 font-semibold inline-block mt-2",
        detailBorder: "pt-4 border-t border-slate-100 text-left text-xs space-y-2",
        label: "text-slate-705 font-bold",
        valueIn: "text-indigo-600 font-bold font-mono",
        valueOut: "text-indigo-650 font-bold font-mono",
        logOutBtn: "w-full bg-rose-50 hover:bg-rose-100 text-rose-605 font-bold text-xs py-3 rounded-xl border border-rose-100 transition cursor-pointer"
      };
    case 'light':
      return {
        container: "bg-white border border-slate-205 text-slate-800 rounded-2xl p-6 md:p-8 text-center space-y-5 shadow-sm",
        avatar: "w-20 h-20 border-2 border-violet-100 rounded-full mx-auto",
        avatarFallback: "w-20 h-20 bg-violet-50 border border-violet-100 text-violet-600 font-extrabold text-xl flex items-center justify-center rounded-full mx-auto",
        titleText: "text-slate-900 text-lg font-extrabold",
        subtextText: "text-slate-550 font-mono font-medium",
        badge: "bg-violet-50 border border-violet-100 text-violet-600 rounded-full text-[9px] font-mono px-3 py-0.5 font-semibold inline-block mt-2",
        badgeWarn: "bg-rose-50 border border-rose-100 text-rose-600 rounded-full text-[9px] font-mono px-3 py-0.5 font-semibold inline-block mt-2",
        detailBorder: "pt-4 border-t border-slate-150 text-left text-xs space-y-2",
        label: "text-slate-700 font-semibold",
        valueIn: "text-violet-600 font-bold font-mono",
        valueOut: "text-slate-600 font-semibold font-mono",
        logOutBtn: "w-full bg-rose-50 hover:bg-rose-100 text-[#df3c3c] font-semibold text-xs py-3 rounded-xl border border-rose-100 transition cursor-pointer"
      };
    case 'midnight-pastel':
      return {
        container: "bg-[#14121F] border border-purple-950 text-[#E6E1E5] rounded-2xl p-6 md:p-8 text-center space-y-5 shadow-xl",
        avatar: "w-20 h-20 border-2 border-[#72E1D1]/30 rounded-full mx-auto",
        avatarFallback: "w-20 h-20 bg-[#6C5CE7]/10 border border-[#72E1D1]/35 text-[#72E1D1] font-bold text-xl flex items-center justify-center rounded-full mx-auto",
        titleText: "text-white text-lg font-bold",
        subtextText: "text-slate-400 font-mono",
        badge: "bg-[#72E1D1]/10 border border-[#72E1D1]/30 text-[#72E1D1] rounded-full text-[9px] font-mono px-3 py-0.5 font-semibold inline-block mt-2",
        badgeWarn: "bg-rose-500/10 border border-rose-500/30 text-rose-400 rounded-full text-[9px] font-mono px-3 py-0.5 font-semibold inline-block mt-2",
        detailBorder: "pt-4 border-t border-purple-900/30 text-left text-xs space-y-2",
        label: "text-slate-350 font-medium",
        valueIn: "text-[#72E1D1] font-mono",
        valueOut: "text-[#72E1D1] font-mono",
        logOutBtn: "w-full bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 font-bold text-xs py-3 rounded-xl border border-rose-500/20 transition cursor-pointer"
      };
    default:
      return {
        container: "bg-[#161B22] border border-slate-800 rounded-2xl p-6 md:p-8 text-center space-y-5 shadow-xl",
        avatar: "w-20 h-20 rounded-full border-2 border-emerald-500 shadow-md mx-auto",
        avatarFallback: "w-20 h-20 bg-emerald-500/10 border border-emerald-500/40 text-emerald-400 font-black text-xl flex items-center justify-center rounded-3xl shrink-0 uppercase mx-auto",
        titleText: "text-white text-lg font-bold",
        subtextText: "text-slate-550 font-mono",
        badge: "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 rounded-full text-[9px] font-mono px-3 py-0.5 font-semibold inline-block mt-2",
        badgeWarn: "bg-rose-500/10 border border-rose-500/40 text-rose-400 rounded-full text-[9px] font-mono px-3 py-0.5 font-semibold inline-block mt-2",
        detailBorder: "pt-4 border-t border-slate-800 text-left text-xs text-slate-400 space-y-2",
        label: "text-slate-405",
        valueIn: "text-emerald-400 font-bold font-mono",
        valueOut: "text-emerald-400 font-bold font-mono",
        logOutBtn: "w-full bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 font-bold text-xs py-3 rounded-xl border border-rose-500/20 transition cursor-pointer"
      };
  }
};

const getLedgerLogStyles = (theme: string) => {
  switch (theme) {
    case 'neubrutalism':
      return {
        card: "bg-white border-3 border-black shadow-[4px_4px_0px_0px_#000] rounded-none overflow-hidden",
        headerText: "text-black text-xs sm:text-sm font-black uppercase tracking-wider flex items-center gap-2",
        headerBadge: "w-2.5 h-2.5 rounded-none bg-black border border-black",
        manageBtn: "text-[11px] font-black text-black bg-[#F8E14B] border-2 border-black shadow-[2px_2px_0px_0px_#000] px-2.5 py-1 rounded-none hover:bg-yellow-400 active:translate-y-0.5",
        collapseBadge: "flex items-center gap-1.5 cursor-pointer bg-white border-2 border-black px-2.5 py-1 rounded-none text-[9px] text-black font-mono font-black shadow-[1px_1px_0px_0px_#000]",
        borderDivider: "border-t-2 border-black p-6 pt-0 space-y-4",
        listItem: "bg-white border-2 border-black p-3.5 rounded-none flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs transition shadow-[2px_2px_0px_0px_#000] text-black font-bold",
        itemTextPrimary: "text-black font-black",
        itemTextSecondary: "text-slate-800 font-mono text-[10px]",
        emptyText: "text-xs text-slate-800 font-bold",
        dividerColor: "border-t-2 border-black"
      };
    case 'cozy-pixel':
      return {
        card: "bg-white border-2 border-[#4A4A4A] rounded-none overflow-hidden",
        headerText: "text-[#4A4A4A] text-xs sm:text-sm font-extrabold uppercase tracking-wide flex items-center gap-2",
        headerBadge: "w-2.5 h-2.5 rounded-none bg-purple-500",
        manageBtn: "text-[11px] font-bold text-[#4A4A4A] bg-[#D4BFFF] border-2 border-[#4A4A4A] px-2.5 py-1 rounded-none hover:bg-purple-200",
        collapseBadge: "flex items-center gap-1.5 cursor-pointer bg-white border border-[#4A4A4A] px-2.5 py-1 rounded-none text-[9px] text-[#4A4A4A] font-mono font-bold",
        borderDivider: "border-t border-[#4A4A4A]/25 p-6 pt-0 space-y-4",
        listItem: "bg-white border border-[#4A4A4A]/60 p-3.5 rounded-none flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#4A4A4A] font-bold",
        itemTextPrimary: "text-[#4A4A4A] font-bold",
        itemTextSecondary: "text-[#4A4A4A]/70 font-mono text-[10px]",
        emptyText: "text-xs text-[#4A4A4A]/60 font-medium",
        dividerColor: "border-t border-[#4A4A4A]/20"
      };
    case 'terracotta':
      return {
        card: "bg-white border border-[#EADAC9] rounded-2xl shadow-sm overflow-hidden",
        headerText: "text-[#2D2825] text-xs sm:text-sm font-black uppercase tracking-wider flex items-center gap-2",
        headerBadge: "w-2.5 h-2.5 rounded-full bg-[#E2725B]",
        manageBtn: "text-[11px] font-extrabold text-white bg-[#E2725B] px-2.5 py-1 rounded-xl hover:bg-[#d0614a] shadow-sm",
        collapseBadge: "flex items-center gap-1.5 cursor-pointer bg-[#FCF2EA] border border-[#EADAC9] px-2.5 py-1 rounded-xl text-[9px] text-[#2D2825] font-mono font-semibold",
        borderDivider: "border-t border-[#EADAC9]/55 p-6 pt-0 space-y-4",
        listItem: "bg-[#FCF2EA]/40 border border-[#EADAC9]/65 p-3.5 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#2D2825] font-semibold",
        itemTextPrimary: "text-[#2D2825] font-bold",
        itemTextSecondary: "text-[#2D2825]/60 font-mono text-[10px]",
        emptyText: "text-xs text-[#2D2825]/50",
         dividerColor: "border-t border-[#EADAC9]/45"
      };
    case 'vivid-ledger':
      return {
        card: "bg-white border border-indigo-100/80 shadow-md rounded-2xl overflow-hidden",
        headerText: "text-slate-900 text-xs sm:text-sm font-bold uppercase tracking-wider flex items-center gap-2",
        headerBadge: "w-2.5 h-2.5 rounded-full bg-indigo-600",
        manageBtn: "text-[11px] font-bold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-md hover:bg-indigo-100",
        collapseBadge: "flex items-center gap-1.5 cursor-pointer bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-xl text-[9px] text-slate-500 font-bold font-mono",
        borderDivider: "border-t border-slate-100 p-6 pt-0 space-y-4",
        listItem: "bg-white border border-slate-150 p-3.5 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-700 shadow-sm transition hover:border-indigo-100/50",
        itemTextPrimary: "text-slate-900 font-extrabold",
        itemTextSecondary: "text-slate-500 font-mono text-[10px]",
        emptyText: "text-xs text-slate-400 font-medium",
        dividerColor: "border-t border-slate-100"
      };
    case 'light':
      return {
        card: "bg-white border border-slate-205 shadow-sm rounded-2xl overflow-hidden",
        headerText: "text-slate-800 text-xs sm:text-sm font-bold uppercase tracking-wider flex items-center gap-2",
        headerBadge: "w-2.5 h-2.5 rounded-full bg-violet-600",
        manageBtn: "text-[11px] font-semibold text-violet-600 bg-violet-50 px-2.5 py-1 rounded-md hover:bg-violet-100 border border-violet-100/50",
        collapseBadge: "flex items-center gap-1.5 cursor-pointer bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-xl text-[9px] text-slate-500 font-bold font-mono",
        borderDivider: "border-t border-slate-105 p-6 pt-0 space-y-4",
        listItem: "bg-white border border-slate-150 p-3.5 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-700 shadow-xs transition hover:border-slate-250",
        itemTextPrimary: "text-slate-800 font-bold",
        itemTextSecondary: "text-slate-500 font-mono text-[10px]",
        emptyText: "text-xs text-slate-400 font-medium",
        dividerColor: "border-t border-slate-150"
      };
    case 'midnight-pastel':
      return {
        card: "bg-[#14121F] border border-purple-950 rounded-2xl shadow-xl overflow-hidden",
        headerText: "text-slate-200 text-xs sm:text-sm font-bold uppercase tracking-wider flex items-center gap-2",
        headerBadge: "w-2.5 h-2.5 rounded-full bg-[#72E1D1]",
        manageBtn: "text-[11px] font-bold text-[#72E1D1] bg-[#72E1D1]/10 px-2.5 py-1 rounded-md hover:bg-[#72E1D1]/20 border border-[#72E1D1]/20",
        collapseBadge: "flex items-center gap-1.5 cursor-pointer bg-[#1e1a30] border border-purple-950 px-2.5 py-1 rounded-xl text-[9px] text-slate-400 font-bold font-mono",
        borderDivider: "border-t border-purple-955/40 p-6 pt-0 space-y-4",
        listItem: "bg-[#1e1a30]/50 border border-purple-950/60 p-3.5 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-300 shadow-sm",
        itemTextPrimary: "text-white font-bold",
        itemTextSecondary: "text-slate-400 font-mono text-[10px]",
        emptyText: "text-xs text-slate-500 font-medium",
        dividerColor: "border-t border-purple-950/30"
      };
    default:
      return {
        card: "bg-[#161B22] border border-slate-800 rounded-2xl shadow-xl overflow-hidden",
        headerText: "text-white text-xs sm:text-sm font-bold uppercase tracking-wider flex items-center gap-2",
        headerBadge: "w-2.5 h-2.5 rounded-full bg-emerald-500",
        manageBtn: "text-[11px] font-bold text-emerald-400 bg-slate-800/40 border border-slate-700/50 px-2.5 py-1 rounded-md hover:text-emerald-300 hover:bg-slate-800",
        collapseBadge: "flex items-center gap-1.5 cursor-pointer bg-slate-900/80 border border-slate-800 px-2.5 py-1 rounded-xl text-[9px] text-slate-500 font-bold font-mono",
        borderDivider: "border-t border-slate-800 p-6 pt-0 space-y-4",
        listItem: "bg-[#1e2530]/20 border border-slate-800/70 p-3.5 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-300 transition hover:border-slate-700",
        itemTextPrimary: "text-white font-semibold",
        itemTextSecondary: "text-slate-450 font-mono text-[10px]",
        emptyText: "text-xs text-slate-500",
        dividerColor: "border-t border-slate-800"
      };
  }
};

const getScannerThemeStyles = (theme: string) => {
  switch (theme) {
    case 'neubrutalism':
      return {
        leftCard: "bg-white border-3 border-black text-black shadow-[4px_4px_0px_0px_#000] rounded-none p-6 space-y-6",
        rightCard: "bg-white border-3 border-black text-black shadow-[4px_4px_0px_0px_#000] rounded-none p-6 flex flex-col h-[580px] transition-all duration-500",
        headerText: "text-black text-xs sm:text-sm font-black uppercase tracking-wider flex items-center gap-2",
        headerTextLight: "text-black text-xs font-black uppercase tracking-wider",
        subtext: "text-black/70 text-xs font-mono font-bold mt-1",
        btnCameraActive: "p-4 text-center rounded-none border-3 border-black bg-rose-400 text-black font-black shadow-[2px_2px_0px_0px_#000]",
        btnCameraInactive: "p-4 text-center rounded-none border-3 border-black bg-white hover:bg-[#F8E14B]/20 text-black font-black shadow-[2px_2px_0px_0px_#000] transition-all",
        btnMicActive: "p-4 text-center rounded-none border-3 border-black bg-rose-450 text-black font-black animate-pulse shadow-[2px_2px_0px_0px_#000]",
        btnMicInactive: "p-4 text-center rounded-none border-3 border-black bg-white hover:bg-indigo-500/20 text-black font-black shadow-[2px_2px_0px_0px_#000] transition-all",
        uploadArea: "p-4 text-center rounded-none border-3 border-black bg-white hover:bg-[#F8E14B]/10 text-black font-black shadow-[2px_2px_0px_0px_#000] cursor-pointer transition-all",
        textarea: "w-full border-3 border-black rounded-none p-3 text-xs font-bold outline-none resize-none bg-white text-black placeholder-slate-600 focus:ring-1 focus:ring-black",
        label: "text-xs font-black block text-black",
        submitBtn: "font-black text-xs px-4 py-2 rounded-none bg-[#F8E14B] border-3 border-black text-black hover:bg-yellow-400 shadow-[2px_2px_0px_0px_#000] active:translate-y-0.5",
        dividerBox: "pt-4 border-t-3 border-black space-y-2",
        infoLabel: "text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5 text-black hover:text-[#F8E14B]",
        presetBtn: "py-1 px-2.5 text-left rounded-none border-2 border-black bg-white text-black font-black text-[10px] shadow-[1px_1px_0px_0px_#000] hover:bg-[#F8E14B]/20 transition-all",
        successBox: "mb-4 p-3 border-2 border-black rounded-none text-xs flex items-center justify-between gap-2 bg-[#F8E14B]/30 text-black font-bold",
        borderTitleDivider: "border-b-3 border-black pb-3 mb-4 flex justify-between items-center",
        emptyIcon: "h-10 w-10 animate-pulse text-black",
        resultsItemActive: "p-3.5 border-3 border-black rounded-none shadow-[2px_2px_0px_0px_#000] bg-[#F8E14B]/10 opacity-100 text-black font-bold",
        resultsItemInactive: "p-3.5 border-3 border-black rounded-none shadow-[1px_1px_0px_0px_#000] bg-white opacity-60 text-black font-bold",
        itemCheckbox: "mt-1 h-3.5 w-3.5 rounded-none accent-black border-2 border-black bg-white",
        itemInput: "w-full border-2 border-black px-2 py-1 rounded-none text-xs font-bold bg-white text-black focus:ring-1 focus:ring-black outline-none",
        itemSelectOption: "w-full border-2 border-black px-2 py-1 rounded-none text-[10px] font-bold bg-white text-black",
        itemLabel: "text-[9px] uppercase text-black font-black block",
        bottomActionDivider: "pt-3 border-t-3 border-black mt-3 space-y-2",
        saveBtn: "w-full font-black text-xs py-3 rounded-none bg-[#F8E14B] border-3 border-black text-black shadow-[4px_4px_0px_0px_#000] hover:bg-yellow-405 cursor-pointer text-center flex items-center justify-center gap-1.5 active:translate-y-0.5"
      };
    case 'cozy-pixel':
      return {
        leftCard: "bg-white border-2 border-[#4A4A4A] text-[#4A4A4A] rounded-none p-6 space-y-6",
        rightCard: "bg-white border-2 border-[#4A4A4A] text-[#4A4A4A] rounded-none p-6 flex flex-col h-[580px] transition-all duration-500",
        headerText: "text-[#4A4A4A] text-xs sm:text-sm font-extrabold uppercase tracking-wide flex items-center gap-2",
        headerTextLight: "text-[#4A4A4A] text-xs font-bold uppercase tracking-wider",
        subtext: "text-[#4A4A4A]/75 text-xs font-mono mt-1",
        btnCameraActive: "p-4 text-center rounded-none border-2 border-[#4A4A4A] bg-rose-200 text-[#4A4A4A] font-bold",
        btnCameraInactive: "p-4 text-center rounded-none border-2 border-[#4A4A4A] bg-white hover:bg-slate-50 text-[#4A4A4A] font-bold transition-all",
        btnMicActive: "p-4 text-center rounded-none border-2 border-[#4A4A4A] bg-rose-250 text-[#4A4A4A] font-medium animate-pulse",
        btnMicInactive: "p-4 text-center rounded-none border-2 border-[#4A4A4A] bg-white hover:bg-slate-50 text-[#4A4A4A] font-bold transition-all",
        uploadArea: "p-4 text-center rounded-none border-2 border-[#4A4A4A] bg-white hover:bg-slate-50 text-[#4A4A4A] font-bold cursor-pointer transition-all",
        textarea: "w-full border-2 border-[#4A4A4A] rounded-none p-3 text-xs outline-none bg-white text-[#4A4A4A] placeholder-slate-400 focus:ring-1 focus:ring-purple-400",
        label: "text-xs font-bold block text-[#4A4A4A]",
        submitBtn: "font-bold text-xs px-4 py-2 rounded-none bg-[#D4BFFF] border-2 border-[#4A4A4A] text-[#4A4A4A] hover:bg-purple-200",
        dividerBox: "pt-4 border-t border-[#4A4A4A]/20 space-y-2",
        infoLabel: "text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 text-[#4A4A4A] hover:text-purple-600",
        presetBtn: "py-1 px-2.5 text-left rounded-none border border-[#4A4A4A]/60 bg-white text-[#4A4A4A] font-semibold text-[10px] hover:bg-purple-50 transition-all",
        successBox: "mb-4 p-3 border border-[#4A4A4A] rounded-none text-xs flex items-center justify-between gap-2 bg-purple-50 text-[#4A4A4A] font-semibold",
        borderTitleDivider: "border-b border-[#4A4A4A]/20 pb-3 mb-4 flex justify-between items-center",
        emptyIcon: "h-10 w-10 animate-pulse text-[#4A4A4A]/50",
        resultsItemActive: "p-3.5 border-2 border-[#4A4A4A] rounded-none bg-[#D4BFFF]/20 opacity-100 text-[#4A4A4A] font-bold",
        resultsItemInactive: "p-3.5 border border-[#4A4A4A]/40 rounded-none bg-white opacity-60 text-[#4A4A4A]/80 font-semibold",
        itemCheckbox: "mt-1 h-3.5 w-3.5 rounded-none accent-[#4A4A4A] border border-[#4A4A4A] bg-white",
        itemInput: "w-full border border-[#4A4A4A] px-2 py-1 rounded-none text-xs bg-white text-[#4A4A4A] focus:ring-1 focus:ring-purple-400 outline-none",
        itemSelectOption: "w-full border border-[#4A4A4A] px-2 py-1 rounded-none text-[10px] bg-white text-[#4A4A4A]",
        itemLabel: "text-[9px] uppercase text-[#4A4A4A]/85 block",
        bottomActionDivider: "pt-3 border-t border-[#4A4A4A]/25 mt-3 space-y-2",
        saveBtn: "w-full font-bold text-xs py-3 rounded-none bg-[#D4BFFF] border-2 border-[#4A4A4A] text-[#4A4A4A] hover:bg-purple-200 cursor-pointer text-center flex items-center justify-center gap-1.5"
      };
    case 'terracotta':
      return {
        leftCard: "bg-[#FCF5EB] border border-[#EADAC9] text-[#2D2825] rounded-2xl p-6 space-y-6 shadow-sm",
        rightCard: "bg-[#FCF5EB] border border-[#EADAC9] text-[#2D2825] rounded-2xl p-6 flex flex-col h-[580px] transition-all duration-500",
        headerText: "text-[#2D2825] text-xs sm:text-sm font-black uppercase tracking-wider flex items-center gap-2",
        headerTextLight: "text-[#2D2825] text-xs font-bold uppercase tracking-wider",
        subtext: "text-[#2D2825]/70 text-xs mt-1",
        btnCameraActive: "p-4 text-center rounded-xl border border-[#E2725B] bg-[#FCF2EA] text-[#E2725B] font-bold",
        btnCameraInactive: "p-4 text-center rounded-xl border border-[#EADAC9] bg-[#FCF2EA] hover:bg-[#ebdcc9]/40 text-[#2D2825] font-bold transition-all",
        btnMicActive: "p-4 text-center rounded-xl border border-rose-350 bg-rose-50 text-rose-500 font-medium animate-pulse",
        btnMicInactive: "p-4 text-center rounded-xl border border-[#EADAC9] bg-[#FCF2EA] hover:bg-[#ebdcc9]/40 text-[#2D2825] font-bold transition-all",
        uploadArea: "p-4 text-center rounded-xl border border-[#EADAC9] bg-[#FCF2EA] hover:bg-[#ebdcc9]/40 text-[#2D2825] font-bold cursor-pointer transition-all",
        textarea: "w-full border border-[#EADAC9] rounded-xl p-3 text-xs outline-none bg-white text-[#2D2825] placeholder-[#beada0] focus:ring-1 focus:ring-[#E2725B]",
        label: "text-xs font-semibold block text-[#2D2825]",
        submitBtn: "font-extrabold text-xs px-4 py-2 rounded-xl bg-[#E2725B] text-white hover:bg-[#d0614a] shadow-sm",
        dividerBox: "pt-4 border-t border-[#EADAC9]/50 space-y-2",
        infoLabel: "text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 text-[#2D2825] hover:text-[#E2725B]",
        presetBtn: "py-1 px-2.5 text-left rounded-lg border border-[#EADAC9]/60 bg-[#FCF2EA] text-[#2D2825] font-semibold text-[10px] hover:bg-[#ebdcc9]/50 transition-all",
        successBox: "mb-4 p-3 border border-emerald-500/20 rounded-xl text-xs flex items-center justify-between gap-2 bg-emerald-50 text-[#2D2825] font-semibold",
        borderTitleDivider: "border-b border-[#EADAC9]/40 pb-3 mb-4 flex justify-between items-center",
        emptyIcon: "h-10 w-10 animate-pulse text-[#E2725B]/40",
        resultsItemActive: "p-3.5 border border-[#EADAC9] rounded-xl bg-[#FCF2EA] opacity-100 text-[#2D2825] font-semibold",
        resultsItemInactive: "p-3.5 border border-[#EADAC9]/50 rounded-xl bg-white/60 opacity-60 text-[#2D2825]/70 font-semibold",
        itemCheckbox: "mt-1 h-3.5 w-3.5 rounded accent-[#E2725B] border border-[#EADAC9] bg-white",
        itemInput: "w-full border border-[#EADAC9] px-2 py-1 rounded-lg text-xs bg-white text-[#2D2825] focus:ring-1 focus:ring-[#E2725B] outline-none",
        itemSelectOption: "w-full border border-[#EADAC9] px-2 py-1 rounded-lg text-[10px] bg-white text-[#2D2825]",
        itemLabel: "text-[9px] uppercase text-[#beada0] font-semibold block",
        bottomActionDivider: "pt-3 border-t border-[#EADAC9]/45 mt-3 space-y-2",
        saveBtn: "w-full font-extrabold text-xs py-3 rounded-xl bg-[#E2725B] text-white hover:bg-[#d0614a] shadow-sm cursor-pointer text-center flex items-center justify-center gap-1.5"
      };
    case 'vivid-ledger':
      return {
        leftCard: "bg-white border border-indigo-100/80 text-slate-900 rounded-2xl p-6 space-y-6 shadow-md",
        rightCard: "bg-white border border-indigo-100/80 text-slate-900 rounded-2xl p-6 flex flex-col h-[580px] transition-all duration-500 shadow-md",
        headerText: "text-slate-900 text-xs sm:text-sm font-bold uppercase tracking-wider flex items-center gap-2",
        headerTextLight: "text-slate-900 text-xs font-bold uppercase tracking-wider",
        subtext: "text-slate-500 text-xs mt-1",
        btnCameraActive: "p-4 text-center rounded-xl border border-rose-500 text-rose-400 font-bold bg-rose-50/50",
        btnCameraInactive: "p-4 text-center rounded-xl border border-emerald-500/15 bg-emerald-50/40 hover:bg-emerald-50 text-emerald-600 font-bold transition-all",
        btnMicActive: "p-4 text-center rounded-xl border border-rose-450 text-rose-550 bg-rose-50 font-medium animate-pulse",
        btnMicInactive: "p-4 text-center rounded-xl border border-indigo-500/15 bg-indigo-50/40 hover:bg-indigo-50 text-indigo-600 font-bold transition-all",
        uploadArea: "p-4 text-center rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-slate-100 text-indigo-600 font-bold cursor-pointer transition-all",
        textarea: "w-full border border-slate-200 rounded-xl p-3 text-xs outline-none bg-slate-50 text-slate-900 placeholder-slate-400 focus:ring-1 focus:ring-indigo-500",
        label: "text-xs font-bold block text-slate-900",
        submitBtn: "font-bold text-xs px-4 py-2 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm",
        dividerBox: "pt-4 border-t border-slate-100 space-y-2",
        infoLabel: "text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 text-slate-600 hover:text-indigo-600",
        presetBtn: "py-1 px-2.5 text-left rounded-lg border border-slate-200 bg-white text-slate-700 font-semibold text-[10px] hover:bg-indigo-50/30 transition-all",
        successBox: "mb-4 p-3 border border-emerald-200 rounded-xl text-xs flex items-center justify-between gap-2 bg-emerald-50 text-emerald-800 font-semibold",
        borderTitleDivider: "border-b border-slate-100 pb-3 mb-4 flex justify-between items-center",
        emptyIcon: "h-10 w-10 animate-pulse text-indigo-400",
        resultsItemActive: "p-3.5 border border-indigo-100 rounded-xl bg-indigo-50/20 opacity-100 text-slate-800 font-semibold",
        resultsItemInactive: "p-3.5 border border-slate-200 rounded-xl bg-slate-50/60 opacity-60 text-slate-500 font-semibold",
        itemCheckbox: "mt-1 h-3.5 w-3.5 rounded accent-indigo-600 border border-slate-300 bg-white",
        itemInput: "w-full border border-slate-200 px-2 py-1 rounded-lg text-xs bg-white text-slate-900 focus:ring-1 focus:ring-indigo-500 outline-none",
        itemSelectOption: "w-full border border-slate-200 px-2 py-1 rounded-lg text-[10px] bg-white text-slate-900",
        itemLabel: "text-[9px] uppercase text-slate-400 block",
        bottomActionDivider: "pt-3 border-t border-slate-100 mt-3 space-y-2",
        saveBtn: "w-full font-bold text-xs py-3 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm cursor-pointer text-center flex items-center justify-center gap-1.5"
      };
    default:
      return {
        leftCard: "bg-[#161B22] border border-slate-800 text-slate-200 rounded-2xl p-6 space-y-6 shadow-xl",
        rightCard: "bg-[#161B22] border border-slate-800 text-slate-200 rounded-2xl p-6 flex flex-col h-[580px] transition-all duration-500 shadow-xl",
        headerText: "text-white text-xs sm:text-sm font-bold uppercase tracking-wider flex items-center gap-2",
        headerTextLight: "text-white text-xs font-bold uppercase tracking-wider",
        subtext: "text-slate-500 text-xs mt-1",
        btnCameraActive: "p-4 text-center rounded-xl border border-rose-500 text-rose-400 font-bold bg-rose-500/10",
        btnCameraInactive: "p-4 text-center rounded-xl border border-emerald-500/20 bg-emerald-500/5 hover:bg-emerald-500/10 text-emerald-400 font-bold transition-all",
        btnMicActive: "p-4 text-center rounded-xl border border-rose-500 text-rose-450 bg-rose-500/10 font-medium animate-pulse",
        btnMicInactive: "p-4 text-center rounded-xl border border-indigo-500/20 bg-indigo-500/5 hover:bg-indigo-500/10 text-indigo-400 font-bold transition-all",
        uploadArea: "p-4 text-center rounded-xl border border-slate-800 bg-slate-900 hover:bg-slate-850 hover:border-slate-705 text-slate-350 font-bold cursor-pointer transition-all",
        textarea: "w-full border border-slate-800 rounded-xl p-3 text-xs outline-none bg-[#0A0B0E] text-slate-200 placeholder-slate-600 focus:ring-1 focus:ring-indigo-500",
        label: "text-xs font-bold block text-slate-300",
        submitBtn: "font-bold text-xs px-4 py-2 rounded-xl bg-emerald-500 text-black hover:bg-emerald-600 shadow",
        dividerBox: "pt-4 border-t border-slate-850 space-y-2",
        infoLabel: "text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 text-slate-405 hover:text-white",
        presetBtn: "py-1 px-2.5 text-left rounded-lg border border-slate-800 bg-slate-900 text-slate-300 font-semibold text-[10px] hover:border-emerald-500/30 transition-all",
        successBox: "mb-4 p-3 border border-emerald-500/30 rounded-xl text-xs flex items-center justify-between gap-2 bg-emerald-500/10 text-emerald-400 font-semibold",
        borderTitleDivider: "border-b border-slate-800 pb-3 mb-4 flex justify-between items-center",
        emptyIcon: "h-10 w-10 animate-pulse text-slate-800",
        resultsItemActive: "p-3.5 border border-emerald-500/30 rounded-xl bg-slate-900/60 opacity-100 text-slate-300 font-semibold",
        resultsItemInactive: "p-3.5 border border-slate-800 rounded-xl bg-slate-900/60 opacity-60 text-slate-505 font-semibold",
        itemCheckbox: "mt-1 h-3.5 w-3.5 rounded accent-emerald-500 border border-slate-700 bg-slate-950",
        itemInput: "w-full border border-slate-800 px-2 py-1 rounded-lg text-xs bg-slate-950/80 text-white focus:ring-1 focus:ring-indigo-500 outline-none",
        itemSelectOption: "w-full border border-slate-800 px-2 py-1 rounded-lg text-[10px] bg-slate-950/80 text-slate-300",
        itemLabel: "text-[9px] uppercase text-slate-500 block",
        bottomActionDivider: "pt-3 border-t border-slate-800 mt-3 space-y-2",
        saveBtn: "w-full font-bold text-xs py-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-black shadow cursor-pointer text-center flex items-center justify-center gap-1.5"
      };
  }
};

export default function App() {
  // Main Navigation state
  const [currentTab, setCurrentTab] = useState<'dashboard' | 'commitments' | 'history' | 'coach' | 'quick-log' | 'settings' | 'account' | 'accounts'>('dashboard');
  const [settingsSubTab, setSettingsSubTab] = useState<'menu' | 'config' | 'trash' | 'distribution' | 'premium_theme' | 'scanner'>('menu');
  const [isCoachFullScreen, setIsCoachFullScreen] = useState(false);
  const [coachViewMode, setCoachViewMode] = useState<'chat' | 'tools'>('chat');
  const [coachingDefaultView, setCoachingDefaultView] = useState<'chat' | 'tools'>('chat');
  const [isLedgerLogExpanded, setIsLedgerLogExpanded] = useState(true);

   // Helper for Navigation Buttons styling (Green with White text for the active tab)
  const getNavButtonClass = (tab: typeof currentTab) => {
    const isActive = currentTab === tab;
    if (theme === 'vivid-ledger') {
      if (isActive) {
        return "w-full flex items-center justify-center lg:justify-between px-2 py-3 lg:px-4 lg:py-3 rounded-2xl text-xs font-black tracking-wide bg-[#6366F1] text-white border-2 border-[#BEF264] shadow-md shrink-0 select-none cursor-pointer scale-105 active:scale-95 transition-transform duration-200";
      }
      return "w-full flex items-center justify-center lg:justify-between px-2 py-3 lg:px-4 lg:py-3 rounded-2xl text-xs font-bold tracking-wide text-slate-700 dark:text-slate-300 border-0 shadow-none hover:bg-[#6366F1]/10 hover:text-[#6366F1] cursor-pointer select-none transition-all duration-200";
    }
    if (theme === 'midnight-pastel') {
      if (isActive) {
        return "w-full flex items-center justify-center lg:justify-between px-2 py-3 lg:px-4 lg:py-3 rounded-[0px] text-xs font-black tracking-wide bg-[#6C5CE7] text-[#FFFFFF] border-2 border-[#72E1D1] shadow-none shrink-0 select-none cursor-pointer";
      }
      return "w-full flex items-center justify-center lg:justify-between px-2 py-3 lg:px-4 lg:py-3 rounded-[0px] text-xs font-bold tracking-wide text-[#E6E1E5]/80 border-0 shadow-none hover:bg-[#6C5CE7]/20 hover:text-white cursor-pointer select-none";
    }
    if (theme === 'cozy-pixel') {
      if (isActive) {
        return "w-full flex items-center justify-center lg:justify-between px-2 py-3 lg:px-4 lg:py-3 rounded-[0px] text-xs font-black tracking-wide bg-[#D4BFFF] text-[#4A4A4A] border-0 shadow-none shrink-0 select-none cursor-pointer";
      }
      return "w-full flex items-center justify-center lg:justify-between px-2 py-3 lg:px-4 lg:py-3 rounded-[0px] text-xs font-bold tracking-wide text-[#4A4A4A] border-0 shadow-none hover:bg-[#4A4A4A]/5 cursor-pointer select-none";
    }
    if (theme === 'neubrutalism') {
      if (isActive) {
        return "w-full flex items-center justify-center lg:justify-between px-2 py-3 lg:px-4 lg:py-3 rounded-[4px] text-xs font-black tracking-wide bg-white text-black border-3 border-black shadow-[4px_4px_0_0_#000] translate-x-[-2px] shrink-0 select-none cursor-pointer";
      }
      return "w-full flex items-center justify-center lg:justify-between px-2 py-3 lg:px-4 lg:py-3 rounded-[4px] text-xs font-bold tracking-wide text-black hover:bg-white hover:border-2 hover:border-black cursor-pointer select-none";
    }
    if (theme === 'terracotta') {
      if (isActive) {
        return "w-full flex items-center justify-center lg:justify-between px-2 py-3 lg:px-4 lg:py-3 rounded-xl text-xs font-black tracking-wide transition-all bg-[#FFF8F4] text-[#1F1B17] shadow-md border-l-4 border-[#1F1B17] shrink-0 select-none cursor-pointer";
      }
      return "w-full flex items-center justify-center lg:justify-between px-2 py-3 lg:px-4 lg:py-3 rounded-xl text-xs font-semibold tracking-wide transition-all text-[#f9ddd5] hover:bg-white/10 hover:text-white cursor-pointer select-none";
    }
    if (isActive) {
      return "w-full flex items-center justify-center lg:justify-between px-2 py-3 lg:px-4 lg:py-3 rounded-xl text-xs font-black tracking-wide transition-all bg-emerald-600 text-white shadow-lg border-l-4 border-emerald-400 shrink-0 select-none cursor-pointer";
    }
    return "w-full flex items-center justify-center lg:justify-between px-2 py-3 lg:px-4 lg:py-3 rounded-xl text-xs font-semibold tracking-wide transition-all text-slate-400 hover:bg-slate-800/40 hover:text-slate-350 hover:text-slate-300 cursor-pointer select-none";
  };

  const getNavIconColor = (tab: typeof currentTab) => {
    const isActive = currentTab === tab;
    if (theme === 'vivid-ledger') {
      return isActive ? 'text-[#BEF264]' : 'text-slate-500 hover:text-[#6366F1]';
    }
    if (theme === 'midnight-pastel') {
      return isActive ? 'text-[#72E1D1]' : 'text-[#B2ACB3]';
    }
    if (theme === 'cozy-pixel') {
      return 'text-[#4A4A4A]';
    }
    if (theme === 'neubrutalism') {
      return 'text-black';
    }
    if (theme === 'terracotta') {
      if (tab === 'quick-log' && isActive) {
        return 'text-[#E2725B]';
      }
      return isActive ? 'text-[#1F1B17]' : 'text-[#f9ddd5]';
    }
    return isActive ? 'text-white' : 'text-slate-400';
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

    const savedAccounts = localStorage.getItem(`aura_user_${guestId}_accounts`);
    const initialAccounts = savedAccounts ? JSON.parse(savedAccounts) : DEFAULT_ACCOUNTS();
    setAccounts(initialAccounts);
    prevAccountsRef.current = initialAccounts;

    const savedDefaultAccount = localStorage.getItem(`aura_user_${guestId}_default_account`) || "all";
    setDefaultAccountId(savedDefaultAccount);
    setFilterAccountId(savedDefaultAccount);
    setFastLogAccountId(savedDefaultAccount !== "all" ? savedDefaultAccount : "primary-wallet");

    const savedTrashLogs = localStorage.getItem(`aura_user_${guestId}_trash_logs`);
    setTrashLogs(savedTrashLogs ? JSON.parse(savedTrashLogs) : []);

    const savedTrashCommitments = localStorage.getItem(`aura_user_${guestId}_trash_commitments`);
    setTrashCommitments(savedTrashCommitments ? JSON.parse(savedTrashCommitments) : []);

    const savedGoals = localStorage.getItem(`aura_user_${guestId}_saving_goals`);
    setSavingGoals(savedGoals ? JSON.parse(savedGoals) : [
      { id: "g1", title: "Proton X50 Car Downpayment", currentAmount: 6000, targetAmount: 15000 },
      { id: "g2", title: "Emergency Cushion Fund Setup", currentAmount: 5500, targetAmount: 10000 },
      { id: "g3", title: "Tokyo Autumn Escape 2026", currentAmount: 2400, targetAmount: 8000 }
    ]);

    const savedTrashGoals = localStorage.getItem(`aura_user_${guestId}_trash_saving_goals`);
    setTrashSavingGoals(savedTrashGoals ? JSON.parse(savedTrashGoals) : []);

    const savedLockedCategories = localStorage.getItem(`aura_user_${guestId}_locked_categories`);
    setLockedCategories(savedLockedCategories ? JSON.parse(savedLockedCategories) : {});

    const savedArchived = localStorage.getItem(`aura_user_${guestId}_archived_categories`);
    setArchivedCategories(savedArchived ? JSON.parse(savedArchived) : []);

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

    const savedMonthlyBudgets = localStorage.getItem(`aura_user_${guestId}_monthly_budgets`);
    setMonthlyBudgets(savedMonthlyBudgets ? JSON.parse(savedMonthlyBudgets) : {});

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

    const savedSource = localStorage.getItem(`aura_user_${guestId}_scanner_default_source_account`) || "";
    setScannerDefaultSourceAccountId(savedSource);
    const savedDest = localStorage.getItem(`aura_user_${guestId}_scanner_default_destination_account`) || "";
    setScannerDefaultDestinationAccountId(savedDest);
    const savedScannerIncome = localStorage.getItem(`aura_user_${guestId}_scanner_default_income_account`) || "";
    setScannerDefaultIncomeAccountId(savedScannerIncome);
    const savedScannerExpense = localStorage.getItem(`aura_user_${guestId}_scanner_default_expense_account`) || "";
    setScannerDefaultExpenseAccountId(savedScannerExpense);
    
    setIsFirebaseLoaded(true);
    setFirebaseSyncing(false);
  };

  const [isFirebaseLoaded, setIsFirebaseLoaded] = useState(false);
  const [firebaseSyncing, setFirebaseSyncing] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [unloggedPastDue, setUnloggedPastDue] = useState<Commitment[]>([]);
  const [showCommitmentAlertModal, setShowCommitmentAlertModal] = useState(false);

  // Helper to load early cached items correctly
  const getCachedItem = (keySuffix: string, fallback: any) => {
    try {
      const savedUserStr = localStorage.getItem("aura_authenticated_user");
      const userId = savedUserStr ? JSON.parse(savedUserStr)?.id : "guest";
      const cached = localStorage.getItem(`aura_user_${userId}_${keySuffix}`);
      return cached ? JSON.parse(cached) : fallback;
    } catch {
      return fallback;
    }
  };

  // State variables synchronized dynamically to the logged in user
  const [incomeSetup, setIncomeSetup] = useState<IncomeSetup>(() => getCachedItem("income_setup", INITIAL_INCOME));
  const [commitments, setCommitments] = useState<Commitment[]>(() => getCachedItem("commitments", INITIAL_COMMITMENTS));
  const [logs, setLogs] = useState<FinanceLog[]>(() => getCachedItem("logs", INITIAL_LOGS));
  const [accounts, setAccounts] = useState<FinancialAccount[]>(() => getCachedItem("accounts", DEFAULT_ACCOUNTS()));
  const prevAccountsRef = useRef<FinancialAccount[]>(accounts);
  
  // Trash/Deleted assets collections states & tracking systems
  const [trashLogs, setTrashLogs] = useState<TrashLog[]>(() => getCachedItem("trash_logs", []));
  const [trashCommitments, setTrashCommitments] = useState<TrashCommitment[]>(() => getCachedItem("trash_commitments", []));
  const prevTrashLogsRef = useRef<TrashLog[]>(trashLogs);
  const prevTrashCommitmentsRef = useRef<TrashCommitment[]>(trashCommitments);
  
  // Lifted saving goals state tracking
  const [savingGoals, setSavingGoals] = useState<SavingGoal[]>(() => getCachedItem("saving_goals", [
    { id: "g1", title: "Proton X50 Car Downpayment", currentAmount: 6000, targetAmount: 15000 },
    { id: "g2", title: "Emergency Cushion Fund Setup", currentAmount: 5500, targetAmount: 10000 },
    { id: "g3", title: "Tokyo Autumn Escape 2026", currentAmount: 2400, targetAmount: 8000 }
  ]));
  const [trashSavingGoals, setTrashSavingGoals] = useState<SavingGoal[]>(() => getCachedItem("trash_saving_goals", []));
  const prevSavingGoalsRef = useRef<SavingGoal[]>(savingGoals);
  const prevTrashSavingGoalsRef = useRef<SavingGoal[]>(trashSavingGoals);

  const [customCategories, setCustomCategories] = useState<string[]>(() => getCachedItem("custom_categories", ["Savings & Emergency Fund", "Food", "Lifestyle / Fun", "Transportation", "Gym / Membership", "Bills"]));
  const [nonPlannedCategories, setNonPlannedCategories] = useState<string[]>(() => getCachedItem("non_planned_categories", ["Lifestyle / Fun"]));
  const [archivedCategories, setArchivedCategories] = useState<string[]>(() => getCachedItem("archived_categories", []));
  const [selectedArchivedCategory, setSelectedArchivedCategory] = useState<string | null>(null);
  const [showDeleteConfirmModal, setShowDeleteConfirmModal] = useState<boolean>(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState<string>("");
  const [recommendations, setRecommendations] = useState<BudgetRecommendation[]>(() => getCachedItem("recommendations", DEFAULT_RECOMMENDATIONS));
  
  // Dynamic monthly budgets state and date trackers
  const [monthlyBudgets, setMonthlyBudgets] = useState<Record<string, BudgetRecommendation[]>>(() => {
    try {
      const savedUserStr = localStorage.getItem("aura_authenticated_user");
      const userId = savedUserStr ? JSON.parse(savedUserStr)?.id : "guest";
      const saved = localStorage.getItem(`aura_user_${userId}_monthly_budgets`);
      if (saved) return JSON.parse(saved);
      const guestSaved = localStorage.getItem("aura_user_guest_monthly_budgets");
      return guestSaved ? JSON.parse(guestSaved) : {};
    } catch {
      return {};
    }
  });
  const [selectedMonth, setSelectedMonth] = useState<number>(() => new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState<number>(() => new Date().getFullYear());
  const [dashboardSubPage, setDashboardSubPage] = useState<'home' | 'summary' | 'matrix' | 'accounts' | 'categories'>('home');
  const [incomeCategories, setIncomeCategories] = useState<IncomeCategory[]>(() => {
    try {
      const savedUserStr = localStorage.getItem("aura_authenticated_user");
      const userId = savedUserStr ? JSON.parse(savedUserStr)?.id : "guest";
      const savedIncs = localStorage.getItem(`aura_user_${userId}_income_categories`);
      if (savedIncs) return JSON.parse(savedIncs);
      const guestSaved = localStorage.getItem("aura_user_guest_income_categories");
      return guestSaved ? JSON.parse(guestSaved) : [
        { name: "Salaries", target: 4500 },
        { name: "Freelance", target: 500 }
      ];
    } catch {
      return [
        { name: "Salaries", target: 4500 },
        { name: "Freelance", target: 500 }
      ];
    }
  });
  const [archiveConfirmCat, setArchiveConfirmCat] = useState<string | null>(null);

  const [coachingAdvice, setCoachingAdvice] = useState<string>(() => {
    try {
      const savedUserStr = localStorage.getItem("aura_authenticated_user");
      const userId = savedUserStr ? JSON.parse(savedUserStr)?.id : "guest";
      const savedAdvice = localStorage.getItem(`aura_user_${userId}_coaching_advice`);
      return savedAdvice ? savedAdvice : DEFAULT_COACHING_ADVICE;
    } catch {
      return DEFAULT_COACHING_ADVICE;
    }
  });
  const [currencySymbol, setCurrencySymbol] = useState<string>(() => {
    try {
      const savedUserStr = localStorage.getItem("aura_authenticated_user");
      const userId = savedUserStr ? JSON.parse(savedUserStr)?.id : "guest";
      const savedCurrency = localStorage.getItem(`aura_user_${userId}_currency_symbol`);
      return savedCurrency ? savedCurrency : "RM";
    } catch {
      return "RM";
    }
  });
  const [customGeminiApiKey, setCustomGeminiApiKey] = useState<string>(() => {
    return localStorage.getItem("aura_custom_gemini_api_key") || "";
  });

  const [useDecimals, setUseDecimals] = useState<boolean>(() => {
    try {
      const savedUserStr = localStorage.getItem("aura_authenticated_user");
      const userId = savedUserStr ? JSON.parse(savedUserStr)?.id : "guest";
      const savedUseDec = localStorage.getItem(`aura_user_${userId}_use_decimals`);
      return savedUseDec !== "false"; // default to true
    } catch {
      return true;
    }
  });

  const handleSetUseDecimals = (val: boolean) => {
    setUseDecimals(val);
    try {
      const savedUserStr = localStorage.getItem("aura_authenticated_user");
      const userId = savedUserStr ? JSON.parse(savedUserStr)?.id : "guest";
      localStorage.setItem(`aura_user_${userId}_use_decimals`, String(val));
    } catch (e) {
      // ignore
    }
  };
  
  // Theme preference state supporting 'dark', 'light', 'system', 'terracotta', 'neubrutalism', 'cozy-pixel', 'midnight-pastel', or 'vivid-ledger'
  const [themePreference, setThemePreference] = useState<'dark' | 'light' | 'system' | 'terracotta' | 'neubrutalism' | 'cozy-pixel' | 'midnight-pastel' | 'vivid-ledger'>(() => {
    const savedPref = localStorage.getItem("aura_theme_preference");
    if (savedPref === "dark" || savedPref === "light" || savedPref === "system" || savedPref === "terracotta" || savedPref === "neubrutalism" || savedPref === "cozy-pixel" || savedPref === "midnight-pastel" || savedPref === "vivid-ledger") {
      return savedPref as 'dark' | 'light' | 'system' | 'terracotta' | 'neubrutalism' | 'cozy-pixel' | 'midnight-pastel' | 'vivid-ledger';
    }
    const guestTheme = localStorage.getItem("aura_user_guest_theme");
    if (guestTheme === "light") return "light";
    if (guestTheme === "terracotta") return "terracotta";
    if (guestTheme === "neubrutalism") return "neubrutalism";
    if (guestTheme === "cozy-pixel") return "cozy-pixel";
    if (guestTheme === "midnight-pastel") return "midnight-pastel";
    if (guestTheme === "vivid-ledger") return "vivid-ledger";
    return "dark";
  });

  // Track currently active resolved theme (helps layout check simple 'dark' | 'light' | 'terracotta' | 'neubrutalism' | 'cozy-pixel' | 'midnight-pastel' | 'vivid-ledger')
  const [theme, setTheme] = useState<'dark' | 'light' | 'terracotta' | 'neubrutalism' | 'cozy-pixel' | 'midnight-pastel' | 'vivid-ledger'>('dark');

  const accStyle = getAccountPageStyles(theme);
  const ledgerStyle = getLedgerLogStyles(theme);
  const scStyle = getScannerThemeStyles(theme);

  const getRecommendationsForMonth = (year: number, month: number): BudgetRecommendation[] => {
    const monthId = `${year}-${String(month + 1).padStart(2, '0')}`;
    let baseBudget: BudgetRecommendation[] = [];
    if (monthlyBudgets[monthId] && monthlyBudgets[monthId].length > 0) {
      baseBudget = monthlyBudgets[monthId];
    } else {
      // Find nearest past month with a budget
      const sortedMonths = Object.keys(monthlyBudgets)
        .filter(m => m < monthId)
        .sort((a, b) => b.localeCompare(a));
      
      baseBudget = sortedMonths.length > 0 && monthlyBudgets[sortedMonths[0]] && monthlyBudgets[sortedMonths[0]].length > 0
        ? monthlyBudgets[sortedMonths[0]]
        : DEFAULT_RECOMMENDATIONS; // fall back to template default recommendations
    }
    
    // Align baseBudget EXACTLY with customCategories to keep user data seamlessly synchronized
    const alignedBudgets = customCategories.map(cat => {
      const existing = baseBudget.find(b => b.category.toLowerCase().trim() === cat.toLowerCase().trim());
      if (existing) {
        return {
          ...existing,
          category: cat // Use the correct spelling/casing from customCategories
        };
      } else {
        return {
          category: cat,
          percentage: 0,
          amount: 0,
          description: `Spending allocation for ${cat}`
        };
      }
    });

    // Handle archived categories: if any are archived, zero their budget
    return alignedBudgets.map(rec => {
      const isArchived = archivedCategories.some(
        c => c.toLowerCase().trim() === rec.category.toLowerCase().trim()
      );
      if (isArchived) {
        return { ...rec, percentage: 0, amount: 0 };
      }
      return rec;
    });
  };

  const handleUpdateRecommendationsForMonth = (year: number, month: number, newRecs: BudgetRecommendation[]) => {
    if (year === selectedYear && month === selectedMonth) {
      setRecommendations(newRecs);
    }
    
    const monthId = `${year}-${String(month + 1).padStart(2, '0')}`;
    const updatedMonthlyBudgets = {
      ...monthlyBudgets,
      [monthId]: newRecs
    };
    setMonthlyBudgets(updatedMonthlyBudgets);
    
    const storageKey = user ? `aura_user_${user.id}_monthly_budgets` : `aura_user_guest_monthly_budgets`;
    localStorage.setItem(storageKey, JSON.stringify(updatedMonthlyBudgets));
    
    if (user && isFirebaseLoaded && !isSandboxMode && !user.id.startsWith("guest_")) {
      const mbRef = doc(db, "users", user.id, "monthly_budgets", monthId);
      setDoc(mbRef, sanitizeForFirestore({
        month: monthId,
        ownerId: user.id,
        recommendations: newRecs,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      })).catch(err => handleFirestoreError(err, OperationType.WRITE, `users/${user.id}/monthly_budgets/${monthId}`));
    }
  };

  const handleUpdateRecommendations = (newRecs: BudgetRecommendation[]) => {
    handleUpdateRecommendationsForMonth(selectedYear, selectedMonth, newRecs);
  };

  // Sync recommendations on selectedMonth / selectedYear date context transitions
  useEffect(() => {
    const currentRecs = getRecommendationsForMonth(selectedYear, selectedMonth);
    if (JSON.stringify(currentRecs) !== JSON.stringify(recommendations)) {
      setRecommendations(currentRecs);
    }
  }, [selectedMonth, selectedYear, monthlyBudgets, archivedCategories, customCategories]);

  // Set the coach view mode to user's pinned/default choice whenever they navigate to Coach tab
  useEffect(() => {
    if (currentTab === 'coach') {
      setCoachViewMode(coachingDefaultView);
    }
  }, [currentTab, coachingDefaultView]);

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
  const handleThemePreferenceChange = (newPref: 'dark' | 'light' | 'system' | 'terracotta' | 'neubrutalism' | 'cozy-pixel' | 'midnight-pastel' | 'vivid-ledger') => {
    setThemePreference(newPref);
    localStorage.setItem("aura_theme_preference", newPref);
    
    if (user) {
      localStorage.setItem(`aura_user_${user.id}_theme_preference`, newPref);
      if (!isSandboxMode && !user.id.startsWith("guest_")) {
        setDoc(doc(db, "users", user.id), { themePreference: newPref }, { merge: true })
          .catch(err => handleFirestoreError(err, OperationType.WRITE, `users/${user.id}`));
      }
    }
    
    let resolved: 'dark' | 'light' | 'terracotta' | 'neubrutalism' | 'cozy-pixel' | 'midnight-pastel' | 'vivid-ledger' = 'dark';
    if (newPref === 'system') {
      resolved = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    } else {
      resolved = newPref;
    }
    setTheme(resolved);

    let toastText = "";
    if (newPref === "dark") toastText = "shifted to Midnight Obsidian mode";
    else if (newPref === "light") toastText = "shifted to Frosted Glassmorphic light mode";
    else if (newPref === "terracotta") toastText = "shifted to Terracotta Zen premium theme";
    else if (newPref === "neubrutalism") toastText = "shifted to Neubrutalism premium theme";
    else if (newPref === "cozy-pixel") toastText = "shifted to Cozy Pastel Pixel Art premium theme";
    else if (newPref === "midnight-pastel") toastText = "shifted to Night Pastel (Midnight Journey) premium theme";
    else if (newPref === "vivid-ledger") toastText = "shifted to Vivid Ledger premium theme";
    else toastText = "synced dynamically with system device theme preference";
    showToast(`Visual theme ${toastText}`, "success");
  };

    // Sync PWA status bar meta theme & classList dynamically
  useEffect(() => {
    const metaThemeColor = document.querySelector('meta[name="theme-color"]');
    if (metaThemeColor) {
      metaThemeColor.setAttribute('content', theme === 'dark' ? '#101418' : theme === 'terracotta' ? '#FFF8F4' : theme === 'cozy-pixel' ? '#F8F9FA' : theme === 'midnight-pastel' ? '#050508' : theme === 'vivid-ledger' ? '#F9F9FF' : '#F8FAFC');
    }

    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light', 'terracotta', 'neubrutalism', 'cozy-pixel', 'midnight-pastel', 'vivid-ledger');
    } else if (theme === 'terracotta') {
      document.documentElement.classList.add('terracotta');
      document.documentElement.classList.remove('dark', 'light', 'neubrutalism', 'cozy-pixel', 'midnight-pastel', 'vivid-ledger');
    } else if (theme === 'neubrutalism') {
      document.documentElement.classList.add('neubrutalism');
      document.documentElement.classList.remove('dark', 'light', 'terracotta', 'cozy-pixel', 'midnight-pastel', 'vivid-ledger');
    } else if (theme === 'cozy-pixel') {
      document.documentElement.classList.add('cozy-pixel');
      document.documentElement.classList.remove('dark', 'light', 'terracotta', 'neubrutalism', 'midnight-pastel', 'vivid-ledger');
    } else if (theme === 'midnight-pastel') {
      document.documentElement.classList.add('dark', 'midnight-pastel');
      document.documentElement.classList.remove('light', 'terracotta', 'neubrutalism', 'cozy-pixel', 'vivid-ledger');
    } else if (theme === 'vivid-ledger') {
      document.documentElement.classList.add('vivid-ledger');
      document.documentElement.classList.remove('dark', 'light', 'terracotta', 'neubrutalism', 'cozy-pixel', 'midnight-pastel');
    } else {
      document.documentElement.classList.add('light');
      document.documentElement.classList.remove('dark', 'terracotta', 'neubrutalism', 'cozy-pixel', 'midnight-pastel', 'vivid-ledger');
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

  // User preference for Frosted Glass transparency (card background styling)
  const [enableGlassTransparency, setEnableGlassTransparency] = useState<boolean>(() => {
    return localStorage.getItem("aura_glass_transparency") !== "false";
  });

  const handleToggleGlassTransparency = (val: boolean) => {
    setEnableGlassTransparency(val);
    localStorage.setItem("aura_glass_transparency", val ? "true" : "false");
    showToast(`Frosted Glass transparency is now ${val ? "enabled (translucent)" : "disabled (opaque)"}.`, "info");
  };


  // Custom states for Manual Plan Distribution Customizer
  const [lockedCategories, setLockedCategories] = useState<Record<string, boolean>>({});
  const [autoBalanceOnChange, setAutoBalanceOnChange] = useState<boolean>(true);

  // States for AI recommendation confirmations and caching
  const [isProposedCategoriesModalOpen, setIsProposedCategoriesModalOpen] = useState(false);
  const [isPendingPercentagesModalOpen, setIsPendingPercentagesModalOpen] = useState(false);
  const [cachedAiResponse, setCachedAiResponse] = useState<{
    totalCommitments: number;
    disposableIncome: number;
    categories: BudgetRecommendation[];
    proposedAdditionalCategories: BudgetRecommendation[];
    coachingAdvice: string;
  } | null>(null);

  // Compute total monthly fixed obligations (from active commitments) and its percentage representation
  const totalFixedObligations = commitments
    .filter(c => c.isEnabled)
    .reduce((sum, c) => sum + getNormalizedMonthlyRate(c.amount, c.frequency), 0);

  const fixedObligationsPct = incomeSetup.totalMonthlyIncome > 0
    ? parseFloat(((totalFixedObligations / incomeSetup.totalMonthlyIncome) * 100).toFixed(2))
    : 0;

  // Compute total monthly saving goals budget (exclude envelope, so saving_treatment === 'savings')
  const totalSavingGoalsBudget = (savingGoals || [])
    .filter(g => !g.isDeleted && !g.isArchived && g.saving_treatment === 'savings')
    .reduce((sum, g) => sum + g.targetAmount, 0);

  const savingGoalsPct = incomeSetup.totalMonthlyIncome > 0
    ? parseFloat(((totalSavingGoalsBudget / incomeSetup.totalMonthlyIncome) * 100).toFixed(2))
    : 0;

  // Compute total monthly envelope budget (exclude savings, so saving_treatment === 'history')
  const totalEnvelopeBudget = (savingGoals || [])
    .filter(g => !g.isDeleted && !g.isArchived && g.saving_treatment === 'history')
    .reduce((sum, g) => sum + g.targetAmount, 0);

  const envelopePct = incomeSetup.totalMonthlyIncome > 0
    ? parseFloat(((totalEnvelopeBudget / incomeSetup.totalMonthlyIncome) * 100).toFixed(2))
    : 0;

  // Helper to retrieve current exclusion settings from localStorage
  const getExclusionSettings = () => {
    let excludeFixedObligations = false;
    let excludeSavingGoals = false;
    let excludeEnvelopeBudgets = false;
    let excludedCategories: Record<string, boolean> = {};

    try {
      excludeFixedObligations = localStorage.getItem("aura_exclude_fixed_obligations") === "true";
    } catch {}
    try {
      excludeSavingGoals = localStorage.getItem("aura_exclude_saving_goals") === "true";
    } catch {}
    try {
      excludeEnvelopeBudgets = localStorage.getItem("aura_exclude_envelope_budgets") === "true";
    } catch {}
    try {
      const stored = localStorage.getItem("aura_excluded_categories");
      if (stored) excludedCategories = JSON.parse(stored);
    } catch {}

    return {
      excludeFixedObligations,
      excludeSavingGoals,
      excludeEnvelopeBudgets,
      excludedCategories
    };
  };

  // Combined baseline locked obligations (Fixed commitments + Saving goals + Envelope budgets)
  const lockedObligationsPct = parseFloat((fixedObligationsPct + savingGoalsPct + envelopePct).toFixed(2));

  // Core math engine to auto balance remaining categories to keep total exactly 100%
  const autoBalanceUnlocked = (
    targetIdx?: number, 
    optionalList?: BudgetRecommendation[], 
    customExclusions?: {
      excludeFixedObligations?: boolean;
      excludeSavingGoals?: boolean;
      excludeEnvelopeBudgets?: boolean;
      excludedCategories?: Record<string, boolean>;
    }
  ) => {
    let listToProcess = optionalList ? [...optionalList] : [...recommendations];
    
    // Read exclusions from customExclusions or localStorage
    const savedExclusions = getExclusionSettings();
    const excludeFixed = customExclusions?.excludeFixedObligations ?? savedExclusions.excludeFixedObligations;
    const excludeSaving = customExclusions?.excludeSavingGoals ?? savedExclusions.excludeSavingGoals;
    const excludeEnvelope = customExclusions?.excludeEnvelopeBudgets ?? savedExclusions.excludeEnvelopeBudgets;
    const excludedCats = customExclusions?.excludedCategories ?? savedExclusions.excludedCategories;

    const effFixedPct = excludeFixed ? 0 : fixedObligationsPct;
    const effSavingPct = excludeSaving ? 0 : savingGoalsPct;
    const effEnvelopePct = excludeEnvelope ? 0 : envelopePct;
    const effectiveObligationsPct = parseFloat((effFixedPct + effSavingPct + effEnvelopePct).toFixed(2));

    // First: ensure any excluded category has 0 percentage and 0 amount in the list
    let updated = listToProcess.map((r) => {
      if (excludedCats[r.category]) {
        return { ...r, percentage: 0, amount: 0 };
      }
      return { ...r };
    });

    // Evaluate locked items and targets ONLY for INCLUDED (non-excluded) categories
    let scaleList = updated.map((r, i) => {
      const isCatExcluded = !!excludedCats[r.category];
      const isLocked = !isCatExcluded && (!!lockedCategories[r.category] || (targetIdx !== undefined && i === targetIdx));
      return {
        index: i,
        category: r.category,
        percentage: r.percentage,
        isExcluded: isCatExcluded,
        isLocked
      };
    });
    
    // Sum locked percentage only for included categories
    let lockedSum = scaleList
      .filter(x => !x.isExcluded && x.isLocked)
      .reduce((sum, x) => sum + x.percentage, 0);
      
    let unlockedItems = scaleList.filter(x => !x.isExcluded && !x.isLocked);
    
    // If all non-excluded items are considered locked, treat none of them as locked except targetIdx
    if (unlockedItems.length === 0) {
      scaleList = updated.map((r, i) => {
        const isCatExcluded = !!excludedCats[r.category];
        const isLocked = !isCatExcluded && (targetIdx !== undefined && i === targetIdx);
        return {
          index: i,
          category: r.category,
          percentage: r.percentage,
          isExcluded: isCatExcluded,
          isLocked
        };
      });
      lockedSum = scaleList
        .filter(x => !x.isExcluded && x.isLocked)
        .reduce((sum, x) => sum + x.percentage, 0);
      unlockedItems = scaleList.filter(x => !x.isExcluded && !x.isLocked);
    }
    
    // Still no unlocked items?
    if (unlockedItems.length === 0) {
      const activeItems = scaleList.filter(x => !x.isExcluded);
      if (activeItems.length > 0) {
        const remainingPct = Math.max(0, parseFloat((100 - effectiveObligationsPct).toFixed(2)));
        const firstIdx = activeItems[0].index;
        updated[firstIdx] = {
          ...updated[firstIdx],
          percentage: remainingPct,
          amount: parseFloat(((remainingPct / 100) * incomeSetup.totalMonthlyIncome).toFixed(2))
        };
        setRecommendations(updated);
      } else {
        setRecommendations(updated);
      }
      return;
    }
    
    const poolToDistribute = parseFloat((100 - effectiveObligationsPct - lockedSum).toFixed(2));
    
    if (poolToDistribute <= 0) {
      // If locked categories + effective obligations exceed or equal 100%, unlocked items get 0%
      unlockedItems.forEach(item => {
        updated[item.index] = {
          ...updated[item.index],
          percentage: 0,
          amount: 0
        };
      });
      
      // Scale down locked non-excluded items proportionally to fit the remaining budget space
      const totalAllocated = updated.reduce((sum, r) => (excludedCats[r.category] ? sum : sum + r.percentage), 0) + effectiveObligationsPct;
      if (totalAllocated > 100) {
        const remainingSpace = Math.max(0, 100 - effectiveObligationsPct);
        const recsAllocatedSum = updated.reduce((sum, r) => (excludedCats[r.category] ? sum : sum + r.percentage), 0);
        const scaleFactor = recsAllocatedSum > 0 ? (remainingSpace / recsAllocatedSum) : 0;
        updated = updated.map(r => {
          if (excludedCats[r.category]) return { ...r, percentage: 0, amount: 0 };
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
        // If all unlocked were 0%, distribute evenly among unlocked items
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
    const totalAllocated = parseFloat((
      updated.reduce((sum, r) => (excludedCats[r.category] ? sum : sum + r.percentage), 0) + effectiveObligationsPct
    ).toFixed(2));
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

  const handlePercentageChange = (
    idx: number, 
    newPctRaw: number,
    customExclusions?: {
      excludeFixedObligations?: boolean;
      excludeSavingGoals?: boolean;
      excludeEnvelopeBudgets?: boolean;
      excludedCategories?: Record<string, boolean>;
    }
  ) => {
    const list = [...recommendations];
    const rec = list[idx];
    if (lockedCategories[rec.category]) return; // locked category cannot be edited manually

    const savedExclusions = getExclusionSettings();
    const excludeFixed = customExclusions?.excludeFixedObligations ?? savedExclusions.excludeFixedObligations;
    const excludeSaving = customExclusions?.excludeSavingGoals ?? savedExclusions.excludeSavingGoals;
    const excludeEnvelope = customExclusions?.excludeEnvelopeBudgets ?? savedExclusions.excludeEnvelopeBudgets;
    const excludedCats = customExclusions?.excludedCategories ?? savedExclusions.excludedCategories;

    // If this category itself is excluded, its percentage remains 0
    if (excludedCats[rec.category]) {
      list[idx] = { ...rec, percentage: 0, amount: 0 };
      setRecommendations(list);
      return;
    }

    const effFixed = excludeFixed ? 0 : fixedObligationsPct;
    const effSaving = excludeSaving ? 0 : savingGoalsPct;
    const effEnvelope = excludeEnvelope ? 0 : envelopePct;
    const effectiveObligationsPct = parseFloat((effFixed + effSaving + effEnvelope).toFixed(2));
    
    // Clamp between 0 and 100
    let newPct = parseFloat(Math.max(0, Math.min(100, newPctRaw)).toFixed(2)) || 0;
    
    // Limit newPct so that sum of other locked non-excluded categories + effectiveObligationsPct + current edit doesn't exceed 100
    const sumOfOtherLocked = list
      .filter((r, i) => i !== idx && !excludedCats[r.category] && !!lockedCategories[r.category])
      .reduce((sum, r) => sum + r.percentage, 0);
      
    newPct = Math.max(0, Math.min(newPct, parseFloat((100 - sumOfOtherLocked - effectiveObligationsPct).toFixed(2))));
    
    list[idx] = {
      ...rec,
      percentage: newPct,
      amount: parseFloat(((newPct / 100) * incomeSetup.totalMonthlyIncome).toFixed(2))
    };
    
    if (autoBalanceOnChange) {
      autoBalanceUnlocked(idx, list, {
        excludeFixedObligations: excludeFixed,
        excludeSavingGoals: excludeSaving,
        excludeEnvelopeBudgets: excludeEnvelope,
        excludedCategories: excludedCats
      });
    } else {
      setRecommendations(list);
    }
  };

  const handleUpdateCategoryDetails = (
    idx: number, 
    newName: string, 
    newPctRaw: number,
    customExclusions?: {
      excludeFixedObligations?: boolean;
      excludeSavingGoals?: boolean;
      excludeEnvelopeBudgets?: boolean;
      excludedCategories?: Record<string, boolean>;
    }
  ) => {
    const list = [...recommendations];
    if (idx < 0 || idx >= list.length) return;
    const rec = list[idx];
    const oldName = rec.category;
    const trimmedNew = newName.trim();
    const hasNameChange = trimmedNew && trimmedNew !== oldName;

    // 1. Rename other state dependencies if name has changed
    let updatedName = oldName;
    if (hasNameChange) {
      setCustomCategories(prev => prev.map(cat => cat === oldName ? trimmedNew : cat));
      setLogs(prev => prev.map(log => log.category === oldName ? { ...log, category: trimmedNew } : log));
      setLockedCategories(prev => {
        if (prev[oldName] !== undefined) {
          const updatedLocked = { ...prev };
          updatedLocked[trimmedNew] = updatedLocked[oldName];
          delete updatedLocked[oldName];
          return updatedLocked;
        }
        return prev;
      });
      updatedName = trimmedNew;
    }

    const savedExclusions = getExclusionSettings();
    const excludeFixed = customExclusions?.excludeFixedObligations ?? savedExclusions.excludeFixedObligations;
    const excludeSaving = customExclusions?.excludeSavingGoals ?? savedExclusions.excludeSavingGoals;
    const excludeEnvelope = customExclusions?.excludeEnvelopeBudgets ?? savedExclusions.excludeEnvelopeBudgets;
    const excludedCats = customExclusions?.excludedCategories ?? savedExclusions.excludedCategories;

    // 2. Perform percentage calculation if NOT locked or excluded
    if (lockedCategories[oldName] || excludedCats[updatedName]) {
      list[idx] = {
        ...rec,
        category: updatedName,
        percentage: excludedCats[updatedName] ? 0 : rec.percentage,
        amount: excludedCats[updatedName] ? 0 : rec.amount
      };
      setRecommendations(list);
    } else {
      const effFixed = excludeFixed ? 0 : fixedObligationsPct;
      const effSaving = excludeSaving ? 0 : savingGoalsPct;
      const effEnvelope = excludeEnvelope ? 0 : envelopePct;
      const effectiveObligationsPct = parseFloat((effFixed + effSaving + effEnvelope).toFixed(2));

      let newPct = parseFloat(Math.max(0, Math.min(100, newPctRaw)).toFixed(4)) || 0;
      const sumOfOtherLocked = list
        .filter((r, i) => i !== idx && !excludedCats[r.category] && !!lockedCategories[r.category])
        .reduce((sum, r) => sum + r.percentage, 0);

      newPct = Math.max(0, Math.min(newPct, parseFloat((100 - sumOfOtherLocked - effectiveObligationsPct).toFixed(4))));

      list[idx] = {
        ...rec,
        category: updatedName,
        percentage: newPct,
        amount: parseFloat(((newPct / 100) * incomeSetup.totalMonthlyIncome).toFixed(2))
      };

      if (autoBalanceOnChange) {
        autoBalanceUnlocked(idx, list, {
          excludeFixedObligations: excludeFixed,
          excludeSavingGoals: excludeSaving,
          excludeEnvelopeBudgets: excludeEnvelope,
          excludedCategories: excludedCats
        });
      } else {
        setRecommendations(list);
      }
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
  const [selectedScannerFile, setSelectedScannerFile] = useState<{ file: File; base64: string; name: string; size: number; mimeType: string } | null>(null);
  const [scannerCustomNotes, setScannerCustomNotes] = useState<string>("");

  // --- Quick Scanner Browser Camera ---
  const [scannerCameraActive, setScannerCameraActive] = useState(false);
  const [scannerStream, setScannerStream] = useState<MediaStream | null>(null);
  const [scannerScanStatus, setScannerScanStatus] = useState<string | null>(null);
  const scannerVideoRef = React.useRef<HTMLVideoElement | null>(null);
  const scannerCanvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const scannerSpeechRef = React.useRef<any>(null);
  const [scanSuccessMessage, setScanSuccessMessage] = useState<string | null>(null);
  const [isSimulationCollapsed, setIsSimulationCollapsed] = useState(true);
  const [activeSmartToolTab, setActiveSmartToolTab] = useState<'calc' | 'currency' | 'splitter'>('calc');
  const resultPanelRef = React.useRef<HTMLDivElement | null>(null);

  // Log History Page State: Search & Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [filterMonth, setFilterMonth] = useState("");
  const [filterYear, setFilterYear] = useState("");
  const [filterDate, setFilterDate] = useState("");
  const [sortBy, setSortBy] = useState<"newest" | "oldest">("newest");
  const [showFilters, setShowFilters] = useState(false);
  const [filterType, setFilterType] = useState<"all" | "income" | "expense" | "transfer">("all");
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterAccountId, setFilterAccountId] = useState("all");
  const [defaultAccountId, setDefaultAccountId] = useState("all");
  const [scannerDefaultSourceAccountId, setScannerDefaultSourceAccountId] = useState("");
  const [scannerDefaultDestinationAccountId, setScannerDefaultDestinationAccountId] = useState("");
  const [scannerDefaultIncomeAccountId, setScannerDefaultIncomeAccountId] = useState("");
  const [scannerDefaultExpenseAccountId, setScannerDefaultExpenseAccountId] = useState("");

  // Editing state for Logs Ledger
  const [editingLog, setEditingLog] = useState<FinanceLog | null>(null);

  // Manual fastlogger overlay on Dashboard
  const [showFastLogForm, setShowFastLogForm] = useState(false);
  const [showCalculatorModal, setShowCalculatorModal] = useState(false);
  const [fastLogAmount, setFastLogAmount] = useState("");
  const [fastLogType, setFastLogType] = useState<'income' | 'expense' | 'transfer'>('expense');
  const [fastLogCat, setFastLogCat] = useState("Food");
  const [fastLogDesc, setFastLogDesc] = useState("");
  const [fastLogMethod, setFastLogMethod] = useState("Cash");
  const [fastLogAccountId, setFastLogAccountId] = useState("primary-wallet");
  const [fastLogExcludeFromBudget, setFastLogExcludeFromBudget] = useState(false);
  const [transferSourceId, setTransferSourceId] = useState("");
  const [transferDestId, setTransferDestId] = useState("");
  const [transferAmountVal, setTransferAmountVal] = useState("");
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [transferDate, setTransferDate] = useState(() => {
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  });

  // Advanced Entry, Quick Tag Configurations and Scrolling states
  const [fastLogDate, setFastLogDate] = useState(() => {
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  });
  const [showAdvancedDetails, setShowAdvancedDetails] = useState(false);
  const [isFabVisible, setIsFabVisible] = useState(true);
  const [isMobileScreen, setIsMobileScreen] = useState(false);
  const scrollTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const [suggestionDescTags, setSuggestionDescTags] = useState<string[]>(["Coffee", "Drinks", "Lunch", "Dinner", "Breakfast", "Groceries", "Snack", "Cinema"]);
  const [suggestionPriceTags, setSuggestionPriceTags] = useState<string[]>(["RM5", "RM10", "RM15", "RM20"]);
  const [defaultEntryCategory, setDefaultEntryCategory] = useState("Food");
  const [defaultPaymentMethod, setDefaultPaymentMethod] = useState("Cash");

  const amountInputRef = useRef<HTMLInputElement | null>(null);

  // Load user settings when user updates
  useEffect(() => {
    const keyPrefix = user ? `aura_user_${user.id}` : "aura_user_guest";
    
    // Description tags
    const savedDesc = localStorage.getItem(`${keyPrefix}_suggestion_desc_tags`);
    if (savedDesc) {
      try {
        setSuggestionDescTags(JSON.parse(savedDesc));
      } catch {
        // ignore
      }
    } else {
      setSuggestionDescTags(["Coffee", "Drinks", "Lunch", "Dinner", "Breakfast", "Groceries", "Snack", "Cinema"]);
    }

    // Price tags
    const savedPrice = localStorage.getItem(`${keyPrefix}_suggestion_price_tags`);
    if (savedPrice) {
      try {
        setSuggestionPriceTags(JSON.parse(savedPrice));
      } catch {
        // ignore
      }
    } else {
      setSuggestionPriceTags(["RM5", "RM10", "RM15", "RM20"]);
    }

    // Default category
    const savedCat = localStorage.getItem(`${keyPrefix}_default_entry_category`);
    if (savedCat) {
      setDefaultEntryCategory(savedCat);
      setFastLogCat(savedCat);
    } else {
      setDefaultEntryCategory("Food");
      setFastLogCat("Food");
    }

    // Default payment method
    const savedMethod = localStorage.getItem(`${keyPrefix}_default_payment_method`);
    if (savedMethod) {
      setDefaultPaymentMethod(savedMethod);
      setFastLogMethod(savedMethod);
    } else {
      setDefaultPaymentMethod("Cash");
      setFastLogMethod("Cash");
    }
  }, [user]);

  // Sync suggestion configurations
  useEffect(() => {
    const keyPrefix = user ? `aura_user_${user.id}` : "aura_user_guest";
    localStorage.setItem(`${keyPrefix}_suggestion_desc_tags`, JSON.stringify(suggestionDescTags));
    localStorage.setItem(`${keyPrefix}_suggestion_price_tags`, JSON.stringify(suggestionPriceTags));
    localStorage.setItem(`${keyPrefix}_default_entry_category`, defaultEntryCategory);
    localStorage.setItem(`${keyPrefix}_default_payment_method`, defaultPaymentMethod);
  }, [suggestionDescTags, suggestionPriceTags, defaultEntryCategory, defaultPaymentMethod, user]);

  // Device scale check
  useEffect(() => {
    if (typeof window !== "undefined") {
      const checkMobile = () => {
        setIsMobileScreen(window.innerWidth < 640);
      };
      checkMobile();
      window.addEventListener("resize", checkMobile);
      return () => window.removeEventListener("resize", checkMobile);
    }
  }, []);

  // Autofocus focus on modal opening
  useEffect(() => {
    if (showFastLogForm) {
      setFastLogCat(defaultEntryCategory);
      setFastLogAmount("");
      setFastLogDesc("");
      setFastLogType("expense");
      setFastLogMethod(defaultPaymentMethod);
      
      const d = new Date();
      const pad = (n: number) => String(n).padStart(2, '0');
      const currentDateTimeLocal = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
      setFastLogDate(currentDateTimeLocal);

      setShowAdvancedDetails(false);

      const t = setTimeout(() => {
        amountInputRef.current?.focus();
      }, 150);
      return () => clearTimeout(t);
    }
  }, [showFastLogForm, defaultEntryCategory]);

  // Clean scrolling timer
  useEffect(() => {
    return () => {
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
      }
    };
  }, []);

  const [isGeneratingAI, setIsGeneratingAI] = useState(false);

  // Custom non-blocking modal, toast and alert states
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "info" } | null>(null);
  const [confirmModal, setConfirmModal] = useState<{ isOpen: boolean; title: string; message: string; onConfirm: () => void } | null>(null);
  const [showCoachPrivacyAlert, setShowCoachPrivacyAlert] = useState(true);
  const [showSearchGroundBar, setShowSearchGroundBar] = useState(true);

  // Dynamic Prompt Shortcuts for AI Coach topics
  const [coachShortcuts, setCoachShortcuts] = useState<Array<{ id: string; label: string; prompt: string }>>(() => {
    try {
      const saved = localStorage.getItem("coachShortcuts");
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.warn("Failed to load coachShortcuts:", e);
    }
    return [
      { id: "1", label: "How can I save more money?", prompt: "How can I save more money this month with RM4500 income?" },
      { id: "2", label: "Am I overspending on food?", prompt: "Do I overspend on food based on my logged expenses?" },
      { id: "3", label: "What emergency fund amount should I have?", prompt: "What is my safe emergency fund amount based on commitments?" },
      { id: "4", label: "How do I reduce subscription costs?", prompt: "How do I reduce premium subscriptions expenses?" }
    ];
  });

  useEffect(() => {
    try {
      localStorage.setItem("coachShortcuts", JSON.stringify(coachShortcuts));
    } catch (e) {
      console.warn("Failed to save coachShortcuts:", e);
    }
  }, [coachShortcuts]);

  const [isShortcutModalOpen, setIsShortcutModalOpen] = useState(false);
  const [editingShortcut, setEditingShortcut] = useState<{ id?: string; label: string; prompt: string } | null>(null);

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

  const prevLogsRef = useRef<FinanceLog[]>(logs);
  const prevCommitmentsRef = useRef<Commitment[]>(commitments);
  const prevRecsRef = useRef<BudgetRecommendation[]>(recommendations);

  // Auto-dismiss custom toast messages after 4 seconds
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => {
        setToast(null);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  // Set isSimulationCollapsed based on screen width on mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      setIsSimulationCollapsed(window.innerWidth < 768);
    }
  }, []);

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
          let fetchedGoals: SavingGoal[] = [
            { id: "g1", title: "Proton X50 Car Downpayment", currentAmount: 6000, targetAmount: 15000 },
            { id: "g2", title: "Emergency Cushion Fund Setup", currentAmount: 5500, targetAmount: 10000 },
            { id: "g3", title: "Tokyo Autumn Escape 2026", currentAmount: 2400, targetAmount: 8000 }
          ];
          let fetchedTrashGoals: SavingGoal[] = [];
          let fetchedLockedCategories: Record<string, boolean> = {};
          let fetchedCategories = ["Savings & Emergency Fund", "Food", "Lifestyle / Fun", "Transportation", "Gym / Membership", "Bills"];
          let fetchedIncomeCategories = [
            { name: "Salaries", target: 4500 },
            { name: "Freelance", target: 500 }
          ];
          let fetchedArchived: string[] = [];
          let fetchedNonPlanned = ["Lifestyle / Fun"];
          let fetchedRecs = DEFAULT_RECOMMENDATIONS;
          let fetchedAdvice = DEFAULT_COACHING_ADVICE;
          let fetchedCurrencySymbol = "RM";
          let fetchedTheme: 'dark' | 'light' | 'terracotta' | 'neubrutalism' | 'cozy-pixel' | 'midnight-pastel' | 'vivid-ledger' = 'dark';
          let fetchedThemePref: 'dark' | 'light' | 'system' | 'terracotta' | 'neubrutalism' | 'cozy-pixel' | 'midnight-pastel' | 'vivid-ledger' = 'dark';
          let fetchedMonthlyBudgets: Record<string, BudgetRecommendation[]> = {};
          let fetchedAccounts: FinancialAccount[] = DEFAULT_ACCOUNTS();
          let fetchedHistory = [
            { id: "1", sender: "assistant" as const, text: `Hello! I am Jordan, your personal financial coach. I have evaluated your profile. Ask me how to optimize your lifestyle spend or reduce monthly overhead!`, timestamp: new Date().toLocaleTimeString() }
          ];

          let fetchedDefaultAccount = "all";
          let fetchedCoachingDefaultView: 'chat' | 'tools' = 'chat';

          // Pre-populate fetched variables with local guest data (including all historical transfers and logs) prior to Firestore load/creation
          const guestIncome = localStorage.getItem("aura_user_guest_income_setup");
          if (guestIncome) { try { fetchedIncome = JSON.parse(guestIncome); } catch {} }

          const guestCategories = localStorage.getItem("aura_user_guest_custom_categories");
          if (guestCategories) { try { fetchedCategories = JSON.parse(guestCategories); } catch {} }

          const guestIncomeCategories = localStorage.getItem("aura_user_guest_income_categories");
          if (guestIncomeCategories) { try { fetchedIncomeCategories = JSON.parse(guestIncomeCategories); } catch {} }

          const guestArchived = localStorage.getItem("aura_user_guest_archived_categories");
          if (guestArchived) { try { fetchedArchived = JSON.parse(guestArchived); } catch {} }

          const guestNonPlanned = localStorage.getItem("aura_user_guest_non_planned_categories");
          if (guestNonPlanned) { try { fetchedNonPlanned = JSON.parse(guestNonPlanned); } catch {} }

          const guestCoaching = localStorage.getItem("aura_user_guest_coaching_advice");
          if (guestCoaching) { fetchedAdvice = guestCoaching; }

          const guestHistory = localStorage.getItem("aura_user_guest_chat_history");
          if (guestHistory) { try { fetchedHistory = JSON.parse(guestHistory); } catch {} }

          const guestSymbol = localStorage.getItem("aura_user_guest_currency_symbol");
          if (guestSymbol) { fetchedCurrencySymbol = guestSymbol; }

          const guestThemeKey = localStorage.getItem("aura_user_guest_theme");
          if (guestThemeKey && (guestThemeKey === 'light' || guestThemeKey === 'dark' || guestThemeKey === 'terracotta' || guestThemeKey === 'neubrutalism' || guestThemeKey === 'cozy-pixel' || guestThemeKey === 'midnight-pastel' || guestThemeKey === 'vivid-ledger')) {
            fetchedTheme = guestThemeKey as any;
          }

          const guestThemePref = localStorage.getItem("aura_theme_preference");
          if (guestThemePref && (guestThemePref === 'light' || guestThemePref === 'dark' || guestThemePref === 'system' || guestThemePref === 'terracotta' || guestThemePref === 'neubrutalism' || guestThemePref === 'cozy-pixel' || guestThemePref === 'midnight-pastel' || guestThemePref === 'vivid-ledger')) {
            fetchedThemePref = guestThemePref as any;
          }

          const guestDefaultAcc = localStorage.getItem("aura_user_guest_default_account");
          if (guestDefaultAcc) { fetchedDefaultAccount = guestDefaultAcc; }

          let fetchedScannerDefaultSourceAccountId = "";
          let fetchedScannerDefaultDestinationAccountId = "";
          let fetchedScannerDefaultIncomeAccountId = "";
          let fetchedScannerDefaultExpenseAccountId = "";

          const guestScannerSource = localStorage.getItem("aura_user_guest_scanner_default_source_account");
          if (guestScannerSource) { fetchedScannerDefaultSourceAccountId = guestScannerSource; }
          const guestScannerDest = localStorage.getItem("aura_user_guest_scanner_default_destination_account");
          if (guestScannerDest) { fetchedScannerDefaultDestinationAccountId = guestScannerDest; }
          const guestScannerIncome = localStorage.getItem("aura_user_guest_scanner_default_income_account");
          if (guestScannerIncome) { fetchedScannerDefaultIncomeAccountId = guestScannerIncome; }
          const guestScannerExpense = localStorage.getItem("aura_user_guest_scanner_default_expense_account");
          if (guestScannerExpense) { fetchedScannerDefaultExpenseAccountId = guestScannerExpense; }

          const guestCoachingDefaultView = localStorage.getItem("aura_user_guest_coaching_default_view");
          if (guestCoachingDefaultView === 'chat' || guestCoachingDefaultView === 'tools') {
            fetchedCoachingDefaultView = guestCoachingDefaultView as any;
          }

          const guestLogs = localStorage.getItem("aura_user_guest_logs");
          if (guestLogs) { try { fetchedLogs = JSON.parse(guestLogs); } catch {} }

          const guestAccounts = localStorage.getItem("aura_user_guest_accounts");
          if (guestAccounts) { try { fetchedAccounts = JSON.parse(guestAccounts); } catch {} }

          const guestCommitments = localStorage.getItem("aura_user_guest_commitments");
          if (guestCommitments) { try { fetchedCommitments = JSON.parse(guestCommitments); } catch {} }

          const guestGoals = localStorage.getItem("aura_user_guest_saving_goals");
          if (guestGoals) { try { fetchedGoals = JSON.parse(guestGoals); } catch {} }

          const guestTrashGoals = localStorage.getItem("aura_user_guest_trash_saving_goals");
          if (guestTrashGoals) { try { fetchedTrashGoals = JSON.parse(guestTrashGoals); } catch {} }

          const guestTrashLogs = localStorage.getItem("aura_user_guest_trash_logs");
          if (guestTrashLogs) { try { fetchedTrashLogs = JSON.parse(guestTrashLogs); } catch {} }

          const guestTrashCommitments = localStorage.getItem("aura_user_guest_trash_commitments");
          if (guestTrashCommitments) { try { fetchedTrashCommitments = JSON.parse(guestTrashCommitments); } catch {} }

            if (userDoc.exists()) {
            const userData = userDoc.data();
            if (userData.incomeSetup) fetchedIncome = userData.incomeSetup;
            if (userData.customCategories) fetchedCategories = userData.customCategories;
            if (userData.incomeCategories) fetchedIncomeCategories = userData.incomeCategories;
            if (userData.archivedCategories) fetchedArchived = userData.archivedCategories;
            if (userData.nonPlannedCategories) fetchedNonPlanned = userData.nonPlannedCategories;
            if (userData.coachingAdvice) fetchedAdvice = userData.coachingAdvice;
            if (userData.chatHistory) fetchedHistory = userData.chatHistory;
            if (userData.currencySymbol) fetchedCurrencySymbol = userData.currencySymbol;
            if (userData.defaultAccountId) fetchedDefaultAccount = userData.defaultAccountId;
            if (userData.scannerDefaultSourceAccountId) fetchedScannerDefaultSourceAccountId = userData.scannerDefaultSourceAccountId;
            if (userData.scannerDefaultDestinationAccountId) fetchedScannerDefaultDestinationAccountId = userData.scannerDefaultDestinationAccountId;
            if (userData.scannerDefaultIncomeAccountId) fetchedScannerDefaultIncomeAccountId = userData.scannerDefaultIncomeAccountId;
            if (userData.scannerDefaultExpenseAccountId) fetchedScannerDefaultExpenseAccountId = userData.scannerDefaultExpenseAccountId;
            if (userData.lockedCategories) fetchedLockedCategories = userData.lockedCategories;
            if (userData.theme === 'light' || userData.theme === 'dark' || userData.theme === 'terracotta' || userData.theme === 'neubrutalism' || userData.theme === 'cozy-pixel' || userData.theme === 'midnight-pastel' || userData.theme === 'vivid-ledger') fetchedTheme = userData.theme;
            if (userData.themePreference === 'light' || userData.themePreference === 'dark' || userData.themePreference === 'system' || userData.themePreference === 'terracotta' || userData.themePreference === 'neubrutalism' || userData.themePreference === 'cozy-pixel' || userData.themePreference === 'midnight-pastel' || userData.themePreference === 'vivid-ledger') {
              fetchedThemePref = userData.themePreference;
            } else {
              fetchedThemePref = fetchedTheme === 'light' ? 'light' : fetchedTheme === 'terracotta' ? 'terracotta' : fetchedTheme === 'neubrutalism' ? 'neubrutalism' : fetchedTheme === 'cozy-pixel' ? 'cozy-pixel' : fetchedTheme === 'midnight-pastel' ? 'midnight-pastel' : fetchedTheme === 'vivid-ledger' ? 'vivid-ledger' : 'dark';
            }

            if (userData.coachingDefaultView === 'chat' || userData.coachingDefaultView === 'tools') {
              fetchedCoachingDefaultView = userData.coachingDefaultView;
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
                    type: docData.type === 'income' || docData.type === 'expense' || docData.type === 'transfer' ? docData.type : 'expense',
                    amount: Number(docData.amount) || 0,
                    category: String(docData.category || "Uncategorized"),
                    description: docData.description ? String(docData.description) : "",
                    date: String(docData.date || ""),
                    paymentMethod: docData.paymentMethod ? String(docData.paymentMethod) : "Cash",
                    account_id: docData.account_id ? String(docData.account_id) : undefined,
                    from_account_id: docData.from_account_id ? String(docData.from_account_id) : undefined,
                    to_account_id: docData.to_account_id ? String(docData.to_account_id) : undefined,
                    saving_goal_id: docData.saving_goal_id ? String(docData.saving_goal_id) : undefined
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
                    type: docData.type === 'income' || docData.type === 'expense' || docData.type === 'transfer' ? docData.type : 'expense',
                    amount: Number(docData.amount) || 0,
                    category: String(docData.category || "Uncategorized"),
                    description: docData.description ? String(docData.description) : "",
                    date: String(docData.date || ""),
                    paymentMethod: docData.paymentMethod ? String(docData.paymentMethod) : "Cash",
                    deletedAt: String(docData.deletedAt || new Date().toISOString()),
                    account_id: docData.account_id ? String(docData.account_id) : undefined,
                    from_account_id: docData.from_account_id ? String(docData.from_account_id) : undefined,
                    to_account_id: docData.to_account_id ? String(docData.to_account_id) : undefined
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

            // Step 2f: Fetch saving_goals
            console.log("[Aura Init] Step 2f: Fetch saving_goals");
            try {
              const goalsSnapshot = await getDocs(collection(db, "users", userId, "saving_goals"));
              if (!goalsSnapshot.empty) {
                const items: SavingGoal[] = [];
                goalsSnapshot.forEach(docSnap => {
                  const docData = docSnap.data();
                  items.push({
                    id: String(docData.id || docSnap.id),
                    title: String(docData.title || ""),
                    currentAmount: Number(docData.currentAmount) || 0,
                    targetAmount: Number(docData.targetAmount) || 0,
                    isDeleted: !!docData.isDeleted,
                    account_id: docData.account_id ? String(docData.account_id) : undefined,
                    saving_treatment: docData.saving_treatment ? String(docData.saving_treatment) as any : undefined,
                    isMonthly: !!docData.isMonthly,
                    isArchived: !!docData.isArchived,
                    deletedAt: docData.deletedAt ? String(docData.deletedAt) : undefined
                  });
                });
                fetchedGoals = items;
              }
              console.log("[Aura Init] Step 2f Success:Fetched saving goals count =", fetchedGoals.length);
            } catch (e: any) {
              console.error("[Aura Init] Step 2f Failed:", e);
              handleFirestoreError(e, OperationType.GET, `users/${userId}/saving_goals`);
            }

            // Step 2g: Fetch trash_saving_goals
            console.log("[Aura Init] Step 2g: Fetch trash_saving_goals");
            try {
              const trashGoalsSnapshot = await getDocs(collection(db, "users", userId, "trash_saving_goals"));
              if (!trashGoalsSnapshot.empty) {
                const items: SavingGoal[] = [];
                trashGoalsSnapshot.forEach(docSnap => {
                  const docData = docSnap.data();
                  items.push({
                    id: String(docData.id || docSnap.id),
                    title: String(docData.title || ""),
                    currentAmount: Number(docData.currentAmount) || 0,
                    targetAmount: Number(docData.targetAmount) || 0,
                    isDeleted: !!docData.isDeleted,
                    account_id: docData.account_id ? String(docData.account_id) : undefined,
                    saving_treatment: docData.saving_treatment ? String(docData.saving_treatment) as any : undefined,
                    isMonthly: !!docData.isMonthly,
                    isArchived: !!docData.isArchived,
                    deletedAt: docData.deletedAt ? String(docData.deletedAt) : undefined
                  });
                });
                fetchedTrashGoals = items;
              }
              console.log("[Aura Init] Step 2g Success:Fetched trash saving goals count =", fetchedTrashGoals.length);
            } catch (e: any) {
              console.error("[Aura Init] Step 2g Failed:", e);
              handleFirestoreError(e, OperationType.GET, `users/${userId}/trash_saving_goals`);
            }

            // Step 2h: Fetch monthly budgets
            console.log("[Aura Init] Step 2h: Fetch monthly_budgets");
            fetchedMonthlyBudgets = {};
            try {
              const mbSnapshot = await getDocs(collection(db, "users", userId, "monthly_budgets"));
              if (!mbSnapshot.empty) {
                mbSnapshot.forEach(docSnap => {
                  const docData = docSnap.data();
                  const month = String(docData.month || docSnap.id);
                  const mbRecs = docData.recommendations || [];
                  fetchedMonthlyBudgets[month] = mbRecs.map((r: any) => ({
                    category: String(r.category || ""),
                    percentage: Number(r.percentage) || 0,
                    amount: Number(r.amount) || 0,
                    description: r.description ? String(r.description) : ""
                  }));
                });
              }
              console.log("[Aura Init] Step 2h Success:Fetched monthly budgets count =", Object.keys(fetchedMonthlyBudgets).length);
            } catch (e: any) {
              console.error("[Aura Init] Step 2h Failed:", e);
              handleFirestoreError(e, OperationType.GET, `users/${userId}/monthly_budgets`);
            }

            // Step 2i: Fetch financial accounts
            console.log("[Aura Init] Step 2i: Fetch financial accounts");
            try {
              const accsSnapshot = await getDocs(collection(db, "users", userId, "accounts"));
              if (!accsSnapshot.empty) {
                const items: FinancialAccount[] = [];
                accsSnapshot.forEach(docSnap => {
                  const docData = docSnap.data();
                  items.push({
                    id: String(docData.id || docSnap.id),
                    name: String(docData.name || ""),
                    icon: String(docData.icon || "Wallet"),
                    color: String(docData.color || "emerald-500"),
                    notes: docData.notes ? String(docData.notes) : "",
                    initialBalance: Number(docData.initialBalance) || 0,
                    createdAt: String(docData.createdAt || new Date().toISOString())
                  });
                });
                fetchedAccounts = items;
              } else {
                // Provision default accounts
                const defaultAccs = DEFAULT_ACCOUNTS();
                for (const item of defaultAccs) {
                  await setDoc(doc(db, "users", userId, "accounts", item.id), sanitizeForFirestore({
                    ...item,
                    createdAt: new Date().toISOString()
                  }));
                }
                fetchedAccounts = defaultAccs;
              }
              console.log("[Aura Init] Step 2i Success:Fetched accounts count =", fetchedAccounts.length);
            } catch (e: any) {
              console.error("[Aura Init] Step 2i Failed:", e);
              handleFirestoreError(e, OperationType.GET, `users/${userId}/accounts`);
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
              archivedCategories: fetchedArchived,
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

            // Populate saving_goals
            console.log("[Aura Init] Step 3d: Populating initial saving_goals");
            try {
              for (const item of fetchedGoals) {
                await setDoc(doc(db, "users", userId, "saving_goals", item.id), sanitizeForFirestore({
                  ...item,
                  ownerId: userId,
                  createdAt: new Date().toISOString()
                }));
              }
              console.log("[Aura Init] Step 3d Success:Populated saving_goals");
            } catch (e: any) {
              console.error("[Aura Init] Step 3d Failed:", e);
              handleFirestoreError(e, OperationType.WRITE, `users/${userId}/saving_goals`);
            }

            // Populate accounts
            console.log("[Aura Init] Step 3e: Populating initial accounts");
            try {
              for (const item of fetchedAccounts) {
                await setDoc(doc(db, "users", userId, "accounts", item.id), sanitizeForFirestore({
                  ...item,
                  createdAt: new Date().toISOString()
                }));
              }
              console.log("[Aura Init] Step 3e Success:Populated accounts");
            } catch (e: any) {
              console.error("[Aura Init] Step 3e Failed:", e);
              handleFirestoreError(e, OperationType.WRITE, `users/${userId}/accounts`);
            }
          }

          // Populate local React state
          setIncomeSetup(fetchedIncome);
          setCommitments(fetchedCommitments);
          setLogs(fetchedLogs);
          setAccounts(fetchedAccounts);
          setTrashLogs(fetchedTrashLogs);
          setTrashCommitments(fetchedTrashCommitments);
          setSavingGoals(fetchedGoals);
          setTrashSavingGoals(fetchedTrashGoals);
          setLockedCategories(fetchedLockedCategories);
          setCustomCategories(fetchedCategories);
          setIncomeCategories(fetchedIncomeCategories);
          setArchivedCategories(fetchedArchived);
          setNonPlannedCategories(fetchedNonPlanned);
          setRecommendations(fetchedRecs);
          setMonthlyBudgets(fetchedMonthlyBudgets);
          setCoachingAdvice(fetchedAdvice);
          setChatHistory(fetchedHistory);
          setCurrencySymbol(fetchedCurrencySymbol);
          setTheme(fetchedTheme);
          setThemePreference(fetchedThemePref);
          setDefaultAccountId(fetchedDefaultAccount);
          setFilterAccountId(fetchedDefaultAccount);
          setCoachingDefaultView(fetchedCoachingDefaultView);
          setFastLogAccountId(fetchedDefaultAccount !== "all" ? fetchedDefaultAccount : "primary-wallet");
          setScannerDefaultSourceAccountId(fetchedScannerDefaultSourceAccountId);
          setScannerDefaultDestinationAccountId(fetchedScannerDefaultDestinationAccountId);
          setScannerDefaultIncomeAccountId(fetchedScannerDefaultIncomeAccountId);
          setScannerDefaultExpenseAccountId(fetchedScannerDefaultExpenseAccountId);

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
          prevSavingGoalsRef.current = fetchedGoals;
          prevTrashSavingGoalsRef.current = fetchedTrashGoals;
          prevAccountsRef.current = fetchedAccounts;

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
      localStorage.setItem(`aura_user_${user.id}_non_planned_categories`, JSON.stringify(nonPlannedCategories));
      localStorage.setItem(`aura_user_${user.id}_income_categories`, JSON.stringify(incomeCategories));
      localStorage.setItem(`aura_user_${user.id}_archived_categories`, JSON.stringify(archivedCategories));
      localStorage.setItem(`aura_user_${user.id}_coaching_advice`, coachingAdvice);
      localStorage.setItem(`aura_user_${user.id}_chat_history`, JSON.stringify(chatHistory));
      localStorage.setItem(`aura_user_${user.id}_currency_symbol`, currencySymbol);
      localStorage.setItem(`aura_user_${user.id}_theme`, theme);
      localStorage.setItem(`aura_user_${user.id}_theme_preference`, themePreference);
      localStorage.setItem(`aura_user_${user.id}_default_account`, defaultAccountId);
      localStorage.setItem(`aura_user_${user.id}_coaching_default_view`, coachingDefaultView);
      localStorage.setItem(`aura_user_${user.id}_scanner_default_source_account`, scannerDefaultSourceAccountId);
      localStorage.setItem(`aura_user_${user.id}_scanner_default_destination_account`, scannerDefaultDestinationAccountId);
      localStorage.setItem(`aura_user_${user.id}_scanner_default_income_account`, scannerDefaultIncomeAccountId);
      localStorage.setItem(`aura_user_${user.id}_scanner_default_expense_account`, scannerDefaultExpenseAccountId);

      if (isFirebaseLoaded && !isSandboxMode && !user.id.startsWith("guest_")) {
        setDoc(doc(db, "users", user.id), sanitizeForFirestore({
          uid: user.id,
          email: user.email,
          name: user.name,
          picture: user.picture || "",
          incomeSetup,
          customCategories,
          nonPlannedCategories,
          incomeCategories,
          archivedCategories,
          coachingAdvice,
          chatHistory,
          currencySymbol,
          theme,
          themePreference,
          defaultAccountId,
          coachingDefaultView,
          scannerDefaultSourceAccountId,
          scannerDefaultDestinationAccountId,
          scannerDefaultIncomeAccountId,
          scannerDefaultExpenseAccountId,
          updatedAt: new Date().toISOString()
        }), { merge: true })
        .catch(err => handleFirestoreError(err, OperationType.WRITE, `users/${user.id}`));
      }
    } else {
      localStorage.setItem("aura_user_guest_income_setup", JSON.stringify(incomeSetup));
      localStorage.setItem("aura_user_guest_custom_categories", JSON.stringify(customCategories));
      localStorage.setItem("aura_user_guest_non_planned_categories", JSON.stringify(nonPlannedCategories));
      localStorage.setItem("aura_user_guest_income_categories", JSON.stringify(incomeCategories));
      localStorage.setItem("aura_user_guest_archived_categories", JSON.stringify(archivedCategories));
      localStorage.setItem("aura_user_guest_coaching_advice", coachingAdvice);
      localStorage.setItem("aura_user_guest_chat_history", JSON.stringify(chatHistory));
      localStorage.setItem("aura_user_guest_currency_symbol", currencySymbol);
      localStorage.setItem("aura_user_guest_theme", theme);
      localStorage.setItem("aura_theme_preference", themePreference);
      localStorage.setItem("aura_user_guest_default_account", defaultAccountId);
      localStorage.setItem("aura_user_guest_coaching_default_view", coachingDefaultView);
      localStorage.setItem("aura_user_guest_scanner_default_source_account", scannerDefaultSourceAccountId);
      localStorage.setItem("aura_user_guest_scanner_default_destination_account", scannerDefaultDestinationAccountId);
      localStorage.setItem("aura_user_guest_scanner_default_income_account", scannerDefaultIncomeAccountId);
      localStorage.setItem("aura_user_guest_scanner_default_expense_account", scannerDefaultExpenseAccountId);
    }
  }, [incomeSetup, customCategories, nonPlannedCategories, archivedCategories, coachingAdvice, chatHistory, currencySymbol, theme, themePreference, defaultAccountId, user, isFirebaseLoaded, coachingDefaultView, scannerDefaultSourceAccountId, scannerDefaultDestinationAccountId, scannerDefaultIncomeAccountId, scannerDefaultExpenseAccountId, incomeCategories]);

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

      if (isFirebaseLoaded && !isSandboxMode && !user.id.startsWith("guest_")) {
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

  // Sync accounts differential
  useEffect(() => {
    if (user) {
      localStorage.setItem(`aura_user_${user.id}_accounts`, JSON.stringify(accounts));

      if (isFirebaseLoaded && !isSandboxMode && !user.id.startsWith("guest_")) {
        const prevAccs = prevAccountsRef.current;
        
        // Find added or updated accounts
        for (const acc of accounts) {
          const prev = prevAccs.find(a => a.id === acc.id);
          if (!prev || JSON.stringify(prev) !== JSON.stringify(acc)) {
            const accRef = doc(db, "users", user.id, "accounts", acc.id);
            setDoc(accRef, sanitizeForFirestore({
              ...acc,
              updatedAt: new Date().toISOString()
            })).catch(err => handleFirestoreError(err, OperationType.WRITE, `users/${user.id}/accounts/${acc.id}`));
          }
        }
        
        // Find deleted accounts
        for (const prev of prevAccs) {
          if (!accounts.some(a => a.id === prev.id)) {
            const accRef = doc(db, "users", user.id, "accounts", prev.id);
            deleteDoc(accRef).catch(err => handleFirestoreError(err, OperationType.DELETE, `users/${user.id}/accounts/${prev.id}`));
          }
        }
        
        prevAccountsRef.current = accounts;
      }
    } else {
      localStorage.setItem("aura_user_guest_accounts", JSON.stringify(accounts));
    }
  }, [accounts, user, isFirebaseLoaded]);

  // Sync commitments differential
  useEffect(() => {
    if (user) {
      localStorage.setItem(`aura_user_${user.id}_commitments`, JSON.stringify(commitments));

      if (isFirebaseLoaded && !isSandboxMode && !user.id.startsWith("guest_")) {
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

      if (isFirebaseLoaded && !isSandboxMode && !user.id.startsWith("guest_")) {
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

      if (isFirebaseLoaded && !isSandboxMode && !user.id.startsWith("guest_")) {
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

  // Sync saving goals differential
  useEffect(() => {
    if (user) {
      localStorage.setItem(`aura_user_${user.id}_saving_goals`, JSON.stringify(savingGoals));

      if (isFirebaseLoaded && !isSandboxMode && !user.id.startsWith("guest_")) {
        const prevGoals = prevSavingGoalsRef.current;
        
        // Find added or updated
        for (const goal of savingGoals) {
          const prev = prevGoals.find(g => g.id === goal.id);
          if (!prev || JSON.stringify(prev) !== JSON.stringify(goal)) {
            const goalRef = doc(db, "users", user.id, "saving_goals", goal.id);
            setDoc(goalRef, sanitizeForFirestore({
              ...goal,
              ownerId: user.id,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            })).catch(err => handleFirestoreError(err, OperationType.WRITE, `users/${user.id}/saving_goals/${goal.id}`));
          }
        }
        
        // Find deleted
        for (const prev of prevGoals) {
          if (!savingGoals.some(g => g.id === prev.id)) {
            const goalRef = doc(db, "users", user.id, "saving_goals", prev.id);
            deleteDoc(goalRef).catch(err => handleFirestoreError(err, OperationType.DELETE, `users/${user.id}/saving_goals/${prev.id}`));
          }
        }
        
        prevSavingGoalsRef.current = savingGoals;
      }
    } else {
      localStorage.setItem("aura_user_guest_saving_goals", JSON.stringify(savingGoals));
    }
  }, [savingGoals, user, isFirebaseLoaded]);

  // Sync trash saving goals differential
  useEffect(() => {
    if (user) {
      localStorage.setItem(`aura_user_${user.id}_trash_saving_goals`, JSON.stringify(trashSavingGoals));

      if (isFirebaseLoaded && !isSandboxMode && !user.id.startsWith("guest_")) {
        const prevTrashGoals = prevTrashSavingGoalsRef.current;
        
        // Find added or updated
        for (const trashGoal of trashSavingGoals) {
          const prev = prevTrashGoals.find(g => g.id === trashGoal.id);
          if (!prev || JSON.stringify(prev) !== JSON.stringify(trashGoal)) {
            const trashGoalRef = doc(db, "users", user.id, "trash_saving_goals", trashGoal.id);
            setDoc(trashGoalRef, sanitizeForFirestore({
              ...trashGoal,
              ownerId: user.id,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            })).catch(err => handleFirestoreError(err, OperationType.WRITE, `users/${user.id}/trash_saving_goals/${trashGoal.id}`));
          }
        }
        
        // Find deleted
        for (const prev of prevTrashGoals) {
          if (!trashSavingGoals.some(g => g.id === prev.id)) {
            const trashGoalRef = doc(db, "users", user.id, "trash_saving_goals", prev.id);
            deleteDoc(trashGoalRef).catch(err => handleFirestoreError(err, OperationType.DELETE, `users/${user.id}/trash_saving_goals/${prev.id}`));
          }
        }
        
        prevTrashSavingGoalsRef.current = trashSavingGoals;
      }
    } else {
      localStorage.setItem("aura_user_guest_trash_saving_goals", JSON.stringify(trashSavingGoals));
    }
  }, [trashSavingGoals, user, isFirebaseLoaded]);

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

  // Helper inside scan effect to compute if commitment is past-due
  const getCommitmentDueStatus = (c: Commitment) => {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();
    const todayDate = now.getDate();
    const todayDayOfWeek = now.getDay() === 0 ? 7 : now.getDay();
    
    if (c.frequency === 'monthly') {
      const dueDay = parseInt(c.dueDate || "1") || 1;
      const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
      const cappedDueDay = Math.min(dueDay, daysInMonth);
      const isPastDue = cappedDueDay <= todayDate;
      let dueDateStr = "";
      if (cappedDueDay === todayDate) {
        dueDateStr = "Today";
      } else if (cappedDueDay === todayDate - 1) {
        dueDateStr = "Yesterday";
      } else {
        const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        dueDateStr = `${monthNames[currentMonth]} ${cappedDueDay}`;
      }
      return { isPastDue, dueDateStr };
    } else if (c.frequency === 'weekly') {
      const dueDayOfWeek = parseInt(c.dueDate || "1") || 1;
      const diff = dueDayOfWeek - todayDayOfWeek;
      const isPastDue = todayDayOfWeek >= dueDayOfWeek;
      let dueDateStr = "";
      if (diff === 0) {
        dueDateStr = "Today";
      } else if (diff === -1) {
        dueDateStr = "Yesterday";
      } else {
        const daysObj = new Date(now);
        daysObj.setDate(now.getDate() + diff);
        const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
        dueDateStr = days[daysObj.getDay()];
      }
      return { isPastDue, dueDateStr };
    } else if (c.frequency === 'yearly' && c.dueDate) {
      const parts = c.dueDate.split(/[-/]/);
      if (parts.length >= 2) {
        const dueMonth = parseInt(parts[0], 10) - 1;
        const dueDay = parseInt(parts[1], 10) || 1;
        const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        const dueDateStr = `${monthNames[dueMonth] || 'Jan'} ${dueDay}`;
        const isPastDue = (currentMonth > dueMonth) || (currentMonth === dueMonth && todayDate >= dueDay);
        return { isPastDue, dueDateStr };
      }
    }
    return { isPastDue: false, dueDateStr: "" };
  };

  const isCommitmentLogged = (c: Commitment, logsList: FinanceLog[]): boolean => {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();
    return logsList.some(log => {
      if (log.type !== 'expense' || log.category !== 'Commitment') return false;
      const isMatch = log.description.toLowerCase().trim() === c.name.toLowerCase().trim();
      if (!isMatch) return false;
      const logDate = new Date(log.date);
      if (isNaN(logDate.getTime())) return false;
      if (c.frequency === 'monthly') {
        return logDate.getFullYear() === currentYear && logDate.getMonth() === currentMonth;
      } else if (c.frequency === 'weekly') {
        const diffTime = Math.abs(now.getTime() - logDate.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        return diffDays <= 7;
      }
      return false;
    });
  };

  // Scanning unlogged past-due recurring commitments on startup
  useEffect(() => {
    if (isFirebaseLoaded && commitments.length > 0) {
      const alerted = sessionStorage.getItem("aura_alerted_past_due_commitments");
      if (!alerted) {
        const activeC = commitments.filter(c => c.isEnabled);
        const pastDueUnloggedList = activeC.filter(c => {
          const status = getCommitmentDueStatus(c);
          if (status.isPastDue) {
            return !isCommitmentLogged(c, logs);
          }
          return false;
        });

        if (pastDueUnloggedList.length > 0) {
          setUnloggedPastDue(pastDueUnloggedList);
          setShowCommitmentAlertModal(true);
        }
        sessionStorage.setItem("aura_alerted_past_due_commitments", "true");
      }
    }
  }, [isFirebaseLoaded, commitments, logs]);

  // Sync plan distributions differential
  useEffect(() => {
    if (user) {
      localStorage.setItem(`aura_user_${user.id}_recommendations`, JSON.stringify(recommendations));

      if (isFirebaseLoaded && !isSandboxMode && !user.id.startsWith("guest_")) {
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

  const handleAddCustomCategory = (cat: string, amount?: number, percentage?: number) => {
    const trimmedCat = cat.trim();
    if (!trimmedCat) return;
    
    // If it was archived, remove from archive vault before reactivating
    if (archivedCategories.includes(trimmedCat)) {
      setArchivedCategories(prev => prev.filter(c => c !== trimmedCat));
    }

    if (!customCategories.some(c => c.toLowerCase() === trimmedCat.toLowerCase())) {
      setCustomCategories([...customCategories, trimmedCat]);
      
      // Also add to recommendations if not present so it shows on Manual Plan Distribution Customizer and home dashboard
      if (!recommendations.some(r => r.category.toLowerCase() === trimmedCat.toLowerCase())) {
        const newRec: BudgetRecommendation = {
          category: trimmedCat,
          percentage: percentage !== undefined ? percentage : 0,
          amount: amount !== undefined ? amount : 0,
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

    // Archiving behaviour moves to archivedCategories
    if (!archivedCategories.includes(cat)) {
      setArchivedCategories(prev => [...prev, cat]);
    }
    
    setToast({
      message: `Category "${cat}" has been successfully archived.`,
      type: "success"
    });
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

  const handlePayCommitment = (name: string, amount: number, accountId?: string) => {
    const finalAccountId = accountId && accountId !== "none" ? accountId : (defaultAccountId !== "all" ? defaultAccountId : "primary-wallet");
    const newLog: FinanceLog = {
      id: Math.random().toString(),
      type: 'expense',
      amount: amount,
      category: 'Commitment',
      description: name,
      date: new Date().toISOString().split('T')[0],
      paymentMethod: defaultPaymentMethod || "Cash",
      account_id: finalAccountId
    };
    setLogs([newLog, ...logs]);
    setToast({
      message: `Successfully logged payment: "${name}" (${currencySymbol}${amount.toFixed(2)}) as a Commitment to account!`,
      type: "success"
    });
  };

  const handleResolveAlertedCommitments = (selectedIds: string[], targetAccountId: string) => {
    const toPay = unloggedPastDue.filter(c => selectedIds.includes(c.id));
    if (toPay.length === 0) {
      setShowCommitmentAlertModal(false);
      return;
    }

    const newLogs: FinanceLog[] = [];
    toPay.forEach(c => {
      const finalAccountId = targetAccountId && targetAccountId !== "none" ? targetAccountId : (c.account_id && c.account_id !== "none" ? c.account_id : "primary-wallet");
      const newLog: FinanceLog = {
        id: `f_pay_comm_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
        type: 'expense',
        amount: c.amount,
        category: 'Commitment',
        description: c.name,
        date: new Date().toISOString().split('T')[0],
        paymentMethod: defaultPaymentMethod || "Cash",
        account_id: finalAccountId
      };
      newLogs.push(newLog);
    });

    if (newLogs.length > 0) {
      handleAddLogs(newLogs);
      setToast({
        message: `Successfully paid and resolved ${newLogs.length} past-due recurring commitment(s)!`,
        type: "success"
      });
    }
    setShowCommitmentAlertModal(false);
  };

  const handleAddLogs = (newLogs: FinanceLog[]) => {
    // 1. Update the local React state
    setLogs(prev => [...newLogs, ...prev]);

    // Update associated saving goals dynamically
    setSavingGoals(prevGoals => {
      let goalsChanged = false;
      const updatedGoals = prevGoals.map(g => {
        if (!g.account_id || g.account_id === 'none') return g;

        let diff = 0;
        newLogs.forEach(log => {
          const isTargetAcc = log.account_id === g.account_id;
          const isFromAcc = log.from_account_id === g.account_id;
          const isToAcc = log.to_account_id === g.account_id;

          if (!isTargetAcc && !isFromAcc && !isToAcc) return;

          if (g.saving_treatment === 'history') {
            // Outward spending envelope budget limit
            // Expense recorded directly against this account increases the spent/derived amount (consumes limits)
            if (log.type === 'expense' && isTargetAcc) {
              diff += log.amount;
            } else if (log.type === 'income' && isTargetAcc) {
              diff -= log.amount; // refunds reduce consumed limits
            }
          } else {
            // Savings Goal (Asset Retention)
            // Income or transfer INTO account adds to goal
            if (log.type === 'income' && isTargetAcc) {
              diff += log.amount;
            } else if (log.type === 'transfer') {
              if (isToAcc) diff += log.amount;
              if (isFromAcc) diff -= log.amount;
            } else if (log.type === 'expense' && isTargetAcc) {
              // Expense reduces savings goal reserves
              diff -= log.amount;
            }
          }
        });

        if (diff !== 0) {
          goalsChanged = true;
          const nextAmt = Math.max(0, Math.min(g.targetAmount, g.currentAmount + diff));
          return { ...g, currentAmount: nextAmt };
        }
        return g;
      });
      return goalsChanged ? updatedGoals : prevGoals;
    });

    // 2. Direct write to Firestore immediately to avoid sync lags or potential race conditions
    if (user && isFirebaseLoaded && !isSandboxMode && !user.id.startsWith("guest_")) {
      newLogs.forEach(log => {
        const logRef = doc(db, "users", user.id, "transactions", log.id);
        setDoc(logRef, sanitizeForFirestore({
          ...log,
          ownerId: user.id,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        })).catch(err => handleFirestoreError(err, OperationType.WRITE, `users/${user.id}/transactions/${log.id}`));
      });
    }

    // 3. Persist to local storage synchronously for safety
    const targetUserId = user?.id || "guest";
    const currentLocalLogs = localStorage.getItem(`aura_user_${targetUserId}_logs`);
    const parsedLocalLogs: FinanceLog[] = currentLocalLogs ? JSON.parse(currentLocalLogs) : [];
    localStorage.setItem(`aura_user_${targetUserId}_logs`, JSON.stringify([...newLogs, ...parsedLocalLogs]));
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
    setTrashSavingGoals([]);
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
          customCategories: customCategories,
          lockedCategories: lockedCategories,
          currentRecommendations: recommendations,
          currencySymbol: currencySymbol
        })
      });

      if (!response.ok) {
        throw new Error("Unable to parse current AI budget parameters.");
      }

      const data = await response.json();
      if (data.categories) {
        setCachedAiResponse(data);
        if (data.proposedAdditionalCategories && data.proposedAdditionalCategories.length > 0) {
          setIsProposedCategoriesModalOpen(true);
        } else {
          setIsPendingPercentagesModalOpen(true);
        }
      }
    } catch (err: any) {
      console.error(err);
      setToast({
        message: "Notice: Unable to reach Gemini, applied temporary static safety ratios. Please confirm that your Gemini API core credential is live.",
        type: "error"
      });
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
        try {
          voiceRecognition.stop();
        } catch (e) {
          console.error("Error stopping voice recognition:", e);
        }
      }
      setIsRecordingVoice(false);
      showToast("Voice recording stopped.", "info");
    } else {
      try {
        const req = new SpeechComp();
        req.continuous = false;
        req.interimResults = false;
        req.lang = "en-US";

        req.onstart = () => {
          setIsRecordingVoice(true);
          showToast("Listening... Speak now.", "success");
        };

        req.onresult = (e: any) => {
          const trans = e.results[0][0].transcript;
          if (trans) {
            setChatInput(prev => prev ? `${prev} ${trans}` : trans);
            showToast("Speech captured!", "success");
          }
        };

        req.onerror = (event: any) => {
          const errType = event?.error || "unknown";
          console.error("Speech Recognition error:", errType);
          setIsRecordingVoice(false);
          if (errType === "not-allowed") {
            showToast("Microphone access denied. Try opening the app in a new tab by clicking the icon at the top right of the preview frame.", "error");
          } else if (errType === "no-speech") {
            showToast("No speech was detected. Please speak clearly into your mic.", "info");
          } else if (errType === "aborted") {
            console.log("Speech recognition was aborted.");
          } else {
            showToast(`Voice capture error: ${errType}. In iframe preview, open in a new tab to bypass privacy restrictions.`, "error");
          }
        };

        req.onend = () => {
          setIsRecordingVoice(false);
        };

        req.start();
        setVoiceRecognition(req);
      } catch (err: any) {
        console.error("STT start error:", err);
        showToast(`Could not initialize voice STT: ${err?.message || err}`, "error");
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
        localStorage.removeItem(`aura_user_${targetId}_default_account`);

        // Clean guest fallback too in all instances
        localStorage.removeItem("aura_user_guest_income_setup");
        localStorage.removeItem("aura_user_guest_commitments");
        localStorage.removeItem("aura_user_guest_logs");
        localStorage.removeItem("aura_user_guest_custom_categories");
        localStorage.removeItem("aura_user_guest_recommendations");
        localStorage.removeItem("aura_user_guest_chat_history");
        localStorage.removeItem("aura_user_guest_currency_symbol");
        localStorage.removeItem("aura_user_guest_default_account");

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
        .reduce((sum, c) => sum + getNormalizedMonthlyRate(c.amount, c.frequency), 0);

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
            budgetAllocations: recommendations,
            savingGoals: savingGoals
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
   * Action: Smoothly scroll to an element within the main overflow container.
   * This avoids browser viewport shifts caused by direct scrollIntoView on elements.
   * Features a double-scroll fallback to handle dynamic layouts or Framer Motion reflows.
   */
  const smoothScrollToElement = (element: HTMLElement, offsetPadding: number = 24) => {
    const mainEl = element.closest('main') || document.querySelector('main');
    if (mainEl) {
      const performScroll = () => {
        const rect = element.getBoundingClientRect();
        const mainRect = mainEl.getBoundingClientRect();
        const scrollToPosition = mainEl.scrollTop + (rect.top - mainRect.top) - offsetPadding;
        mainEl.scrollTo({
          top: scrollToPosition,
          behavior: 'smooth'
        });
      };
      
      // Perform immediate scroll
      performScroll();
      
      // Secondary backup check to capture finished Framer Motion transitions or layout shifts
      setTimeout(performScroll, 120);
      setTimeout(performScroll, 300);
    } else {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  /**
   * Action: Quick Parse using AI
   */
  const handleQuickLogAIParse = async (
    payload: { 
      text?: string; 
      image?: { base64: string; mimeType: string };
      file?: { base64: string; mimeType: string; fileName?: string };
      customInstructions?: string;
    },
    fromCamera: boolean = false
  ) => {
    setIsScanning(true);
    setParseError(null);
    setScanSuccessMessage(null);
    try {
      // Enrich payload with custom instructions, preferences, and exact date/time context
      const enrichedPayload = {
        ...payload,
        customInstructions: payload.customInstructions !== undefined ? payload.customInstructions : scannerCustomNotes,
        currentDate: new Date().toISOString().split('T')[0],
        currentTime: new Date().toLocaleTimeString(),
        defaultPaymentMethod: defaultPaymentMethod || "Cash",
        defaultCategory: defaultEntryCategory || "Food",
        defaultAccountId: defaultAccountId !== "all" ? defaultAccountId : (accounts[0]?.id || "primary-wallet"),
        availableAccounts: accounts.map(a => ({ id: a.id, name: a.name })),
        availableCategories: customCategories,
        scannerDefaultSourceAccountId,
        scannerDefaultDestinationAccountId,
        scannerDefaultIncomeAccountId,
        scannerDefaultExpenseAccountId
      };

      const response = await fetch("/api/ai/quick-log", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "x-session-id": user ? user.id : "guest",
          ...(customGeminiApiKey ? { "x-user-api-key": customGeminiApiKey } : {})
        },
        body: JSON.stringify(enrichedPayload)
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

        if (fromCamera) {
          setScanSuccessMessage(`Successfully scanned and extracted ${itemSandbox.length} items!`);
          stopScannerCamera();
          
          // Smoother redirect transition to Result Panel
          setTimeout(() => {
            if (resultPanelRef.current) {
              smoothScrollToElement(resultPanelRef.current, 16);
              
              // Trigger a brief flash/blink effect for highlight focus
              resultPanelRef.current.classList.add("ring-2", "ring-emerald-500", "ring-offset-2", "ring-offset-slate-950");
              setTimeout(() => {
                resultPanelRef.current?.classList.remove("ring-2", "ring-emerald-500", "ring-offset-2", "ring-offset-slate-950");
              }, 1800);
            }
          }, 350);
          
          // Fade away success message
          setTimeout(() => {
            setScanSuccessMessage(null);
          }, 6000);
        } else {
          setScanSuccessMessage(`Successfully extracted ${itemSandbox.length} item(s) to staging!`);
          setTimeout(() => {
            if (resultPanelRef.current) {
              smoothScrollToElement(resultPanelRef.current, 16);
            }
          }, 200);
        }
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

  // Convert uploaded receipt photo / PDF document to base64 with strict 10MB file limit check
  const handleReceiptPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB strict limit
      if (file.size > MAX_FILE_SIZE) {
        setParseError("File size exceeds 10 MB limit. Please upload a smaller document.");
        showToast("File size exceeds 10 MB limit (max 10 MB allowed).", "error");
        e.target.value = "";
        return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        const base64Str = reader.result?.toString().split(',')[1] || "";
        const mimeType = file.type || (file.name.toLowerCase().endsWith('.pdf') ? "application/pdf" : "image/png");
        
        setSelectedScannerFile({
          file,
          base64: base64Str,
          name: file.name,
          size: file.size,
          mimeType
        });
        setParseError(null);

        // Auto extract document details
        handleQuickLogAIParse({
          file: {
            base64: base64Str,
            mimeType,
            fileName: file.name
          },
          text: `Reading file document: ${file.name}`
        });
      };
      reader.readAsDataURL(file);
    }
    e.target.value = "";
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
        }, true);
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

    const formattedApproved: FinanceLog[] = selectedLogs.map(item => {
      let finalDate = item.date || new Date().toISOString().split('T')[0];
      if (finalDate.length === 10) {
        const d = new Date();
        const pad = (n: number) => String(n).padStart(2, '0');
        finalDate = `${finalDate}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
      }
      return {
        id: "trx-" + Math.random().toString(36).substr(2, 9),
        type: item.type,
        amount: item.amount,
        category: item.category,
        description: item.description,
        date: finalDate,
        paymentMethod: item.paymentMethod || "Cash",
        account_id: item.type === 'transfer'
          ? undefined
          : (item.type === 'income'
             ? (item.account_id || scannerDefaultIncomeAccountId || defaultAccountId || accounts[0]?.id || "primary-wallet")
             : (item.account_id || scannerDefaultExpenseAccountId || defaultAccountId || accounts[0]?.id || "primary-wallet")),
        from_account_id: item.type === 'transfer' ? (item.from_account_id || scannerDefaultSourceAccountId || accounts[1]?.id || accounts[0]?.id || "primary-wallet") : undefined,
        to_account_id: item.type === 'transfer' ? (item.to_account_id || scannerDefaultDestinationAccountId || defaultAccountId || accounts[0]?.id || "primary-wallet") : undefined
      };
    });

    handleAddLogs(formattedApproved);
    // remove correct items
    setSandboxLogs(sandboxLogs.filter(item => !item.isSelected));
    showToast(`Saved ${selectedLogs.length} approved scan result(s) directly to ledger database!`, "success");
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
      id: "trx-" + Math.random().toString(36).substr(2, 9),
      type: fastLogType,
      amount: amountVal,
      category: fastLogCat,
      description: fastLogDesc || `${fastLogType === 'income' ? 'Income' : 'Expense'} Log`,
      date: fastLogDate || new Date().toISOString().split('T')[0],
      paymentMethod: fastLogMethod,
      account_id: fastLogAccountId,
      excludeFromBudget: fastLogExcludeFromBudget
    };

    handleAddLogs([newLog]);
    setFastLogAmount("");
    setFastLogDesc("");
    setFastLogMethod(defaultPaymentMethod);
    setFastLogDate(new Date().toISOString().split('T')[0]);
    setFastLogExcludeFromBudget(false);
    setShowFastLogForm(false);
  };

  // Perform quick inter-account/wallet transfer from manual modal with real database synchronization
  const handleQuickTransfer = () => {
    const defaultSrcId = accounts[0]?.id || "primary-wallet";
    const defaultDstId = accounts.find(a => a.id !== defaultSrcId)?.id || accounts[1]?.id || "";

    const activeSrcId = transferSourceId || defaultSrcId;
    const activeDstId = transferDestId || defaultDstId;

    const sourceAcc = accounts.find(a => a.id === activeSrcId);
    const destAcc = accounts.find(a => a.id === activeDstId);
    
    if (!sourceAcc || !destAcc) {
      showToast("Please select valid source and destination accounts.", "error");
      return;
    }

    if (sourceAcc.id === destAcc.id) {
      showToast("Source and destination accounts must be different.", "error");
      return;
    }

    const rawAmt = transferAmountVal ? transferAmountVal : fastLogAmount;
    const amount = parseFloat(rawAmt);
    if (!amount || amount <= 0) {
      showToast("Please enter a valid transfer amount.", "error");
      return;
    }

    // Helper: compute dynamic account balance based on transactions (supporting single transfer logs)
    const getAccountBalance = (accountId: string) => {
      const account = accounts.find(a => a.id === accountId);
      if (!account) return 0;
      const accountLogs = logs.filter(log => {
        if (log.type === "transfer") {
          return log.from_account_id === account.id || log.to_account_id === account.id;
        }
        const logAccId = log.account_id || "primary-wallet";
        return logAccId === account.id;
      });
      return accountLogs.reduce((sum, item) => {
        if (item.type === "transfer") {
          if (item.from_account_id === account.id) {
            return sum - item.amount;
          } else if (item.to_account_id === account.id) {
            return sum + item.amount;
          }
          return sum;
        }
        return item.type === "income" ? sum + item.amount : sum - item.amount;
      }, account.initialBalance);
    };

    const currentSourceBalance = getAccountBalance(sourceAcc.id);
    if (currentSourceBalance < amount) {
      showToast("Insufficient balance for transfer in source account.", "error");
      return;
    }

    const todayDate = transferDate || fastLogDate || new Date().toISOString().split("T")[0];

    // Log single transfer record
    const transferLog: FinanceLog = {
      id: `trx-tr-${Math.random().toString(36).substr(2, 9)}`,
      type: "transfer",
      amount: amount,
      category: "Transfer",
      description: `Fund Transfer from ${sourceAcc.name} to ${destAcc.name}`,
      date: todayDate,
      paymentMethod: "Bank Transfer",
      account_id: sourceAcc.id, // compatibility fallback
      from_account_id: sourceAcc.id,
      to_account_id: destAcc.id
    };

    // Use robust database-linked handleAddLogs
    handleAddLogs([transferLog]);
    
    showToast(`Transferred ${currencySymbol}${amount.toFixed(2)} from "${sourceAcc.name}" to "${destAcc.name}" successfully!`, "success");
    
    // Reset state & close forms
    setTransferAmountVal("");
    setTransferSourceId("");
    setTransferDestId("");
    setTransferDate(() => {
      const d = new Date();
      const pad = (n: number) => String(n).padStart(2, '0');
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    });
    setShowFastLogForm(false);
    setShowTransferModal(false);
  };

  const handleUnifiedManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (fastLogType === 'transfer') {
      handleQuickTransfer();
    } else {
      handleAddManualLog(e);
    }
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
      const dateObj = new Date(log.date);
      if (!isNaN(dateObj.getTime())) {
        logYear = dateObj.getFullYear().toString();
        logMonth = (dateObj.getMonth() + 1).toString();
        const pad = (n: number) => String(n).padStart(2, '0');
        logDayStr = `${dateObj.getFullYear()}-${pad(dateObj.getMonth() + 1)}-${pad(dateObj.getDate())}`; // e.g. "2026-05-27"
      } else {
        const parts = log.date.split("-");
        if (parts.length >= 3) {
          logYear = parts[0];
          logMonth = parseInt(parts[1], 10).toString();
          logDayStr = log.date.substring(0, 10);
        }
      }
    }

    const matchesMonth = filterMonth ? logMonth === filterMonth : true;
    const matchesYear = filterYear ? logYear === filterYear : true;
    const matchesDate = filterDate ? logDayStr === filterDate : true;
    const matchesType = filterType === "all" ? true : log.type === filterType;
    const matchesCategory = filterCategory === "all" ? true : log.category.toLowerCase().trim() === filterCategory.toLowerCase().trim();
    const matchesAccount = filterAccountId === "all" ? true : (
      log.type === "transfer" 
        ? (log.from_account_id === filterAccountId || log.to_account_id === filterAccountId)
        : (log.account_id || "primary-wallet") === filterAccountId
    );

    return matchesSearch && matchesMonth && matchesYear && matchesDate && matchesType && matchesCategory && matchesAccount;
  });

  const sortedAndFilteredLogs = [...filteredLogs].sort((a, b) => {
    const timeA = new Date(a.date || 0).getTime() || 0;
    const timeB = new Date(b.date || 0).getTime() || 0;
    return sortBy === "newest" ? timeB - timeA : timeA - timeB;
  });

  // Calculate dynamic stats
  const totalIncomeLogsSum = filteredLogs.filter(l => l.type === 'income').reduce((acc, l) => acc + l.amount, 0);
  const totalExpenseLogsSum = filteredLogs.filter(l => l.type === 'expense').reduce((acc, l) => acc + l.amount, 0);

  const getFilterScopeBalance = () => {
    if (filterAccountId === "all") {
      const totalInitial = accounts.reduce((sum, acc) => sum + acc.initialBalance, 0);
      const totalIncome = logs.reduce((sum, l) => l.type === 'income' ? sum + l.amount : sum, 0);
      const totalExpense = logs.reduce((sum, l) => l.type === 'expense' ? sum + l.amount : sum, 0);
      return totalInitial + totalIncome - totalExpense;
    } else {
      const selectedAcc = accounts.find(a => a.id === filterAccountId);
      if (!selectedAcc) return 0;
      const accLogs = logs.filter(l => {
        if (l.type === 'transfer') {
          return l.from_account_id === filterAccountId || l.to_account_id === filterAccountId;
        }
        return (l.account_id || "primary-wallet") === filterAccountId;
      });
      const netChange = accLogs.reduce((sum, l) => {
        if (l.type === 'transfer') {
          if (l.from_account_id === filterAccountId) {
            return sum - l.amount;
          } else if (l.to_account_id === filterAccountId) {
            return sum + l.amount;
          }
          return sum;
        }
        return l.type === 'income' ? sum + l.amount : sum - l.amount;
      }, 0);
      return selectedAcc.initialBalance + netChange;
    }
  };

  const getAppAccountBalance = (accountId: string) => {
    const account = accounts.find(a => a.id === accountId);
    if (!account) return 0;
    const accountLogs = logs.filter(log => {
      if (log.type === "transfer") {
        return log.from_account_id === account.id || log.to_account_id === account.id;
      }
      const logAccId = log.account_id || "primary-wallet";
      return logAccId === account.id;
    });
    return accountLogs.reduce((sum, item) => {
      if (item.type === "transfer") {
        if (item.from_account_id === account.id) {
          return sum - item.amount;
        } else if (item.to_account_id === account.id) {
          return sum + item.amount;
        }
        return sum;
      }
      return item.type === "income" ? sum + item.amount : sum - item.amount;
    }, account.initialBalance);
  };

  const getBalanceCardStyles = () => {
    switch (theme) {
      case 'vivid-ledger':
        return {
          container: "bg-gradient-to-br from-[#bef264] to-[#a3d94b] border-slate-350 text-slate-950",
          tagLabel: "text-slate-800/90 font-extrabold",
          scopeLabel: "text-slate-800/80 font-bold",
          descLabel: "text-slate-800/85 font-medium",
          valueText: "text-slate-950 font-black",
          inflowBg: "bg-white/45 border-slate-300/40",
          outflowBg: "bg-white/45 border-slate-300/40",
          inflowLabel: "text-slate-800/90 font-bold",
          outflowLabel: "text-slate-800/90 font-bold",
          inflowVal: "text-emerald-800 font-black font-mono",
          outflowVal: "text-rose-800 font-black font-mono",
          inflowIcon: "text-emerald-700",
          outflowIcon: "text-rose-700"
        };
      case 'terracotta':
        return {
          container: "bg-gradient-to-br from-[#2E5A44] to-[#1C3B2B] border-[#2E5A44]/20 balance-card-white",
          tagLabel: "balance-card-cream font-bold",
          scopeLabel: "balance-card-cream font-mono opacity-80",
          descLabel: "balance-card-cream font-medium opacity-70",
          valueText: "balance-card-white font-black",
          inflowBg: "bg-[#121A15]/40 border-[#FFF8F4]/10",
          outflowBg: "bg-[#121A15]/40 border-[#FFF8F4]/10",
          inflowLabel: "balance-card-cream font-semibold opacity-80",
          outflowLabel: "balance-card-cream font-semibold opacity-80",
          inflowVal: "balance-card-emerald font-black font-mono",
          outflowVal: "balance-card-rose font-black font-mono",
          inflowIcon: "balance-card-green",
          outflowIcon: "balance-card-rose"
        };
      case 'neubrutalism':
        return {
          container: "bg-[#F8E14B] border-3 border-black text-black shadow-[4px_4px_0px_0px_#000] rounded-none",
          tagLabel: "text-black font-black uppercase tracking-widest",
          scopeLabel: "text-black/80 font-black",
          descLabel: "text-black/70 font-semibold",
          valueText: "text-black font-black",
          inflowBg: "bg-white border-2 border-black rounded-none",
          outflowBg: "bg-white border-2 border-black rounded-none",
          inflowLabel: "text-black font-black uppercase tracking-wide",
          outflowLabel: "text-black font-black uppercase tracking-wide",
          inflowVal: "text-emerald-700 font-black font-mono",
          outflowVal: "text-rose-700 font-black font-mono",
          inflowIcon: "text-emerald-700",
          outflowIcon: "text-rose-700"
        };
      case 'cozy-pixel':
        return {
          container: "bg-[#D4BFFF] border-2 border-[#4A4A4A] text-[#4A4A4A] rounded-none shadow-none",
          tagLabel: "text-purple-950 font-black tracking-widest",
          scopeLabel: "text-[#4A4A4A]/80 font-black",
          descLabel: "text-[#4A4A4A]/75 font-medium",
          valueText: "text-[#4A4A4A] font-black",
          inflowBg: "bg-white border-2 border-[#4A4A4A] rounded-none",
          outflowBg: "bg-white border-2 border-[#4A4A4A] rounded-none",
          inflowLabel: "text-[#4A4A4A] font-bold",
          outflowLabel: "text-[#4A4A4A] font-bold",
          inflowVal: "text-emerald-600 font-black font-mono",
          outflowVal: "text-rose-600 font-black font-mono",
          inflowIcon: "text-emerald-500",
          outflowIcon: "text-rose-500"
        };
      case 'midnight-pastel':
        return {
          container: "bg-gradient-to-br from-[#1F1135] via-[#120A21] to-[#0A0515] border-[#72E1D1]/30 text-white",
          tagLabel: "text-[#72E1D1] font-black tracking-widest",
          scopeLabel: "text-slate-400 font-mono",
          descLabel: "text-slate-400 font-medium",
          valueText: "text-white font-extrabold",
          inflowBg: "bg-[#6C5CE7]/10 border-[#6C5CE7]/20",
          outflowBg: "bg-[#6C5CE7]/10 border-[#6C5CE7]/20",
          inflowLabel: "text-slate-400 font-semibold",
          outflowLabel: "text-slate-400 font-semibold",
          inflowVal: "text-[#72E1D1] font-black font-mono",
          outflowVal: "text-pink-400 font-black font-mono",
          inflowIcon: "text-[#72E1D1]",
          outflowIcon: "text-pink-400"
        };
      case 'light':
        return {
          container: "bg-gradient-to-br from-violet-50 via-slate-100 to-white border-slate-205 text-slate-800 shadow-md",
          tagLabel: "text-violet-600 font-bold",
          scopeLabel: "text-slate-500 font-mono",
          descLabel: "text-slate-500 font-medium",
          valueText: "text-slate-900 font-extrabold",
          inflowBg: "bg-white border-slate-200 shadow-sm",
          outflowBg: "bg-white border-slate-200 shadow-sm",
          inflowLabel: "text-slate-500 font-semibold",
          outflowLabel: "text-slate-500 font-semibold",
          inflowVal: "text-emerald-600 font-extrabold font-mono",
          outflowVal: "text-rose-600 font-extrabold font-mono",
          inflowIcon: "text-emerald-500",
          outflowIcon: "text-rose-500"
        };
      default:
        return {
          container: "bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 border-slate-800 text-white shadow-2xl",
          tagLabel: "text-emerald-400 font-bold",
          scopeLabel: "text-slate-400 font-mono",
          descLabel: "text-slate-400 font-medium",
          valueText: "text-white font-extrabold",
          inflowBg: "bg-black/20 border-slate-800/10",
          outflowBg: "bg-black/20 border-slate-800/10",
          inflowLabel: "text-slate-400 font-semibold",
          outflowLabel: "text-slate-400 font-semibold",
          inflowVal: "text-emerald-400 font-extrabold font-mono",
          outflowVal: "text-rose-400 font-extrabold font-mono",
          inflowIcon: "text-emerald-400",
          outflowIcon: "text-rose-400"
        };
    }
  };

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

            <div className="text-slate-500 text-[10px] p-1 font-mono uppercase tracking-wider">or high-speed local offline mode</div>

            {/* Custom High-Visibility Sandbox Mode Disclosure Alert */}
            <div className="bg-amber-500/10 border border-amber-500/20 text-amber-200 text-xs text-left p-4 rounded-xl space-y-1.5 shadow-inner">
              <span className="font-bold text-amber-400 text-[10px] tracking-wide uppercase font-mono flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 bg-amber-405 rounded-full animate-ping"></span>
                Security Local Disclaimer
              </span>
              <p className="leading-relaxed font-sans text-[11px] opacity-90">
                Notice: Local Mode is intended for feature demonstration only. Your data is stored strictly inside this device's browser memory and will not be backed up or synced to the cloud. To save your data safely online, please Sign in with Google.
              </p>
            </div>

            <button
              onClick={handleLaunchLocalSandbox}
              className="w-full py-3 px-4 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 active:scale-98 transition text-slate-950 font-bold text-xs rounded-xl flex items-center justify-center gap-2 shadow-lg cursor-pointer"
            >
              <Cpu className="w-4 h-4 text-slate-950" />
              <span>Launch Local Demo Session</span>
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
    <div className={`bg-[#0A0B0E] text-slate-200 h-screen max-h-screen flex overflow-hidden font-sans relative ${theme} ${theme === 'light' && !enableGlassTransparency ? 'glass-opaque' : ''}`}>
      
      {/* Ambient background glowing circles for premium glassmorphism */}
      {theme !== 'terracotta' && theme !== 'neubrutalism' && theme !== 'cozy-pixel' && theme !== 'vivid-ledger' && (enableBgAnimation ? (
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
      ))}

      {/* Sidebar Navigation */}
      <nav id="app-sidebar" className={`${theme === 'cozy-pixel' ? 'bg-white text-[#4A4A4A] border-r-2 border-[#4A4A4A] z-10' : theme === 'terracotta' ? 'bg-[#E2725B] text-[#FFF8F4] border-r border-[#FFF8F4]/20' : theme === 'neubrutalism' ? 'bg-[#F8E14B] text-black border-r-3 border-black font-bold z-10' : theme === 'vivid-ledger' ? 'bg-white text-slate-800 border-r border-[#6366f1]/20 z-10 shadow-sm' : 'bg-[#11141B] border-r border-slate-800'} hidden md:flex flex-col items-center lg:items-stretch p-4 lg:p-6 flex-shrink-0 transition-all duration-300 w-20 lg:w-64`}>
        <div className="flex items-center gap-3 mb-10 justify-center lg:justify-start cursor-default w-full">
          <div className={`w-10 h-10 ${theme === 'cozy-pixel' ? 'bg-[#D4BFFF] text-[#4A4A4A] border-2 border-[#4A4A4A] rounded-none' : theme === 'terracotta' ? 'bg-[#FFF8F4] text-[#E2725B] shadow-md' : theme === 'neubrutalism' ? 'bg-black text-[#F8E14B] border-2 border-black font-black' : theme === 'vivid-ledger' ? 'bg-[#6366F1] text-white border-2 border-indigo-600 rounded-2xl shadow-none' : 'bg-emerald-500 text-black shadow-[0_0_15px_rgba(16,185,129,0.3)]'} rounded-xl flex items-center justify-center shrink-0`}>
            <Cpu className="w-5 h-5" />
          </div>
          <div className="hidden lg:block min-w-0">
            <span className={`text-lg font-bold tracking-tight ${theme === 'cozy-pixel' ? 'text-[#4A4A4A] font-black' : theme === 'terracotta' ? 'text-[#FFF8F4]' : theme === 'neubrutalism' ? 'text-black font-black uppercase' : theme === 'vivid-ledger' ? 'text-[#6366F1] font-extrabold' : 'text-white'} block leading-tight`}>Aura Finance</span>
            <span className={`text-[10px] ${theme === 'cozy-pixel' ? 'text-[#D4BFFF] font-black' : theme === 'terracotta' ? 'text-[#FFF8F4]/90 font-bold' : theme === 'neubrutalism' ? 'text-black/80 font-black tracking-widest' : theme === 'vivid-ledger' ? 'text-[#4f46e5] font-black tracking-widest' : 'text-emerald-400 font-mono font-bold'} tracking-wider uppercase block`}>AI Suite</span>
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
              <LayoutDashboard className={`w-4.5 h-4.5 shrink-0 ${getNavIconColor('dashboard')}`} />
              <span className="hidden lg:inline">Dashboard Overview</span>
            </div>
            {currentTab === 'dashboard' && <span className={`w-1.5 h-1.5 ${theme === 'cozy-pixel' ? 'bg-[#4A4A4A] rounded-none' : theme === 'terracotta' ? 'bg-[#E2725B] rounded-none' : theme === 'vivid-ledger' ? 'bg-[#BEF264] rounded-full' : 'bg-white rounded-none'} hidden lg:inline`}></span>}
          </button>
 
          <button 
            id="tab-commitments-btn"
            onClick={() => setCurrentTab('commitments')}
            className={getNavButtonClass('commitments')}
          >
            <div className="flex items-center gap-3">
              <CalendarDays className={`w-4.5 h-4.5 shrink-0 ${getNavIconColor('commitments')}`} />
              <span className="hidden lg:inline">Commitments</span>
            </div>
            {currentTab === 'commitments' && <span className={`w-1.5 h-1.5 ${theme === 'cozy-pixel' ? 'bg-[#4A4A4A] rounded-none' : theme === 'terracotta' ? 'bg-[#E2725B] rounded-none' : theme === 'vivid-ledger' ? 'bg-[#BEF264] rounded-full' : 'bg-white rounded-none'} hidden lg:inline`}></span>}
          </button>
 
          <button 
            id="tab-history-btn"
            onClick={() => setCurrentTab('history')}
            className={getNavButtonClass('history')}
          >
            <div className="flex items-center gap-3">
              <History className={`w-4.5 h-4.5 shrink-0 ${getNavIconColor('history')}`} />
              <span className="hidden lg:inline">Logs Ledger</span>
            </div>
            {currentTab === 'history' && <span className={`w-1.5 h-1.5 ${theme === 'cozy-pixel' ? 'bg-[#4A4A4A] rounded-none' : theme === 'terracotta' ? 'bg-[#E2725B] rounded-none' : theme === 'vivid-ledger' ? 'bg-[#BEF264] rounded-full' : 'bg-white rounded-none'} hidden lg:inline`}></span>}
          </button>
 
          <button 
            id="tab-quicklog-btn"
            onClick={() => setCurrentTab('quick-log')}
            className={getNavButtonClass('quick-log')}
          >
            <div className="flex items-center gap-3">
              <Sparkles className={`w-4.5 h-4.5 shrink-0 ${getNavIconColor('quick-log')}`} />
              <span className="hidden lg:inline">AI Quick Scanner</span>
            </div>
            {sandboxLogs.length > 0 ? (
              <span className={`${theme === 'terracotta' ? 'bg-[#FFF8F4] text-[#E2725B]' : theme === 'vivid-ledger' ? 'bg-[#BEF264] text-[#111827]' : 'bg-white text-[#0A0B0E]'} text-[9px] font-bold px-1.5 py-0.5 rounded-full block animate-bounce hidden lg:block`}>{sandboxLogs.length}</span>
            ) : currentTab === 'quick-log' ? (
              <span className={`w-1.5 h-1.5 ${theme === 'cozy-pixel' ? 'bg-[#4A4A4A] rounded-none' : theme === 'terracotta' ? 'bg-[#E2725B] rounded-none' : theme === 'vivid-ledger' ? 'bg-[#BEF264] rounded-full' : 'bg-white rounded-none'} hidden lg:inline`}></span>
            ) : null}
          </button>
 
          <button 
            id="tab-coach-btn"
            onClick={() => {
              setCurrentTab('coach');
              setCoachViewMode('chat');
            }}
            className={getNavButtonClass('coach')}
          >
            <div className="flex items-center gap-3">
              <MessageSquare className={`w-4.5 h-4.5 shrink-0 ${getNavIconColor('coach')}`} />
              <span className="hidden lg:inline">AI Coach Chat</span>
            </div>
            {currentTab === 'coach' && <span className={`w-1.5 h-1.5 ${theme === 'cozy-pixel' ? 'bg-[#4A4A4A] rounded-none' : theme === 'terracotta' ? 'bg-[#E2725B] rounded-none' : theme === 'vivid-ledger' ? 'bg-[#BEF264] rounded-full' : 'bg-white rounded-none'} hidden lg:inline`}></span>}
          </button>
 
          <button 
            id="tab-settings-btn"
            onClick={() => {
              setCurrentTab('settings');
              setSettingsSubTab('menu');
            }}
            className={getNavButtonClass('settings')}
          >
            <div className="flex items-center gap-3">
              <SlidersHorizontal className={`w-4.5 h-4.5 shrink-0 ${getNavIconColor('settings')}`} />
              <span className="hidden lg:inline">App Settings</span>
            </div>
            {currentTab === 'settings' && <span className={`w-1.5 h-1.5 ${theme === 'cozy-pixel' ? 'bg-[#4A4A4A] rounded-none' : theme === 'terracotta' ? 'bg-[#E2725B] rounded-none' : theme === 'vivid-ledger' ? 'bg-[#BEF264] rounded-full' : 'bg-white rounded-none'} hidden lg:inline`}></span>}
          </button>
 
          <button 
            id="tab-account-btn"
            onClick={() => setCurrentTab('account')}
            className={getNavButtonClass('account')}
          >
            <div className="flex items-center gap-3">
              <Cpu className={`w-4.5 h-4.5 shrink-0 ${getNavIconColor('account')}`} />
              <span className="hidden lg:inline">Account Profile</span>
            </div>
            {currentTab === 'account' && <span className={`w-1.5 h-1.5 ${theme === 'cozy-pixel' ? 'bg-[#4A4A4A] rounded-none' : theme === 'terracotta' ? 'bg-[#E2725B] rounded-none' : theme === 'vivid-ledger' ? 'bg-[#BEF264] rounded-full' : 'bg-white rounded-none'} hidden lg:inline`}></span>}
          </button>
        </div>
 
        {/* Dynamic Coach Tips foot panel */}
        <div className="mt-auto w-full">
          {/* Desktop full view */}
          <div className={`hidden lg:block p-4 ${theme === 'terracotta' ? 'bg-white/10 border-white/20 text-[#FFF8F4]' : theme === 'vivid-ledger' ? 'bg-[#6366F1]/10 border-[#6366F1]/20 text-slate-200' : 'bg-slate-900/30 border-slate-800/80'} rounded-2xl border shadow-md`}>
            <p className={`text-[10px] font-bold ${theme === 'terracotta' ? 'text-white' : theme === 'vivid-ledger' ? 'text-[#BEF264]' : 'text-emerald-400'} uppercase tracking-widest flex items-center gap-1 mb-2`}>
              <Sparkles className="w-3.5 h-3.5" /> Advisor Note
            </p>
            <p className={`text-xs leading-relaxed ${theme === 'terracotta' ? 'text-[#FFF8F4]/90' : theme === 'vivid-ledger' ? 'text-slate-300' : 'text-slate-400'} italic`}>
              "Your fixed overhead makes up {((commitments.filter(c => c.isEnabled).reduce((acc, c) => acc + getNormalizedMonthlyRate(c.amount, c.frequency), 0) / (incomeSetup.totalMonthlyIncome || 1)) * 100).toFixed(0)}% of earnings. Build a 3-month savings safety cushion soon."
            </p>
          </div>
          {/* Tablet icon-only hover popover view */}
          <div className={`hidden md:flex lg:hidden justify-center p-2 relative group cursor-pointer ${theme === 'terracotta' ? 'text-white hover:text-[#FFF8F4]' : theme === 'vivid-ledger' ? 'text-[#BEF264] hover:text-[#BEF264]/80' : 'text-emerald-400 hover:text-emerald-300'}`}>
            <Sparkles className="w-5 h-5 animate-pulse" />
            <div className={`absolute left-16 bottom-2 hidden group-hover:block ${theme === 'terracotta' ? 'bg-[#FFFFFF] text-[#2D2825] border border-[#EADAC9] shadow-lg text-left' : theme === 'vivid-ledger' ? 'bg-[#111827] text-slate-200 border border-[#6366F1]/30' : 'bg-[#11141B] text-slate-200 border border-slate-800'} rounded-xl p-3 w-56 text-xs shadow-xl z-50`}>
              <p className={`font-bold text-[10px] uppercase ${theme === 'terracotta' ? 'text-[#E2725B]' : theme === 'vivid-ledger' ? 'text-[#BEF264]' : 'text-emerald-400'} mb-1`}>Advisor Note</p>
              <p className={`italic ${theme === 'terracotta' ? 'text-[#2D2825]' : theme === 'vivid-ledger' ? 'text-slate-300' : 'text-slate-400'} leading-normal mb-0`}>
                "Your fixed overhead makes up {((commitments.filter(c => c.isEnabled).reduce((acc, c) => acc + getNormalizedMonthlyRate(c.amount, c.frequency), 0) / (incomeSetup.totalMonthlyIncome || 1)) * 100).toFixed(0)}% of earnings. Build a 3-month savings safety cushion soon."
              </p>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content Space */}
      <main 
        id="app-main-content"
        className="flex-1 flex flex-col h-full max-h-full overflow-y-auto"
        onScroll={() => {
          setIsFabVisible(false);
          if (scrollTimeoutRef.current) {
            clearTimeout(scrollTimeoutRef.current);
          }
          scrollTimeoutRef.current = setTimeout(() => {
            setIsFabVisible(true);
          }, 150);
        }}
      >
        
        {/* Header Block */}
        <header className={`sticky top-0 z-40 h-16 sm:h-20 border-b-2 ${theme === 'cozy-pixel' ? 'border-[#4A4A4A] bg-white text-[#4A4A4A]' : theme === 'terracotta' ? 'border-[#EADAC9] bg-[#FFF8F4]' : theme === 'vivid-ledger' ? 'border-[#6366f1]/15 bg-[#f9f8f3] text-[#111827]' : 'border-slate-200/55 dark:border-slate-800/60 bg-white/70 dark:bg-[#0D0F14]/75 backdrop-blur-md'} flex items-center justify-between px-4 sm:px-8 shadow-none flex-shrink-0`}>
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
              <div className="flex items-center gap-2">
                <p className="text-xs text-slate-500">Live AI Banking Platform • May 2026 Strategy Overview</p>
                {isFirebaseLoaded ? (
                  <span className="inline-flex items-center gap-1 text-[9px] bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 px-1.5 py-0.5 rounded-full font-mono font-bold">
                    <span className="w-1 h-1 rounded-full bg-emerald-500 animate-pulse" /> Cloud
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[9px] bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 px-1.5 py-0.5 rounded-full font-mono font-bold">
                    <span className="w-1 h-1 rounded-full bg-amber-500" /> Cached
                  </span>
                )}
              </div>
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
              onClick={() => {
                setCurrentTab('settings');
                setSettingsSubTab('menu');
              }}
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
              title={maskEmail(user.email)}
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
              <div 
                id="fast-log-modal-overlay" 
                className="fixed inset-0 bg-black/60 dark:bg-black/85 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 z-50 animate-fade-in"
              >
                {/* Backdrop Click Dismiss */}
                <div className="absolute inset-0 cursor-default" onClick={() => setShowFastLogForm(false)} />
                
                <motion.div 
                  id="fast-log-sheet"
                  className="w-full sm:max-w-md bg-white dark:bg-[#161B22] border-t sm:border border-slate-200 dark:border-slate-800 rounded-t-2xl sm:rounded-2xl p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto pb-[calc(2.5rem+env(safe-area-inset-bottom))] z-51 text-xs text-slate-700 dark:text-slate-300"
                  initial={isMobileScreen ? { y: "100%" } : { scale: 0.95, opacity: 0 }}
                  animate={isMobileScreen ? { y: 0 } : { scale: 1, opacity: 1 }}
                  exit={isMobileScreen ? { y: "100%" } : { scale: 0.95, opacity: 0 }}
                  transition={{ type: "spring", damping: 25, stiffness: 350 }}
                >
                  {/* Decorative Drag Handle on Mobile Bottom Sheet */}
                  <div className="sm:hidden w-12 h-1 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mb-5 -mt-2 cursor-pointer" onClick={() => setShowFastLogForm(false)} />

                  <button 
                    type="button"
                    onClick={() => setShowFastLogForm(false)}
                    className="absolute right-4 top-4 text-slate-400 hover:text-slate-600 dark:hover:text-[#F3F4F6] cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>

                  <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-widest mb-4 border-b border-slate-200 dark:border-slate-800 pb-2 flex items-center gap-1.5 justify-center">
                    {fastLogType === 'transfer' ? (
                      <>
                        <ArrowUpDown className="w-4.5 h-4.5 text-violet-500" /> Fund-Transfer Ledger
                      </>
                    ) : (
                      <>
                        <Plus className="w-4.5 h-4.5 text-emerald-500" /> Manually Ledger Transaction
                      </>
                    )}
                  </h3>

                  {/* Toggle of Expense - Income - Transfer */}
                  <div className="flex justify-center mb-5">
                    <div className="bg-slate-50 dark:bg-[#0A0B0E] p-1 rounded-xl border border-slate-200 dark:border-slate-800 flex w-full max-w-xs items-center cursor-pointer select-none relative h-[38px]">
                      {/* Interactive slide indicator */}
                      <div className={`absolute top-1 bottom-1 w-[calc(33.33%-3px)] rounded-lg transition-all duration-200 ease-out ${
                        fastLogType === 'expense'
                          ? 'bg-rose-500 shadow-sm left-1'
                          : fastLogType === 'income'
                          ? 'bg-emerald-500 shadow-sm left-[calc(33.33%+1px)]'
                          : 'bg-violet-600 shadow-sm left-[calc(66.66%+2px)]'
                      }`} />
                      <button 
                        type="button" 
                        onClick={() => {
                          setFastLogType('expense');
                          const expChoices = Array.from(new Set([...customCategories, "Food", "Rent", "Bills", "Shopping", "Entertainment", "Other Expense"]));
                          if (!expChoices.includes(fastLogCat)) {
                            setFastLogCat(expChoices[0] || "Food");
                          }
                        }}
                        className={`flex-1 text-center text-[10px] sm:text-xs py-1.5 font-extrabold uppercase tracking-wider z-10 transition-colors ${
                          fastLogType === 'expense' ? 'text-white' : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        Expense
                      </button>
                      <button 
                        type="button" 
                        onClick={() => {
                          setFastLogType('income');
                          const incChoices = Array.from(new Set([...incomeCategories.map(ic => ic.name), "Salaries", "Freelance", "Investment", "Bonus", "Other Income"]));
                          if (!incChoices.includes(fastLogCat)) {
                            setFastLogCat(incChoices[0] || "Salaries");
                          }
                        }}
                        className={`flex-1 text-center text-[10px] sm:text-xs py-1.5 font-extrabold uppercase tracking-wider z-10 transition-colors ${
                          fastLogType === 'income' ? 'text-white' : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        Income
                      </button>
                      <button 
                        type="button"
                        onClick={() => {
                          setFastLogType('transfer');
                          setFastLogCat("Transfer");
                          if (!transferSourceId && accounts.length > 0) {
                            setTransferSourceId(accounts[0].id);
                          }
                          if (!transferDestId && accounts.length > 1) {
                            setTransferDestId(accounts[1].id);
                          }
                        }}
                        className={`flex-1 text-center text-[10px] sm:text-xs py-1.5 font-extrabold uppercase tracking-wider z-10 transition-colors ${
                          fastLogType === 'transfer' ? 'text-white' : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        Transfer
                      </button>
                    </div>
                  </div>
                  
                  <form onSubmit={handleUnifiedManualSubmit} className="space-y-4">
                    {fastLogType === 'transfer' ? (
                      /* Transfer fields */
                      <div className="space-y-4">
                        {/* Amount */}
                        <div className="space-y-1">
                          <label className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-widest block font-mono">Transfer Amount ({currencySymbol}) *</label>
                          <div className="relative flex items-center">
                            <input 
                              type="number" 
                              step="any"
                              required
                              value={fastLogAmount}
                              onChange={e => {
                                setFastLogAmount(e.target.value);
                                setTransferAmountVal(e.target.value);
                              }}
                              placeholder="0.00"
                              className="w-full pl-3 pr-10 py-2 bg-slate-50 dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 text-slate-905 dark:text-white rounded-lg outline-none focus:ring-1 focus:ring-violet-500 text-sm font-mono"
                            />
                            <button
                              type="button"
                              onClick={() => setShowCalculatorModal(true)}
                              className="absolute right-2.5 p-1 text-slate-400 hover:text-emerald-505 dark:hover:text-emerald-400 transition cursor-pointer"
                              title="Open Calculator"
                            >
                              <Calculator className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {/* Source Wallet (Origin) */}
                        <div className="space-y-1">
                          <label className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-widest block font-mono">Source Account (Origin) *</label>
                          <select
                            required
                            value={transferSourceId}
                            onChange={e => {
                              setTransferSourceId(e.target.value);
                              if (transferDestId === e.target.value) {
                                setTransferDestId("");
                              }
                            }}
                            className="w-full h-[38px] px-3 py-2 bg-slate-50 dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 text-slate-905 dark:text-white rounded-xl outline-none focus:ring-1 focus:ring-violet-500 cursor-pointer"
                          >
                            <option value="" disabled>-- Choose Source Wallet --</option>
                            {accounts.map(acc => (
                              <option key={acc.id} value={acc.id}>
                                {acc.name} (Available: {currencySymbol}{getAppAccountBalance(acc.id).toFixed(2)})
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Destination Wallet (Recipient) */}
                        <div className="space-y-1">
                          <label className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-widest block font-mono">Destination Account (Recipient) *</label>
                          <select
                            required
                            value={transferDestId}
                            onChange={e => setTransferDestId(e.target.value)}
                            className="w-full h-[38px] px-3 py-2 bg-slate-50 dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 text-slate-905 dark:text-white rounded-xl outline-none focus:ring-1 focus:ring-violet-500 cursor-pointer"
                          >
                            <option value="" disabled>-- Choose Destination Wallet --</option>
                            {accounts.filter(a => a.id !== transferSourceId).map(acc => (
                              <option key={acc.id} value={acc.id}>
                                {acc.name} (Current: {currencySymbol}{getAppAccountBalance(acc.id).toFixed(2)})
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Date and Time */}
                        <div className="space-y-1">
                          <label className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-widest block font-mono">Date and Time *</label>
                          <input 
                            type="datetime-local"
                            required
                            value={transferDate.substring(0, 16)}
                            onChange={e => setTransferDate(e.target.value)}
                            className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-lg outline-none focus:ring-1 focus:ring-violet-500 font-mono"
                          />
                        </div>
                      </div>
                    ) : (
                      /* Original Expense / Income Fields */
                      <div className="space-y-4">
                        {/* Amount Block */}
                        <div className="space-y-1">
                          <label className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-widest block font-mono">Amount ({currencySymbol}) *</label>
                          <div className="relative flex items-center">
                            <input 
                              ref={amountInputRef}
                              type="number" 
                              step="any"
                              required
                              value={fastLogAmount}
                              onChange={e => {
                                setFastLogAmount(e.target.value);
                                setTransferAmountVal(e.target.value);
                              }}
                              placeholder="0.00"
                              className="w-full pl-3 pr-10 py-2 bg-slate-50 dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-705 text-slate-900 dark:text-white rounded-lg outline-none focus:ring-1 focus:ring-emerald-500 text-sm font-mono"
                            />
                            <button
                              type="button"
                              onClick={() => setShowCalculatorModal(true)}
                              className="absolute right-2.5 p-1 text-slate-400 hover:text-emerald-500 dark:hover:text-emerald-400 transition cursor-pointer"
                              title="Open Calculator"
                            >
                              <Calculator className="w-4 h-4" />
                            </button>
                          </div>
                          
                          {/* Price Suggestion Tags */}
                          <div className="flex gap-1.5 overflow-x-auto py-1 scrollbar-none scroll-smooth">
                            {suggestionPriceTags.map((tag) => (
                              <button
                                key={tag}
                                type="button"
                                onClick={() => {
                                  const cleanNum = tag.replace(/[^0-9.]/g, '');
                                  setFastLogAmount(cleanNum);
                                  setTransferAmountVal(cleanNum);
                                }}
                                className="px-2.5 py-1 bg-slate-50 hover:bg-slate-100 dark:bg-slate-900 border border-slate-150 dark:border-slate-800 hover:border-emerald-555 dark:hover:border-emerald-500 text-[10px] font-mono font-black rounded-lg text-emerald-650 dark:text-emerald-400 shadow-sm cursor-pointer transition-all active:scale-95 shrink-0"
                              >
                                {tag}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Category & Payment Method Side-by-Side */}
                        <div className="grid grid-cols-2 gap-3.5">
                          {/* Dropdown Select Category */}
                          <div className="space-y-1">
                            <label className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-widest block font-mono">Category *</label>
                            <select
                              value={fastLogCat}
                              onChange={e => setFastLogCat(e.target.value)}
                              className="w-full h-[38px] px-3 py-2 bg-slate-50 dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-300 rounded-xl outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
                            >
                              {fastLogType === 'income' ? (
                                Array.from(new Set([...incomeCategories.map(ic => ic.name), "Salaries", "Freelance", "Investment", "Bonus", "Other Income"])).map(cat => (
                                  <option key={cat} value={cat}>{cat}</option>
                                ))
                              ) : fastLogType === 'transfer' ? (
                                <option value="Transfer">Transfer</option>
                              ) : (
                                Array.from(new Set([...customCategories, "Food", "Rent", "Bills", "Shopping", "Entertainment", "Other Expense"])).map(cat => (
                                  <option key={cat} value={cat}>{cat}</option>
                                ))
                              )}
                            </select>
                          </div>

                          {/* Payment Method Selector */}
                          <div className="space-y-1">
                            <label className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-widest block font-mono">Payment Method *</label>
                            <select 
                              value={fastLogMethod} 
                              onChange={e => setFastLogMethod(e.target.value)}
                              className="w-full h-[38px] px-3 py-2 bg-slate-50 dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-300 rounded-xl outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
                            >
                              <option value="Cash">Cash</option>
                              <option value="Debit Card">Debit Card</option>
                              <option value="Credit Card">Credit Card</option>
                              <option value="e-Wallet">e-Wallet</option>
                              <option value="Bank Transfer">Bank Transfer</option>
                            </select>
                          </div>
                        </div>

                        {/* Description Block */}
                        <div className="space-y-1">
                          <label className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-widest block font-mono">Description & Retailer *</label>
                          <input 
                            type="text" 
                            required
                            value={fastLogDesc}
                            onChange={e => setFastLogDesc(e.target.value)}
                            placeholder="e.g. Starbucks Latte"
                            className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-lg outline-none focus:ring-1 focus:ring-emerald-500"
                          />
                          
                          {/* Description Quick Suggestion Tags */}
                          <div className="flex gap-1.5 overflow-x-auto py-1 scrollbar-none scroll-smooth">
                            {suggestionDescTags.map((tag) => (
                              <button
                                key={tag}
                                type="button"
                                onClick={() => {
                                  setFastLogDesc(tag);
                                }}
                                className="px-2.5 py-1 bg-slate-50 hover:bg-slate-100 dark:bg-slate-900 border border-slate-150 dark:border-slate-800 hover:border-slate-350 dark:hover:border-slate-700 text-[10px] font-semibold rounded-lg text-slate-700 dark:text-slate-300 shadow-sm cursor-pointer transition-all active:scale-95 shrink-0"
                              >
                                {tag}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* ADVANCED DETAILS COLLAPSIBLE (Inside the bottom card of modal) */}
                        <div className="bg-slate-50 dark:bg-[#0D0F14]/40 border border-slate-150 dark:border-slate-800/80 rounded-xl p-3 space-y-2">
                          <button
                            type="button"
                            onClick={() => setShowAdvancedDetails(!showAdvancedDetails)}
                            className="flex items-center justify-between w-full text-slate-700 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white font-bold transition-colors cursor-pointer"
                          >
                            <span className="text-[10px] uppercase tracking-widest flex items-center gap-1.5 font-mono">
                              🛠 Advanced Details & Date Override
                            </span>
                            {showAdvancedDetails ? (
                              <ChevronUp className="w-4 h-4 text-emerald-500" />
                            ) : (
                              <ChevronDown className="w-4 h-4 text-slate-400" />
                            )}
                          </button>

                          {/* Revealed Collapsible Panel */}
                          <AnimatePresence initial={false}>
                            {showAdvancedDetails && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: "auto", opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.2 }}
                                className="overflow-hidden space-y-3 pt-2 border-t border-slate-200/50 dark:border-slate-800/50"
                              >
                                {/* Account Selector */}
                                <div className="space-y-1">
                                  <label className="text-[9px] text-slate-500 dark:text-slate-450 font-bold uppercase tracking-widest block font-mono">Assigned Account</label>
                                  <select 
                                    value={fastLogAccountId} 
                                    onChange={e => setFastLogAccountId(e.target.value)}
                                    className="w-full px-3 py-2 bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-300 rounded-lg outline-none cursor-pointer"
                                  >
                                    {accounts.map(acc => (
                                      <option key={acc.id} value={acc.id}>{acc.name}</option>
                                    ))}
                                  </select>
                                </div>

                                {/* Date of Entry Picker */}
                                <div className="space-y-1">
                                  <label className="text-[9px] text-slate-500 dark:text-slate-450 font-bold uppercase tracking-widest block font-mono">Date of Entry</label>
                                  <input 
                                    type="datetime-local" 
                                    value={fastLogDate} 
                                    onChange={e => setFastLogDate(e.target.value)}
                                    className="w-full px-3 py-2 bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-300 rounded-lg outline-none font-mono"
                                  />
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      </div>
                    )}

                    {/* Exclude from Budget Tracker Switch */}
                    <div className="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 rounded-lg my-2">
                      <div>
                        <span className="text-[10px] font-bold text-slate-800 dark:text-slate-200 block uppercase font-mono">Exclude from Budget Tracker</span>
                        <span className="text-[9px] text-slate-500 block leading-tight">Omit from budget calculations while keeping in ledger totals</span>
                      </div>
                      <input
                        type="checkbox"
                        checked={fastLogExcludeFromBudget}
                        onChange={(e) => setFastLogExcludeFromBudget(e.target.checked)}
                        className="w-4 h-4 accent-amber-500 rounded cursor-pointer shrink-0 ml-2"
                      />
                    </div>

                    {/* Modal Actions Footer */}
                    <div className="flex justify-end gap-2.5 border-t border-slate-200 dark:border-slate-800 pt-3 mt-1">
                      <button 
                        type="button" 
                        onClick={() => setShowFastLogForm(false)}
                        className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 text-slate-700 text-xs font-bold rounded-xl transition cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button 
                        type="submit" 
                        className={`px-5 py-2 font-extrabold text-xs rounded-xl shadow-lg transition-all duration-100 cursor-pointer active:scale-95 ${
                          fastLogType === 'transfer'
                            ? 'bg-violet-600 hover:bg-violet-750 text-white shadow-violet-500/20'
                            : 'bg-emerald-500 hover:bg-emerald-600 text-[#0A0B0E] shadow-emerald-500/20'
                        }`}
                      >
                        {fastLogType === 'transfer' ? "Execute Transfer" : "Log Transaction"}
                      </button>
                    </div>
                  </form>
                </motion.div>
              </div>
            )}
          </AnimatePresence>

          {/* Snappy Floating Action Button (FAB) (Positioned safely above bottom nav/dock) */}
          <AnimatePresence>
            {isFabVisible && (
              <>
                {/* Add Transaction FAB */}
                <motion.button
                  id="manual-fast-log-fab"
                  onClick={() => setShowFastLogForm(true)}
                  className="fixed bottom-20 right-4 sm:right-6 md:bottom-6 md:right-6 bg-emerald-500 hover:bg-emerald-600 active:scale-95 text-[#0A0B0E] w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center shadow-[0_4px_14px_rgba(16,185,129,0.5)] cursor-pointer z-42"
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0, opacity: 0 }}
                  transition={{ duration: 0.1, ease: "easeOut" }}
                  whileHover={{ scale: 1.05 }}
                  aria-label="Add Transaction FAB"
                >
                  <Plus className="w-6 h-6 sm:w-7 sm:h-7 stroke-[2.5]" />
                </motion.button>
              </>
            )}
          </AnimatePresence>

          {/* RENDERING ACTIVE TABS */}
          {currentTab === 'dashboard' && (() => {
            const MONTH_NAMES = [
              "January", "February", "March", "April", "May", "June",
              "July", "August", "September", "October", "November", "December"
            ];

            const getDashboardSubTabClass = (subTab: typeof dashboardSubPage) => {
              const isActive = dashboardSubPage === subTab;
              const baseStyles = "px-2.5 py-1 rounded-md text-[9px] sm:text-[10px] font-extrabold transition-all flex items-center gap-1 uppercase tracking-wider cursor-pointer select-none";
              
              if (theme === 'vivid-ledger') {
                if (isActive) {
                  return `${baseStyles} bg-[#6366F1] text-white border border-[#BEF264]/60 shadow-[0_2px_4px_rgba(99,102,241,0.2)] transform scale-105`;
                }
                return `${baseStyles} text-slate-600 bg-slate-100 hover:bg-[#6366F1]/10 hover:text-[#6366F1] border border-transparent dark:text-slate-350 dark:bg-slate-800/30`;
              }
              if (theme === 'midnight-pastel') {
                if (isActive) {
                  return `${baseStyles} bg-[#6C5CE7] text-white border border-[#72E1D1]/60 scale-105`;
                }
                return `${baseStyles} text-[#E6E1E5]/80 bg-[#6C5CE7]/10 hover:bg-[#6C5CE7]/20 hover:text-white`;
              }
              if (theme === 'cozy-pixel') {
                if (isActive) {
                  return `${baseStyles} bg-[#D4BFFF] text-[#4A4A4A] border-2 border-[#4A4A4A] shadow-none rounded-none`;
                }
                return `${baseStyles} text-[#4A4A4A]/70 bg-white border-2 border-dashed border-[#4A4A4A]/25 hover:bg-[#D4BFFF]/20 rounded-none hover:text-[#4A4A4A]`;
              }
              if (theme === 'neubrutalism') {
                if (isActive) {
                  return `${baseStyles} bg-[#F8E14B] text-black border-2 border-black shadow-[2px_2px_0_0_#000] rounded-none translate-x-[-1px] translate-y-[-1px]`;
                }
                return `${baseStyles} bg-white text-black border-2 border-black hover:bg-[#F8E14B]/35 rounded-none`;
              }
              if (theme === 'terracotta') {
                if (isActive) {
                  return `${baseStyles} bg-[#E2725B] text-white border border-[#FFF8F4]/20 shadow-md scale-105`;
                }
                return `${baseStyles} text-[#FFF8F4]/80 bg-[#E2725B]/10 hover:bg-[#E2725B]/20 hover:text-white`;
              }
              if (theme === 'light') {
                if (isActive) {
                  return `${baseStyles} bg-emerald-600 text-white shadow-xs border border-emerald-500 scale-105`;
                }
                return `${baseStyles} text-slate-500 bg-slate-100 hover:bg-slate-200 hover:text-slate-800`;
              }
              // Dark / Default themes
              if (isActive) {
                return `${baseStyles} bg-emerald-500 text-black shadow-xs shadow-emerald-500/10 scale-105`;
              }
              return `${baseStyles} text-slate-400 hover:text-white bg-slate-900/15 dark:bg-slate-800/35 hover:bg-slate-800/50`;
            };

            return (
              <motion.div 
                initial={{ opacity: 0 }} 
                animate={{ opacity: 1 }}
                className="space-y-3 sm:space-y-6"
              >
                {/* Horizontal scrollable page selection bar - Cleaner inline floating view with smaller tabs */}
                <div className="relative flex items-center justify-between gap-2.5 font-sans w-full overflow-x-auto scrollbar-none pb-1">
                  <div className="flex items-center gap-1 scrollbar-none flex-nowrap overflow-x-auto">
                    <button
                      type="button"
                      onClick={() => setDashboardSubPage('home')}
                      className={getDashboardSubTabClass('home')}
                    >
                      <Layers className="w-2.5 h-2.5 hidden sm:inline-block" />
                      <span className="inline sm:hidden">Home</span>
                      <span className="hidden sm:inline">Home View</span>
                    </button>

                    <button
                      type="button"
                      id="dashboard-subpage-accounts-btn"
                      onClick={() => setDashboardSubPage('accounts')}
                      className={getDashboardSubTabClass('accounts')}
                    >
                      <Wallet className="w-2.5 h-2.5 hidden sm:inline-block" />
                      <span className="inline sm:hidden">Wallet</span>
                      <span className="hidden sm:inline">Accounts Overview</span>
                    </button>

                    <button
                      type="button"
                      id="dashboard-subpage-categories-btn"
                      onClick={() => setDashboardSubPage('categories')}
                      className={getDashboardSubTabClass('categories')}
                    >
                      <Coins className="w-2.5 h-2.5 hidden sm:inline-block" />
                      <span className="inline sm:hidden">Categories</span>
                      <span className="hidden sm:inline">Category Hub</span>
                    </button>

                    <button
                      type="button"
                      id="dashboard-subpage-matrix-btn"
                      onClick={() => setDashboardSubPage('matrix')}
                      className={getDashboardSubTabClass('matrix')}
                    >
                      <Grid className="w-2.5 h-2.5 hidden sm:inline-block" />
                      <span className="inline sm:hidden">Report</span>
                      <span className="hidden sm:inline">One-Year Matrix</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setDashboardSubPage('summary')}
                      className={getDashboardSubTabClass('summary')}
                    >
                      <Activity className="w-2.5 h-2.5 hidden sm:inline-block" />
                      <span className="inline sm:hidden">Summary</span>
                      <span className="hidden sm:inline">Summary Trends</span>
                    </button>
                  </div>
                  
                  {/* Context quick info badge - smaller */}
                  <div className="hidden sm:flex items-center gap-1 px-1.5 py-0.5 bg-slate-800 border border-slate-700/60 rounded-lg shadow-xs">
                    <span className="w-1 h-1 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-[8px] font-black text-slate-350 uppercase tracking-widest font-mono">
                      Scope: {MONTH_NAMES[selectedMonth]} {selectedYear}
                    </span>
                  </div>
                </div>

                {/* Switch sub-view pages cleanly */}
                {dashboardSubPage === 'home' && (
                  <>
                    {/* Core Dashboard UI */}
                    <BudgetDashboard 
                      accounts={accounts}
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
                      onRemoveCustomCategory={handleRemoveCustomCategory}
                      currencySymbol={currencySymbol}
                      theme={theme}
                      selectedMonth={selectedMonth}
                      selectedYear={selectedYear}
                      setSelectedMonth={setSelectedMonth}
                      setSelectedYear={setSelectedYear}
                      isBudgetSavedThisMonth={!!monthlyBudgets[`${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}`]}
                      onSaveBudgetThisMonth={() => handleUpdateRecommendations(recommendations)}
                      onEditDistribution={() => {
                        setCurrentTab('settings');
                        setSettingsSubTab('distribution');
                      }}
                      onAutoBalance={() => {
                        autoBalanceUnlocked();
                      }}
                      savingGoals={savingGoals}
                    />

                    {/* Recent Transaction Mini Table in Dashboard */}
                    <div id="dashboard-quick-ledger-log" className={ledgerStyle.card}>
                      <div 
                        onClick={() => setIsLedgerLogExpanded(!isLedgerLogExpanded)}
                        className="p-6 flex items-center justify-between gap-4 cursor-pointer hover:bg-slate-50/5 dark:hover:bg-slate-900/10 transition text-left select-none"
                      >
                        <h3 className={ledgerStyle.headerText}>
                          <span className={ledgerStyle.headerBadge} />
                          Quick Ledger Log
                        </h3>
                        <div className="flex items-center gap-2.5">
                          <button 
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setCurrentTab('history');
                            }}
                            className={ledgerStyle.manageBtn}
                          >
                            Manage / History
                          </button>
                          <div className={ledgerStyle.collapseBadge}>
                            <span>{isLedgerLogExpanded ? "HIDE" : "SHOW"}</span>
                            <ChevronDown className={`h-3 w-3 text-slate-500 transition-transform duration-300 ${isLedgerLogExpanded ? 'rotate-180' : ''}`} />
                          </div>
                        </div>
                      </div>

                      <AnimatePresence initial={false}>
                        {isLedgerLogExpanded && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2, ease: "easeInOut" }}
                            className="overflow-hidden"
                          >
                            <div className={ledgerStyle.borderDivider}>
                              {logs.length === 0 ? (
                                <p className={ledgerStyle.emptyText}>No transactions recorded yet in this layout.</p>
                              ) : (
                                <div className="space-y-2 max-h-72 overflow-y-auto">
                                  {logs.slice(0, 5).map(log => (
                                    <div key={log.id} className={ledgerStyle.listItem}>
                                      <div className="flex items-start gap-3 sm:items-center min-w-0">
                                        <div className={`p-2 rounded-xl shrink-0 ${log.type === 'income' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'bg-rose-500/10 text-rose-500'}`}>
                                          {log.type === 'income' ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
                                        </div>
                                        <div className="min-w-0">
                                          <div className="flex items-center gap-1.5 flex-wrap">
                                            <p className={`font-bold break-words line-clamp-2 sm:line-clamp-none ${ledgerStyle.itemTextPrimary}`}>{log.description}</p>
                                            {log.excludeFromBudget && (
                                              <span className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 uppercase font-mono text-[8px] font-bold px-1 py-0.5 rounded shrink-0">
                                                Excluded
                                              </span>
                                            )}
                                          </div>
                                          <span className={`italic uppercase block mt-0.5 ${ledgerStyle.itemTextSecondary}`}>{log.category} • {log.date ? log.date.replace("T", " ") : ""} • {accounts.find(a => a.id === (log.account_id || "primary-wallet"))?.name || "Primary Wallet"}</span>
                                        </div>
                                      </div>
                                      <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center font-mono border-t border-slate-800/10 sm:border-t-0 pt-2 sm:pt-0 w-full sm:w-auto">
                                        <span className="sm:hidden text-[10px] text-slate-500 uppercase font-bold tracking-wider">Amount:</span>
                                        <div className="text-right flex flex-row sm:flex-col items-center sm:items-end gap-2 sm:gap-0">
                                          <span className={`font-bold block ${log.type === 'income' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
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
                      </AnimatePresence>
                    </div>
                  </>
                )}

                {dashboardSubPage === 'summary' && (
                  <SummaryPage
                    logs={logs}
                    customCategories={customCategories}
                    currencySymbol={currencySymbol}
                    theme={theme as any}
                    monthlyBudgets={monthlyBudgets}
                    getRecommendationsForMonth={getRecommendationsForMonth}
                    incomeAmount={incomeSetup.incomeAmount}
                    totalMonthlyIncome={incomeSetup.totalMonthlyIncome}
                    selectedMonth={selectedMonth}
                    selectedYear={selectedYear}
                    setSelectedMonth={setSelectedMonth}
                    setSelectedYear={setSelectedYear}
                    customGeminiApiKey={customGeminiApiKey}
                    useDecimals={useDecimals}
                  />
                )}

                {dashboardSubPage === 'matrix' && (
                  <MatrixPage
                    logs={logs}
                    customCategories={customCategories}
                    currencySymbol={currencySymbol}
                    theme={theme as any}
                    monthlyBudgets={monthlyBudgets}
                    getRecommendationsForMonth={getRecommendationsForMonth}
                    selectedMonth={selectedMonth}
                    selectedYear={selectedYear}
                    setSelectedMonth={setSelectedMonth}
                    setSelectedYear={setSelectedYear}
                    onUpdateBudgetForMonth={handleUpdateRecommendationsForMonth}
                    totalMonthlyIncome={incomeSetup.totalMonthlyIncome}
                    commitments={commitments}
                    savingGoals={savingGoals}
                  />
                )}

                {dashboardSubPage === 'accounts' && (
                  <AccountsPage
                    accounts={accounts}
                    logs={logs}
                    savingGoals={savingGoals}
                    currencySymbol={currencySymbol}
                    theme={theme}
                    useDecimals={useDecimals}
                    onAddAccount={(newAcc) => setAccounts([...accounts, newAcc])}
                    onUpdateAccount={(updatedAcc) => setAccounts(accounts.map(acc => acc.id === updatedAcc.id ? updatedAcc : acc))}
                    onDeleteAccount={(accId) => setAccounts(accounts.filter(acc => acc.id !== accId))}
                    onAddLogs={handleAddLogs}
                    setLogs={setLogs}
                    showToast={(msg, type) => setToast({ message: msg, type })}
                    onViewHistory={(accId) => {
                      setFilterAccountId(accId);
                      setCurrentTab('history');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    onQuickDeposit={(accId) => {
                      setFastLogType("income");
                      setFastLogAccountId(accId);
                      setShowFastLogForm(true);
                      setCurrentTab('dashboard');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    onQuickWithdrawal={(accId) => {
                      setFastLogType("expense");
                      setFastLogAccountId(accId);
                      setShowFastLogForm(true);
                      setCurrentTab('dashboard');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    onQuickTransfer={(accId) => {
                      setTransferSourceId(accId);
                      setTransferDestId("");
                      setFastLogType('transfer');
                      setShowFastLogForm(true);
                    }}
                  />
                )}

                {dashboardSubPage === 'categories' && (
                  <CategoryHub
                    customCategories={customCategories}
                    setCustomCategories={setCustomCategories}
                    recommendations={recommendations}
                    setRecommendations={setRecommendations}
                    incomeCategories={incomeCategories}
                    setIncomeCategories={setIncomeCategories}
                    logs={logs}
                    setLogs={setLogs}
                    currencySymbol={currencySymbol}
                    theme={theme}
                    selectedMonth={selectedMonth}
                    selectedYear={selectedYear}
                    totalMonthlyIncome={incomeSetup.totalMonthlyIncome}
                    handleRenameCategory={handleRenameCategory}
                    handleAddCustomCategory={handleAddCustomCategory}
                    handleRemoveCustomCategory={handleRemoveCustomCategory}
                    useDecimals={useDecimals}
                  />
                )}
              </motion.div>
            );
          })()}

          {currentTab === 'commitments' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <CommitmentsMgr 
                commitments={commitments}
                onAddCommitment={(newC) => setCommitments([...commitments, newC])}
                onEditCommitment={(editedC) => setCommitments(commitments.map(c => c.id === editedC.id ? editedC : c))}
                onDeleteCommitment={handleDeleteCommitment}
                onToggleCommitment={(id) => setCommitments(commitments.map(c => c.id === id ? { ...c, isEnabled: !c.isEnabled } : c))}
                onPayCommitment={handlePayCommitment}
                currencySymbol={currencySymbol}
                savingGoals={savingGoals}
                setSavingGoals={setSavingGoals}
                trashSavingGoals={trashSavingGoals}
                setTrashSavingGoals={setTrashSavingGoals}
                accounts={accounts}
                onAddLogs={handleAddLogs}
                useDecimals={useDecimals}
                logs={logs}
                selectedMonth={selectedMonth}
                selectedYear={selectedYear}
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
              <div className="space-y-2 sm:space-y-6">
                {/* Dominant Summary Balance Card */}
                {(() => {
                  const balanceCardStyle = getBalanceCardStyles();
                  return (
                    <div className={`p-6 sm:p-8 border flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden ${
                      theme === 'neubrutalism' || theme === 'cozy-pixel' ? 'rounded-none' : 'rounded-2xl sm:rounded-3xl shadow-2xl'
                    } ${balanceCardStyle.container}`}>
                      {/* Background ambient blur inside card - disabled on stylized flat designs */}
                      {theme !== 'neubrutalism' && theme !== 'cozy-pixel' && (
                        <div className="absolute top-0 right-0 w-[240px] h-[240px] bg-emerald-500/10 rounded-full blur-[80px] pointer-events-none"></div>
                      )}

                      <div className="space-y-1 relative z-10 font-sans">
                        <span className={`text-[10px] uppercase font-mono tracking-widest block font-bold ${balanceCardStyle.tagLabel}`}>
                          Ledger Net Liquidity
                        </span>
                        <div className="flex items-baseline gap-2">
                          <span className={`text-3xl sm:text-5xl font-black font-mono tracking-tight ${balanceCardStyle.valueText}`}>
                            {currencySymbol} {getFilterScopeBalance().toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </span>
                          <span className={`text-xs font-mono ${balanceCardStyle.scopeLabel}`}>
                            (Scope Liquid Net)
                          </span>
                        </div>
                      </div>

                      {/* Sub-details inside card: Inflow/Outflow */}
                      <div className={`grid grid-cols-2 gap-4 min-w-[280px] relative z-10 md:border-l md:pl-6 ${
                        theme === 'neubrutalism' || theme === 'cozy-pixel' ? 'border-black/35' : 'border-slate-800'
                      }`}>
                        {/* Revenue / Inflow */}
                        <div className={`space-y-1 p-3.5 rounded-xl border backdrop-blur-xs ${balanceCardStyle.inflowBg}`}>
                          <div className="flex items-center gap-1.5 opacity-90">
                            <TrendingUp className={`w-3.5 h-3.5 ${balanceCardStyle.inflowIcon}`} />
                            <span className={`text-[9px] uppercase font-mono font-bold tracking-wide ${balanceCardStyle.inflowLabel}`}>Revenue (Inflow)</span>
                          </div>
                          <p className={`text-sm sm:text-base ${balanceCardStyle.inflowVal}`}>
                            +{currencySymbol}{totalIncomeLogsSum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </p>
                        </div>

                        {/* Spending / Outflow */}
                        <div className={`space-y-1 p-3.5 rounded-xl border backdrop-blur-xs ${balanceCardStyle.outflowBg}`}>
                          <div className="flex items-center gap-1.5 opacity-90">
                            <TrendingDown className={`w-3.5 h-3.5 ${balanceCardStyle.outflowIcon}`} />
                            <span className={`text-[9px] uppercase font-mono font-bold tracking-wide ${balanceCardStyle.outflowLabel}`}>Spending (Outflow)</span>
                          </div>
                          <p className={`text-sm sm:text-base ${balanceCardStyle.outflowVal}`}>
                            -{currencySymbol}{totalExpenseLogsSum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {/* Account Filtering Dropdown & Controller Board */}
                <div id="ledger-account-selector-card" className="bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 p-2 sm:p-4 rounded-xl sm:rounded-2xl shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
                  <div className="hidden sm:flex items-center justify-between sm:justify-start gap-4">
                    <div className="flex items-center gap-2">
                      <div className="p-2 bg-indigo-500/10 text-indigo-400 rounded-lg shrink-0"><Wallet className="w-4 h-4 text-emerald-500 animate-pulse" /></div>
                      <div>
                        <span className="text-[9px] text-slate-500 uppercase tracking-widest block font-mono font-bold">Ledger Scope Account</span>
                        <span className="text-xs font-extrabold text-slate-850 dark:text-slate-100">Toggle Account Filter Context</span>
                      </div>
                    </div>
                    
                    {/* Logs count badge */}
                    <span className="bg-indigo-500/10 border border-indigo-500/20 text-[#6366F1] dark:text-indigo-400 font-extrabold font-mono text-[10px] px-2.5 py-1 rounded-full shrink-0">
                      {filteredLogs.length} matching logs
                    </span>
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <select
                      value={filterAccountId}
                      onChange={e => {
                        setFilterAccountId(e.target.value);
                        showToast(`Ledger scope switched: ${e.target.value === 'all' ? 'All Registered Accounts' : accounts.find(a => a.id === e.target.value)?.name || 'Selected Account'}`, 'info');
                      }}
                      className="flex-1 sm:flex-initial w-full sm:w-auto bg-slate-50 dark:bg-[#0A0B0E] text-slate-800 dark:text-white text-xs font-bold px-4 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer min-w-0 sm:min-w-[220px]"
                    >
                      <option value="all">📁 All Registered Accounts</option>
                      {accounts.map(acc => (
                        <option key={acc.id} value={acc.id}>
                          💳 {acc.name}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => {
                        setDefaultAccountId(filterAccountId);
                        showToast(`Default wallet/balance account set to: ${filterAccountId === 'all' ? 'All Registered Accounts' : accounts.find(a => a.id === filterAccountId)?.name || 'Selected Account'}`, 'success');
                      }}
                      className={`p-2.5 rounded-xl border transition flex items-center justify-center shrink-0 cursor-pointer active:scale-95 ${
                        defaultAccountId === filterAccountId
                          ? "bg-amber-500/15 border-amber-500 text-amber-500 hover:bg-amber-500/25"
                          : "bg-slate-50 dark:bg-[#0A0B0E] border-slate-200 dark:border-slate-700 text-slate-400 hover:text-amber-500 hover:border-amber-500/50"
                      }`}
                      title={defaultAccountId === filterAccountId ? "This is your default display wallet" : "Set this wallet as default display"}
                    >
                      <Star className={`w-4 h-4 ${defaultAccountId === filterAccountId ? "fill-amber-500" : ""}`} />
                    </button>

                    {/* Desktop Sorting trigger toggle */}
                    <button
                      type="button"
                      onClick={() => {
                        const nextSort = sortBy === 'newest' ? 'oldest' : 'newest';
                        setSortBy(nextSort);
                        showToast(`Display changed: ${nextSort === "newest" ? "Newest" : "Oldest"} first`, "info");
                      }}
                      className="hidden sm:flex px-3.5 py-2.5 bg-slate-50 dark:bg-[#0a0b0e] border border-slate-200 dark:border-slate-755 text-slate-700 dark:text-slate-300 hover:text-[#BEF264] rounded-xl transition flex items-center gap-1.5 cursor-pointer active:scale-95"
                      title={sortBy === 'newest' ? "Sorting: Newest First" : "Sorting: Oldest First"}
                    >
                      <ArrowUpDown className="w-3.5 h-3.5 text-emerald-500" />
                      <span className="text-[10px] font-mono font-bold uppercase tracking-wide">
                        {sortBy === 'newest' ? 'Newest' : 'Oldest'}
                      </span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Connected Search Bar & Transactions Board */}
              <div id="unified-ledger-logs-card" className="bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden">
                {/* Filtering Control Bar */}
                <div className="p-5 space-y-4 font-medium border-b border-slate-200 dark:border-slate-800/60">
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
                    {/* Sorting Order Filter - Mobile Only as top input field */}
                    <div className="flex flex-col gap-1 sm:hidden">
                      <label className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Sort Order (Default: Newest)</label>
                      <select
                        id="mobile-sort-by-select"
                        value={sortBy}
                        onChange={e => {
                          setSortBy(e.target.value as "newest" | "oldest");
                          showToast(`Display changed: ${e.target.value === "newest" ? "Newest" : "Oldest"} first`, "info");
                        }}
                        className="px-3 py-2 bg-slate-50 dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 text-slate-750 dark:text-slate-300 text-xs rounded-xl outline-none cursor-pointer font-bold"
                      >
                        <option value="newest">Newest first (Default)</option>
                        <option value="oldest">Oldest first</option>
                      </select>
                    </div>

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
                        <option value="transfer">Transfers Only 🔄</option>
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
                        <option value="all">All Spending Spheres / Income Sources</option>
                        {Array.from(new Set([
                          ...customCategories,
                          ...incomeCategories.map(ic => ic.name),
                          "Salaries", "Freelance", "Rent", "Bills", "Transfer", "Commitment"
                        ])).map(cat => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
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
              <div className="p-6 space-y-3 font-medium">
                <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-3">
                  <h3 className="hidden sm:block text-xs font-bold text-slate-900 dark:text-slate-300 uppercase tracking-widest">Logged Transaction Registry</h3>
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
                          <div className={`p-2.5 rounded-xl shrink-0 ${log.type === 'income' ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : log.type === 'transfer' ? 'bg-violet-500/15 text-violet-500 dark:text-violet-400' : 'bg-rose-500/15 text-rose-500'}`}>
                            {log.type === 'income' ? <ArrowUpRight className="w-4 h-4" /> : log.type === 'transfer' ? <ArrowUpDown className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="font-bold text-slate-800 dark:text-slate-100 break-words">{log.description}</p>
                              <span className="bg-slate-50 dark:bg-[#0A0B0E] text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 uppercase font-mono text-[9px] px-1.5 py-0.5 rounded shrink-0">
                                {log.category}
                              </span>
                              {log.excludeFromBudget && (
                                <span className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 uppercase font-mono text-[9px] font-extrabold px-1.5 py-0.5 rounded shrink-0 flex items-center gap-1">
                                  Excluded from Budget
                                </span>
                              )}
                            </div>
                            <span className="text-[10px] text-slate-500 block mt-1 font-mono leading-tight">
                              Date Ledger: {log.date ? log.date.replace("T", " ") : ""} <span className="mx-1">•</span> {
                                log.type === 'transfer'
                                  ? `Flow: ${accounts.find(a => a.id === log.from_account_id)?.name || "Origin"} → ${accounts.find(a => a.id === log.to_account_id)?.name || "Destination"}`
                                  : `Wallet: ${accounts.find(a => a.id === (log.account_id || "primary-wallet"))?.name || "Primary Wallet"}`
                              } <span className="mx-1">•</span> Mechanism: {log.paymentMethod || "Cash"}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-4 border-t border-slate-800/40 sm:border-t-0 pt-2.5 sm:pt-0 w-full sm:w-auto">
                          <div className="sm:text-right flex flex-row sm:flex-col items-center sm:items-end gap-1.5 sm:gap-0 font-mono">
                            <span className="sm:hidden text-[10px] text-slate-500 uppercase font-bold tracking-wider">Amount:</span>
                            <span className={`font-mono text-sm font-bold ${log.type === 'income' ? 'text-emerald-400' : log.type === 'transfer' ? 'text-violet-400' : 'text-rose-450'}`}>
                              {log.type === 'income' ? '+' : log.type === 'transfer' ? '🔄' : '-'} {currencySymbol} {log.amount.toFixed(2)}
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
              </div> {/* Close Wrapped continuous cards container */}
            </motion.div>
          )}

          {/* Tab: AI Coach Page */}
          {currentTab === 'coach' && (
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }}
              className="space-y-6 animate-none pb-12"
            >
              {/* Premium Twin-Mode Segment Switch for Coach Layout */}
              <div className="flex items-center justify-center gap-2 mb-2">
                <div id="coach-view-toggle" className="inline-flex p-1 bg-slate-100 dark:bg-[#11141B] border border-slate-205 dark:border-slate-800 rounded-xl gap-1 shadow-md">
                  <button
                    onClick={() => setCoachViewMode('chat')}
                    className={`px-4 py-1.5 rounded-lg text-xs font-black transition flex items-center gap-1.5 cursor-pointer uppercase tracking-wider text-[10px] ${
                      coachViewMode === 'chat'
                        ? 'bg-emerald-500 text-black shadow-md'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-450 dark:hover:text-white'
                    }`}
                  >
                    <MessageSquare className="w-3.5 h-3.5 magnet" />
                    <span>AI Chat Coach</span>
                  </button>
                  <button
                    onClick={() => setCoachViewMode('tools')}
                    className={`px-4 py-1.5 rounded-lg text-xs font-black transition flex items-center gap-1.5 cursor-pointer uppercase tracking-wider text-[10px] ${
                      coachViewMode === 'tools'
                        ? 'bg-emerald-500 text-black shadow-md'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-450 dark:hover:text-white'
                    }`}
                  >
                    <Calculator className="w-3.5 h-3.5 magnet" />
                    <span>Smart Tools Panel</span>
                  </button>
                </div>

                {/* Star Button to Pin Current Coach Subview */}
                <button
                  onClick={() => setCoachingDefaultView(coachViewMode)}
                  type="button"
                  title={coachingDefaultView === coachViewMode ? "Pinned as default sub-tab today" : `Choose ${coachViewMode === 'chat' ? 'AI Chat Coach' : 'Smart Tools Panel'} as default Coach view`}
                  className={`p-2.5 rounded-xl border transition-all cursor-pointer active:scale-95 flex items-center justify-center shrink-0 ${
                    coachingDefaultView === coachViewMode
                      ? "bg-amber-500/15 border-amber-500 text-amber-505 shadow-amber-500/5 shadow-md"
                      : "bg-slate-100 dark:bg-[#11141B] border-slate-200 dark:border-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-350"
                  }`}
                >
                  <Star className={`h-4 w-4 ${coachingDefaultView === coachViewMode ? 'fill-amber-500 text-amber-500' : ''}`} />
                </button>
              </div>

              {coachViewMode === 'chat' ? (
                <div className={isCoachFullScreen ? "" : "grid grid-cols-1 lg:grid-cols-12 gap-6"}>
                {/* Left Chat Window */}
                <div id="ai-coach-chat-window" className={isCoachFullScreen 
                  ? `fixed inset-0 z-[999] ${theme === 'terracotta' ? 'bg-[#FFF8F4] text-[#2D2825] border-b border-[#EADAC9]' : 'bg-[#F8FAFC] dark:bg-[#0A0B0E] text-slate-855'} flex flex-col h-full w-full overflow-hidden transition-all duration-300` 
                  : "lg:col-span-8 bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl flex flex-col h-[560px] overflow-hidden relative"
                }>
                  {/* Ambient background glows for full screen coach isolation */}
                  {isCoachFullScreen && theme !== 'terracotta' && (
                    <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
                      {enableBgAnimation ? (
                        <>
                          <motion.div 
                            className="absolute top-[-10%] left-[10%] w-[500px] h-[500px] rounded-full bg-emerald-400/22 dark:bg-emerald-500/15 blur-[120px] transform-gpu will-change-transform"
                            animate={{
                              x: [0, 40, -20, 30, 0],
                              y: [0, -30, 40, -20, 0],
                            }}
                            transition={{
                              duration: 20,
                              repeat: Infinity,
                              ease: "easeInOut"
                            }}
                          />
                          <motion.div 
                            className="absolute bottom-[-10%] right-[10%] w-[600px] h-[600px] rounded-full bg-indigo-400/22 dark:bg-indigo-500/15 blur-[130px] transform-gpu will-change-transform"
                            animate={{
                              x: [0, -40, 30, -20, 0],
                              y: [0, 50, -30, 40, 0],
                            }}
                            transition={{
                              duration: 24,
                              repeat: Infinity,
                              ease: "easeInOut"
                            }}
                          />
                          <motion.div 
                            className="absolute top-[40%] right-[-10%] w-[450px] h-[450px] rounded-full bg-purple-400/20 dark:bg-purple-500/12 blur-[110px] transform-gpu will-change-transform"
                            animate={{
                              x: [0, 30, -40, 20, 0],
                              y: [0, 30, -20, -45, 0],
                            }}
                            transition={{
                              duration: 22,
                              repeat: Infinity,
                              ease: "easeInOut"
                            }}
                          />
                        </>
                      ) : (
                        <>
                          <div className="absolute top-[-10%] left-[10%] w-[500px] h-[500px] rounded-full bg-emerald-400/20 dark:bg-emerald-500/12 blur-[120px]" />
                          <div className="absolute bottom-[-10%] right-[10%] w-[600px] h-[600px] rounded-full bg-indigo-400/20 dark:bg-indigo-500/12 blur-[130px]" />
                          <div className="absolute top-[40%] right-[-10%] w-[450px] h-[450px] rounded-full bg-purple-400/18 dark:bg-purple-500/10 blur-[110px]" />
                        </>
                      )}
                    </div>
                  )}

                  {/* Chat header banner */}
                  <div id="ai-coach-top-bar" className={`p-4 ${
                    theme === 'terracotta'
                      ? 'bg-white border-b border-[#EADAC9] shadow-[0_4px_20px_rgba(226,114,91,0.06)]'
                      : isCoachFullScreen 
                        ? 'bg-white/70 dark:bg-[#11141B]/75 backdrop-blur-md' 
                        : 'bg-white dark:bg-[#11141B]'
                  } border-b border-slate-150 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0 relative z-10`}>
                    <div className={`flex flex-1 flex-col sm:flex-row sm:items-center justify-between gap-3 ${isCoachFullScreen ? "max-w-4xl mx-auto w-full" : ""}`}>
                      <div className="flex items-center justify-between gap-3 w-full sm:w-auto">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="h-10 w-10 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/15 border border-emerald-505/20 dark:border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
                            <Cpu className="w-5 h-5 animate-pulse" />
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider block truncate">Jordan (Finance AI Coach)</h3>
                            <div className="flex items-center gap-1.5 text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 block animate-ping shrink-0"></span>
                              <span className="truncate">Ready to assist on {currencySymbol}{(incomeSetup.totalMonthlyIncome - commitments.reduce((sum, c) => sum + (c.isEnabled ? c.amount : 0), 0)).toFixed(0)} disposable income limit</span>
                            </div>
                          </div>
                        </div>

                        {/* Mobile-only Top Right corner Full Screen toggle icon-only button */}
                        <button
                          type="button"
                          onClick={() => setIsCoachFullScreen(!isCoachFullScreen)}
                          className="flex sm:hidden p-2.5 rounded-xl border transition cursor-pointer bg-slate-55 hover:bg-slate-100 dark:bg-slate-900 border-slate-205 dark:border-slate-805 text-emerald-600 dark:text-emerald-400 items-center justify-center shrink-0 animate-none hover:scale-105 duration-150 active:scale-95"
                          title={isCoachFullScreen ? "Minimize View" : "Full Screen View"}
                        >
                          {isCoachFullScreen ? <Minimize2 className="w-4 h-4 shrink-0" /> : <Maximize2 className="w-4 h-4 shrink-0" />}
                        </button>
                      </div>

                      {/* Chat Head Controls Row - Shown on desktop/tablet, hidden on mobile */}
                      <div className="hidden sm:flex items-center gap-2 self-end sm:self-auto flex-wrap">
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
                    <div className="bg-amber-500/5 border-b border-amber-500/20 px-4 py-2 flex items-center justify-between gap-2 text-[9px] sm:text-[10px] text-amber-500 shrink-0 relative z-10">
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
                  <div className="flex-1 p-6 overflow-y-auto space-y-4 font-normal text-xs leading-relaxed relative z-10">
                    <div className={isCoachFullScreen ? "max-w-4xl mx-auto w-full space-y-4" : "space-y-4"}>
                      {chatHistory.map((msg) => (
                        <div 
                          key={msg.id}
                          className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                        >
                          <div className={`max-w-[80%] rounded-2xl p-4 shadow-md ${
                            msg.sender === 'user' 
                              ? theme === 'terracotta'
                                ? 'bg-[#FBECE0] border border-[#E8D1BE] text-[#2D2825] rounded-tr-none'
                                : 'bg-emerald-500/10 dark:bg-[#11141B] border border-emerald-500/20 dark:border-emerald-500/30 text-emerald-950 dark:text-emerald-100 rounded-tr-none' 
                              : theme === 'terracotta'
                                ? 'bg-white border border-[#EADAC9] text-[#2D2825] rounded-tl-none shadow-sm'
                                : 'bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 text-slate-850 dark:text-slate-200 rounded-tl-none'
                          }`}>
                            <RenderMessageText text={msg.text} />
                            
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
                          <div className={`rounded-2xl p-4 flex items-center gap-2 ${
                            theme === 'terracotta'
                              ? 'bg-white border border-[#EADAC9] text-[#2D2825] shadow-sm'
                              : 'bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 text-slate-600 dark:text-slate-404'
                          }`}>
                            <div className="flex gap-1">
                              <span className={`w-2 h-2 rounded-full animate-bounce ${theme === 'terracotta' ? 'bg-[#E2725B]' : 'bg-emerald-500 dark:bg-emerald-400'}`}></span>
                              <span className={`w-2 h-2 rounded-full animate-bounce [animation-delay:0.2s] ${theme === 'terracotta' ? 'bg-[#E2725B]' : 'bg-emerald-500 dark:bg-emerald-400'}`}></span>
                              <span className={`w-2 h-2 rounded-full animate-bounce [animation-delay:0.4s] ${theme === 'terracotta' ? 'bg-[#E2725B]' : 'bg-emerald-500 dark:bg-emerald-400'}`}></span>
                            </div>
                            <span className="font-medium">Jordan is querying web modules & weights...</span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Search Grounding status row & Uploaded preview list */}
                  {showSearchGroundBar && (
                    <div className={`px-4 py-2 ${
                      theme === 'terracotta'
                        ? 'bg-[#FFF8F4]'
                        : isCoachFullScreen 
                          ? 'bg-[#F8FAFC]/70 dark:bg-[#0E1117]/75 backdrop-blur-md' 
                          : 'bg-white dark:bg-[#0E1117]'
                    } border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 text-[11px] text-slate-600 dark:text-slate-404 shrink-0 relative z-10`}>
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
                  <div id="ai-coach-bottom-bar" className={`p-3 sm:p-4 ${
                    theme === 'terracotta'
                      ? 'bg-white border-t border-[#EADAC9] shadow-[0_-8px_24px_rgba(226,114,91,0.06)]'
                      : isCoachFullScreen 
                        ? 'bg-[#F8FAFC]/70 dark:bg-[#11141B]/75 backdrop-blur-md' 
                        : 'bg-white dark:bg-[#11141B]'
                  } border-t border-slate-150 dark:border-slate-800 shrink-0 relative z-10`}>
                    <div className={`flex flex-col sm:flex-row gap-2 sm:items-center ${isCoachFullScreen ? "max-w-4xl mx-auto w-full" : ""}`}>
                      {/* Hidden input file carrier */}
                      <input 
                        type="file" 
                        id="chat-file-carrier" 
                        multiple 
                        onChange={handleAttachmentUpload} 
                        className="hidden" 
                      />

                      {/* Mobile unified Layout: Input box with modern smart button inside */}
                      <div className="flex sm:hidden flex-1 items-center gap-2 w-full">
                        <button
                          type="button"
                          onClick={() => document.getElementById("chat-file-carrier")?.click()}
                          className="p-3 bg-white dark:bg-slate-900 border border-slate-205 dark:border-slate-800 hover:border-slate-350 text-slate-500 dark:text-slate-404 hover:text-emerald-500 transition rounded-xl cursor-pointer flex-shrink-0"
                          title="Upload Receipts etc."
                        >
                          <Plus className="w-4 h-4" />
                        </button>

                        <div className="relative flex-1 flex items-center">
                          <input 
                            type="text" 
                            value={chatInput}
                            onChange={e => setChatInput(e.target.value)}
                            onKeyDown={e => e.key === 'Enter' && handleSendChatMessage(chatInput)}
                            placeholder="Ask Jordan..."
                            className={`w-full pl-3.5 pr-12 py-3 bg-white text-xs rounded-xl outline-none placeholder-slate-400 ${
                              theme === 'terracotta'
                                ? 'border border-[#EADAC9] text-[#2D2825] focus:ring-1 focus:ring-[#E2725B]'
                                : 'dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-705 text-slate-855 dark:text-white focus:ring-1 focus:ring-emerald-505 dark:placeholder-slate-600'
                            }`}
                            disabled={isCoachLoading}
                          />

                          {/* Smart Toggle Button on Mobile Input (Mic or Send) */}
                          <div className="absolute right-1.5 top-1/2 -translate-y-1/2 z-10 flex items-center justify-center">
                            {chatInput.trim().length === 0 ? (
                              <button
                                type="button"
                                onClick={toggleVoiceRecording}
                                className={`p-2.5 rounded-lg transition-all duration-100 cursor-pointer flex items-center justify-center hover:scale-110 active:scale-90 ${
                                  isRecordingVoice 
                                    ? 'bg-rose-500/20 text-rose-550 dark:text-rose-400 animate-pulse ring-1 ring-rose-500' 
                                    : 'text-slate-500 dark:text-slate-400 hover:text-[#E2725B] dark:hover:text-emerald-400'
                                  }`}
                                title="Speak query"
                              >
                                {isRecordingVoice ? <MicOff className="w-4.5 h-4.5" /> : <Mic className="w-4.5 h-4.5" />}
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleSendChatMessage(chatInput)}
                                disabled={isCoachLoading}
                                className={`p-2 active:scale-95 rounded-lg transition-all duration-100 cursor-pointer flex items-center justify-center animate-none shadow-sm ${
                                  theme === 'terracotta'
                                    ? 'bg-[#E2725B] hover:bg-[#D0624C] text-white'
                                    : 'bg-emerald-500 hover:bg-emerald-600 text-slate-900 shadow-sm'
                                }`}
                                title="Send message text"
                              >
                                <Send className={`w-4 h-4 ${theme === 'terracotta' ? 'text-white' : 'text-slate-900'}`} />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Desktop layout */}
                      <div className="hidden sm:flex flex-1 gap-2 items-center">
                        <button
                          onClick={() => document.getElementById("chat-file-carrier")?.click()}
                          className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-755 text-slate-505 dark:text-slate-404 hover:text-emerald-605 dark:hover:text-emerald-400 transition rounded-xl cursor-pointer flex-shrink-0"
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
                          className={`flex-1 min-w-0 px-3.5 py-3 bg-white text-xs rounded-xl outline-none placeholder-slate-400 ${
                            theme === 'terracotta'
                              ? 'border border-[#EADAC9] text-[#2D2825] focus:ring-1 focus:ring-[#E2725B]'
                              : 'dark:bg-[#0A0B0E] border border-slate-250 dark:border-slate-705 text-slate-850 dark:text-white focus:ring-1 focus:ring-emerald-500 dark:placeholder-slate-600'
                          }`}
                          disabled={isCoachLoading}
                        />
                      </div>

                      {/* Desktop layout controls */}
                      <div className="hidden sm:flex gap-2 items-center justify-end sm:justify-start">
                        {/* Microphone voice-to-text recording indicator */}
                        <button
                          onClick={toggleVoiceRecording}
                          className={`p-3 border rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5 ${
                            isRecordingVoice 
                              ? 'bg-rose-500/10 border-rose-500 text-rose-500 animate-pulse' 
                              : theme === 'terracotta'
                                ? 'bg-white border-[#EADAC9] hover:border-[#E2725B] text-slate-500 hover:text-[#E2725B]'
                                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-755 text-slate-500 dark:text-slate-405 hover:text-emerald-600 dark:hover:text-emerald-400'
                          }`}
                          title="Speak query (Voice-to-text STT)"
                        >
                          {isRecordingVoice ? <MicOff className="w-4 h-4" /> : <Mic className={`w-4 h-4 ${theme === 'terracotta' ? 'text-slate-500 hover:text-[#E2725B]' : 'text-slate-500 hover:text-emerald-500'}`} />}
                          <span className="text-[10px] font-bold">{isRecordingVoice ? "Recording" : "Speak"}</span>
                        </button>

                        <button 
                          onClick={() => handleSendChatMessage(chatInput)}
                          disabled={isCoachLoading}
                          className={`px-4.5 py-3 font-extrabold text-xs rounded-xl transition shadow-lg shrink-0 disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1.5 ${
                            theme === 'terracotta'
                              ? 'bg-[#E2725B] hover:bg-[#D0624C] text-white border border-[#E2725B]'
                              : 'bg-emerald-500 hover:bg-emerald-600 text-black'
                          }`}
                        >
                          <Send className={`w-3.5 h-3.5 ${theme === 'terracotta' ? 'text-white' : 'text-black'}`} />
                          <span>Send</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Mobile-only controls below input area */}
                  <div className={`flex md:hidden items-center justify-between gap-2 p-3 ${isCoachFullScreen ? 'bg-[#F8FAFC]/75 dark:bg-[#0E1117]/75 backdrop-blur-md' : 'bg-white dark:bg-[#0E1117]'} border-t border-slate-150 dark:border-slate-800 shrink-0 relative z-10`}>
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
                      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                        <h4 className="text-xs font-bold text-slate-500 dark:text-slate-300 uppercase tracking-widest text-[9px] sm:text-xs">Coach Topics Shortcut</h4>
                        <button
                          type="button"
                          onClick={() => setIsShortcutModalOpen(true)}
                          className="flex items-center gap-1 text-[9px] sm:text-[10px] uppercase tracking-wider font-extrabold text-emerald-600 dark:text-emerald-400 hover:text-emerald-750 dark:hover:text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 px-2 py-1 rounded-lg transition-all cursor-pointer select-none"
                          title="Manage Ready Prompts"
                        >
                          <Edit2 className="w-3 h-3 shrink-0" />
                          <span>Edit</span>
                        </button>
                      </div>
                      <div className="space-y-2">
                        {coachShortcuts.length === 0 ? (
                          <div className="text-center py-6 text-slate-450 dark:text-slate-500 text-xs space-y-2">
                            <p>No active prompt templates left.</p>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingShortcut({ label: "", prompt: "" });
                                setIsShortcutModalOpen(true);
                              }}
                              className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-extrabold rounded-lg text-[10px] transition cursor-pointer"
                            >
                              + Create Shortcut
                            </button>
                          </div>
                        ) : (
                          coachShortcuts.map((item) => (
                            <button 
                              key={item.id}
                              type="button"
                              onClick={() => handleSendChatMessage(item.prompt)}
                              className="w-full text-left p-3 bg-white dark:bg-slate-900 border border-slate-205 dark:border-slate-800 rounded-xl text-xs text-slate-650 dark:text-slate-400 hover:text-emerald-650 dark:hover:text-emerald-300 hover:border-emerald-500/20 hover:bg-slate-50 dark:hover:bg-slate-850/60 transition cursor-pointer font-sans leading-relaxed"
                            >
                              "{item.label}"
                            </button>
                          ))
                        )}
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
              ) : (
                /* SMART UTILITIES & SPLIT BILLS SECTION AT THE TOP OF THE DEVICE */
                <div id="smart-utilities-container" className="mt-2 animate-none">
                  <SmartTools 
                    customCategories={customCategories} 
                    onAddLogs={handleAddLogs} 
                    currencySymbol={currencySymbol} 
                    activeTab={activeSmartToolTab}
                    onTabChange={setActiveSmartToolTab}
                    theme={theme}
                    useDecimals={useDecimals}
                  />
                </div>
              )}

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
                
                {/* Inputs: Scan text description, mic button, and file upload stacked with minimal shortcuts */}
                <div className="lg:col-span-7 space-y-4">
                  <div className={scStyle.leftCard}>
                    <div>
                      <h2 className={scStyle.headerText}>
                        <Sparkles className={`w-4 h-4 ${theme === 'vivid-ledger' ? 'text-indigo-500' : theme === 'neubrutalism' ? 'text-black' : 'text-emerald-400'}`} /> AI Auto-Extraction Core
                      </h2>
                      <p className={scStyle.subtext}>Instantly extract transactions via camera capture, doc uploads, or typed and voiced statements powered by Gemini AI.</p>
                    </div>

                    {/* DIRECT SCANNER UTILITIES (Camera, File upload) */}
                    <div className="grid grid-cols-2 gap-3">
                      {/* Direct Camera Button */}
                      <button
                        id="ai-scanner-camera-btn"
                        onClick={() => {
                          if (scannerCameraActive) {
                            stopScannerCamera();
                          } else {
                            startScannerCamera();
                          }
                        }}
                        className={`flex flex-col items-center justify-center text-center p-5 gap-2 cursor-pointer transition-transform active:scale-95 ${scannerCameraActive ? scStyle.btnCameraActive : scStyle.btnCameraInactive}`}
                      >
                        <Camera className={`w-6 h-6 shrink-0 ${scannerCameraActive ? "animate-bounce text-rose-500" : "text-emerald-450 dark:text-emerald-400"}`} />
                        <div>
                          <div className="text-xs font-bold uppercase tracking-wider">Device Camera</div>
                          <div className="text-[10px] opacity-70">Live snap receipts</div>
                        </div>
                      </button>

                      {/* File Upload Selector */}
                      <label id="ai-scanner-upload-btn" className={`flex flex-col items-center justify-center text-center p-5 gap-2 cursor-pointer transition-transform active:scale-95 ${scStyle.uploadArea}`}>
                        <ImageIcon className="w-6 h-6 text-sky-450 shrink-0 opacity-80" />
                        <div>
                          <div className="text-xs font-bold uppercase tracking-wider">Upload Document</div>
                          <div className="text-[10px] opacity-70">PDF, PNG, JPG (Max 10MB)</div>
                        </div>
                        <input 
                          type="file" 
                          accept=".pdf,.jpg,.jpeg,.png,.webp,image/*,application/pdf" 
                          onChange={handleReceiptPhotoUpload} 
                          className="hidden" 
                        />
                      </label>
                    </div>

                    {/* UI File Preview Badge */}
                    {selectedScannerFile && (
                      <div className="flex items-center justify-between p-3.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm transition-all">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0">
                            {selectedScannerFile.mimeType === 'application/pdf' ? (
                              <FileText className="w-5 h-5" />
                            ) : (
                              <ImageIcon className="w-5 h-5" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">{selectedScannerFile.name}</p>
                            <p className="text-[10px] text-slate-500 font-mono font-medium">
                              {(selectedScannerFile.size / (1024 * 1024)).toFixed(2)} MB • {selectedScannerFile.mimeType === 'application/pdf' ? 'PDF Document' : 'Image File'}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedScannerFile(null)}
                          className="p-1.5 hover:bg-rose-500/10 text-slate-400 hover:text-rose-500 rounded-lg text-xs font-bold transition cursor-pointer shrink-0"
                          title="Remove File"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    )}

                    {/* Manual Typing Log Field */}
                    <div className="space-y-2 pt-2">
                      <label className={scStyle.label}>Or Write Text Log Statement manually</label>
                      <div className="relative">
                        <textarea 
                          value={quickLogText}
                          onChange={e => setQuickLogText(e.target.value)}
                          rows={3}
                          placeholder="e.g. 'Spent RM25.00 on ramen for lunch and RM45.00 on fuel. Also got RM1200 salary pay from Freelance work yesterday'"
                          className={`${scStyle.textarea} pr-12 pb-2`}
                        />
                        <button
                          onClick={toggleScannerVoiceRecording}
                          type="button"
                          title={isRecording ? "Stop voice dictation" : "Dictate via microphone"}
                          className={`absolute bottom-3 right-3 p-2 rounded-xl cursor-pointer transition-all active:scale-90 flex items-center justify-center ${
                            isRecording 
                              ? "bg-rose-500 text-white animate-pulse shadow-md" 
                              : "bg-slate-100 hover:bg-slate-200 text-slate-600 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300"
                          }`}
                        >
                          <Mic className={`w-4 h-4 shrink-0 ${isRecording ? "animate-bounce" : ""}`} />
                        </button>
                      </div>
                    </div>

                    {/* Custom Instructions / Notes input */}
                    <div className="space-y-1.5 pt-1">
                      <label className={scStyle.label}>Additional Instructions / Custom Notes (Optional)</label>
                      <textarea 
                        value={scannerCustomNotes}
                        onChange={e => setScannerCustomNotes(e.target.value)}
                        rows={2}
                        placeholder="e.g., 'Extract itemized expenses in USD', 'Ignore tip', or 'Mark as business expense'"
                        className={`${scStyle.textarea} text-xs`}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-2">
                      <span className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">10 MB limit • PDF, PNG, JPG</span>
                      <button
                        onClick={() => {
                          if (selectedScannerFile) {
                            handleQuickLogAIParse({
                              file: {
                                base64: selectedScannerFile.base64,
                                mimeType: selectedScannerFile.mimeType,
                                fileName: selectedScannerFile.name
                              },
                              text: quickLogText || undefined,
                              customInstructions: scannerCustomNotes
                            });
                          } else {
                            handleQuickLogAIParse({
                              text: quickLogText || undefined,
                              customInstructions: scannerCustomNotes
                            });
                          }
                        }}
                        disabled={isScanning || (!quickLogText.trim() && !selectedScannerFile)}
                        className={`${scStyle.submitBtn} flex items-center justify-center gap-2`}
                      >
                        {isScanning ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin text-current shrink-0" />
                            <span>AI processing & extracting...</span>
                          </>
                        ) : (
                          <span>Process & Extract with AI</span>
                        )}
                      </button>
                    </div>

                    {parseError && (
                      <div className={`p-3 border text-xs flex gap-2 ${
                        theme === 'neubrutalism'
                          ? 'bg-rose-100 border-3 border-black text-black rounded-none shadow-[2px_2px_0px_#000]'
                          : theme === 'terracotta'
                            ? 'bg-rose-50 border border-rose-200 text-[#2D2825] rounded-xl'
                            : 'bg-rose-950/30 border border-rose-800 text-rose-300 rounded-xl'
                      }`}>
                        <AlertCircle className={`w-4 h-4 shrink-0 mt-0.5 ${theme === 'neubrutalism' ? 'text-black' : 'text-rose-400'}`} />
                        <div>
                          <span className="font-extrabold">Scan Error Details:</span>
                          <p className={`text-[11px] leading-tight ${theme === 'neubrutalism' ? 'text-black/85 font-semibold' : 'text-rose-350'}`}>{parseError}</p>
                        </div>
                      </div>
                    )}
                  </div>

                {/* Dark-mode Minimalist Frosted Glass Shortcuts */}
                <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                  <button
                    onClick={() => {
                      setActiveSmartToolTab('calc');
                      setCoachViewMode('tools');
                      setCurrentTab('coach');
                      setTimeout(() => {
                        const el = document.getElementById('smart-utilities-container');
                        if (el) {
                          smoothScrollToElement(el, 4);
                        }
                      }, 200);
                    }}
                    className="px-3 py-4 md:py-3.5 rounded-2xl border border-white/[0.04] bg-white/[0.01] hover:bg-white/[0.03] hover:border-white/[0.08] active:scale-[0.98] transition-all text-xs font-semibold text-slate-300 shadow-xl text-center flex flex-col md:flex-row items-center justify-center gap-1.5 md:gap-2.5 cursor-pointer uppercase tracking-widest text-[9px] md:text-[10px] backdrop-blur-md"
                  >
                    <Calculator className="w-4.5 h-4.5 text-emerald-400 shrink-0" />
                    <span>Calculator</span>
                  </button>

                  <button
                    onClick={() => {
                      setActiveSmartToolTab('currency');
                      setCoachViewMode('tools');
                      setCurrentTab('coach');
                      setTimeout(() => {
                        const el = document.getElementById('smart-utilities-container');
                        if (el) {
                          smoothScrollToElement(el, 4);
                        }
                      }, 200);
                    }}
                    className="px-3 py-4 md:py-3.5 rounded-2xl border border-white/[0.04] bg-white/[0.01] hover:bg-white/[0.03] hover:border-white/[0.08] active:scale-[0.98] transition-all text-xs font-semibold text-slate-300 shadow-xl text-center flex flex-col md:flex-row items-center justify-center gap-1.5 md:gap-2.5 cursor-pointer uppercase tracking-widest text-[9px] md:text-[10px] backdrop-blur-md"
                  >
                    <Coins className="w-4.5 h-4.5 text-indigo-400 shrink-0" />
                    <span>Currency</span>
                  </button>

                  <button
                    onClick={() => {
                      setActiveSmartToolTab('splitter');
                      setCoachViewMode('tools');
                      setCurrentTab('coach');
                      setTimeout(() => {
                        const el = document.getElementById('smart-utilities-container');
                        if (el) {
                          smoothScrollToElement(el, 4);
                        }
                      }, 200);
                    }}
                    className="px-3 py-4 md:py-3.5 rounded-2xl border border-white/[0.04] bg-white/[0.01] hover:bg-white/[0.03] hover:border-white/[0.08] active:scale-[0.98] transition-all text-xs font-semibold text-slate-300 shadow-xl text-center flex flex-col md:flex-row items-center justify-center gap-1.5 md:gap-2.5 cursor-pointer uppercase tracking-widest text-[9px] md:text-[10px] backdrop-blur-md"
                  >
                    <Users className="w-4.5 h-4.5 text-purple-400 shrink-0" />
                    <span>Split Bill</span>
                  </button>
                </div>
              </div>

              {/* Right Panel: Sandbox preview cards */}
              <div className="lg:col-span-5 flex flex-col h-full min-h-[580px]">
                <div ref={resultPanelRef} className={`${scStyle.rightCard} flex-1 flex flex-col`}>
                    {scanSuccessMessage && (
                      <motion.div 
                        initial={{ scale: 0.9, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className={scStyle.successBox}
                      >
                        <div className="flex items-center gap-2">
                          <Sparkles className={`w-4 h-4 shrink-0 animate-pulse ${theme === 'vivid-ledger' ? 'text-emerald-600' : 'text-emerald-405'}`} />
                          <span className="font-bold">{scanSuccessMessage}</span>
                        </div>
                        <button 
                          onClick={() => setScanSuccessMessage(null)} 
                          className="text-xs font-bold px-1 cursor-pointer hover:opacity-85"
                        >
                          &times;
                        </button>
                      </motion.div>
                    )}
   
                    <div className={scStyle.borderTitleDivider}>
                      <div>
                        <h3 className={scStyle.headerTextLight}>Scanned Staging Preview</h3>
                        <p className="text-[10px] opacity-70">Edit or check items prior to committing them to history.</p>
                      </div>
                      {sandboxLogs.length > 0 && (
                        <button
                          onClick={() => setSandboxLogs([])}
                          className="text-[10px] font-semibold transition hover:text-rose-500 cursor-pointer"
                        >
                          Clear All
                        </button>
                      )}
                    </div>
   
                    <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                      {sandboxLogs.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center space-y-2 py-20 opacity-70">
                          <Sparkles className={scStyle.emptyIcon} />
                          <p className="text-xs text-center font-medium max-w-xs">No staging preview items extracted yet. Run text parsing or tap simulated presets on the left panel.</p>
                        </div>
                      ) : (
                        sandboxLogs.map((item) => (
                          <div 
                            key={item.id}
                            className={item.isSelected ? scStyle.resultsItemActive : scStyle.resultsItemInactive}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <input 
                                type="checkbox" 
                                checked={item.isSelected}
                                onChange={() => setSandboxLogs(sandboxLogs.map(t => t.id === item.id ? { ...t, isSelected: !t.isSelected } : t))}
                                className={scStyle.itemCheckbox}
                              />
                              
                              <div className="flex-1 space-y-2 px-1 text-xs">
                                {/* Editable merchant / details text */}
                                <div>
                                  <label className={scStyle.itemLabel}>Transaction Name / Merchant</label>
                                  <input 
                                    type="text"
                                    value={item.description}
                                    placeholder="Enter seller or transaction description"
                                    onChange={e => setSandboxLogs(sandboxLogs.map(t => t.id === item.id ? { ...t, description: e.target.value } : t))}
                                    className={`${scStyle.itemInput} font-semibold`}
                                  />
                                </div>
   
                                <div className="grid grid-cols-3 gap-2">
                                  {/* Editable Amount value */}
                                  <div>
                                    <label className={scStyle.itemLabel}>Amount ({currencySymbol})</label>
                                    <input 
                                      type="number"
                                      step="any"
                                      value={item.amount}
                                      onChange={e => setSandboxLogs(sandboxLogs.map(t => t.id === item.id ? { ...t, amount: parseFloat(e.target.value) || 0 } : t))}
                                      className={scStyle.itemInput}
                                    />
                                  </div>

                                  {/* Editable Type selector */}
                                  <div>
                                    <label className={scStyle.itemLabel}>Type</label>
                                    <select
                                      value={item.type}
                                      onChange={e => setSandboxLogs(sandboxLogs.map(t => t.id === item.id ? { ...t, type: e.target.value as 'income' | 'expense' | 'transfer' } : t))}
                                      className={scStyle.itemSelectOption}
                                    >
                                      <option value="expense">Expense</option>
                                      <option value="income">Income</option>
                                      <option value="transfer">Transfer 🔄</option>
                                    </select>
                                  </div>
   
                                  {/* Category selector */}
                                  <div>
                                    <label className={scStyle.itemLabel}>Category</label>
                                    <select
                                      value={item.category}
                                      onChange={e => setSandboxLogs(sandboxLogs.map(t => t.id === item.id ? { ...t, category: e.target.value } : t))}
                                      className={scStyle.itemSelectOption}
                                    >
                                      {item.type === 'income' ? (
                                        Array.from(new Set([...incomeCategories.map(ic => ic.name), "Salaries", "Freelance", "Investment", "Bonus", "Other Income"])).map(cat => (
                                          <option key={cat} value={cat}>{cat}</option>
                                        ))
                                      ) : item.type === 'transfer' ? (
                                        <option value="Transfer">Transfer</option>
                                      ) : (
                                        Array.from(new Set([...customCategories, "Food", "Rent", "Bills", "Shopping", "Entertainment", "Other Expense"])).map(cat => (
                                          <option key={cat} value={cat}>{cat}</option>
                                        ))
                                      )}
                                    </select>
                                  </div>
                                </div>
   
                                <div className="grid grid-cols-2 gap-2 mt-2">
                                  {/* Editable Date value */}
                                  <div>
                                    <label className={scStyle.itemLabel}>Date & Time *</label>
                                    <input 
                                      type="datetime-local"
                                      value={item.date && item.date.length === 10 ? `${item.date}T12:00` : (item.date || "")}
                                      onChange={e => setSandboxLogs(sandboxLogs.map(t => t.id === item.id ? { ...t, date: e.target.value } : t))}
                                      className={scStyle.itemInput}
                                    />
                                  </div>
   
                                  {/* Payment Method selector */}
                                  <div>
                                    <label className={scStyle.itemLabel}>Method of payment</label>
                                    <select
                                      value={item.paymentMethod || defaultPaymentMethod || "Cash"}
                                      onChange={e => setSandboxLogs(sandboxLogs.map(t => t.id === item.id ? { ...t, paymentMethod: e.target.value } : t))}
                                      className={scStyle.itemSelectOption}
                                    >
                                      <option value="Cash">Cash</option>
                                      <option value="Debit Card">Debit Card</option>
                                      <option value="Credit Card">Credit Card</option>
                                      <option value="e-Wallet">e-Wallet</option>
                                      <option value="Bank Transfer">Bank Transfer</option>
                                    </select>
                                  </div>
                                </div>
   
                                <div className="grid grid-cols-2 gap-2 mt-2">
                                  {item.type === 'transfer' ? (
                                    <>
                                      {/* Source Wallet */}
                                      <div className="col-span-1 font-medium">
                                        <label className={scStyle.itemLabel}>Source Wallet (From)</label>
                                        <select
                                          value={item.from_account_id || accounts[1]?.id || accounts[0]?.id || ""}
                                          onChange={e => setSandboxLogs(sandboxLogs.map(t => t.id === item.id ? { ...t, from_account_id: e.target.value } : t))}
                                          className={scStyle.itemSelectOption}
                                        >
                                          {accounts.map(acc => (
                                            <option key={acc.id} value={acc.id}>
                                              {acc.name}
                                            </option>
                                          ))}
                                        </select>
                                      </div>
                                      {/* Destination Wallet */}
                                      <div className="col-span-1 font-medium">
                                        <label className={scStyle.itemLabel}>Destination Wallet (To)</label>
                                        <select
                                          value={item.to_account_id || defaultAccountId || accounts[0]?.id || ""}
                                          onChange={e => setSandboxLogs(sandboxLogs.map(t => t.id === item.id ? { ...t, to_account_id: e.target.value } : t))}
                                          className={scStyle.itemSelectOption}
                                        >
                                          {accounts.map(acc => (
                                            <option key={acc.id} value={acc.id}>
                                              {acc.name}
                                            </option>
                                          ))}
                                        </select>
                                      </div>
                                    </>
                                  ) : (
                                    /* Associated Wallet Selector */
                                    <div className="col-span-2 font-medium">
                                      <label className={scStyle.itemLabel}>Billing Account / Wallet</label>
                                      <select
                                        value={item.account_id || accounts[0]?.id || "primary-wallet"}
                                        onChange={e => setSandboxLogs(sandboxLogs.map(t => t.id === item.id ? { ...t, account_id: e.target.value } : t))}
                                        className={scStyle.itemSelectOption}
                                      >
                                        {accounts.map(acc => (
                                          <option key={acc.id} value={acc.id}>
                                            {acc.name}
                                          </option>
                                        ))}
                                      </select>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
   
                    {sandboxLogs.length > 0 && (
                      <div className={scStyle.bottomActionDivider}>
                        <button
                          onClick={handleConfirmAndSaveSandbox}
                          className={scStyle.saveBtn}
                        >
                          <Check className="w-4 h-4" /> Save Approved item logs ({sandboxLogs.filter(s => s.isSelected).length})
                        </button>
                      </div>
                    )}
                </div>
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
              <div className={accStyle.container}>
                <div className="flex justify-center select-none">
                  {user.picture ? (
                    <img 
                      src={user.picture} 
                      alt="Verified User Avatar" 
                      className={accStyle.avatar}
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className={accStyle.avatarFallback}>
                      {user.name ? user.name.slice(0, 2) : "EB"}
                    </div>
                  )}
                </div>

                <div className="space-y-1">
                  <h3 className={accStyle.titleText}>{user.name}</h3>
                  <p className={accStyle.subtextText}>{maskEmail(user.email)}</p>
                  {isSandboxMode ? (
                    <span className={accStyle.badgeWarn}>
                      Offline Local Mode
                    </span>
                  ) : (
                    <span className={accStyle.badge}>
                      Google Identity Verified Auth
                    </span>
                  )}
                </div>

                <div className={accStyle.detailBorder}>
                  <div className="flex justify-between font-mono text-[11px]">
                    <span className={accStyle.label}>Google ID:</span>
                    <span className={accStyle.subtextText}>{user.id}</span>
                  </div>
                  <div className="flex justify-between font-mono text-[11px]">
                    <span className={accStyle.label}>Data Partition Key:</span>
                    <span className={accStyle.valueIn}>aura_user_{user.id}_*</span>
                  </div>
                  <div className="flex justify-between font-mono text-[11px]">
                    <span className={accStyle.label}>Isolation State:</span>
                    <span className={accStyle.valueIn + " font-bold"}>Locked & Enforced</span>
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
                    className={accStyle.logOutBtn}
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
              {/* If settingsSubTab is menu, render 3 premium stacked cards for configurations, recycling bin, and custom allocations */}
              {settingsSubTab === 'menu' && (
                <div id="settings-menu-panel" className="space-y-6 max-w-4xl mx-auto font-sans">
                  <div className="space-y-1.5 pb-2">
                    <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                      <SlidersHorizontal className="h-5 w-5 text-emerald-500" />
                      <span>Aura Management Console</span>
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Select a preference console below to manage your settings, budgets, themes, and recycling bin.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-4">
                    {/* Card 1: App Configurations */}
                    <div 
                      id="card-config"
                      onClick={() => setSettingsSubTab('config')}
                      className="relative overflow-hidden p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-md group hover:border-emerald-500/50 dark:hover:border-emerald-450/40 hover:bg-slate-50 dark:hover:bg-slate-905/40 transition-all duration-300 cursor-pointer select-none bg-white dark:bg-[#161B22]/40"
                    >
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex gap-4 items-start">
                          <div className="p-3 bg-emerald-500/10 text-emerald-650 dark:text-emerald-400 rounded-xl border border-emerald-500/15 shrink-0">
                            <SlidersHorizontal className="w-5 h-5" />
                          </div>
                          <div className="space-y-1">
                            <h3 className="text-sm font-bold text-slate-800 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                              App Configurations & Customizations
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400 leading-normal max-w-xl font-medium">
                              Manage currency, interface themes, animated background options, and Gemini API limits.
                            </p>
                          </div>
                        </div>
                        <ChevronRight className="w-5 h-5 text-slate-400 group-hover:translate-x-1 transition-transform shrink-0" />
                      </div>
                    </div>

                    {/* Card 1b: AI Scanner Default Preferences */}
                    <div 
                      id="card-scanner"
                      onClick={() => setSettingsSubTab('scanner')}
                      className="relative overflow-hidden p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-md group hover:border-emerald-500/50 dark:hover:border-emerald-450/40 hover:bg-slate-50 dark:hover:bg-slate-905/40 transition-all duration-300 cursor-pointer select-none bg-white dark:bg-[#161B22]/40"
                    >
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex gap-4 items-start">
                          <div className="p-3 bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 rounded-xl border border-indigo-500/15 shrink-0">
                            <Cpu className="w-5 h-5 text-indigo-500" />
                          </div>
                          <div className="space-y-1">
                            <h3 className="text-sm font-bold text-slate-800 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                              AI Scanner & Default Wallet Mappings
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400 leading-normal max-w-xl font-medium">
                              Configure default source and target wallets for recognized transfers and standard transactions.
                            </p>
                          </div>
                        </div>
                        <ChevronRight className="w-5 h-5 text-slate-400 group-hover:translate-x-1 transition-transform shrink-0" />
                      </div>
                    </div>

                    {/* Card 2: Plan Distribution Customizer */}
                    <div 
                      id="card-distribution"
                      onClick={() => setSettingsSubTab('distribution')}
                      className="relative overflow-hidden p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-md group hover:border-emerald-500/50 dark:hover:border-emerald-450/40 hover:bg-slate-50 dark:hover:bg-slate-905/40 transition-all duration-300 cursor-pointer select-none bg-white dark:bg-[#161B22]/40"
                    >
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex gap-4 items-start">
                          <div className="p-3 bg-teal-500/10 text-teal-650 dark:text-teal-400 rounded-xl border border-teal-500/15 shrink-0">
                            <Scale className="w-5 h-5" />
                          </div>
                          <div className="space-y-1">
                            <h3 className="text-sm font-bold text-slate-800 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                              Plan Distribution Customizer
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400 leading-normal max-w-xl font-medium">
                              Manage spending categories, dynamic creators, and auto-balancing budget allocations.
                            </p>
                          </div>
                        </div>
                        <ChevronRight className="w-5 h-5 text-slate-400 group-hover:translate-x-1 transition-transform shrink-0" />
                      </div>
                    </div>

                    {/* Card 3: Aura Recycling Bin */}
                    <div 
                      id="card-trash"
                      onClick={() => setSettingsSubTab('trash')}
                      className="relative overflow-hidden p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-md group hover:border-emerald-500/50 dark:hover:border-emerald-450/40 hover:bg-slate-50 dark:hover:bg-slate-905/40 transition-all duration-300 cursor-pointer select-none bg-white dark:bg-[#161B22]/40"
                    >
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex gap-4 items-start">
                          <div className="p-3 bg-rose-500/10 text-rose-504 rounded-xl border border-rose-500/15 shrink-0 relative">
                            <Trash2 className="w-5 h-5 text-rose-500" />
                            {(trashLogs.length > 0 || trashCommitments.length > 0 || trashSavingGoals.length > 0) && (
                              <span className="absolute -top-1.5 -right-1.5 bg-rose-555 text-white font-mono text-[9px] px-1.5 py-0.5 rounded-full font-bold animate-pulse leading-none border border-slate-950">
                                {trashLogs.length + trashCommitments.length + trashSavingGoals.length}
                              </span>
                            )}
                          </div>
                          <div className="space-y-1">
                            <h3 className="text-sm font-bold text-slate-800 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                              Aura Recycling Bin
                            </h3>
                            <p className="text-xs text-slate-505 dark:text-slate-400 leading-normal max-w-xl font-medium">
                              Restore recently deleted transactions, commitments, and saving goals before permanent removal.
                            </p>
                          </div>
                        </div>
                        <ChevronRight className="w-5 h-5 text-slate-400 group-hover:translate-x-1 transition-transform shrink-0" />
                      </div>
                    </div>

                    {/* Card 4: Category Archive Vault */}
                    <div 
                      id="card-archive"
                      onClick={() => setSettingsSubTab('archive')}
                      className="relative overflow-hidden p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-md group hover:border-indigo-500/50 dark:hover:border-indigo-400 hover:bg-slate-50 dark:hover:bg-slate-905/40 transition-all duration-300 cursor-pointer select-none bg-white dark:bg-[#161B22]/40"
                    >
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex gap-4 items-start">
                          <div className="p-3 bg-indigo-500/10 text-indigo-650 rounded-xl border border-indigo-500/15 shrink-0 relative">
                            <Archive className="w-5 h-5 text-indigo-500" />
                            {archivedCategories.length > 0 && (
                              <span className="absolute -top-1.5 -right-1.5 bg-indigo-600 text-white font-mono text-[9px] px-1.5 py-0.5 rounded-full font-bold animate-pulse leading-none border border-slate-950">
                                {archivedCategories.length}
                              </span>
                            )}
                          </div>
                          <div className="space-y-1">
                            <h3 className="text-sm font-bold text-slate-800 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                              Category Archive Vault
                            </h3>
                            <p className="text-xs text-slate-505 dark:text-slate-400 leading-normal max-w-xl font-medium">
                              Browse historical spending categories that have been archived, view logs, or permanently exclude them.
                            </p>
                          </div>
                        </div>
                        <ChevronRight className="w-5 h-5 text-slate-400 group-hover:translate-x-1 transition-transform shrink-0" />
                      </div>
                    </div>

                    {/* Card 5: Premium Theme Customizer */}
                    <div 
                      id="card-premium-theme"
                      onClick={() => setSettingsSubTab('premium_theme')}
                      className="relative overflow-hidden p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-md group hover:border-emerald-500/50 dark:hover:border-emerald-450/40 hover:bg-slate-50 dark:hover:bg-slate-905/40 transition-all duration-300 cursor-pointer select-none bg-white dark:bg-[#161B22]/40"
                    >
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex gap-4 items-start">
                          <div className="p-3 bg-amber-500/10 text-amber-605 rounded-xl border border-amber-500/15 shrink-0">
                            <Sparkles className="w-5 h-5 text-amber-500" />
                          </div>
                          <div className="space-y-1">
                            <h3 className="text-sm font-bold text-slate-800 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                              Premium Theme Customizer
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400 leading-normal max-w-xl font-medium">
                              Choose between beautifully designed custom interfaces, color schemes, and premium typography settings.
                            </p>
                          </div>
                        </div>
                        <ChevronRight className="w-5 h-5 text-slate-400 group-hover:translate-x-1 transition-transform shrink-0" />
                      </div>
                    </div>

                  </div>
                </div>
              )}

              {/* Configurations component page */}
              {settingsSubTab === 'config' && (
                <SettingsConfig 
                  onBack={() => setSettingsSubTab('menu')}
                  theme={theme}
                  currencySymbol={currencySymbol}
                  setCurrencySymbol={setCurrencySymbol}
                  themePreference={themePreference}
                  handleThemePreferenceChange={handleThemePreferenceChange}
                  enableBgAnimation={enableBgAnimation}
                  handleToggleBgAnimation={handleToggleBgAnimation}
                  customGeminiApiKey={customGeminiApiKey}
                  setCustomGeminiApiKey={setCustomGeminiApiKey}
                  handleResetStoragePartitions={handleResetStoragePartitions}
                  handleExportLedgerCSV={handleExportLedgerCSV}
                  logsCount={logs.length}
                  suggestionDescTags={suggestionDescTags}
                  setSuggestionDescTags={setSuggestionDescTags}
                  suggestionPriceTags={suggestionPriceTags}
                  setSuggestionPriceTags={setSuggestionPriceTags}
                  defaultEntryCategory={defaultEntryCategory}
                  setDefaultEntryCategory={setDefaultEntryCategory}
                  defaultPaymentMethod={defaultPaymentMethod}
                  setDefaultPaymentMethod={setDefaultPaymentMethod}
                  customCategories={customCategories}
                  incomeCategories={incomeCategories}
                  enableGlassTransparency={enableGlassTransparency}
                  handleToggleGlassTransparency={handleToggleGlassTransparency}
                  useDecimals={useDecimals}
                  setUseDecimals={handleSetUseDecimals}
                />
              )}

              {/* AI Scanner Preferences component page */}
              {settingsSubTab === 'scanner' && (
                <SettingsScanner 
                  onBack={() => setSettingsSubTab('menu')}
                  accounts={accounts}
                  scannerDefaultSourceAccountId={scannerDefaultSourceAccountId}
                  scannerDefaultDestinationAccountId={scannerDefaultDestinationAccountId}
                  scannerDefaultIncomeAccountId={scannerDefaultIncomeAccountId}
                  scannerDefaultExpenseAccountId={scannerDefaultExpenseAccountId}
                  onSavePreferences={(updates) => {
                    setScannerDefaultSourceAccountId(updates.scannerDefaultSourceAccountId);
                    setScannerDefaultDestinationAccountId(updates.scannerDefaultDestinationAccountId);
                    setScannerDefaultIncomeAccountId(updates.scannerDefaultIncomeAccountId);
                    setScannerDefaultExpenseAccountId(updates.scannerDefaultExpenseAccountId);
                  }}
                  theme={theme}
                />
              )}

              {/* Plan Distribution Customizer component page */}
              {settingsSubTab === 'distribution' && (
                <SettingsDistribution 
                  onBack={() => setSettingsSubTab('menu')}
                  currencySymbol={currencySymbol}
                  totalMonthlyIncome={incomeSetup.totalMonthlyIncome}
                  autoBalanceOnChange={autoBalanceOnChange}
                  setAutoBalanceOnChange={setAutoBalanceOnChange}
                  recommendations={recommendations}
                  setRecommendations={setRecommendations}
                  lockedCategories={lockedCategories}
                  setLockedCategories={setLockedCategories}
                  customCategories={customCategories}
                  handleAddCustomCategory={handleAddCustomCategory}
                  handleRemoveCustomCategory={handleRemoveCustomCategory}
                  fixedObligationsPct={fixedObligationsPct}
                  totalFixedObligations={totalFixedObligations}
                  savingGoalsPct={savingGoalsPct}
                  totalSavingGoalsBudget={totalSavingGoalsBudget}
                  envelopePct={envelopePct}
                  totalEnvelopeBudget={totalEnvelopeBudget}
                  handleRenameCategory={handleRenameCategory}
                  handlePercentageChange={handlePercentageChange}
                  handleUpdateCategoryDetails={handleUpdateCategoryDetails}
                  autoBalanceUnlocked={autoBalanceUnlocked}
                  editingCategoryIdx={editingCategoryIdx}
                  setEditingCategoryIdx={setEditingCategoryIdx}
                  editingCategoryInput={editingCategoryInput}
                  setEditingCategoryInput={setEditingCategoryInput}
                  setCurrentTab={setCurrentTab}
                  defaultRecommendations={DEFAULT_RECOMMENDATIONS}
                  onSaveBudgetThisMonth={() => handleUpdateRecommendations(recommendations)}
                  theme={theme}
                  useDecimals={useDecimals}
                />
              )}

              {/* Category Archive Vault Component page */}
              {settingsSubTab === 'archive' && (
                <div className="space-y-6 max-w-4xl mx-auto font-sans col-span-full">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setSettingsSubTab('menu')}
                        className="flex items-center gap-1.5 text-[11px] font-bold text-slate-605 dark:text-slate-350 hover:text-indigo-600 dark:hover:text-indigo-400 bg-slate-100 dark:bg-slate-900 border border-slate-205 dark:border-slate-800 px-3 py-2 rounded-xl cursor-pointer transition shadow-sm"
                      >
                        ← Back to Settings Menu
                      </button>
                      <h2 className="text-sm sm:text-base font-black text-slate-905 dark:text-white uppercase tracking-wider flex items-center gap-1.5 font-sans">
                        <Archive className="h-4 w-4 text-indigo-505" />
                        <span>Category Archive Vault</span>
                      </h2>
                    </div>
                  </div>

                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-normal">
                    This safety repository houses all spending spheres you have archived. Historical ledger items are still kept in your history but are excluded from active monthly budget distributions.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {archivedCategories.length === 0 ? (
                      <div className="col-span-full py-12 text-center bg-white dark:bg-[#161B22]/45 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-2 shadow-sm">
                        <Archive className="w-8 h-8 text-slate-400 mx-auto" />
                        <h4 className="text-xs font-bold text-slate-750 dark:text-slate-200 uppercase tracking-wide">No Archived Categories</h4>
                        <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">When you archive custom spending categories from active distributions or the dashboard, they will appear here safe and sound.</p>
                      </div>
                    ) : (
                      archivedCategories.map(cat => {
                        const logsCount = logs.filter(l => l.category.toLowerCase().trim() === cat.toLowerCase().trim()).length;
                        return (
                          <div 
                            key={cat}
                            onClick={() => setSelectedArchivedCategory(cat)}
                            className="bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 hover:border-indigo-505 hover:bg-slate-50 dark:hover:bg-slate-900/60 p-5 rounded-2xl cursor-pointer transition-all duration-300 group flex justify-between items-center shadow-sm"
                          >
                            <div className="space-y-1 min-w-0 pr-2 flex-grow">
                              <h4 className="text-xs font-black text-slate-850 dark:text-white truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-405 transition-colors">
                                {cat}
                              </h4>
                              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider font-mono">
                                {logsCount} Transaction {logsCount === 1 ? 'Log' : 'Logs'}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleAddCustomCategory(cat);
                                  setToast({
                                    message: `Category "${cat}" has been successfully reactivated!`,
                                    type: "success"
                                  });
                                }}
                                className="text-[10px] font-black uppercase text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-950/60 bg-indigo-55/40 dark:bg-indigo-900/20 px-2.5 py-1.5 rounded-xl cursor-pointer transition shadow-xs border border-indigo-200/40 dark:border-indigo-805/30"
                              >
                                Reactivate
                              </button>
                              <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 border border-transparent dark:border-transparent transition-transform" />
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Archived Envelopes & Goals Section */}
                  <div className="pt-6 border-t border-slate-200 dark:border-slate-800 mt-8">
                    <h3 className="text-sm font-black text-slate-905 dark:text-white uppercase tracking-wider flex items-center gap-1.5 mb-2">
                      <Archive className="h-4 w-4 text-emerald-500" />
                      <span>Archived Envelopes & Saving Goals</span>
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 leading-normal">
                      These envelopes and savings parameters have been manually archived to keep your active list focused. You can restore them to active tracking anytime.
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {savingGoals.filter(g => g.isArchived && !g.isDeleted).length === 0 ? (
                        <div className="col-span-full py-8 text-center bg-white dark:bg-[#161B22]/45 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 p-6 space-y-2">
                          <Archive className="w-6 h-6 text-slate-400 mx-auto" />
                          <h4 className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wide">No Archived Envelopes</h4>
                          <p className="text-[11px] text-slate-500">Manual archiving keeps active goal lists absolutely clutter-free.</p>
                        </div>
                      ) : (
                        savingGoals
                          .filter(g => g.isArchived && !g.isDeleted)
                          .map(goal => {
                            const pct = Math.min(100, Math.round(((goal.currentAmount || 0) / (goal.targetAmount || 1)) * 100));
                            return (
                              <div 
                                key={goal.id}
                                className="bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 p-5 rounded-2xl flex flex-col justify-between shadow-sm relative group"
                              >
                                <div className="space-y-2.5">
                                  <div className="flex justify-between items-start gap-2">
                                    <span className={`text-[9px] uppercase font-bold tracking-widest px-1.5 py-0.5 rounded ${
                                      goal.saving_treatment === 'history' 
                                        ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400' 
                                        : 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400'
                                    }`}>
                                      {goal.saving_treatment === 'history' ? 'Envelope (History)' : 'Savings Mode'}
                                    </span>
                                    {goal.isMonthly && (
                                      <span className="text-[9px] uppercase font-bold tracking-widest px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
                                        Monthly Reset
                                      </span>
                                    )}
                                  </div>
                                  <div>
                                    <h4 className="text-xs font-black text-slate-850 dark:text-white truncate">
                                      {goal.title}
                                    </h4>
                                    <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider font-mono mt-0.5">
                                      {currencySymbol}{(goal.currentAmount || 0).toLocaleString()} of {currencySymbol}{(goal.targetAmount || 1).toLocaleString()} ({pct}%)
                                    </p>
                                  </div>
                                  {/* Progress bar */}
                                  <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                                    <div className="bg-emerald-500 h-full transition-all duration-500" style={{ width: `${pct}%` }} />
                                  </div>
                                </div>
                                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const updated = savingGoals.map(g => g.id === goal.id ? { ...g, isArchived: false } : g);
                                      setSavingGoals(updated);
                                      localStorage.setItem("saving_goals", JSON.stringify(updated));
                                    }}
                                    className="text-[10px] font-black uppercase text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
                                  >
                                    Restore to Goals
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const updated = savingGoals.map(g => g.id === goal.id ? { ...g, isDeleted: true } : g);
                                      setSavingGoals(updated);
                                      localStorage.setItem("saving_goals", JSON.stringify(updated));
                                      setTrashSavingGoals([...(trashSavingGoals || []), goal]);
                                    }}
                                    className="text-[10px] font-black uppercase text-rose-500 hover:underline flex items-center gap-1 cursor-pointer"
                                  >
                                    Delete
                                  </button>
                                </div>
                              </div>
                            );
                          })
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Recycling Bin component page */}
              {settingsSubTab === 'trash' && (
                <SettingsTrash 
                  accounts={accounts}
                  onBack={() => setSettingsSubTab('menu')}
                  trashLogs={trashLogs}
                  trashCommitments={trashCommitments}
                  trashSavingGoals={trashSavingGoals}
                  currencySymbol={currencySymbol}
                  isSandboxMode={isSandboxMode}
                  handleEmptyTrash={handleEmptyTrash}
                  getDaysElapsed={getDaysElapsed}
                  getExpirationDetails={getExpirationDetails}
                  handleRestoreLog={handleRestoreLog}
                  handleDeleteLogPermanently={handleDeleteLogPermanently}
                  handleRestoreCommitment={handleRestoreCommitment}
                  handleDeleteCommitmentPermanently={handleDeleteCommitmentPermanently}
                  handleRestoreSavingGoal={(item) => {
                    setSavingGoals([...savingGoals, { ...item, isDeleted: false }]);
                    setTrashSavingGoals(trashSavingGoals.filter(g => g.id !== item.id));
                    setToast({
                      message: `Saving goal "${item.title}" restored successfully.`,
                      type: "success"
                    });
                  }}
                  handleDeleteSavingGoalPermanently={(id) => {
                    const item = trashSavingGoals.find(g => g.id === id);
                    setTrashSavingGoals(trashSavingGoals.filter(g => g.id !== id));
                    setToast({
                      message: `Saving goal "${item?.title || ""}" permanently purged.`,
                      type: "info"
                    });
                  }}
                />
              )}

              {/* Premium Theme component page */}
              {settingsSubTab === 'premium_theme' && (
                <PremiumThemeMgr
                  onBack={() => setSettingsSubTab('menu')}
                  themePreference={themePreference}
                  handleThemePreferenceChange={handleThemePreferenceChange}
                />
              )}

              {/* Dead old code placeholder container */}
              {false && (
                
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
                      <label className="text-[10px] text-slate-550 dark:text-slate-400 font-bold uppercase tracking-widest font-mono">Auto Log Ledger Sync</label>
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
                            className="text-indigo-500 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300 p-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                            title="Archive this spending category"
                          >
                            <Archive className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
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
                {recommendations.length === 0 && (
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
              )}
              {false && (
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
                  const totalPercent = parseFloat((sumOfRecs + lockedObligationsPct).toFixed(2));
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
                          <span className="block font-bold">Allocated Weight Check: {totalPercent}%</span>
                          <span className="text-[10px] text-slate-400 block mt-0.5">
                            Categories: {sumOfRecs.toFixed(1)}% | Fixed: {fixedObligationsPct.toFixed(1)}% | Savings: {savingGoalsPct.toFixed(1)}% | Envelopes: {envelopePct.toFixed(1)}%
                          </span>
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
              )}
              {false && (
              <div className="space-y-6">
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
                      <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-[#0A0B0E] overflow-hidden relative border border-slate-200 dark:border-slate-800/80">
                        <div 
                          className={`h-full rounded-full transition-all duration-300 ${trashSavingGoals.length >= 4 ? 'bg-rose-500 shadow-[0_0_8px_rgba(239,68,68,0.4)]' : 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.3)]'}`}
                          style={{ width: `${(trashSavingGoals.length / 5) * 100}%` }}
                        />
                      </div>
                    </div>

                    {/* Clear actions card */}
                    <div className="bg-white dark:bg-[#161B22] p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl flex flex-col justify-between gap-4">
                      <div className="space-y-1">
                        <p className="text-xs font-extrabold text-slate-855 dark:text-slate-300 uppercase tracking-widest">Global Action Center</p>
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
                                    <span className="text-[9px] font-mono text-slate-550 block mt-1">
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
                      <h4 className="text-xs font-bold text-slate-655 dark:text-slate-300 uppercase tracking-widest border-b border-slate-100 dark:border-slate-800 pb-2 flex items-center justify-between">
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
                                    <span className="text-[9px] font-mono text-slate-550 block mt-1">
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

                    {/* Deleted Saving Goals Card List */}
                    <div className="bg-white dark:bg-[#161B22] p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
                      <h4 className="text-xs font-bold text-slate-655 dark:text-slate-300 uppercase tracking-widest border-b border-slate-100 dark:border-slate-800 pb-2 flex items-center justify-between">
                        <span>Recycling Bin (Saving Goals)</span>
                        <span className="text-[10px] text-slate-500 font-mono">Limit: 5 max</span>
                      </h4>
                      
                      {trashSavingGoals.length === 0 ? (
                        <div className="py-12 text-center text-slate-400 space-y-2">
                          <Check className="w-8 h-8 text-emerald-400 mx-auto animate-pulse" />
                          <p className="text-xs font-bold text-slate-700 dark:text-slate-355">Saving Goals Trash is Empty</p>
                          <p className="text-[10px] text-slate-500 max-w-[240px] mx-auto">No deleted saving goals found. Items deleted from active savings will appear here safely.</p>
                        </div>
                      ) : (
                        <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1">
                          {trashSavingGoals.map(item => {
                            const ratio = item.targetAmount > 0 ? (item.currentAmount / item.targetAmount) : 0;
                            const percentage = Math.round(ratio * 100);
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
                                    <p className="font-bold text-slate-505">
                                      {percentage}% saved
                                    </p>
                                  </div>
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 dark:border-slate-800/60 pt-2 font-mono text-[9px] font-semibold">
                                  <div className="text-slate-505 flex flex-col pr-1">
                                    <span>📅 Capped Bin</span>
                                    <span className="text-amber-500 font-bold mt-0.5">Expires on purge</span>
                                  </div>
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSavingGoals([...savingGoals, { ...item, isDeleted: false }]);
                                        setTrashSavingGoals(trashSavingGoals.filter(g => g.id !== item.id));
                                        setToast({
                                          message: `Saving goal "${item.title}" restored successfully.`,
                                          type: "success"
                                        });
                                      }}
                                      className="py-1 px-3 bg-emerald-500 hover:bg-emerald-600 text-[#0A0B0E] font-black rounded-lg cursor-pointer transition uppercase tracking-wider text-[9px]"
                                    >
                                      Restore
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setTrashSavingGoals(trashSavingGoals.filter(g => g.id !== item.id));
                                        setToast({
                                          message: `Saving goal "${item.title}" permanently purged.`,
                                          type: "info"
                                        });
                                      }}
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
            <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 z-50">
              <div className="w-full max-w-md bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4">
                <div className="flex justify-between items-center border-b border-slate-150 dark:border-slate-800 pb-3">
                  <h3 className="text-sm font-bold text-slate-850 dark:text-white uppercase tracking-wider">Edit Transaction Registry</h3>
                  <button onClick={() => setEditingLog(null)} className="text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer">
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-3.5 text-xs text-slate-700 dark:text-slate-300">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">Log Type</label>
                      <select
                        value={editingLog.type}
                        onChange={e => {
                          const newType = e.target.value as any;
                          const updated: any = { ...editingLog, type: newType };
                          if (newType === 'transfer') {
                            updated.from_account_id = editingLog.from_account_id || editingLog.account_id || accounts[0]?.id || "";
                            updated.to_account_id = editingLog.to_account_id || accounts.find(a => a.id !== updated.from_account_id)?.id || accounts[1]?.id || "";
                          }
                          setEditingLog(updated);
                        }}
                        className="w-full bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-850 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      >
                        <option value="income">Income (+)</option>
                        <option value="expense">Expense (-)</option>
                        <option value="transfer">Transfer (🔄)</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">Amount ({currencySymbol})</label>
                      <input
                        type="number"
                        value={editingLog.amount}
                        onChange={e => setEditingLog({ ...editingLog, amount: parseFloat(e.target.value) || 0 })}
                        className="w-full bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-850 dark:text-white outline-none focus:ring-1 focus:ring-emerald-500"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">Description Log</label>
                    <input
                      type="text"
                      value={editingLog.description}
                      onChange={e => setEditingLog({ ...editingLog, description: e.target.value })}
                      className="w-full bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-850 dark:text-white outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">Sphere Category</label>
                      <select
                        value={editingLog.category}
                        onChange={e => setEditingLog({ ...editingLog, category: e.target.value })}
                        className="w-full bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-850 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      >
                        {editingLog.type === 'income' ? (
                          Array.from(new Set([...incomeCategories.map(ic => ic.name), "Salaries", "Freelance", "Investment", "Bonus", "Other Income"])).map(cat => (
                            <option key={cat} value={cat}>{cat}</option>
                          ))
                        ) : editingLog.type === 'transfer' ? (
                          <option value="Transfer">Transfer</option>
                        ) : (
                          Array.from(new Set([...customCategories, "Food", "Rent", "Bills", "Shopping", "Entertainment", "Other Expense"])).map(cat => (
                            <option key={cat} value={cat}>{cat}</option>
                          ))
                        )}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">Transaction Date</label>
                      <input
                        type="datetime-local"
                        value={editingLog.date && editingLog.date.length === 10 ? `${editingLog.date}T12:00` : editingLog.date}
                        onChange={e => setEditingLog({ ...editingLog, date: e.target.value })}
                        className="w-full bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-slate-850 dark:text-white outline-none focus:ring-1 focus:ring-emerald-500"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">Method of Payment</label>
                    <input
                      type="text"
                      value={editingLog.paymentMethod || ""}
                      onChange={e => setEditingLog({ ...editingLog, paymentMethod: e.target.value })}
                      placeholder="Cash / Debit Card / e-Wallet"
                      className="w-full bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-850 dark:text-white outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>

                  {editingLog.type === 'transfer' ? (
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1 font-sans">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">Source Account (Origin)</label>
                        <select
                          value={editingLog.from_account_id || ""}
                          onChange={e => setEditingLog({ ...editingLog, from_account_id: e.target.value })}
                          className="w-full bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-850 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
                        >
                          {accounts.map(acc => (
                            <option key={acc.id} value={acc.id}>
                              {acc.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1 font-sans">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">Destination Account (Recipient)</label>
                        <select
                          value={editingLog.to_account_id || ""}
                          onChange={e => setEditingLog({ ...editingLog, to_account_id: e.target.value })}
                          className="w-full bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-850 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
                        >
                          {accounts.map(acc => (
                            <option key={acc.id} value={acc.id}>
                              {acc.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-1 font-sans">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">Assigned Financial Account</label>
                      <select
                        value={editingLog.account_id || "primary-wallet"}
                        onChange={e => setEditingLog({ ...editingLog, account_id: e.target.value })}
                        className="w-full bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-850 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
                      >
                        {accounts.map(acc => (
                          <option key={acc.id} value={acc.id}>
                            {acc.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                  {/* Exclude from Budget Tracker Switch */}
                  <div className="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 rounded-xl">
                    <div>
                      <span className="text-[10px] font-bold text-slate-800 dark:text-slate-200 block uppercase font-mono">Exclude from Budget Tracker</span>
                      <span className="text-[9px] text-slate-500 block leading-tight">Omit from budget calculations while keeping in ledger totals</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={!!editingLog.excludeFromBudget}
                      onChange={e => setEditingLog({ ...editingLog, excludeFromBudget: e.target.checked })}
                      className="w-4 h-4 accent-amber-500 rounded cursor-pointer shrink-0 ml-2"
                    />
                  </div>
                </div>

                <div className="pt-3 flex gap-2">
                  <button
                    onClick={() => {
                      setLogs(logs.map(l => l.id === editingLog.id ? editingLog : l));
                      setEditingLog(null);
                    }}
                    className="flex-1 bg-emerald-500 hover:bg-emerald-600 active:scale-95 text-black font-extrabold text-xs py-2.5 rounded-xl transition-all duration-100 cursor-pointer shadow-md"
                  >
                    Save Log Details
                  </button>
                  <button
                    onClick={() => setEditingLog(null)}
                    className="px-4 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold rounded-xl cursor-pointer transition-all"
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
      <div className={`md:hidden fixed bottom-0 left-0 right-0 h-16 ${theme === 'cozy-pixel' ? 'bg-white text-[#4A4A4A] border-t-2 border-[#4A4A4A] shadow-none' : theme === 'terracotta' ? 'bg-[#E2725B] text-[#FFF8F4] border-t border-[#FFF8F4]/20' : theme === 'neubrutalism' ? 'bg-[#F8E14B] text-black border-t-3 border-black shadow-none' : theme === 'vivid-ledger' ? 'bg-white text-slate-800 border-t border-slate-200/80 shadow-sm' : 'bg-[#11141B]/95 backdrop-blur-md border-t border-slate-800/80'} z-40 px-2 flex justify-around items-center ${theme === 'neubrutalism' || theme === 'cozy-pixel' || theme === 'vivid-ledger' ? '' : 'shadow-[0_-5px_20px_rgba(0,0,0,0.6)]'}`}>
        <button 
          onClick={() => setCurrentTab('dashboard')}
          className={`flex flex-col items-center justify-center p-1 rounded-none transition cursor-pointer ${currentTab === 'dashboard' ? (theme === 'cozy-pixel' ? 'text-purple-600 font-extrabold' : theme === 'terracotta' ? 'text-white font-bold' : theme === 'neubrutalism' ? 'text-black font-black' : theme === 'vivid-ledger' ? 'text-[#6366F1] font-black' : 'text-emerald-400 font-bold') : (theme === 'cozy-pixel' ? 'text-[#4A4A4A]/50' : theme === 'terracotta' ? 'text-[#FFF8F4]/80' : theme === 'neubrutalism' ? 'text-black/70' : theme === 'vivid-ledger' ? 'text-slate-500' : 'text-slate-400')}`}
        >
          <LayoutDashboard className="w-4.5 h-4.5" />
          <span className="text-[9px] mt-1 font-semibold tracking-wider uppercase">Home</span>
        </button>

        <button 
          onClick={() => setCurrentTab('commitments')}
          className={`flex flex-col items-center justify-center p-1 rounded-none transition cursor-pointer ${currentTab === 'commitments' ? (theme === 'cozy-pixel' ? 'text-purple-600 font-extrabold' : theme === 'terracotta' ? 'text-white font-bold' : theme === 'neubrutalism' ? 'text-black font-black' : theme === 'vivid-ledger' ? 'text-[#6366F1] font-black' : 'text-emerald-400 font-bold') : (theme === 'cozy-pixel' ? 'text-[#4A4A4A]/50' : theme === 'terracotta' ? 'text-[#FFF8F4]/80' : theme === 'neubrutalism' ? 'text-black/70' : theme === 'vivid-ledger' ? 'text-slate-500' : 'text-slate-400')}`}
        >
          <CalendarDays className="w-4.5 h-4.5" />
          <span className="text-[9px] mt-1 font-semibold tracking-wider uppercase">Fixed</span>
        </button>

        <button 
          onClick={() => setCurrentTab('quick-log')}
          className={`flex flex-col items-center justify-center p-1 rounded-none transition relative cursor-pointer ${currentTab === 'quick-log' ? 'active-quick-log font-bold text-white' : ''}`}
        >
          <div className={`${theme === 'cozy-pixel' ? 'bg-[#D4BFFF] text-[#4A4A4A] border-[#4A4A4A] border-2 shadow-none rounded-none' : theme === 'terracotta' ? 'bg-[#FFF8F4] text-[#E2725B] border-[#FFF8F4]' : theme === 'neubrutalism' ? 'bg-black text-[#F8E14B] border-black border-2 shadow-none' : theme === 'vivid-ledger' ? 'bg-[#6366F1] text-white border-white shadow-md' : 'bg-emerald-500 text-black border-[#0A0B0E] shadow-[0_0_15px_rgba(16,185,129,0.35)]'} p-2.5 rounded-full -mt-7 border-4 transition transform active:scale-95`}>
            <Sparkles className="w-4.5 h-4.5" />
          </div>
          <span className={`text-[9px] mt-1 font-bold tracking-wider uppercase ${theme === 'cozy-pixel' ? 'text-purple-650' : theme === 'terracotta' ? 'text-white' : theme === 'neubrutalism' ? 'text-black font-black' : theme === 'vivid-ledger' ? 'text-[#6366F1]' : 'text-emerald-400'}`}>AI Scan</span>
          {sandboxLogs.length > 0 && (
            <span className={`absolute top-0 right-1 ${theme === 'cozy-pixel' ? 'bg-[#D4BFFF] text-[#4A4A4A]' : theme === 'terracotta' ? 'bg-[#FFF8F4] text-[#E2725B]' : 'bg-rose-500 text-white'} font-mono font-bold text-[8px] h-3.5 w-3.5 rounded-full flex items-center justify-center`}>{sandboxLogs.length}</span>
          )}
        </button>

        <button 
          onClick={() => setCurrentTab('history')}
          className={`flex flex-col items-center justify-center p-1 rounded-none transition cursor-pointer ${currentTab === 'history' ? (theme === 'cozy-pixel' ? 'text-purple-600 font-extrabold' : theme === 'terracotta' ? 'text-white font-bold' : theme === 'neubrutalism' ? 'text-black font-black' : theme === 'vivid-ledger' ? 'text-[#6366F1] font-black' : 'text-emerald-400 font-bold') : (theme === 'cozy-pixel' ? 'text-[#4A4A4A]/50' : theme === 'terracotta' ? 'text-[#FFF8F4]/80' : theme === 'neubrutalism' ? 'text-black/70' : theme === 'vivid-ledger' ? 'text-slate-500' : 'text-slate-400')}`}
        >
          <History className="w-4.5 h-4.5" />
          <span className="text-[9px] mt-1 font-semibold tracking-wider uppercase">Ledger</span>
        </button>

        <button 
          onClick={() => {
            setCurrentTab('coach');
            setCoachViewMode('chat');
          }}
          className={`flex flex-col items-center justify-center p-1 rounded-none transition cursor-pointer ${currentTab === 'coach' ? (theme === 'cozy-pixel' ? 'text-purple-600 font-extrabold' : theme === 'terracotta' ? 'text-white font-bold' : theme === 'neubrutalism' ? 'text-black font-black' : theme === 'vivid-ledger' ? 'text-[#6366F1] font-black' : 'text-emerald-400 font-bold') : (theme === 'cozy-pixel' ? 'text-[#4A4A4A]/50' : theme === 'terracotta' ? 'text-[#FFF8F4]/80' : theme === 'neubrutalism' ? 'text-black/70' : theme === 'vivid-ledger' ? 'text-slate-500' : 'text-slate-400')}`}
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
            className={`fixed bottom-20 right-4 sm:right-6 p-3.5 flex items-center gap-3 z-50 max-w-sm ${
              theme === 'neubrutalism'
                ? 'bg-white border-3 border-black text-black shadow-[4px_4px_0px_#000] rounded-none'
                : theme === 'terracotta'
                  ? 'bg-[#FFF8F4] border border-[#EADAC9] text-[#2D2825] shadow-lg rounded-xl'
                  : theme === 'light' || theme === 'vivid-ledger'
                    ? 'bg-white border border-indigo-100 text-slate-800 shadow-xl rounded-xl'
                    : 'bg-[#161B22] border border-slate-700/80 text-slate-200 shadow-2xl rounded-xl'
            }`}
          >
            <div className={`p-1.5 shrink-0 ${
              theme === 'neubrutalism'
                ? (toast.type === 'success' ? 'bg-[#A3E635] text-black border-2 border-black rounded-none shadow-[1px_1px_0px_#000]' : toast.type === 'error' ? 'bg-[#F87171] text-black border-2 border-black rounded-none shadow-[1px_1px_0px_#000]' : 'bg-[#60A5FA] text-black border-2 border-black rounded-none shadow-[1px_1px_0px_#000]')
                : theme === 'terracotta'
                  ? (toast.type === 'success' ? 'bg-emerald-50 text-emerald-700 rounded-lg' : toast.type === 'error' ? 'bg-rose-50 text-rose-750 rounded-lg' : 'bg-[#FCF2EA] text-[#E2725B] rounded-lg')
                  : toast.type === 'success' 
                    ? 'bg-emerald-500/10 text-emerald-400 rounded-lg' 
                    : toast.type === 'error' 
                      ? 'bg-rose-500/10 text-rose-400 rounded-lg' 
                      : 'bg-blue-500/10 text-blue-400 rounded-lg'
            }`}>
              {toast.type === 'success' && <Check className="w-4 h-4" />}
              {toast.type === 'error' && <X className="w-4 h-4" />}
              {toast.type === 'info' && <Info className="w-4 h-4" />}
            </div>
            <p className={`text-xs leading-normal flex-1 pr-1 font-semibold ${
              theme === 'neubrutalism'
                ? 'text-black font-black'
                : theme === 'terracotta'
                  ? 'text-[#2D2825]'
                  : theme === 'light' || theme === 'vivid-ledger'
                    ? 'text-slate-800'
                    : 'text-slate-200'
            }`}>{toast.message}</p>
            <button 
              onClick={() => setToast(null)} 
              className={`font-black text-xs shrink-0 cursor-pointer ${
                theme === 'neubrutalism'
                  ? 'text-black hover:bg-slate-100 border border-black px-1.5 py-0.5 rounded-none shadow-[1px_1px_0px_#000]'
                  : theme === 'terracotta'
                    ? 'text-[#2D2825]/60 hover:text-[#2D2825]'
                    : 'text-slate-500 hover:text-slate-350 font-bold'
              }`}
            >
              ×
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Confirmation Dialog Modal Box */}
      <AnimatePresence>
        {confirmModal && confirmModal.isOpen && (
          <div className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 z-50">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 w-full max-w-md shadow-2xl space-y-4"
            >
              <div>
                <h4 className="text-xs font-bold text-slate-850 dark:text-slate-200 uppercase tracking-wider">{confirmModal.title}</h4>
                <p className="text-xs text-slate-600 dark:text-slate-405 mt-2 leading-relaxed">{confirmModal.message}</p>
              </div>
              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  onClick={() => setConfirmModal(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-xl transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    confirmModal.onConfirm();
                    setConfirmModal(null);
                  }}
                  className="px-4 py-2 bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold rounded-xl transition cursor-pointer"
                >
                  Proceed
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Dynamic Coach Shortcuts Manager Modal */}
      <AnimatePresence>
        {isShortcutModalOpen && (
          <div className="fixed inset-0 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 z-50">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 w-full max-w-lg shadow-2xl space-y-5 text-slate-800 dark:text-slate-100 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex justify-between items-center border-b border-light-divider dark:border-slate-800 pb-3">
                <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                  <Sparkles className="h-4.5 w-4.5" />
                  <h4 className="text-xs font-black uppercase tracking-widest font-sans">
                    Configure Coach Topic Shortcuts
                  </h4>
                </div>
                <button 
                  onClick={() => {
                    setIsShortcutModalOpen(false);
                    setEditingShortcut(null);
                  }} 
                  className="text-slate-405 hover:text-slate-600 dark:hover:text-white bg-slate-100 dark:bg-slate-800 p-1.5 rounded-full hover:bg-slate-200 transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Add / Edit Form */}
              <div className="p-4 bg-slate-50 dark:bg-slate-900/60 border border-slate-150 dark:border-slate-800/80 rounded-xl space-y-3.5">
                <h5 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                  {editingShortcut?.id ? "✏️ Edit Shortcut Parameters" : "✨ Create New Custom Shortcut"}
                </h5>
                <div className="space-y-3">
                  <div className="space-y-1.5 text-xs font-medium text-slate-650 dark:text-slate-300">
                    <label className="text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[9px]">Button Label *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. My Savings Potential"
                      value={editingShortcut ? editingShortcut.label : ""}
                      onChange={(e) => setEditingShortcut(prev => prev ? { ...prev, label: e.target.value } : { label: e.target.value, prompt: "" })}
                      className="w-full px-3 py-2.5 bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-1 focus:ring-emerald-500 text-slate-800 dark:text-white placeholder-slate-400 dark:placeholder-slate-600"
                    />
                  </div>
                  <div className="space-y-1.5 text-xs font-medium text-slate-650 dark:text-slate-300">
                    <label className="text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[9px]">Full Prompt Sent to AI Coach *</label>
                    <textarea
                      required
                      rows={2}
                      placeholder="e.g. Based on my food spends, what are three concrete steps to cut back next weekend?"
                      value={editingShortcut ? editingShortcut.prompt : ""}
                      onChange={(e) => setEditingShortcut(prev => prev ? { ...prev, prompt: e.target.value } : { label: "", prompt: e.target.value })}
                      className="w-full px-3 py-2.5 bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-1 focus:ring-emerald-500 text-slate-800 dark:text-white placeholder-slate-400 dark:placeholder-slate-600"
                    />
                  </div>
                  <div className="flex justify-end gap-2 pt-1 border-t border-slate-200/50 dark:border-slate-800">
                    {editingShortcut && (
                      <button
                        type="button"
                        onClick={() => setEditingShortcut(null)}
                        className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-755 dark:text-slate-300 text-[10px] font-bold rounded-xl transition cursor-pointer"
                      >
                        Reset Form
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={!editingShortcut?.label || !editingShortcut?.prompt}
                      onClick={() => {
                        if (!editingShortcut?.label || !editingShortcut?.prompt) return;
                        if (editingShortcut.id) {
                          // Update existing
                          setCoachShortcuts(prev => prev.map(item => item.id === editingShortcut.id ? { ...item, label: editingShortcut.label, prompt: editingShortcut.prompt } : item));
                          showToast("Shortcut criteria saved successfully", "success");
                        } else {
                          // Create new
                          const newId = String(Date.now());
                          setCoachShortcuts(prev => [...prev, { id: newId, label: editingShortcut.label, prompt: editingShortcut.prompt }]);
                          showToast("New prompt shortcut compiled", "success");
                        }
                        setEditingShortcut(null);
                      }}
                      className="px-3.5 py-1.5 bg-emerald-500 hover:bg-emerald-650 text-slate-950 font-extrabold text-[10px] rounded-xl transition cursor-pointer disabled:opacity-45"
                    >
                      {editingShortcut?.id ? "Save Changes" : "+ Add Shortcut"}
                    </button>
                  </div>
                </div>
              </div>

              {/* Shortcuts Directory / List */}
              <div className="space-y-2.5">
                <h5 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest border-b border-light-divider dark:border-slate-800 pb-1.5">
                  Your Configured Shortcuts
                </h5>
                {coachShortcuts.length === 0 ? (
                  <p className="text-xs text-slate-505 dark:text-slate-400 italic">No shortcuts found. Build a dynamic template above!</p>
                ) : (
                  <div className="space-y-2 max-h-[190px] overflow-y-auto pr-1">
                    {coachShortcuts.map((item) => (
                      <div 
                        key={item.id}
                        className="flex items-start justify-between gap-3 p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl transition hover:border-slate-300 dark:hover:border-slate-700"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <p className="font-bold text-xs text-slate-850 dark:text-white truncate">"{item.label}"</p>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">{item.prompt}</p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => setEditingShortcut(item)}
                            className="p-1.5 text-slate-455 hover:text-emerald-500 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition"
                            title="Edit shortcut info"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setCoachShortcuts(prev => prev.filter(c => c.id !== item.id));
                              showToast("Shortcut deleted", "info");
                              if (editingShortcut?.id === item.id) {
                                setEditingShortcut(null);
                              }
                            }}
                            className="p-1.5 text-slate-455 hover:text-rose-500 hover:bg-slate-50 dark:hover:bg-slate-850 rounded-lg transition"
                            title="Delete shortcut template"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setIsShortcutModalOpen(false);
                    setEditingShortcut(null);
                  }}
                  className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-750 dark:text-slate-300 text-xs font-bold rounded-xl transition cursor-pointer"
                >
                  Close Manager
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* AI Propose New Categories Overlay Panel */}
      <AnimatePresence>
        {isProposedCategoriesModalOpen && cachedAiResponse && (
          <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-[#161B22] border border-slate-250 dark:border-emerald-500/20 rounded-2xl p-6 w-full max-w-lg shadow-2xl space-y-4"
            >
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 rounded-full text-[9px] font-black uppercase tracking-widest">
                  AI Recommendation
                </span>
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  Jordan Proposes New Categories
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                  Jordan analyzed your spending commitments and suggests expanding your active budget categories to track your finances with higher specificity:
                </p>
              </div>

              <div className="space-y-3 max-h-56 overflow-y-auto pr-1">
                {cachedAiResponse.proposedAdditionalCategories.map((item, idx) => (
                  <div key={idx} className="p-3 bg-slate-50 dark:bg-[#0D0F14]/60 border border-slate-150 dark:border-slate-800/80 rounded-xl space-y-1">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-bold text-slate-800 dark:text-white">{item.category}</span>
                      <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                        +{item.percentage}% ({currencySymbol} {item.amount})
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-normal">{item.description}</p>
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsProposedCategoriesModalOpen(false);
                    setIsPendingPercentagesModalOpen(true);
                    setToast({
                      message: "Proposed new categories skipped. Moving to current categories adjustment...",
                      type: "info"
                    });
                  }}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-805 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold rounded-xl transition cursor-pointer"
                >
                  Disagree & Skip
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const newCats = cachedAiResponse.proposedAdditionalCategories.map(c => c.category);
                    setCustomCategories(prev => Array.from(new Set([...prev, ...newCats])));
                    setIsProposedCategoriesModalOpen(false);
                    setIsPendingPercentagesModalOpen(true);
                    setToast({
                      message: "Proposed categories added to your custom list! Review and confirm final allocations.",
                      type: "success"
                    });
                  }}
                  className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-black text-xs font-bold rounded-xl transition cursor-pointer"
                >
                  Agree & Add Categories
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* AI Budget Percentage Confirmation Overlay Panel */}
      <AnimatePresence>
        {isPendingPercentagesModalOpen && cachedAiResponse && (
          <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-[#161B22] border border-slate-250 dark:border-blue-500/20 rounded-2xl p-6 w-full max-w-xl shadow-2xl space-y-4 max-h-[90vh] flex flex-col"
            >
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 rounded-full text-[9px] font-black uppercase tracking-widest font-mono">
                  Percentage Allocations Comparison
                </span>
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-850 dark:text-white uppercase tracking-wider">
                  Review & Confirm Budget Adjustments
                </h4>
                <p className="text-xs text-slate-601 dark:text-slate-400 mt-1 leading-normal">
                  Jordan has distributed your remaining disposable cash across current categories. Any categories you locked remain 100% untouched.
                </p>
              </div>

              <div className="flex-1 overflow-y-auto space-y-2.5 max-h-[45vh] pr-1">
                {cachedAiResponse.categories.map((item, idx) => {
                  const currentRec = recommendations.find(r => r.category === item.category);
                  const isLocked = !!lockedCategories[item.category];
                  const currentPct = currentRec ? currentRec.percentage : 0;
                  const changed = currentPct !== item.percentage;

                  return (
                    <div key={idx} className="p-3 bg-slate-50 dark:bg-slate-900/40 border border-slate-150 dark:border-slate-800/60 rounded-xl space-y-2">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                          <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{item.category}</span>
                          {isLocked && (
                            <span className="text-[9px] font-bold text-cyan-600 bg-cyan-500/10 border border-cyan-500/20 px-1.5 py-0.5 rounded-md uppercase tracking-wider inline-flex items-center gap-0.5 shrink-0">
                              🔒 Locked
                            </span>
                          )}
                          {!isLocked && changed && (
                            <span className="text-[9px] font-bold text-amber-600 bg-amber-500/15 border border-amber-500/20 px-1.5 py-0.5 rounded-md uppercase tracking-wider shrink-0">
                              Adjusted
                            </span>
                          )}
                          {!isLocked && !changed && (
                            <span className="text-[9px] font-bold text-slate-500 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-1.5 py-0.5 rounded-md uppercase tracking-wider shrink-0">
                              Unmoved
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2 text-xs shrink-0 self-start sm:self-center">
                          <div className="flex items-center gap-1">
                            <span className="text-[10px] text-slate-500">Current:</span>
                            <span className="font-mono font-bold text-slate-600 dark:text-slate-300">{currentPct}%</span>
                          </div>
                          <span className="text-slate-400">→</span>
                          <div className="flex items-center gap-1">
                            <span className="text-[10px] text-slate-500 font-semibold">Proposed:</span>
                            <span className="font-mono font-extrabold text-blue-600 dark:text-blue-400 bg-blue-500/10 dark:bg-blue-505/20 border border-blue-500/20 px-1.5 py-0.5 rounded-md">{item.percentage}%</span>
                          </div>
                        </div>
                      </div>

                      <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-normal pl-2 border-l-2 border-slate-200 dark:border-slate-800">
                        {item.description}
                      </p>
                    </div>
                  );
                })}
              </div>

              {cachedAiResponse.coachingAdvice && (
                <div className="p-3 bg-blue-500/5 dark:bg-blue-500/5 border border-blue-150 dark:border-blue-500/10 rounded-xl">
                  <p className="text-xs font-bold text-blue-600 dark:text-blue-300 uppercase tracking-wider text-[10px] mb-1">
                    Jordan's Explanation & Context
                  </p>
                  <div className="text-[11px] text-slate-600 dark:text-slate-350 leading-relaxed italic">
                    <RenderMessageText text={cachedAiResponse.coachingAdvice} />
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-150 dark:border-slate-850 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setIsPendingPercentagesModalOpen(false);
                    setCachedAiResponse(null);
                    setToast({
                      message: "AI recommendation percentages discarded.",
                      type: "info"
                    });
                  }}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold rounded-xl transition cursor-pointer"
                >
                  Discard Recommendations
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRecommendations(cachedAiResponse.categories);
                    if (cachedAiResponse.coachingAdvice) {
                      setCoachingAdvice(cachedAiResponse.coachingAdvice);
                    }
                    setIsPendingPercentagesModalOpen(false);
                    setCachedAiResponse(null);
                    setToast({
                      message: "AI recommended budget percentages successfully applied!",
                      type: "success"
                    });
                  }}
                  className="px-4 py-2 bg-blue-550 hover:bg-blue-605 text-white text-xs font-extrabold rounded-xl transition cursor-pointer leading-none shadow-md"
                >
                  Apply Recommended Percentages
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Active Browser Camera Lens Viewfinder (Rendered at top-level to bypass nested backdrop-filters in Premium Glass theme) */}
      {scannerCameraActive && (
        <div 
          className="fixed inset-0 z-[1000] flex flex-col justify-between h-screen h-[100dvh] w-screen w-[100dvw] overflow-hidden"
          style={{
            backgroundColor: theme === 'neubrutalism' ? '#F8E14B' : theme === 'light' ? '#F8FAFC' : theme === 'terracotta' ? '#FFF8F4' : '#0A0B0E'
          }}
        >
          {/* Top Bar inside Viewfinder */}
          <div className={`p-5 flex justify-between items-center shrink-0 relative z-10 ${
            theme === 'neubrutalism'
              ? 'bg-white border-b-3 border-black text-black rounded-none shadow-[0_3px_0px_rgba(0,0,0,1)]'
              : theme === 'light'
                ? 'bg-white border-b border-slate-200 text-slate-800 shadow-[0_2px_15px_rgba(15,23,42,0.05)]'
                : theme === 'terracotta' 
                  ? 'bg-[#FFF8F4] border-b border-[#EADAC9] text-[#2D2825]' 
                  : 'bg-black/60 backdrop-blur-md border-b border-white/[0.06]'
          }`}>
            <div className="flex items-center gap-2.5">
              <span className="relative flex h-2 w-2">
                <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                  theme === 'neubrutalism' ? 'bg-black/40' : theme === 'light' ? 'bg-violet-400' : theme === 'terracotta' ? 'bg-[#E2725B]' : 'bg-emerald-400'
                }`}></span>
                <span className={`relative inline-flex rounded-full h-2 w-2 ${
                  theme === 'neubrutalism' ? 'bg-black' : theme === 'light' ? 'bg-violet-600' : theme === 'terracotta' ? 'bg-[#E2725B]' : 'bg-emerald-500'
                }`}></span>
              </span>
              <span className={`text-xs font-black font-mono tracking-widest uppercase ${
                theme === 'neubrutalism' ? 'text-black' : theme === 'light' ? 'text-slate-800' : theme === 'terracotta' ? 'text-[#2D2825]' : 'text-slate-100'
              }`}>
                Live Scanner Lens Active
              </span>
            </div>
            <button 
              onClick={stopScannerCamera}
              className={`text-xs px-4 py-1.5 transition font-black cursor-pointer border-2 border-black shadow-[1px_1px_0px_#000] active:translate-y-0.5 whitespace-nowrap ${
                theme === 'neubrutalism'
                  ? 'bg-rose-400 text-black rounded-none hover:bg-rose-300'
                  : theme === 'light'
                    ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300 rounded-full'
                    : theme === 'terracotta' 
                      ? 'bg-rose-100 text-rose-700 hover:bg-rose-200 border-rose-300 rounded-full' 
                      : 'bg-rose-500/20 hover:bg-rose-600/30 text-rose-400 hover:text-white border-rose-500/30 rounded-full'
              }`}
            >
              Cancel Camera (×)
            </button>
          </div>

          {/* Video Center View Area */}
          <div className={`relative flex-1 bg-black overflow-hidden flex items-center justify-center ${
            theme === 'neubrutalism' ? 'border-y-3 border-black' : ''
          }`}>
            <video 
              ref={scannerVideoRef} 
              playsInline 
              muted 
              className="w-full h-full object-cover"
            />
            <canvas ref={scannerCanvasRef} className="hidden" />

            {/* Scanner overlay laser animations */}
            <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-6 mix-blend-screen z-10">
              {/* Corner Borders */}
              <div className={`w-8 h-8 border-t-3 border-l-3 ${theme === 'neubrutalism' ? 'border-[#F8E14B]' : theme === 'light' ? 'border-violet-500' : theme === 'terracotta' ? 'border-[#E2725B]' : 'border-emerald-400'}`}></div>
              <div className={`w-8 h-8 border-t-3 border-r-3 ${theme === 'neubrutalism' ? 'border-[#F8E14B]' : theme === 'light' ? 'border-violet-500' : theme === 'terracotta' ? 'border-[#E2725B]' : 'border-emerald-400'} absolute top-6 right-6`}></div>
              <div className={`w-8 h-8 border-b-3 border-l-3 ${theme === 'neubrutalism' ? 'border-[#F8E14B]' : theme === 'light' ? 'border-violet-500' : theme === 'terracotta' ? 'border-[#E2725B]' : 'border-emerald-400'} absolute bottom-6 left-6`}></div>
              <div className={`w-8 h-8 border-b-3 border-r-3 ${theme === 'neubrutalism' ? 'border-[#F8E14B]' : theme === 'light' ? 'border-violet-500' : theme === 'terracotta' ? 'border-[#E2725B]' : 'border-emerald-400'} absolute bottom-6 right-6`}></div>

              {/* Laser scanning moving line */}
              {!isScanning && (
                <motion.div 
                  className={`absolute left-0 right-0 h-1 ${
                    theme === 'neubrutalism'
                      ? 'bg-[#F8E14B] shadow-[0_0_15px_rgba(248,225,75,1)] border-y border-black'
                      : theme === 'light'
                        ? 'bg-violet-500 shadow-[0_0_15px_rgba(139,92,246,0.9)]'
                        : theme === 'terracotta' 
                          ? 'bg-[#E2725B] shadow-[0_0_15px_rgba(226,114,91,0.9)]' 
                          : 'bg-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.9)]'
                  }`}
                  animate={{
                    top: ["10%", "90%", "10%"]
                  }}
                  transition={{
                    duration: 2.2,
                    repeat: Infinity,
                    ease: "easeInOut"
                  }}
                />
              )}
            </div>

            {/* Hint text over camera */}
            {!isScanning && (
              <div className={`absolute bottom-6 left-1/2 transform -translate-x-1/2 px-4 py-2 text-[11px] font-black z-10 text-center whitespace-nowrap ${
                theme === 'neubrutalism'
                  ? 'bg-[#F8E14B] border-3 border-black text-black rounded-none shadow-[3px_3px_0px_#000]'
                  : theme === 'light'
                    ? 'bg-white border border-slate-200 text-slate-800 rounded-full'
                    : theme === 'terracotta' 
                      ? 'bg-[#FFF8F4] border-[#EADAC9] text-[#2D2825] rounded-full' 
                      : 'bg-black/60 backdrop-blur-md border border-white/10 text-slate-300 rounded-full'
              }`}>
                Point camera at a printed invoice or receipt
              </div>
            )}

            {/* Processing AI overlay status */}
            {isScanning && (
              <div className={`absolute inset-0 flex flex-col items-center justify-center p-6 text-center z-50 ${
                theme === 'neubrutalism'
                  ? 'bg-[#F8E14B] border-3 border-black text-black'
                  : theme === 'light'
                    ? 'bg-white'
                    : theme === 'terracotta' 
                      ? 'bg-[#FFF8F4]' 
                      : 'bg-[#0A0B0E]/95 backdrop-blur-lg'
              }`}>
                <div className="relative mb-5">
                  <div className={`w-20 h-20 rounded-full border-4 animate-spin ${
                    theme === 'neubrutalism'
                      ? 'border-black/20 border-t-black'
                      : theme === 'light'
                        ? 'border-violet-500/20 border-t-violet-600'
                        : theme === 'terracotta' 
                          ? 'border-[#E2725B]/20 border-t-[#E2725B]' 
                          : 'border-emerald-500/20 border-t-emerald-400'
                  }`}></div>
                  <Sparkles className={`w-8 h-8 absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 animate-pulse ${
                    theme === 'neubrutalism' ? 'text-black' : theme === 'light' ? 'text-violet-650' : theme === 'terracotta' ? 'text-[#E2725B]' : 'text-emerald-400'
                  }`} />
                </div>
                <h4 className={`text-base font-black uppercase tracking-widest animate-pulse font-mono ${
                  theme === 'neubrutalism' ? 'text-black' : theme === 'light' ? 'text-violet-600' : theme === 'terracotta' ? 'text-[#E2725B]' : 'text-emerald-400'
                }`}>Gemini AI Extracting...</h4>
                <p className={`text-xs max-w-sm mt-3 leading-relaxed font-bold ${
                  theme === 'neubrutalism' ? 'text-black/80' : theme === 'light' ? 'text-slate-650 font-sans' : theme === 'terracotta' ? 'text-[#2D2825] font-sans' : 'text-slate-400 font-sans'
                }`}>
                  Analyzing frame snapshot, reading transaction text, extracting merchants, amounts & categories. Hold steady...
                </p>
                <div className={`mt-5 w-56 border h-2 overflow-hidden ${
                  theme === 'neubrutalism'
                    ? 'bg-white border-2 border-black rounded-none shadow-[2px_2px_0px_rgba(0,0,0,1)]'
                    : theme === 'light'
                      ? 'bg-slate-100 border-slate-205 rounded-full'
                      : theme === 'terracotta' ? 'bg-[#FCF2EA] border-[#EADAC9] rounded-full' : 'bg-slate-900 border-slate-800 rounded-full'
                }`}>
                  <motion.div 
                    className={`h-full ${theme === 'neubrutalism' ? 'bg-black' : theme === 'light' ? 'bg-violet-600' : theme === 'terracotta' ? 'bg-[#E2725B]' : 'bg-emerald-500'}`}
                    animate={{
                      x: ["-100%", "100%"]
                    }}
                    transition={{
                      duration: 1.2,
                      repeat: Infinity,
                      ease: "linear"
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Controls below scan frame */}
          <div className={`p-6 pb-8 md:pb-12 shrink-0 flex flex-col items-center gap-4 relative z-10 ${
            theme === 'neubrutalism'
              ? 'bg-white border-t-3 border-black rounded-none'
              : theme === 'light'
                ? 'bg-white border-t border-slate-200'
                : theme === 'terracotta' 
                  ? 'bg-[#FFF8F4] border-t border-[#EADAC9]' 
                  : 'bg-black/80 backdrop-blur-md border-t border-white/[0.06]'
          }`}>
            {scannerScanStatus && !isScanning && (
              <p className={`text-[11px] text-center px-4 py-1.5 mb-2 font-mono max-w-md w-full ${
                theme === 'neubrutalism'
                  ? 'bg-[#F8E14B] border-2 border-black text-black font-bold shadow-[2px_2px_0px_#000]'
                  : theme === 'light'
                    ? 'bg-violet-50 border border-violet-150 text-violet-750 rounded-lg'
                    : theme === 'terracotta' 
                      ? 'bg-[#FCF2EA] border border-[#EADAC9] text-[#2D2825] rounded-lg' 
                      : 'bg-[#E2725B]/10 border border-[#E2725B]/20 text-[#E2725B]'
              }`}>{scannerScanStatus}</p>
            )}
            
            <div className="w-full max-w-md">
              <button
                onClick={captureScannerPhoto}
                disabled={isScanning}
                className={`w-full py-4 disabled:opacity-40 font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 transition active:translate-y-0.5 cursor-pointer ${
                  theme === 'neubrutalism'
                    ? 'bg-[#F8E14B] hover:bg-yellow-400 text-black border-3 border-black shadow-[4px_4px_0px_0px_#000] rounded-none'
                    : theme === 'light'
                      ? 'bg-violet-600 hover:bg-violet-700 text-white shadow-[0_4px_12px_rgba(139,92,246,0.25)] rounded-2xl'
                      : theme === 'terracotta'
                        ? 'bg-[#E2725B] hover:bg-[#D0624C] text-white border border-[#E2725B] rounded-2xl'
                        : 'bg-emerald-500 hover:bg-emerald-400 text-black shadow-[0_0_30px_rgba(16,185,129,0.35)] rounded-2xl'
                }`}
              >
                <Camera className={`w-5 h-5 ${theme === 'neubrutalism' ? 'text-black' : theme === 'light' || theme === 'terracotta' ? 'text-white' : 'text-black'}`} />
                {isScanning ? "Processing Receipt..." : "Capture & Auto-Extract"}
              </button>
            </div>
            
            <p className={`text-[10px] text-center font-bold ${theme === 'neubrutalism' ? 'text-black' : 'text-slate-500 font-sans'}`}>
              Specifically optimized for real-time mobile receipts, printed statement sheets, and invoices.
            </p>
          </div>
        </div>
      )}

      {/* Category Archive Detail full-screen page */}
      <AnimatePresence>
        {selectedArchivedCategory && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            className={`fixed inset-0 z-[1000] overflow-y-auto flex flex-col p-6 w-screen h-screen ${
              theme === 'light' 
                ? 'bg-slate-50 text-slate-800' 
                : theme === 'terracotta' 
                  ? 'bg-[#FFF8F4] text-[#2D2825]' 
                  : 'bg-[#0A0B0E] text-slate-100'
            }`}
          >
            {/* Header section of the full-screen view */}
            <div className="max-w-4xl w-full mx-auto space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
                <button
                  type="button"
                  onClick={() => setSelectedArchivedCategory(null)}
                  className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-350 hover:text-indigo-650 dark:hover:text-indigo-400 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-2 rounded-xl cursor-pointer self-start transition shadow-sm"
                >
                  ← Back to Archive Vault
                </button>
                <div className="flex items-center gap-2">
                  <Archive className="h-5 w-5 text-indigo-500 animate-pulse" />
                  <h2 className="text-base sm:text-lg font-black uppercase tracking-wider font-sans text-slate-900 dark:text-white">
                    {selectedArchivedCategory}
                  </h2>
                </div>
              </div>

              {/* Stats & Metadata Overview panel */}
              {(() => {
                const catLogs = logs.filter(l => l.category.toLowerCase().trim() === selectedArchivedCategory.toLowerCase().trim());
                const totalSpent = catLogs.reduce((sum, log) => sum + (log.type === 'expense' ? log.amount : 0), 0);
                const totalGained = catLogs.reduce((sum, log) => sum + (log.type === 'income' ? log.amount : 0), 0);
                return (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 p-4 rounded-xl shadow-sm">
                        <span className="text-[10px] text-slate-500 block font-bold uppercase tracking-wider mb-1">Total Observations</span>
                        <span className="text-xl font-black font-mono">{catLogs.length} ledger logs</span>
                      </div>
                      <div className="bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 p-4 rounded-xl shadow-sm">
                        <span className="text-[10px] text-rose-500 block font-bold uppercase tracking-wider mb-1">Cumulative Expense</span>
                        <span className="text-xl font-black font-mono text-rose-600 dark:text-rose-450">{currencySymbol} {totalSpent.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                      </div>
                      <div className="bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 p-4 rounded-xl shadow-sm">
                        <span className="text-[10px] text-emerald-500 block font-bold uppercase tracking-wider mb-1">Cumulative Inflow</span>
                        <span className="text-xl font-black font-mono text-emerald-600 dark:text-emerald-400">{currencySymbol} {totalGained.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                      </div>
                    </div>

                    {/* Historical ledger list section */}
                    <div className="bg-white dark:bg-[#151B22] border border-slate-205 dark:border-slate-800 p-6 rounded-2xl shadow-md min-h-[250px]">
                      <h3 className="text-xs font-bold text-slate-505 uppercase tracking-widest border-b border-slate-100 dark:border-slate-800 pb-2.5 mb-4">
                        Historical Ledger Logs
                      </h3>

                      {catLogs.length === 0 ? (
                        <div className="py-12 text-center text-slate-500 italic text-xs">
                          No active ledger logs are bound to this archived spending sphere.
                        </div>
                      ) : (
                        <div className="overflow-x-auto overflow-y-auto max-h-[350px]">
                          <table className="min-w-full text-left border-collapse">
                            <thead>
                              <tr className="border-b border-slate-200 dark:border-slate-800">
                                <th className="py-2.5 text-[10px] uppercase font-bold text-slate-400 tracking-wider">Date</th>
                                <th className="py-2.5 text-[10px] uppercase font-bold text-slate-400 tracking-wider">Description</th>
                                <th className="py-2.5 text-[10px] uppercase font-bold text-slate-400 tracking-wider">Type</th>
                                <th className="py-2.5 text-[10px] uppercase font-bold text-slate-400 tracking-wider text-right">Amount</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-900">
                              {catLogs.map((log) => (
                                <tr key={log.id} className="text-xs hover:bg-slate-50 dark:hover:bg-slate-900/40">
                                  <td className="py-3 text-slate-400 font-medium font-mono">
                                    {new Date(log.date).toLocaleDateString()} {log.date && log.date.includes("T") ? log.date.split("T")[1] : ""}
                                  </td>
                                  <td className="py-3 text-slate-800 dark:text-slate-200 font-semibold">{log.description}</td>
                                  <td className="py-3">
                                    <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${log.type === 'income' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/15' : 'bg-rose-500/10 text-rose-600 dark:text-rose-450 border border-rose-500/15'}`}>
                                      {log.type}
                                    </span>
                                  </td>
                                  <td className="py-3 text-right font-mono font-bold text-slate-900 dark:text-white">
                                    {currencySymbol} {log.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>

                     {/* Restoration & Permanent removal controls */}
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl">
                       {/* Restoration zone */}
                       <div className="bg-indigo-500/5 border border-indigo-500/15 p-6 rounded-2xl flex flex-col justify-between">
                         <div>
                           <h3 className="text-xs font-bold text-indigo-500 uppercase tracking-widest mb-1 flex items-center gap-1.5">
                             <RefreshCw className="w-4 h-4 text-indigo-505" /> Category Restore Options
                           </h3>
                           <p className="text-[11px] text-slate-500 leading-relaxed mb-4">
                             Restore this custom category back into active budget tracking. Historical transaction ledger logs will immediately be associated with this active category card once more.
                           </p>
                         </div>
                         <button
                           type="button"
                           onClick={() => {
                             handleAddCustomCategory(selectedArchivedCategory);
                             setToast({
                               message: `Category "${selectedArchivedCategory}" has been successfully reactivated!`,
                               type: "success"
                             });
                             setSelectedArchivedCategory(null);
                           }}
                           className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-2.5 px-4 rounded-xl cursor-pointer shadow-lg shadow-indigo-500/10 transition uppercase tracking-wider flex items-center justify-center gap-1.5 self-start"
                         >
                           <RefreshCw className="w-3.5 h-3.5" />
                           <span>Reactivate Category</span>
                         </button>
                       </div>

                       {/* Permanent removal danger zone controls */}
                       <div className="bg-rose-500/5 border border-rose-500/15 p-6 rounded-2xl flex flex-col justify-between">
                         <div>
                           <h3 className="text-xs font-bold text-rose-500 uppercase tracking-widest mb-1 flex items-center gap-1.5">
                             <AlertCircle className="w-4 h-4 text-rose-505" /> General Danger Zone
                           </h3>
                           <p className="text-[11px] text-slate-500 leading-relaxed mb-4">
                             Permanently exclude this category profile. Once completed, all historical transactions originally labeled as "{selectedArchivedCategory}" are automatically remapped to "unknown". This action is fully catastrophic and irreversible.
                           </p>
                         </div>
                         <button
                           type="button"
                           onClick={() => setShowDeleteConfirmModal(true)}
                           className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs py-2.5 px-4 rounded-xl cursor-pointer shadow-lg shadow-rose-500/10 transition uppercase tracking-wider flex items-center justify-center gap-1.5 self-start"
                         >
                           <Trash2 className="w-3.5 h-3.5" />
                           <span>Permanently Delete Category</span>
                         </button>
                       </div>
                     </div>
                  </div>
                );
              })()}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Warning confirmation overlay modal */}
      {showDeleteConfirmModal && (
        <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-[#151B22] border border-slate-205 dark:border-slate-800 p-6 rounded-2xl max-w-md w-full shadow-2xl space-y-4 font-sans text-left">
            <div className="flex items-center gap-2 text-rose-500">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <h4 className="font-black text-sm uppercase tracking-wider">Critical Confirmation Requirement</h4>
            </div>

            <p className="text-xs text-slate-650 dark:text-slate-350 leading-relaxed">
              If you delete this category, all logs related to this category will be assigned as 'unknown' category.
            </p>

            <div className="space-y-2">
              <label className="text-[9px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider block">
                To proceed with deletion, copy/type the exact target confirmation phrase below:
              </label>
              <p className="text-[11px] font-mono font-black text-rose-605 dark:text-rose-405 bg-rose-500/5 select-all p-2 rounded border border-rose-500/10 text-center">
                I agree to delete this category
              </p>
              <input
                type="text"
                value={deleteConfirmText}
                onChange={e => setDeleteConfirmText(e.target.value)}
                placeholder='Type: "I agree to delete this category"'
                className="w-full bg-slate-50 dark:bg-[#0A0B0E] border border-slate-205 dark:border-slate-700 text-xs text-slate-850 dark:text-white rounded-xl px-3 py-2.5 outline-none font-bold font-mono focus:border-rose-550 focus:ring-1 focus:ring-rose-500/20"
              />
            </div>

            <div className="flex gap-2 justify-end pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowDeleteConfirmModal(false);
                  setDeleteConfirmText("");
                }}
                className="px-4 py-2 border border-slate-200 dark:border-slate-705 text-slate-550 hover:bg-slate-50 dark:hover:bg-slate-900 text-xs font-bold rounded-xl cursor-pointer transition uppercase"
              >
                Go Back
              </button>
              <button
                type="button"
                disabled={deleteConfirmText !== "I agree to delete this category"}
                onClick={() => {
                  if (selectedArchivedCategory) {
                    const cat = selectedArchivedCategory;
                    // 1. Remove from archived list
                    setArchivedCategories(prev => prev.filter(c => c !== cat));
                    // 2. Change logs to "unknown" category
                    setLogs(prevLogs => prevLogs.map(log => {
                      if (log.category.toLowerCase().trim() === cat.toLowerCase().trim()) {
                        return { ...log, category: "unknown" };
                      }
                      return log;
                    }));
                    // Toast success feedback
                    setToast({
                      message: `Sphere "${cat}" has been permanently excluded. Transaction logs remapped to "unknown".`,
                      type: "success"
                    });
                  }
                  setSelectedArchivedCategory(null);
                  setShowDeleteConfirmModal(false);
                  setDeleteConfirmText("");
                }}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 disabled:bg-slate-205 dark:disabled:bg-slate-800 disabled:text-slate-400 disabled:border-transparent text-white font-bold text-xs rounded-xl cursor-pointer transition tracking-wider uppercase"
              >
                Erase Forever
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Dynamic Calculator Modal Popup overlay */}
      <CalculatorModal 
        isOpen={showCalculatorModal} 
        onClose={() => setShowCalculatorModal(false)}
        onApply={(calculatedVal) => {
          setFastLogAmount(calculatedVal);
          setTransferAmountVal(calculatedVal);
        }}
        theme={theme}
        currencySymbol={currencySymbol}
      />

      {/* Dynamic Commitment Auto-Resolver Modal Popup overlay */}
      <AnimatePresence>
        {showCommitmentAlertModal && unloggedPastDue.length > 0 && (
          <CommitmentAlertModal
            unloggedPastDue={unloggedPastDue}
            accounts={accounts}
            currencySymbol={currencySymbol}
            onResolve={handleResolveAlertedCommitments}
            onClose={() => setShowCommitmentAlertModal(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
