import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Plus, 
  Wallet, 
  CreditCard, 
  PiggyBank, 
  Coins, 
  PlusCircle, 
  MinusCircle, 
  ArrowUpDown, 
  X, 
  FileText, 
  Trash2, 
  Edit2, 
  Info,
  CalendarDays,
  Gem,
  Award,
  Shield,
  Briefcase,
  TrendingUp,
  TrendingDown,
  LayoutList,
  Eye,
  EyeOff,
  Activity,
  ArrowRight
} from "lucide-react";
import { ResponsiveContainer, PieChart as ReChartsPieChart, Pie, Cell, Tooltip as ReChartsTooltip } from "recharts";
import { FinancialAccount, FinanceLog, SavingGoal } from "../types";

interface AccountsPageProps {
  accounts: FinancialAccount[];
  logs: FinanceLog[];
  savingGoals?: SavingGoal[];
  currencySymbol: string;
  theme: string;
  onAddAccount: (acc: FinancialAccount) => void;
  onUpdateAccount: (acc: FinancialAccount) => void;
  onDeleteAccount: (id: string) => void;
  onAddLogs: (newLogs: FinanceLog[]) => void;
  setLogs: React.Dispatch<React.SetStateAction<FinanceLog[]>>;
  showToast: (message: string, type: 'success' | 'error' | 'info') => void;
  onViewHistory: (id: string) => void;
  onQuickDeposit: (id: string) => void;
  onQuickWithdrawal: (id: string) => void;
  onQuickTransfer?: (id: string) => void;
  useDecimals?: boolean;
}

const ICON_PRESETS = [
  { name: "Wallet", icon: Wallet },
  { name: "CreditCard", icon: CreditCard },
  { name: "PiggyBank", icon: PiggyBank },
  { name: "Coins", icon: Coins },
  { name: "Gem", icon: Gem },
  { name: "Award", icon: Award },
  { name: "Shield", icon: Shield },
  { name: "Briefcase", icon: Briefcase }
];

const COLOR_PRESETS = [
  { name: "Emerald Teal", class: "emerald-500", bg: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/15" },
  { name: "Indigo Tech", class: "indigo-500", bg: "bg-indigo-500/10 text-indigo-400 border-indigo-500/20 hover:bg-indigo-500/15" },
  { name: "Sky Blue", class: "blue-500", bg: "bg-blue-500/10 text-blue-400 border-blue-500/20 hover:bg-blue-500/15" },
  { name: "Ruby Rose", class: "rose-500", bg: "bg-rose-500/10 text-rose-400 border-rose-500/20 hover:bg-rose-500/15" },
  { name: "Royal Purple", class: "violet-500", bg: "bg-violet-500/10 text-violet-400 border-violet-500/20 hover:bg-violet-500/15" },
  { name: "Amber Gold", class: "amber-500", bg: "bg-amber-500/10 text-amber-400 border-amber-500/20 hover:bg-amber-500/15" },
  { name: "Cosmic Charcoal", class: "slate-500", bg: "bg-slate-500/10 text-slate-400 border-slate-500/20 hover:bg-slate-500/15" }
];

export function AccountsPage({
  accounts,
  logs,
  savingGoals = [],
  currencySymbol,
  theme,
  onAddAccount,
  onUpdateAccount,
  onDeleteAccount,
  onAddLogs,
  setLogs,
  showToast,
  onViewHistory,
  onQuickDeposit,
  onQuickWithdrawal,
  onQuickTransfer,
  useDecimals = true
}: AccountsPageProps) {
  // Opening modalli state variables
  const [selectedHubAccount, setSelectedHubAccount] = useState<FinancialAccount | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);

  const getModalStyles = () => {
    const isNeubrutalism = theme === 'neubrutalism';
    const isCozyPixel = theme === 'cozy-pixel';
    const isTerracotta = theme === 'terracotta';
    const isVividLedger = theme === 'vivid-ledger';
    const isLight = theme === 'light';
    const isMidnightPastel = theme === 'midnight-pastel';

    if (isNeubrutalism) {
      return {
        overlay: "fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-[100] animate-fade-in",
        panel: "bg-white border-4 border-black text-black rounded-none shadow-[8px_8px_0px_#000] relative max-h-[90vh] overflow-y-auto w-full max-w-2xl p-6",
        panelSmall: "bg-white border-4 border-black text-black rounded-none shadow-[8px_8px_0px_#000] relative w-full max-h-[90vh] overflow-y-auto max-w-md p-6 pb-8",
        closeBtn: "absolute right-4 top-4 text-black hover:bg-neutral-100 border-2 border-black p-0.5 rounded-none shadow-[1px_1px_0px_#000] active:translate-y-0.5 transition duration-150 cursor-pointer",
        headerBorder: "border-b-3 border-black pb-4 mb-5 flex items-start gap-3.5",
        iconBox: "p-3 bg-[#A3E635] border-2 border-black rounded-none text-black shadow-[2px_2px_0px_#000]",
        tagText: "text-[9px] font-black uppercase tracking-widest text-black block",
        titleText: "text-base sm:text-lg font-black text-black",
        subText: "text-[10px] text-neutral-800 font-bold",
        innerCard: "bg-white border-2 border-black p-4 rounded-none shadow-[3px_3px_0px_#000] text-black",
        innerCardRaw: "bg-white border-2 border-black p-4 rounded-none text-black",
        innerCardGrid: "grid grid-cols-1 md:grid-cols-2 gap-5 mb-6 text-black",
        mutedLabel: "text-[9px] font-mono font-black text-black uppercase tracking-widest block",
        valueText: "text-xl font-black font-mono text-black",
        borderLine: "border-black/30",
        descText: "text-[10px] text-neutral-705 font-bold mt-2",
        btnPrimary: "px-5 py-2 bg-[#F8E14B] hover:bg-yellow-400 border-2 border-black rounded-none text-black font-black font-sans shadow-[2px_2px_0px_#000] active:translate-y-0.5 transition cursor-pointer",
        btnSecondary: "px-4 py-2 bg-white hover:bg-neutral-100 border-2 border-black rounded-none text-black font-black font-sans shadow-[2px_2px_0px_#000] active:translate-y-0.5 transition cursor-pointer",
        btnDanger: "px-3 py-2 bg-rose-400 hover:bg-rose-300 border-2 border-black rounded-none text-black font-black cursor-pointer shadow-[2px_2px_0px_#000] active:translate-y-0.5 transition",
        actionBtn: "flex-1 min-w-[124px] flex items-center justify-center gap-1.5 px-3 py-2 bg-[#DDD6FE] hover:bg-[#c2b9f9] text-black border-2 border-black rounded-none transition font-black text-xs cursor-pointer shadow-[2px_2px_0px_#000] active:translate-y-0.5",
        actionBtnDeposit: "flex-1 min-w-[110px] flex items-center justify-center gap-1.5 px-3 py-2 bg-[#A7F3D0] hover:bg-[#86e2b6] text-black border-2 border-black rounded-none transition font-black text-xs cursor-pointer shadow-[2px_2px_0px_#000] active:translate-y-0.5",
        actionBtnWithdraw: "flex-1 min-w-[110px] flex items-center justify-center gap-1.5 px-3 py-2 bg-[#FECACA] hover:bg-[#fca5a5] text-black border-2 border-black rounded-none transition font-black text-xs cursor-pointer shadow-[2px_2px_0px_#000] active:translate-y-0.5",
        actionBtnAnalysis: "flex-1 min-w-[124px] flex items-center justify-center gap-1.5 px-3 py-2 bg-[#BFDBFE] hover:bg-[#93c5fd] text-black border-2 border-black rounded-none transition font-black text-xs cursor-pointer shadow-[2px_2px_0px_#000] active:translate-y-0.5",
        input: "w-full bg-white border-2 border-black rounded-none px-3 py-2 text-black outline-none font-sans focus:ring-1 focus:ring-black",
        inputMuted: "bg-neutral-100 cursor-not-allowed",
        select: "w-full bg-white border-2 border-black rounded-none px-3 py-2 text-black outline-none font-sans cursor-pointer",
        textarea: "w-full bg-white border-2 border-black rounded-none px-3 py-2 text-black outline-none focus:ring-1 focus:ring-black",
        logGroup: "space-y-3 border-t-2 border-black pt-5",
        logTitleRow: "text-xs font-black uppercase tracking-widest text-black flex items-center gap-1.5 font-sans",
        logRow: "bg-white border-2 border-black p-3 rounded-none flex items-center justify-between gap-3 text-left shadow-[2px_2px_0px_#000]",
        logTitle: "font-black text-black text-xs truncate break-all",
        logMeta: "text-[9px] text-neutral-855 font-mono font-black uppercase tracking-wide block mt-0.5",
        logInflowValue: "font-black font-mono text-xs block text-emerald-700",
        logOutflowValue: "font-black font-mono text-xs block text-rose-700",
        logPayment: "text-[9px] text-neutral-700 font-bold block",
        footerBorder: "mt-6 pt-4 border-t-2 border-black flex justify-end gap-2.5",
        footerBorderClose: "mt-6 pt-4 border-t-2 border-black flex justify-end"
      };
    }

    if (isCozyPixel) {
      return {
        overlay: "fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-[100] animate-fade-in",
        panel: "bg-white border-2 border-[#4A4A4A] text-[#4A4A4A] rounded-none shadow-none relative max-h-[90vh] overflow-y-auto w-full max-w-2xl p-6",
        panelSmall: "bg-white border-2 border-[#4A4A4A] text-[#4A4A4A] rounded-none shadow-none relative w-full max-h-[90vh] overflow-y-auto max-w-md p-6 pb-8",
        closeBtn: "absolute right-4 top-4 text-[#4A4A4A] hover:bg-neutral-100 border-2 border-[#4A4A4A] p-0.5 rounded-none cursor-pointer",
        headerBorder: "border-b-2 border-[#4A4A4A]/20 pb-4 mb-5 flex items-start gap-3.5",
        iconBox: "p-3 bg-[#EEF2FF] border-2 border-[#4A4A4A] rounded-none text-[#4A4A4A]",
        tagText: "text-[9px] font-bold uppercase tracking-widest text-[#4A4A4A]/80 block",
        titleText: "text-base sm:text-lg font-black text-[#4A4A4A]",
        subText: "text-[10px] text-[#4A4A4A]/70 font-bold",
        innerCard: "bg-[#FAF5FF] border-2 border-[#4A4A4A]/85 p-4 rounded-none text-[#4A4A4A]",
        innerCardRaw: "bg-[#FAF5FF] border border-[#4A4A4A]/30 p-4 rounded-none text-[#4A4A4A]",
        innerCardGrid: "grid grid-cols-1 md:grid-cols-2 gap-5 mb-6 text-[#4A4A4A]",
        mutedLabel: "text-[9px] font-mono font-bold text-[#4A4A4A]/60 uppercase tracking-widest block",
        valueText: "text-xl font-black font-mono text-[#4A4A4A]",
        borderLine: "border-[#4A4A4A]/20",
        descText: "text-[10px] text-[#4A4A4A]/70 font-medium mt-2",
        btnPrimary: "px-4 py-2 bg-[#D4BFFF] hover:bg-[#c2aaeb] border-2 border-[#4A4A4A] rounded-none text-[#4A4A4A] font-bold font-sans transition cursor-pointer",
        btnSecondary: "px-4 py-2 bg-white hover:bg-neutral-50 border-2 border-[#4A4A4A] rounded-none text-[#4A4A4A] font-bold font-sans transition cursor-pointer",
        btnDanger: "px-3 py-2 bg-rose-100 hover:bg-rose-200 border-2 border-[#4A4A4A] rounded-none text-rose-700 font-bold cursor-pointer transition",
        actionBtn: "flex-1 min-w-[124px] flex items-center justify-center gap-1.5 px-3 py-2 bg-[#EEF2FF] hover:bg-purple-100 text-[#4A4A4A] border-2 border-[#4A4A4A] rounded-none transition font-bold text-xs cursor-pointer",
        actionBtnDeposit: "flex-1 min-w-[110px] flex items-center justify-center gap-1.5 px-3 py-2 bg-[#E6F4EA] hover:bg-[#d8edd6] text-[#4A4A4A] border-2 border-[#4A4A4A] rounded-none transition font-bold text-xs cursor-pointer",
        actionBtnWithdraw: "flex-1 min-w-[110px] flex items-center justify-center gap-1.5 px-3 py-2 bg-[#FEF2F2] hover:bg-[#fde2e2] text-[#4A4A4A] border-2 border-[#4A4A4A] rounded-none transition font-bold text-xs cursor-pointer",
        actionBtnAnalysis: "flex-1 min-w-[124px] flex items-center justify-center gap-1.5 px-3 py-2 bg-[#EFF6FF] hover:bg-[#dbeafe] text-[#4A4A4A] border-2 border-[#4A4A4A] rounded-none transition font-bold text-xs cursor-pointer",
        input: "w-full bg-white border-2 border-[#4A4A4A] rounded-none px-3 py-2 text-[#4A4A4A] outline-none font-sans focus:ring-1 focus:ring-[#4A4A4A]",
        inputMuted: "bg-neutral-105 cursor-not-allowed",
        select: "w-full bg-white border-2 border-[#4A4A4A] rounded-none px-3 py-2 text-[#4A4A4A] outline-none font-sans cursor-pointer",
        textarea: "w-full bg-white border-2 border-[#4A4A4A] rounded-none px-3 py-2 text-[#4A4A4A] outline-none",
        logGroup: "space-y-3 border-t-2 border-[#4A4A4A]/20 pt-5",
        logTitleRow: "text-xs font-bold uppercase tracking-widest text-[#4A4A4A] flex items-center gap-1.5 font-sans",
        logRow: "bg-[#FAF8F5] border border-[#4A4A4A]/25 p-3 rounded-none flex items-center justify-between gap-3 text-left",
        logTitle: "font-bold text-[#4A4A4A] text-xs truncate break-all",
        logMeta: "text-[9px] text-[#4A4A4A]/60 font-mono font-bold block mt-0.5",
        logInflowValue: "font-bold font-mono text-xs block text-emerald-750",
        logOutflowValue: "font-bold font-mono text-xs block text-rose-700",
        logPayment: "text-[9px] text-[#4A4A4A]/60 block",
        footerBorder: "mt-6 pt-4 border-t-2 border-[#4A4A4A]/20 flex justify-end gap-2.5",
        footerBorderClose: "mt-6 pt-4 border-t-2 border-[#4A4A4A]/20 flex justify-end"
      };
    }

    if (isTerracotta) {
      return {
        overlay: "fixed inset-0 bg-[#2D2825]/40 backdrop-blur-xs flex items-center justify-center p-4 z-[100] animate-fade-in",
        panel: "bg-[#FFF8F4] border border-[#EADAC9] text-[#2D2825] rounded-2xl shadow-xl relative max-h-[90vh] overflow-y-auto w-full max-w-2xl p-6",
        panelSmall: "bg-[#FFF8F4] border border-[#EADAC9] text-[#2D2825] rounded-2xl shadow-xl relative w-full max-h-[90vh] overflow-y-auto max-w-md p-6 pb-8",
        closeBtn: "absolute right-4 top-4 text-[#2D2825]/60 hover:text-[#2D2825] bg-[#FCF2EA] p-1.5 rounded-full hover:bg-[#EADAC9]/25 transition cursor-pointer",
        headerBorder: "border-b border-[#EADAC9] pb-4 mb-5 flex items-start gap-3.5",
        iconBox: "p-3 bg-[#FCF2EA] border border-[#EADAC9] rounded-xl text-[#E2725B]",
        tagText: "text-[9px] font-mono uppercase tracking-widest text-[#2E5A44] block font-bold",
        titleText: "text-base sm:text-lg font-black text-[#2D2825]",
        subText: "text-[10px] text-[#2D2825]/70 font-medium",
        innerCard: "bg-[#FCF2EA]/60 border border-[#EADAC9] p-4 rounded-xl text-[#2D2825]",
        innerCardRaw: "bg-white border border-[#EADAC9]/80 p-4 rounded-xl text-[#2D2825]",
        innerCardGrid: "grid grid-cols-1 md:grid-cols-2 gap-5 mb-6 text-[#2D2825]",
        mutedLabel: "text-[9px] font-mono font-bold text-[#2D2825]/50 uppercase tracking-widest block",
        valueText: "text-xl font-extrabold font-mono text-[#2D2825]",
        borderLine: "border-[#EADAC9]/50",
        descText: "text-[10px] text-[#2D2825]/75 mt-2",
        btnPrimary: "px-5 py-2 bg-[#E2725B] hover:bg-[#d0614a] border border-[#E2725B]/10 rounded-xl text-white font-extrabold font-sans transition shadow-sm cursor-pointer",
        btnSecondary: "px-5 py-2 bg-[#FCF2EA] hover:bg-[#EADAC9]/25 border border-[#EADAC9] rounded-xl text-[#2D2825] font-bold font-sans transition cursor-pointer",
        btnDanger: "px-3 py-2 bg-rose-50 hover:bg-rose-105 border border-rose-200 text-rose-700 font-bold rounded-xl cursor-pointer transition",
        actionBtn: "flex-1 min-w-[124px] flex items-center justify-center gap-1.5 px-3 py-2 bg-[#FCF2EA]/40 hover:bg-[#FCF2EA] text-[#2D2825] border border-[#EADAC9] rounded-xl transition font-bold text-xs cursor-pointer",
        actionBtnDeposit: "flex-1 min-w-[110px] flex items-center justify-center gap-1.5 px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-805 border border-emerald-202 rounded-xl transition font-bold text-xs cursor-pointer",
        actionBtnWithdraw: "flex-1 min-w-[110px] flex items-center justify-center gap-1.5 px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-805 border border-rose-202 rounded-xl transition font-bold text-xs cursor-pointer",
        actionBtnAnalysis: "flex-1 min-w-[124px] flex items-center justify-center gap-1.5 px-3 py-2 bg-blue-50 hover:bg-blue-100 text-blue-805 border border-blue-202 rounded-xl transition font-bold text-xs cursor-pointer",
        input: "w-full bg-white border border-[#EADAC9] rounded-xl px-3 py-2 text-[#2D2825] outline-none font-sans focus:ring-1 focus:ring-[#E2725B]",
        inputMuted: "bg-[#FCF5EB] cursor-not-allowed",
        select: "w-full bg-white border border-[#EADAC9] rounded-xl px-3 py-2 text-[#2D2825] outline-none font-sans cursor-pointer",
        textarea: "w-full bg-white border border-[#EADAC9] rounded-xl px-3 py-2 text-[#2D2825] outline-none focus:ring-1 focus:ring-[#E2725B]",
        logGroup: "space-y-3 border-t border-[#EADAC9] pt-5",
        logTitleRow: "text-xs font-extrabold uppercase tracking-widest text-[#E2725B] flex items-center gap-1.5 font-sans",
        logRow: "bg-white border border-[#EADAC9]/60 p-3 rounded-xl flex items-center justify-between gap-3 text-left",
        logTitle: "font-extrabold text-[#2D2825] text-xs truncate break-all",
        logMeta: "text-[9px] text-[#2D2825]/60 font-mono block mt-0.5",
        logInflowValue: "font-black font-mono text-xs block text-emerald-600",
        logOutflowValue: "font-black font-mono text-xs block text-rose-600",
        logPayment: "text-[9px] text-[#2D2825]/50 block",
        footerBorder: "mt-6 pt-4 border-t border-[#EADAC9] flex justify-end gap-2.5",
        footerBorderClose: "mt-6 pt-4 border-t border-[#EADAC9] flex justify-end"
      };
    }

    if (isVividLedger) {
      return {
        overlay: "fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-[100] animate-fade-in",
        panel: "bg-[#FFF] border border-slate-200 text-slate-800 rounded-2xl shadow-2xl relative max-h-[90vh] overflow-y-auto w-full max-w-2xl p-6",
        panelSmall: "bg-[#FFF] border border-slate-200 text-slate-800 rounded-2xl shadow-2xl relative w-full max-h-[90vh] overflow-y-auto max-w-md p-6 pb-8",
        closeBtn: "absolute right-4 top-4 text-slate-400 hover:text-slate-655 bg-slate-55 p-1.5 rounded-full hover:bg-slate-100 transition cursor-pointer",
        headerBorder: "border-b border-slate-100 pb-4 mb-5 flex items-start gap-3.5",
        iconBox: "p-3 bg-indigo-50 border border-indigo-100 rounded-xl text-indigo-600",
        tagText: "text-[9px] font-mono uppercase tracking-widest text-indigo-655 block font-bold",
        titleText: "text-base sm:text-lg font-black text-slate-900",
        subText: "text-[10px] text-slate-500 font-medium",
        innerCard: "bg-slate-50 border border-slate-155 p-4 rounded-xl text-slate-800",
        innerCardRaw: "bg-white border border-slate-200 p-4 rounded-xl text-slate-800",
        innerCardGrid: "grid grid-cols-1 md:grid-cols-2 gap-5 mb-6 text-slate-800",
        mutedLabel: "text-[9px] font-mono font-bold text-slate-455 uppercase tracking-widest block",
        valueText: "text-xl font-black font-mono text-slate-900",
        borderLine: "border-slate-200/50",
        descText: "text-[10px] text-slate-505 mt-2",
        btnPrimary: "px-5 py-2 bg-indigo-600 hover:bg-indigo-700 border border-indigo-600 rounded-xl text-white font-extrabold font-sans transition shadow-sm cursor-pointer",
        btnSecondary: "px-5 py-2 bg-slate-100 hover:bg-slate-190 border border-slate-200 rounded-xl text-slate-707 font-bold font-sans transition cursor-pointer",
        btnDanger: "px-3 py-2 bg-rose-55 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 font-bold rounded-xl cursor-pointer transition",
        actionBtn: "flex-1 min-w-[124px] flex items-center justify-center gap-1.5 px-3 py-2 bg-[#6366F1]/5 hover:bg-[#6366F1]/15 text-[#6366F1] border border-indigo-100 rounded-xl transition font-bold text-xs cursor-pointer",
        actionBtnDeposit: "flex-1 min-w-[110px] flex items-center justify-center gap-1.5 px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-252 rounded-xl transition font-bold text-xs cursor-pointer",
        actionBtnWithdraw: "flex-1 min-w-[110px] flex items-center justify-center gap-1.5 px-3 py-2 bg-rose-50 hover:bg-rose-102 text-rose-700 border border-rose-252 rounded-xl transition font-bold text-xs cursor-pointer",
        actionBtnAnalysis: "flex-1 min-w-[124px] flex items-center justify-center gap-1.5 px-3 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-252 rounded-xl transition font-bold text-xs cursor-pointer",
        input: "w-full bg-slate-50 border border-slate-205 rounded-xl px-3 py-2 text-slate-900 outline-none font-sans focus:ring-1 focus:ring-indigo-500",
        inputMuted: "bg-slate-100 cursor-not-allowed",
        select: "w-full bg-slate-50 border border-slate-205 rounded-xl px-3 py-2 text-slate-900 outline-none font-sans cursor-pointer",
        textarea: "w-full bg-slate-50 border border-slate-205 rounded-xl px-3 py-2 text-slate-900 outline-none font-sans focus:ring-1 focus:ring-indigo-500",
        logGroup: "space-y-3 border-t border-slate-100 pt-5",
        logTitleRow: "text-xs font-extrabold uppercase tracking-widest text-indigo-655 flex items-center gap-1.5 font-sans",
        logRow: "bg-slate-50 border border-slate-150 p-3 rounded-xl flex items-center justify-between gap-3 text-left",
        logTitle: "font-extrabold text-slate-900 text-xs truncate break-all",
        logMeta: "text-[9px] text-slate-505 font-mono block mt-0.5",
        logInflowValue: "font-black font-mono text-xs block text-emerald-600",
        logOutflowValue: "font-black font-mono text-xs block text-rose-600",
        logPayment: "text-[9px] text-slate-500 block",
        footerBorder: "mt-6 pt-4 border-t border-slate-150 flex justify-end gap-2.5",
        footerBorderClose: "mt-6 pt-4 border-t border-slate-150 flex justify-end"
      };
    }

    if (isLight) {
      return {
        overlay: "fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-[100] animate-fade-in",
        panel: "bg-[#FFF] border border-slate-205 text-slate-800 rounded-2xl shadow-2xl relative max-h-[90vh] overflow-y-auto w-full max-w-2xl p-6",
        panelSmall: "bg-[#FFF] border border-slate-205 text-slate-800 rounded-2xl shadow-2xl relative w-full max-h-[90vh] overflow-y-auto max-w-md p-6 pb-8",
        closeBtn: "absolute right-4 top-4 text-slate-455 hover:text-slate-655 bg-slate-50 p-1.5 rounded-full hover:bg-slate-100 transition cursor-pointer",
        headerBorder: "border-b border-slate-150 pb-4 mb-5 flex items-start gap-3.5",
        iconBox: "p-3 bg-violet-50 border border-violet-100 rounded-xl text-violet-600",
        tagText: "text-[9px] font-mono uppercase tracking-widest text-violet-655 block font-bold",
        titleText: "text-base sm:text-lg font-extrabold text-slate-900",
        subText: "text-[10px] text-slate-505 font-medium",
        innerCard: "bg-slate-50 border border-slate-200/80 p-4 rounded-xl text-slate-800",
        innerCardRaw: "bg-white border border-slate-200 p-4 rounded-xl text-slate-800",
        innerCardGrid: "grid grid-cols-1 md:grid-cols-2 gap-5 mb-6 text-slate-800",
        mutedLabel: "text-[9px] font-mono font-bold text-slate-455 uppercase tracking-widest block",
        valueText: "text-xl font-extrabold font-mono text-slate-900",
        borderLine: "border-slate-200/50",
        descText: "text-[10px] text-slate-500 mt-2",
        btnPrimary: "px-5 py-2 bg-violet-600 hover:bg-violet-750 border border-violet-600 rounded-xl text-white font-bold font-sans transition shadow-sm cursor-pointer",
        btnSecondary: "px-5 py-2 bg-slate-100 hover:bg-slate-202 border border-slate-200 rounded-xl text-slate-700 font-bold font-sans transition cursor-pointer",
        btnDanger: "px-3 py-2 bg-rose-50 hover:bg-rose-100 border border-rose-250 text-rose-700 font-bold rounded-xl cursor-pointer transition",
        actionBtn: "flex-1 min-w-[124px] flex items-center justify-center gap-1.5 px-3 py-2 bg-[#6336F1]/5 hover:bg-[#6336F1]/10 text-[#6336F1] border border-violet-100 rounded-xl transition font-bold text-xs cursor-pointer",
        actionBtnDeposit: "flex-1 min-w-[110px] flex items-center justify-center gap-1.5 px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-252 rounded-xl transition font-bold text-xs cursor-pointer",
        actionBtnWithdraw: "flex-1 min-w-[110px] flex items-center justify-center gap-1.5 px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-750 border border-rose-252 rounded-xl transition font-bold text-xs cursor-pointer",
        actionBtnAnalysis: "flex-1 min-w-[124px] flex items-center justify-center gap-1.5 px-3 py-2 bg-blue-50 hover:bg-blue-105 text-blue-700 border border-blue-252 rounded-xl transition font-bold text-xs cursor-pointer",
        input: "w-full bg-slate-50 border border-slate-205 rounded-xl px-3 py-2 text-slate-900 outline-none font-sans focus:ring-1 focus:ring-violet-500",
        inputMuted: "bg-slate-100 cursor-not-allowed",
        select: "w-full bg-slate-50 border border-slate-205 rounded-xl px-3 py-2 text-slate-900 outline-none font-sans cursor-pointer",
        textarea: "w-full bg-slate-50 border border-slate-205 rounded-xl px-3 py-2 text-slate-900 outline-none font-sans focus:ring-1 focus:ring-violet-500",
        logGroup: "space-y-3 border-t border-slate-150 pt-5",
        logTitleRow: "text-xs font-bold uppercase tracking-widest text-[#6366F1] flex items-center gap-1.5 font-sans",
        logRow: "bg-slate-50 border border-slate-200 p-3 rounded-xl flex items-center justify-between gap-3 text-left",
        logTitle: "font-bold text-slate-900 text-xs truncate break-all",
        logMeta: "text-[9px] text-slate-500 font-mono block mt-0.5",
        logInflowValue: "font-black font-mono text-xs block text-emerald-600",
        logOutflowValue: "font-black font-mono text-xs block text-rose-600",
        logPayment: "text-[9px] text-slate-500 block",
        footerBorder: "mt-6 pt-4 border-t border-slate-150 flex justify-end gap-2.5",
        footerBorderClose: "mt-6 pt-4 border-t border-slate-150 flex justify-end"
      };
    }

    if (isMidnightPastel) {
      return {
        overlay: "fixed inset-0 bg-black/85 backdrop-blur-xs flex items-center justify-center p-4 z-[100] animate-fade-in",
        panel: "bg-[#14121F] border border-purple-900/50 text-[#E6E1E5] rounded-2xl shadow-xl relative max-h-[90vh] overflow-y-auto w-full max-w-2xl p-6",
        panelSmall: "bg-[#14121F] border border-[#6C5CE7]/30 text-[#E6E1E5] rounded-2xl shadow-xl relative w-full max-h-[90vh] overflow-y-auto max-w-md p-6 pb-8",
        closeBtn: "absolute right-4 top-4 text-[#72E1D1] hover:text-[#5accbf] bg-purple-950/40 p-1.5 border border-purple-900/40 rounded-full transition cursor-pointer",
        headerBorder: "border-b border-purple-950 pb-4 mb-5 flex items-start gap-3.5",
        iconBox: "p-3 bg-purple-950/40 border border-purple-900 text-[#72E1D1] rounded-xl",
        tagText: "text-[9px] font-mono uppercase tracking-widest text-[#72E1D1] block font-bold",
        titleText: "text-base sm:text-lg font-extrabold text-white",
        subText: "text-[10px] text-slate-400 font-medium",
        innerCard: "bg-purple-950/20 border border-purple-900/30 p-4 rounded-xl text-[#E6E1E5]",
        innerCardRaw: "bg-[#0E0B16] border border-purple-900/35 p-4 rounded-xl text-[#E6E1E5]",
        innerCardGrid: "grid grid-cols-1 md:grid-cols-2 gap-5 mb-6 text-[#E6E1E5]",
        mutedLabel: "text-[9px] font-mono font-bold text-slate-500 uppercase tracking-widest block",
        valueText: "text-xl font-extrabold font-mono text-[#72E1D1]",
        borderLine: "border-purple-900/30",
        descText: "text-[10px] text-slate-400 mt-2",
        btnPrimary: "px-5 py-2 bg-[#72E1D1] hover:bg-[#5accbf] border border-[#72E1D1]/20 rounded-xl text-black font-bold font-sans transition shadow-sm cursor-pointer",
        btnSecondary: "px-5 py-2 bg-purple-950 text-white hover:bg-purple-900 border border-purple-900 rounded-xl font-bold font-sans transition cursor-pointer",
        btnDanger: "px-3 py-2 bg-rose-500/10 hover:bg-rose-505 border border-[#72E1D1]/25 text-rose-455 hover:text-black hover:border-transparent rounded-xl cursor-pointer transition",
        actionBtn: "flex-1 min-w-[124px] flex items-center justify-center gap-1.5 px-3 py-2 bg-[#6C5CE7]/10 hover:bg-[#6C5CE7]/20 text-[#72E1D1] border border-[#6C5CE7]/20 rounded-xl transition font-bold text-xs cursor-pointer",
        actionBtnDeposit: "flex-1 min-w-[110px] flex items-center justify-center gap-1.5 px-3 py-2 bg-emerald-500/10 hover:bg-emerald-500/25 text-emerald-455 border border-emerald-500/20 rounded-xl transition font-bold text-xs cursor-pointer",
        actionBtnWithdraw: "flex-1 min-w-[110px] flex items-center justify-center gap-1.5 px-3 py-2 bg-rose-500/10 hover:bg-rose-500/25 text-rose-455 border border-rose-500/20 rounded-xl transition font-bold text-xs cursor-pointer",
        actionBtnAnalysis: "flex-1 min-w-[124px] flex items-center justify-center gap-1.5 px-3 py-2 bg-blue-500/10 hover:bg-blue-500/25 text-blue-[#72E1D1] border border-blue-500/20 rounded-xl transition font-bold text-xs cursor-pointer",
        input: "w-full bg-[#0E0B16] border border-purple-900 rounded-xl px-3 py-2 text-white outline-none font-sans focus:ring-1 focus:ring-[#72E1D1]",
        inputMuted: "bg-purple-950/20 cursor-not-allowed",
        select: "w-full bg-[#0E0B16] border border-purple-900 rounded-xl px-3 py-2 text-white outline-none font-sans cursor-pointer",
        textarea: "w-full bg-[#0E0B16] border border-purple-900 rounded-xl px-3 py-2 text-white outline-none font-sans focus:ring-1 focus:ring-[#72E1D1]",
        logGroup: "space-y-3 border-t border-purple-950 pt-5",
        logTitleRow: "text-xs font-bold uppercase tracking-widest text-[#72E1D1] flex items-center gap-1.5 font-sans",
        logRow: "bg-[#0E0B16]/80 border border-purple-905/35 p-3 rounded-xl flex items-center justify-between gap-3 text-left",
        logTitle: "font-extrabold text-white text-xs truncate break-all",
        logMeta: "text-[9px] text-slate-455 font-mono block mt-0.5",
        logInflowValue: "font-bold font-mono text-xs block text-[#72E1D1]",
        logOutflowValue: "font-bold font-mono text-xs block text-rose-400",
        logPayment: "text-[9px] text-slate-400 block",
        footerBorder: "mt-6 pt-4 border-t border-purple-950 flex justify-end gap-2.5",
        footerBorderClose: "mt-6 pt-4 border-t border-purple-950 flex justify-end"
      };
    }

    return {
      overlay: "fixed inset-0 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 z-[100] animate-fade-in",
      panel: "bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto",
      panelSmall: "bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto pb-8",
      closeBtn: "absolute right-4 top-4 text-slate-400 hover:text-white cursor-pointer",
      headerBorder: "border-b border-slate-800 pb-4 mb-5 flex items-start gap-3.5",
      iconBox: "p-3 bg-blue-500/10 border border-blue-500/20 rounded-xl text-blue-400",
      tagText: "text-[9px] font-mono uppercase tracking-widest text-[#BEF264] block",
      titleText: "text-base sm:text-lg font-black text-white",
      subText: "text-[10px] text-slate-400 font-medium",
      innerCard: "bg-[#161B22]/70 border border-slate-800 p-4 rounded-xl text-slate-200",
      innerCardRaw: "bg-[#161B22]/70 border border-slate-805 p-4 rounded-xl text-[#E6E1E5]",
      innerCardGrid: "grid grid-cols-1 md:grid-cols-2 gap-5 mb-6 text-slate-200",
      mutedLabel: "text-[9px] font-mono font-bold text-slate-500 uppercase tracking-widest block",
      valueText: "text-xl font-black font-mono text-white",
      borderLine: "border-slate-800",
      descText: "text-[10px] text-slate-400 mt-2",
      btnPrimary: "px-5 py-2 bg-emerald-500 hover:bg-emerald-600 text-black font-extrabold rounded-xl shadow-lg transition cursor-pointer",
      btnSecondary: "px-4 py-2 bg-slate-800 text-slate-300 hover:bg-slate-700 font-bold rounded-xl transition cursor-pointer",
      btnDanger: "px-3 py-2 bg-rose-505/10 hover:bg-rose-500 text-rose-455 hover:text-black hover:border-transparent text-xs font-bold rounded-xl cursor-pointer border border-rose-500/20 transition-all flex items-center justify-center",
      actionBtn: "flex-1 min-w-[124px] flex items-center justify-center gap-1.5 px-3 py-2 bg-[#6336F1]/10 hover:bg-[#6336F1]/20 text-[#BEF264] hover:text-white border border-[#6336F1]/20 rounded-xl transition font-bold text-xs cursor-pointer active:scale-95",
      actionBtnDeposit: "flex-1 min-w-[110px] flex items-center justify-center gap-1.5 px-3 py-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 hover:text-white border border-emerald-500/20 rounded-xl transition font-bold text-xs cursor-pointer active:scale-95",
      actionBtnWithdraw: "flex-1 min-w-[110px] flex items-center justify-center gap-1.5 px-3 py-2 bg-rose-505/10 hover:bg-rose-500/20 text-rose-400 hover:text-white border border-rose-500/20 rounded-xl transition font-bold text-xs cursor-pointer active:scale-95",
      actionBtnAnalysis: "flex-1 min-w-[124px] flex items-center justify-center gap-1.5 px-3 py-2 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 hover:text-white border border-blue-500/20 rounded-xl transition font-bold text-xs cursor-pointer active:scale-95",
      input: "w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white outline-none focus:ring-1 focus:ring-emerald-500 font-sans",
      inputMuted: "bg-slate-900 cursor-not-allowed",
      select: "w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer",
      textarea: "w-full bg-slate-950 border border-slate-805 rounded-xl px-3 py-2 text-white outline-none focus:ring-1 focus:ring-emerald-500",
      logGroup: "space-y-3 border-t border-slate-800 pt-5",
      logTitleRow: "text-xs font-bold uppercase tracking-widest text-[#BEF264] flex items-center gap-1.5 font-sans",
      logRow: "bg-[#12161A]/80 border border-slate-805/85 p-3 rounded-xl flex items-center justify-between gap-3 text-left",
      logTitle: "font-extrabold text-white text-xs truncate break-all",
      logMeta: "text-[9px] text-slate-500 uppercase tracking-wide block mt-0.5",
      logInflowValue: "font-black font-mono text-xs block text-emerald-400",
      logOutflowValue: "font-black font-mono text-xs block text-rose-400",
      logPayment: "text-[9px] text-slate-500 block",
      footerBorder: "mt-6 pt-4 border-t border-slate-850 flex justify-end gap-2.5",
      footerBorderClose: "mt-6 pt-4 border-t border-slate-800 flex justify-end"
    };
  };

  const mStyle = getModalStyles();

  // New Account form state
  const [newTitle, setNewTitle] = useState("");
  const [newIcon, setNewIcon] = useState("Wallet");
  const [newColor, setNewColor] = useState("emerald-500");
  const [newNotes, setNewNotes] = useState("");
  const [newInitialBalance, setNewInitialBalance] = useState("0");
  const [newExcludeFromBudget, setNewExcludeFromBudget] = useState(false);

  // Transfer funds state
  const [transferAmount, setTransferAmount] = useState("");
  const [transferDestination, setTransferDestination] = useState("");
  const [showTransferForm, setShowTransferForm] = useState(false);
  const [transferDate, setTransferDate] = useState(() => {
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  });

  // Edit Account details form state
  const [editTitle, setEditTitle] = useState("");
  const [editIcon, setEditIcon] = useState("Wallet");
  const [editColor, setEditColor] = useState("emerald-500");
  const [editNotes, setEditNotes] = useState("");
  const [editInitialBalance, setEditInitialBalance] = useState("0");
  const [editExcludeFromBudget, setEditExcludeFromBudget] = useState(false);
  const [isEditingAccount, setIsEditingAccount] = useState(false);

  // Safety deletion & Spend pie chart modal states
  const [showDeleteConfirmModal, setShowDeleteConfirmModal] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [showSpendDistribution, setShowSpendDistribution] = useState(false);

  // Helper: compute dynamic account balance based on transactions
  const getAccountBalance = (account: FinancialAccount) => {
    // For "primary-wallet", include any logs that lack account_id for backwards compatibility!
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

  // Helper: compute expense category breakdown for pie chart
  const getAccountExpenseDistribution = () => {
    if (!selectedHubAccount) return [];
    const accountLogs = logs.filter(log => {
      const logAccId = log.account_id || "primary-wallet";
      return logAccId === selectedHubAccount.id && log.type === "expense";
    });

    const categoryMap: Record<string, number> = {};
    accountLogs.forEach(l => {
      const cat = l.category || "General";
      categoryMap[cat] = (categoryMap[cat] || 0) + l.amount;
    });

    return Object.entries(categoryMap).map(([name, value]) => ({
      name,
      value
    })).sort((a, b) => b.value - a.value);
  };

  // Preset resolver
  const getIconComponent = (iconName: string) => {
    const found = ICON_PRESETS.find(p => p.name === iconName);
    return found ? found.icon : Wallet;
  };

  const getCardStyle = (colorName: string) => {
    const presets: Record<string, string> = {
      "emerald-500": "from-emerald-900/40 via-emerald-950/20 to-slate-900 border-emerald-500/25 text-emerald-400",
      "indigo-500": "from-indigo-900/40 via-indigo-950/20 to-slate-900 border-indigo-500/25 text-indigo-400",
      "blue-500": "from-blue-900/40 via-blue-950/20 to-slate-900 border-blue-500/25 text-blue-400",
      "rose-500": "from-rose-900/40 via-rose-950/20 to-slate-900 border-rose-500/25 text-rose-400",
      "violet-500": "from-violet-900/40 via-violet-950/20 to-slate-900 border-violet-500/25 text-violet-400",
      "amber-500": "from-amber-900/40 via-amber-950/20 to-slate-900 border-amber-500/25 text-amber-400",
      "slate-500": "from-slate-800/40 via-slate-850/20 to-slate-900 border-slate-700/25 text-slate-400"
    };

    return presets[colorName] || presets["emerald-500"];
  };

  const getAccountCardStyles = (account: FinancialAccount) => {
    const color = account.color || "emerald-500";
    
    // 1. Neubrutalism styling
    if (theme === 'neubrutalism') {
      const bgColors: Record<string, string> = {
        "emerald-500": "bg-[#A7F3D0]",
        "indigo-500": "bg-[#C7D2FE]",
        "blue-500": "bg-[#BFDBFE]",
        "rose-500": "bg-[#FECACA]",
        "violet-500": "bg-[#DDD6FE]",
        "amber-500": "bg-[#FDE68A]",
        "slate-500": "bg-[#E2E8F0]"
      };
      const bg = bgColors[color] || "bg-white";
      return {
        container: `${bg} border-3 border-black text-black shadow-[4px_4px_0px_0px_#000] rounded-none hover:shadow-[2px_2px_0px_0px_#000]`,
        title: "text-black font-black",
        subtext: "text-black/80 font-semibold",
        accent: "text-black",
        borderLine: "border-black/30",
        manageText: "text-black font-black underline",
        textValue: "text-black font-black",
        badgeBg: "bg-black/10 border border-black/15 text-black"
      };
    }

    // 2. Cozy Pixel styling
    if (theme === 'cozy-pixel') {
      const bgColors: Record<string, string> = {
        "emerald-500": "bg-[#E6F4EA]",
        "indigo-500": "bg-[#EEF2FF]",
        "blue-500": "bg-[#EFF6FF]",
        "rose-500": "bg-[#FEF2F2]",
        "violet-500": "bg-[#FAF5FF]",
        "amber-500": "bg-[#FFFBEB]",
        "slate-500": "bg-[#F8FAFC]"
      };
      const bg = bgColors[color] || "bg-white";
      return {
        container: `${bg} border-2 border-[#4A4A4A] text-[#4A4A4A] rounded-none shadow-none hover:bg-slate-50/50`,
        title: "text-[#4A4A4A] font-black",
        subtext: "text-[#4A4A4A]/70 font-medium",
        accent: "text-[#4A4A4A] font-extrabold",
        borderLine: "border-[#4A4A4A]/20",
        manageText: "text-purple-650 font-black",
        textValue: "text-[#4A4A4A] font-black",
        badgeBg: "bg-white border border-[#4A4A4A]/25 text-[#4A4A4A]"
      };
    }

    // Midnight Pastel styling
    if (theme === 'midnight-pastel') {
      const bgColors: Record<string, string> = {
        "emerald-500": "bg-[#1A122E] border-[#72E1D1]/20 text-[#E6E1E5]",
        "indigo-500": "bg-[#15122F] border-[#6C5CE7]/30 text-[#E6E1E5]",
        "blue-500": "bg-[#121A2F] border-blue-500/20 text-[#E6E1E5]",
        "rose-500": "bg-[#251226] border-rose-500/20 text-[#E6E1E5]",
        "violet-500": "bg-[#1D1129] border-purple-500/25 text-[#E6E1E5]",
        "amber-500": "bg-[#251B17] border-amber-500/20 text-[#E6E1E5]",
        "slate-500": "bg-[#14121B] border-slate-700/20 text-[#E6E1E5]"
      };
      const bgClass = bgColors[color] || "bg-[#1A122E] border-[#72E1D1]/20 text-[#E6E1E5]";
      return {
        container: `${bgClass} border shadow-lg hover:border-[#72E1D1]/40`,
        title: "text-white font-extrabold",
        subtext: "text-slate-400 font-medium",
        accent: "text-[#72E1D1] font-black",
        borderLine: "border-purple-900/30",
        manageText: "text-[#72E1D1] font-bold",
        textValue: "text-white font-extrabold",
        badgeBg: "bg-purple-950/40 border border-[#6C5CE7]/30 text-white"
      };
    }

    // 3. Terracotta Zen styling
    if (theme === 'terracotta') {
      const bgColors: Record<string, string> = {
        "emerald-500": "bg-[#D2ECD6] border-[#B2DEBB] text-[#193A21]",
        "indigo-500": "bg-[#E5E2FA] border-[#CDC7F5] text-[#1E1654]",
        "blue-500": "bg-[#D9E6FF] border-[#B8D1FF] text-[#11234F]",
        "rose-500": "bg-[#FCDAD9] border-[#FABDBA] text-[#541613]",
        "violet-500": "bg-[#ECD9FC] border-[#DCBAFA] text-[#3D144F]",
        "amber-500": "bg-[#FCEFD2] border-[#FADEB2] text-[#4F390C]",
        "slate-500": "bg-[#EBE7E1] border-[#D9D3C7] text-[#2C2924]"
      };
      const bgClass = bgColors[color] || "bg-[#FCF2EA] border-[#EADAC9] text-[#2D2825]";
      return {
        container: `${bgClass} border shadow-sm hover:shadow-md transition-all duration-200`,
        title: "text-current font-black",
        subtext: "text-current opacity-70 font-medium",
        accent: "text-current font-extrabold",
        borderLine: "border-current/15",
        manageText: "text-[#E2725B] font-black group-hover:underline",
        textValue: "text-current font-extrabold font-mono",
        badgeBg: "bg-white/90 border border-current/10 text-current/90"
      };
    }

    // 4. Vivid Ledger styling
    if (theme === 'vivid-ledger') {
      const bgColors: Record<string, string> = {
        "emerald-500": "bg-[#F0FDF4] border-[#BBF7D0] text-slate-900",
        "indigo-500": "bg-[#EEF2FF] border-[#C7D2FE] text-slate-900",
        "blue-500": "bg-[#EFF6FF] border-[#BFDBFE] text-slate-900",
        "rose-500": "bg-[#FEF2F2] border-[#FECACA] text-slate-900",
        "violet-500": "bg-[#FAF5FF] border-[#E9D5FF] text-slate-900",
        "amber-500": "bg-[#FFFBEB] border-[#FEF3C7] text-slate-900",
        "slate-500": "bg-[#F8FAFC] border-[#E2E8F0] text-slate-900"
      };
      const bgClass = bgColors[color] || "bg-white border-slate-200 text-slate-900";
      return {
        container: `${bgClass} border shadow-md hover:shadow-lg hover:bg-slate-50/20`,
        title: "text-slate-900 font-black",
        subtext: "text-slate-500 font-medium",
        accent: "text-[#6366F1] font-extrabold",
        borderLine: "border-[#6366F1]/20",
        manageText: "text-[#6366F1] font-black",
        textValue: "text-slate-950 font-black",
        badgeBg: "bg-white border border-slate-200/85 text-slate-650"
      };
    }

    // 5. Clean Light styling (Frosted Glassmorphism: Luminous Silk)
    if (theme === 'light') {
      const gradientPresets: Record<string, string> = {
        "emerald-500": "from-emerald-600 to-emerald-400 border-white/20 text-white",
        "indigo-500": "from-indigo-600 to-indigo-400 border-white/20 text-white",
        "blue-500": "from-blue-600 to-sky-400 border-white/20 text-white",
        "rose-500": "from-rose-600 to-rose-400 border-white/20 text-white",
        "violet-500": "from-violet-600 to-violet-400 border-white/20 text-white",
        "amber-500": "from-amber-600 to-amber-400 border-white/20 text-white",
        "slate-500": "from-slate-700 to-slate-500 border-white/20 text-white"
      };
      const bgClass = gradientPresets[color] || gradientPresets["emerald-500"];
      
      let subtextClass = "text-white/80";
      if (color === "emerald-500") subtextClass = "text-emerald-100/90";
      else if (color === "indigo-500") subtextClass = "text-indigo-100/90";
      else if (color === "blue-500") subtextClass = "text-blue-100/90";
      else if (color === "rose-500") subtextClass = "text-rose-100/90";
      else if (color === "violet-500") subtextClass = "text-purple-100/90";
      else if (color === "amber-500") subtextClass = "text-amber-100/95";
      else if (color === "slate-500") subtextClass = "text-slate-100/90";

      return {
        container: `bg-gradient-to-br ${bgClass} border shadow-xl hover:shadow-2xl hover:brightness-105 transition duration-200`,
        title: "text-white font-extrabold drop-shadow-xs group-hover:text-white/90",
        subtext: `${subtextClass} font-medium`,
        accent: "text-white font-bold",
        borderLine: "border-white/25",
        manageText: "text-white/90 hover:text-white font-bold hover:underline",
        textValue: "text-white font-black tracking-tight",
        badgeBg: "bg-white/15 border border-white/25 text-white"
      };
    }

    // 6. Default Dark (Cosmic Black/Orange/Cyan) with stunning vibrant gradients
    const gradientPresetsDark: Record<string, string> = {
      "emerald-500": "from-emerald-700 to-emerald-450 border-white/15 text-white",
      "indigo-500": "from-indigo-700 to-indigo-450 border-white/15 text-white",
      "blue-500": "from-blue-700 to-sky-400 border-white/15 text-white",
      "rose-500": "from-rose-700 to-rose-450 border-white/15 text-white",
      "violet-500": "from-violet-700 to-violet-450 border-white/15 text-white",
      "amber-500": "from-amber-700 to-amber-450 border-white/15 text-white",
      "slate-500": "from-slate-755 to-slate-500 border-white/15 text-white"
    };
    const bgClassDark = gradientPresetsDark[color] || gradientPresetsDark["emerald-500"];

    let subtextClassDark = "text-white/80";
    if (color === "emerald-500") subtextClassDark = "text-emerald-100/90";
    else if (color === "indigo-500") subtextClassDark = "text-indigo-100/90";
    else if (color === "blue-500") subtextClassDark = "text-blue-100/90";
    else if (color === "rose-500") subtextClassDark = "text-rose-100/90";
    else if (color === "violet-500") subtextClassDark = "text-purple-100/90";
    else if (color === "amber-500") subtextClassDark = "text-amber-100/95";
    else if (color === "slate-500") subtextClassDark = "text-slate-100/90";

    return {
      container: `bg-gradient-to-br ${bgClassDark} border shadow-xl hover:shadow-2xl hover:brightness-105 transition duration-200`,
      title: "text-white font-extrabold drop-shadow-xs group-hover:text-white/90",
      subtext: `${subtextClassDark} font-medium`,
      accent: "text-white font-bold",
      borderLine: "border-white/20",
      manageText: "text-white/90 hover:text-white font-bold hover:underline",
      textValue: "text-white font-black tracking-tight",
      badgeBg: "bg-white/15 border border-white/25 text-white"
    };
  };

  const handleCreateAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      showToast("Account name cannot be empty.", "error");
      return;
    }

    const initBalanceNum = parseFloat(newInitialBalance) || 0;
    const newId = `account-${Math.random().toString(36).substr(2, 9)}`;

    const newAcc: FinancialAccount = {
      id: newId,
      name: newTitle.trim(),
      icon: newIcon,
      color: newColor,
      notes: newNotes.trim() || undefined,
      initialBalance: initBalanceNum,
      createdAt: new Date().toISOString(),
      excludeFromBudget: newExcludeFromBudget
    };

    onAddAccount(newAcc);
    showToast(`Account "${newAcc.name}" created successfully with starting balance ${currencySymbol}${initBalanceNum.toFixed(2)}`, "success");

    // Clear form
    setNewTitle("");
    setNewIcon("Wallet");
    setNewColor("emerald-500");
    setNewNotes("");
    setNewInitialBalance("0");
    setNewExcludeFromBudget(false);
    setShowAddForm(false);
  };

  const handleUpdateAccountDetails = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedHubAccount) return;
    if (!editTitle.trim()) {
      showToast("Account name cannot be empty.", "error");
      return;
    }

    const updated: FinancialAccount = {
      ...selectedHubAccount,
      name: editTitle.trim(),
      icon: editIcon,
      color: editColor,
      notes: editNotes.trim() || undefined,
      initialBalance: parseFloat(editInitialBalance) || 0,
      excludeFromBudget: editExcludeFromBudget
    };

    onUpdateAccount(updated);
    setSelectedHubAccount(updated);
    setIsEditingAccount(false);
    showToast(`Account details updated successfully!`, "success");
  };

  const handleDeleteAccountConfirm = () => {
    if (!selectedHubAccount) return;
    
    if (selectedHubAccount.id === "primary-wallet" || selectedHubAccount.id === "savings-account") {
      showToast("For system integrity, default accounts cannot be deleted.", "error");
      return;
    }

    onDeleteAccount(selectedHubAccount.id);
    showToast(`Account "${selectedHubAccount.name}" deleted successfully.`, "info");
    setSelectedHubAccount(null);
  };

  const handleTransferFundsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedHubAccount) return;
    
    const amount = parseFloat(transferAmount);
    if (!amount || amount <= 0) {
      showToast("Please enter a valid transfer amount.", "error");
      return;
    }

    const destAccount = accounts.find(a => a.id === transferDestination);
    if (!destAccount) {
      showToast("Please select a valid destination account.", "error");
      return;
    }

    if (selectedHubAccount.id === transferDestination) {
      showToast("Source and destination accounts must be different.", "error");
      return;
    }

    const currentSourceBalance = getAccountBalance(selectedHubAccount);
    if (currentSourceBalance < amount) {
      showToast("Insufficient balance for transfer in source account.", "error");
      return;
    }

    const todayDate = transferDate || new Date().toISOString().split("T")[0];

    // Log single transfer record
    const transferLog: FinanceLog = {
      id: `trx-tr-${Math.random().toString(36).substr(2, 9)}`,
      type: "transfer",
      amount: amount,
      category: "Transfer",
      description: `Fund Transfer from ${selectedHubAccount.name} to ${destAccount.name}`,
      date: todayDate,
      paymentMethod: "Bank Transfer",
      account_id: selectedHubAccount.id, // Fallback key
      from_account_id: selectedHubAccount.id,
      to_account_id: destAccount.id
    };

    onAddLogs([transferLog]);
    showToast(`Transferred ${currencySymbol}${amount.toFixed(2)} from "${selectedHubAccount.name}" to "${destAccount.name}"!`, "success");
    
    // Reset transfer form elements
    setTransferAmount("");
    setTransferDestination("");
    setTransferDate(() => {
      const d = new Date();
      const pad = (n: number) => String(n).padStart(2, '0');
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    });
    setShowTransferForm(false);
  };

  // Set up values for edit form
  const startEditAccount = () => {
    if (!selectedHubAccount) return;
    setEditTitle(selectedHubAccount.name);
    setEditIcon(selectedHubAccount.icon);
    setEditColor(selectedHubAccount.color);
    setEditNotes(selectedHubAccount.notes || "");
    setEditInitialBalance(selectedHubAccount.initialBalance.toString());
    setEditExcludeFromBudget(selectedHubAccount.excludeFromBudget || false);
    setIsEditingAccount(true);
  };

  const getEcosystemHeaderStyles = () => {
    switch (theme) {
      case 'neubrutalism':
        return {
          card: "flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border-3 border-black p-5 rounded-none shadow-[4px_4px_0px_0px_#000]",
          title: "text-sm font-black uppercase tracking-widest text-black flex items-center gap-1.5",
          subtitle: "text-xs text-neutral-800 leading-relaxed max-w-xl font-bold",
          btn: "px-4 py-2 bg-[#F8E14B] hover:bg-[#e2ce44] active:scale-95 text-xs text-black font-black font-sans rounded-none border-2 border-black shadow-[2px_2px_0px_0px_#000] transition duration-150 cursor-pointer flex items-center justify-center gap-1.5 shrink-0 self-start sm:self-center",
          iconColor: "text-black"
        };
      case 'cozy-pixel':
        return {
          card: "flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border-2 border-[#4A4A4A] p-5 rounded-none",
          title: "text-sm font-bold uppercase tracking-widest text-[#4A4A4A] flex items-center gap-1.5",
          subtitle: "text-xs text-[#4A4A4A]/80 leading-relaxed max-w-xl",
          btn: "px-4 py-2 bg-[#D4BFFF] hover:bg-[#c2aaeb] active:scale-95 text-xs text-[#4A4A4A] font-bold font-sans rounded-none border-2 border-[#4A4A4A] transition duration-150 cursor-pointer flex items-center justify-center gap-1.5 shrink-0 self-start sm:self-center",
          iconColor: "text-[#4A4A4A]"
        };
      case 'terracotta':
        return {
          card: "flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#FCF5EB] border border-[#EADAC9] p-5 rounded-2xl shadow-md",
          title: "text-sm font-extrabold uppercase tracking-widest text-[#E2725B] flex items-center gap-1.5",
          subtitle: "text-xs text-[#2D2825]/75 leading-relaxed max-w-xl",
          btn: "px-4 py-2 bg-[#E2725B] hover:bg-[#d0614a] active:scale-95 text-xs text-white font-extrabold font-sans rounded-xl border border-[#E2725B]/20 transition duration-150 cursor-pointer flex items-center justify-center gap-1.5 shrink-0 self-start sm:self-center",
          iconColor: "text-[#E2725B]"
        };
      case 'vivid-ledger':
        return {
          card: "flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-indigo-100/80 p-5 rounded-2xl shadow-md",
          title: "text-sm font-extrabold uppercase tracking-widest text-indigo-600 flex items-center gap-1.5",
          subtitle: "text-xs text-slate-500 leading-relaxed max-w-xl",
          btn: "px-4 py-2 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-xs text-white font-extrabold font-sans rounded-xl shadow-xs transition duration-150 cursor-pointer flex items-center justify-center gap-1.5 shrink-0 self-start sm:self-center",
          iconColor: "text-indigo-600"
        };
      case 'light':
        return {
          card: "flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-205 p-5 rounded-2xl shadow-sm",
          title: "text-sm font-extrabold uppercase tracking-widest text-violet-600 flex items-center gap-1.5",
          subtitle: "text-xs text-slate-505 leading-relaxed max-w-xl",
          btn: "px-4 py-2 bg-violet-600 hover:bg-violet-750 active:scale-95 text-xs text-white font-bold font-sans rounded-xl transition duration-150 cursor-pointer flex items-center justify-center gap-1.5 shrink-0 self-start sm:self-center",
          iconColor: "text-violet-600"
        };
      case 'midnight-pastel':
        return {
          card: "flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#14121F] border border-purple-950 p-5 rounded-2xl shadow-xl",
          title: "text-sm font-bold uppercase tracking-widest text-[#72E1D1] flex items-center gap-1.5",
          subtitle: "text-xs text-slate-400 leading-relaxed max-w-xl",
          btn: "px-4 py-2 bg-[#72E1D1] hover:bg-[#5bccc2] active:scale-95 text-xs text-black font-bold font-sans rounded-xl border border-[#72E1D1]/30 transition duration-150 cursor-pointer flex items-center justify-center gap-1.5 shrink-0 self-start sm:self-center",
          iconColor: "text-[#72E1D1]"
        };
      default:
        return {
          card: "flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#161B22]/65 border border-slate-800/60 p-5 rounded-2xl",
          title: "text-sm font-extrabold uppercase tracking-widest text-emerald-450 flex items-center gap-1.5",
          subtitle: "text-xs text-slate-400 leading-relaxed max-w-xl",
          btn: "px-4 py-2 bg-emerald-500 hover:bg-emerald-600 active:scale-95 text-xs text-black font-extrabold font-sans rounded-xl shadow-lg transition duration-150 cursor-pointer flex items-center justify-center gap-1.5 shrink-0 self-start sm:self-center",
          iconColor: "text-emerald-400"
        };
    }
  };

  const hStyle = getEcosystemHeaderStyles();

  return (
    <div className="space-y-6">
      {/* Visual Header Row */}
      <div className={hStyle.card}>
        <div className="space-y-1">
          <h2 className={hStyle.title}>
            <Coins className={`w-4 h-4 ${hStyle.iconColor}`} /> Financial Ecosystem
          </h2>
          <p className={hStyle.subtitle}>
            Register and align multiple financial asset containers. Liquid balances re-evaluate dynamically based on real-time transaction ledger flow records.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddForm(true)}
          className={hStyle.btn}
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>New Account</span>
        </button>
      </div>

      {/* Grid distribution of financial cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {accounts.map(account => {
          const balance = getAccountBalance(account);
          const IconComponent = getIconComponent(account.icon);
          const cardDesign = getAccountCardStyles(account);

          // Calculate Reserved Funds for this account based on associated active goals
          const accountGoals = (savingGoals || []).filter(g => !g.isDeleted && g.account_id === account.id);
          const reservedFunds = accountGoals.reduce((sum, g) => sum + g.currentAmount, 0);
          const freeToSpend = Math.max(0, balance - reservedFunds);

          return (
            <motion.div
              key={account.id}
              whileHover={{ scale: 1.015, y: -2 }}
              onClick={() => {
                setSelectedHubAccount(account);
                setIsEditingAccount(false);
                setShowTransferForm(false);
              }}
              className={`${cardDesign.container} account-glass-card p-5 rounded-2xl flex flex-col justify-between min-h-[160px] cursor-pointer transition-all text-left group`}
            >
              <div className="flex justify-between items-start">
                <div className="space-y-1 min-w-0">
                  <span className={`text-[10px] font-mono font-bold uppercase tracking-wider block opacity-80 ${cardDesign.subtext}`}>
                    Financial Container
                  </span>
                  <h3 className={`text-sm sm:text-base font-extrabold truncate pr-2 transition-colors account-card-title ${cardDesign.title}`}>
                    {account.name}
                  </h3>
                  {account.excludeFromBudget && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[9px] font-bold uppercase tracking-wider bg-amber-500/20 text-amber-500 dark:text-amber-400 border border-amber-500/30">
                      <EyeOff className="w-3 h-3" /> Excluded from Budget
                    </span>
                  )}
                  {account.notes && (
                    <p className={`text-[10px] truncate max-w-[200px] font-medium ${cardDesign.subtext}`} title={account.notes}>
                      {account.notes}
                    </p>
                  )}
                </div>
                <div className={`p-3 rounded-xl transition-all ${cardDesign.badgeBg} group-hover:scale-105`}>
                  <IconComponent className="w-5 h-5 shrink-0" />
                </div>
              </div>

              {/* Optional Reserved Funds & Free-to-Spend visual drawer */}
              {reservedFunds > 0 && (
                <div className="mt-4 p-2.5 rounded-xl border space-y-1 text-[10px] bg-slate-900/10 dark:bg-black/30 border-slate-200/40 dark:border-slate-800/60 font-sans">
                  <div className="flex justify-between items-center font-medium">
                    <span className="opacity-80">🛍️ Free-to-Spend:</span>
                    {balance < reservedFunds ? (
                      <span className="font-mono font-extrabold text-[#F43F5E] dark:text-rose-400 bg-rose-500/10 dark:bg-rose-500/20 px-1.5 py-0.5 rounded flex items-center gap-0.5 animate-pulse">
                        ⚠️ Deficit: -{currencySymbol}{(reservedFunds - balance).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </span>
                    ) : (
                      <span className="font-mono font-extrabold text-emerald-600 dark:text-emerald-400">
                        {currencySymbol} {freeToSpend.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </span>
                    )}
                  </div>
                  <div className="flex justify-between items-center border-t pt-1 border-slate-200/40 dark:border-slate-800/35 font-medium">
                    <span className="opacity-80">🎯 Reserved Goals:</span>
                    <span className="font-mono font-extrabold text-amber-500">
                      {currencySymbol} {reservedFunds.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>
              )}

              <div className={`mt-6 pt-3 border-t ${cardDesign.borderLine} flex justify-between items-end`}>
                <div>
                  <span className={`text-[8px] font-mono uppercase tracking-widest block mb-0.5 ${cardDesign.subtext}`}>
                    Liquid Ledger Balance
                  </span>
                  <span className={`text-lg font-mono tracking-tight ${cardDesign.textValue}`}>
                    {currencySymbol} {balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                <span className={`text-[9px] font-black hover:underline flex items-center gap-1 group-hover:translate-x-1 transition-transform ${cardDesign.manageText}`}>
                  Manage Hub →
                </span>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* MODAL 1: CREATE NEW ACCOUNT CARD */}
      <AnimatePresence>
        {showAddForm && (
          <div className={mStyle.overlay}>
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className={mStyle.panelSmall}
            >
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className={mStyle.closeBtn}
              >
                <X className="w-5 h-5" />
              </button>

              <div className={mStyle.headerBorder}>
                <div className={mStyle.iconBox}>
                  <PlusCircle className="w-5 h-5" />
                </div>
                <div>
                  <span className={mStyle.tagText}>Account System</span>
                  <h3 className={mStyle.titleText}>Register Account Card</h3>
                </div>
              </div>

              <form onSubmit={handleCreateAccount} className="space-y-4 text-xs">
                <div className="space-y-1">
                  <label className={mStyle.mutedLabel}>Account Title / Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Wise SGD Card or Cash Hand-Purse"
                    value={newTitle}
                    onChange={e => setNewTitle(e.target.value)}
                    className={mStyle.input}
                  />
                </div>

                <div className="space-y-1">
                  <label className={mStyle.mutedLabel}>Starting Initial Balance ({currencySymbol}) *</label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={newInitialBalance}
                    onChange={e => setNewInitialBalance(e.target.value)}
                    className={`${mStyle.input} font-mono`}
                  />
                </div>

                <div className="space-y-1">
                  <label className={mStyle.mutedLabel}>Account Card Color</label>
                  <div className="grid grid-cols-4 gap-2">
                    {COLOR_PRESETS.map(col => (
                      <button
                        type="button"
                        key={col.class}
                        onClick={() => setNewColor(col.class)}
                        className={`p-1.5 rounded-lg border text-[10px] font-bold text-center transition-all cursor-pointer ${
                          newColor === col.class 
                            ? "bg-blue-600 border-blue-400 text-white shadow-md text-slate-100" 
                            : col.bg
                        }`}
                      >
                        {col.name.split(" ")[0]}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <label className={mStyle.mutedLabel}>Vector Icon</label>
                  <div className="grid grid-cols-4 gap-2">
                    {ICON_PRESETS.map(preset => {
                      const Icon = preset.icon;
                      return (
                        <button
                          type="button"
                          key={preset.name}
                          onClick={() => setNewIcon(preset.name)}
                          className={`p-2 rounded-lg border flex items-center justify-center gap-1 cursor-pointer transition-all ${
                            newIcon === preset.name
                              ? "bg-blue-600 border-blue-400 text-white"
                              : theme === 'neubrutalism' || theme === 'cozy-pixel'
                              ? "bg-white border-neutral-300 text-neutral-600 hover:text-black"
                              : "bg-slate-950 border-slate-850 text-slate-400 hover:text-white"
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                          <span className="text-[9px] sr-only font-mono">{preset.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1">
                  <label className={mStyle.mutedLabel}>Account Notes / Secondary Details</label>
                  <textarea
                    rows={2}
                    placeholder="e.g. Emergency budget vault reserves"
                    value={newNotes}
                    onChange={e => setNewNotes(e.target.value)}
                    className={mStyle.textarea}
                  />
                </div>

                {/* Exclude from Budget Tracker Setting */}
                <div className="flex items-center justify-between p-3 rounded-xl border border-slate-700/50 bg-slate-950/40">
                  <div className="space-y-0.5 pr-2">
                    <label className="text-xs font-bold text-slate-200 block flex items-center gap-1.5">
                      <EyeOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      Exclude from Budget Tracker
                    </label>
                    <p className="text-[10px] text-slate-400 leading-normal">
                      When enabled, this account's balances and logs will be excluded from budget tracking calculations.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={newExcludeFromBudget}
                    onClick={() => setNewExcludeFromBudget(!newExcludeFromBudget)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer shrink-0 ${
                      newExcludeFromBudget ? 'bg-amber-500' : 'bg-slate-700'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        newExcludeFromBudget ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                <div className={mStyle.footerBorder}>
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className={mStyle.btnSecondary}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className={mStyle.btnPrimary}
                  >
                    Provision Account
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>      {/* MODAL 2: INTERACTIVE ACCOUNT HUB MODAL */}
      <AnimatePresence>
        {selectedHubAccount && (
          <div className={mStyle.overlay}>
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className={mStyle.panel}
            >
              {/* Close Button */}
              <button
                type="button"
                onClick={() => setSelectedHubAccount(null)}
                className={mStyle.closeBtn}
              >
                <X className="w-5 h-5" />
              </button>

              {/* Hub Title Container */}
              <div className={mStyle.headerBorder}>
                <div className={mStyle.iconBox}>
                  {React.createElement(getIconComponent(selectedHubAccount.icon), { className: "w-6 h-6 shrink-0" })}
                </div>
                <div className="space-y-0.5">
                  <span className={mStyle.tagText}>
                    Fintech Hub Portal
                  </span>
                  <h3 className={mStyle.titleText}>
                    {selectedHubAccount.name}
                  </h3>
                  <p className={mStyle.subText}>
                    {selectedHubAccount.notes || "No notes registered."}
                  </p>
                </div>
              </div>

              {/* Quick Actions Board */}
              <div className={`${mStyle.innerCardRaw} mb-5 p-4 space-y-2.5`}>
                <span className={mStyle.mutedLabel}>Direct Directives</span>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onViewHistory(selectedHubAccount.id);
                      setSelectedHubAccount(null);
                    }}
                    className={mStyle.actionBtn}
                  >
                    <Eye className="w-3.5 h-3.5 shrink-0" />
                    <span>View History</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onQuickDeposit(selectedHubAccount.id);
                      setSelectedHubAccount(null);
                    }}
                    className={mStyle.actionBtnDeposit}
                  >
                    <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                    <span>Deposit</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onQuickWithdrawal(selectedHubAccount.id);
                      setSelectedHubAccount(null);
                    }}
                    className={mStyle.actionBtnWithdraw}
                  >
                    <TrendingDown className="w-3.5 h-3.5 shrink-0" />
                    <span>Withdraw</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowSpendDistribution(true)}
                    className={mStyle.actionBtnAnalysis}
                  >
                    <Activity className="w-3.5 h-3.5 shrink-0" />
                    <span>Spend Dist.</span>
                  </button>
                </div>
              </div>

              {/* Editing block inside the Hub */}
              {isEditingAccount ? (
                <form onSubmit={handleUpdateAccountDetails} className={`space-y-4 border ${mStyle.borderLine} p-4 rounded-xl mb-4 text-xs`}>
                  <h4 className="font-bold text-[10px] uppercase tracking-wider text-blue-400">Edit Hub Characteristics</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className={mStyle.mutedLabel}>Account Name *</label>
                      <input
                        type="text"
                        required
                        value={editTitle}
                        onChange={e => setEditTitle(e.target.value)}
                        className={mStyle.input}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className={mStyle.mutedLabel}>Base Initial Balance *</label>
                      <input
                        type="number"
                        step="any"
                        required
                        value={editInitialBalance}
                        onChange={e => setEditInitialBalance(e.target.value)}
                        className={`${mStyle.input} font-mono`}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className={mStyle.mutedLabel}>Color Style</label>
                      <select
                        value={editColor}
                        onChange={e => setEditColor(e.target.value)}
                        className={mStyle.select}
                      >
                        {COLOR_PRESETS.map(col => (
                          <option key={col.class} value={col.class}>{col.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className={mStyle.mutedLabel}>Vector Icon</label>
                      <select
                        value={editIcon}
                        onChange={e => setEditIcon(e.target.value)}
                        className={mStyle.select}
                      >
                        {ICON_PRESETS.map(p => (
                          <option key={p.name} value={p.name}>{p.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className={mStyle.mutedLabel}>Operational Notes</label>
                    <input
                      type="text"
                      value={editNotes}
                      onChange={e => setEditNotes(e.target.value)}
                      className={mStyle.input}
                    />
                  </div>

                  {/* Exclude from Budget Tracker Setting */}
                  <div className="flex items-center justify-between p-3 rounded-xl border border-slate-700/50 bg-slate-950/40">
                    <div className="space-y-0.5 pr-2">
                      <label className="text-xs font-bold text-slate-200 block flex items-center gap-1.5">
                        <EyeOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        Exclude from Budget Tracker
                      </label>
                      <p className="text-[10px] text-slate-400 leading-normal">
                        When enabled, this account's balances and logs will be excluded from budget tracking calculations.
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={editExcludeFromBudget}
                      onClick={() => setEditExcludeFromBudget(!editExcludeFromBudget)}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer shrink-0 ${
                        editExcludeFromBudget ? 'bg-amber-500' : 'bg-slate-700'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          editExcludeFromBudget ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="flex gap-2 justify-end">
                    <button
                      type="button"
                      onClick={() => setIsEditingAccount(false)}
                      className={mStyle.btnSecondary}
                    >
                      Cancel Edit
                    </button>
                    <button
                      type="submit"
                      className={mStyle.btnPrimary}
                    >
                      Save Configuration
                    </button>
                  </div>
                </form>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
                  {/* Balance / Data stats */}
                  <div className={`${mStyle.innerCard} flex flex-col justify-between`}>
                    <div className="space-y-4 w-full">
                      <div>
                        <span className={mStyle.mutedLabel}>Dynamic Balances</span>
                        <h4 className={mStyle.valueText}>
                          {currencySymbol} {getAccountBalance(selectedHubAccount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </h4>
                        <p className={mStyle.descText}>
                          Starting base buffer balance was registered as {currencySymbol}{selectedHubAccount.initialBalance.toFixed(2)}.
                        </p>
                      </div>

                      {(() => {
                        const accountGoals = (savingGoals || []).filter(g => !g.isDeleted && g.account_id === selectedHubAccount.id);
                        const reservedFunds = accountGoals.reduce((sum, g) => sum + g.currentAmount, 0);
                        const freeToSpend = Math.max(0, getAccountBalance(selectedHubAccount) - reservedFunds);

                        if (reservedFunds === 0) return null;

                        return (
                          <div className={`p-3 rounded-xl border space-y-2 text-xs bg-slate-950/20 dark:bg-black/40 border-slate-205/25 dark:border-slate-800/45 text-slate-800 dark:text-slate-200`}>
                            <div className="font-extrabold text-[10px] uppercase tracking-wider text-amber-500 flex items-center justify-between">
                              <span>🎯 Goals & Envelopes Reserved</span>
                              <span className="font-mono bg-amber-500/15 text-amber-500 px-1.5 py-0.5 rounded text-[8px] uppercase">{accountGoals.length} Active</span>
                            </div>
                            <div className="flex justify-between items-center text-[11px]">
                              <span className="opacity-75">💼 Liquid Wallet Value:</span>
                              <span className="font-mono font-bold text-slate-700 dark:text-slate-300">
                                {currencySymbol} {getAccountBalance(selectedHubAccount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                              </span>
                            </div>
                            <div className="flex justify-between items-center text-[11px] border-t border-slate-100/30 dark:border-slate-800/25 pt-1.5 font-semibold text-amber-500">
                              <span>🎯 Reserved for Goals:</span>
                              <span className="font-mono">
                                -{currencySymbol} {reservedFunds.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                              </span>
                            </div>
                            <div className="flex justify-between items-center text-[11px] border-t border-slate-100/30 dark:border-slate-800/25 pt-1.5 font-extrabold">
                              <span>🛍️ Visual Free-to-Spend:</span>
                              {getAccountBalance(selectedHubAccount) < reservedFunds ? (
                                <span className="font-mono text-[#F43F5E] dark:text-rose-400 bg-rose-500/10 dark:bg-rose-500/20 px-1.5 py-0.5 rounded animate-pulse">
                                  Deficit! -{currencySymbol}{(reservedFunds - getAccountBalance(selectedHubAccount)).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                </span>
                              ) : (
                                <span className="font-mono text-emerald-600 dark:text-emerald-400">
                                  {currencySymbol} {freeToSpend.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                </span>
                              )}
                            </div>

                            {/* Mini Goals Drawer List inside Manage Hub */}
                            <div className="mt-2 text-[10px] space-y-1 bg-black/10 dark:bg-black/35 p-2 rounded-lg max-h-24 overflow-y-auto font-sans">
                              {accountGoals.map(g => (
                                <div key={g.id} className="flex justify-between items-center text-slate-500 dark:text-slate-450">
                                  <span className="truncate pr-1">
                                    {g.saving_treatment === 'history' ? "📋" : "🎯"} {g.title}
                                  </span>
                                  <span className="font-mono font-semibold text-slate-700 dark:text-slate-350 shrink-0">
                                    {currencySymbol}{g.currentAmount.toLocaleString()} / {currencySymbol}{g.targetAmount.toLocaleString()}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                    
                    <div className={`flex gap-2 mt-4 pt-3 border-t ${mStyle.borderLine}`}>
                      <button
                        type="button"
                        onClick={startEditAccount}
                        className={mStyle.btnSecondary}
                      >
                        <Edit2 className="w-3.5 h-3.5" /> Modify Details
                      </button>
                      {selectedHubAccount.id !== "primary-wallet" && selectedHubAccount.id !== "savings-account" && (
                        <button
                          type="button"
                          onClick={() => {
                            setDeleteConfirmText("");
                            setShowDeleteConfirmModal(true);
                          }}
                          className={mStyle.btnDanger}
                          title="Permanently remove account"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Fund Transfer Module */}
                  <div className={mStyle.innerCard}>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <h4 className="text-xs font-bold font-mono uppercase tracking-wider flex items-center gap-1.5">
                          <ArrowUpDown className="w-4 h-4 text-violet-500" /> Transfer Funds
                        </h4>
                        <p className={`text-[11px] mt-1 ${mStyle.descText}`}>
                          Transfer funds to other registered system accounts automatically using balanced ledger offsets.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (onQuickTransfer) {
                            onQuickTransfer(selectedHubAccount.id);
                          }
                        }}
                        className={`py-2 px-4 font-bold text-xs cursor-pointer transition flex items-center gap-1.5 rounded-lg active:scale-95 whitespace-nowrap self-start sm:self-center ${mStyle.btnPrimary}`}
                      >
                        <ArrowUpDown className="w-4 h-4" /> Transfer Now
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* LOCAL TRANSACTIONS MINI LEDGER */}
              <div className={mStyle.logGroup}>
                <h4 className={mStyle.logTitleRow}>
                  <FileText className="w-4.5 h-4.5" /> Account ledger log activity
                </h4>

                {/* Filter list */}
                {(() => {
                  const filteredHubLogs = logs.filter(log => {
                    if (log.type === "transfer") {
                      return log.from_account_id === selectedHubAccount.id || log.to_account_id === selectedHubAccount.id;
                    }
                    const mappedAccId = log.account_id || "primary-wallet";
                    return mappedAccId === selectedHubAccount.id;
                  });

                  if (filteredHubLogs.length === 0) {
                    return (
                      <div className={`p-8 border border-dashed rounded-xl text-center ${mStyle.borderLine}`}>
                        <CalendarDays className="w-8 h-8 mx-auto mb-2 opacity-35" />
                        <p className="text-xs">No ledger reports have been logged under this account yet.</p>
                      </div>
                    );
                  }

                  return (
                    <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                      {filteredHubLogs.map(log => (
                        <div
                          key={log.id}
                          className={mStyle.logRow}
                        >
                          <div className="min-w-0 font-sans">
                            <p className={mStyle.logTitle}>{log.description}</p>
                            <span className={mStyle.logMeta}>
                              {log.category} • {log.date}
                            </span>
                          </div>
                          <div className="text-right shrink-0">
                            {(() => {
                              const isTransfer = log.type === "transfer";
                              const isTransferIn = isTransfer && log.to_account_id === selectedHubAccount.id;
                              const isIncome = log.type === "income" || isTransferIn;
                              
                              return (
                                <>
                                  <span className={isIncome ? mStyle.logInflowValue : mStyle.logOutflowValue}>
                                    {isIncome ? "+" : "-"} {currencySymbol} {log.amount.toFixed(2)}
                                  </span>
                                  <span className={mStyle.logPayment}>({log.paymentMethod || "Cash"})</span>
                                </>
                              );
                            })()}
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>

              {/* Close Footer */}
              <div className={mStyle.footerBorderClose}>
                <button
                  type="button"
                  onClick={() => setSelectedHubAccount(null)}
                  className={mStyle.btnSecondary}
                >
                  Close Hub
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL: DELETE CONFIRMATION SAFETY PROTOCOL */}
      <AnimatePresence>
        {showDeleteConfirmModal && selectedHubAccount && (
          <div className={mStyle.overlay}>
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className={`${mStyle.panelSmall} border-rose-500/50`}
            >
              <div className="mb-4 text-center font-sans">
                <Trash2 className="w-12 h-12 text-rose-500 mx-auto mb-3" />
                <h3 className={mStyle.titleText}>
                  Operational Decommission Security Check
                </h3>
                <p className={`${mStyle.descText} text-center mt-2 leading-relaxed`}>
                  You are preparing to permanently delete the financial container <strong>"{selectedHubAccount.name}"</strong>. This action is irreversible. All future transaction mappings referencing this identifier will fallback to the Primary Wallet.
                </p>
              </div>

              <div className="space-y-4">
                <div className="space-y-1">
                  <label className={`${mStyle.mutedLabel} text-center block mb-1`}>
                    Type the following matching statement to confirm:
                  </label>
                  <div className={`${mStyle.innerCardRaw} font-mono text-center text-xs p-2.5 select-all`}>
                    I Agree to delete this balance account
                  </div>
                  <input
                    type="text"
                    required
                    placeholder="Enter agreement statement"
                    value={deleteConfirmText}
                    onChange={e => setDeleteConfirmText(e.target.value)}
                    className={`${mStyle.input} mt-2 text-center font-mono`}
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowDeleteConfirmModal(false);
                      setDeleteConfirmText("");
                    }}
                    className={mStyle.btnSecondary}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={deleteConfirmText !== "I Agree to delete this balance account"}
                    onClick={() => {
                      handleDeleteAccountConfirm();
                      setShowDeleteConfirmModal(false);
                    }}
                    className={`flex-1 py-2 font-black rounded-xl text-xs transition duration-150 cursor-pointer ${
                      deleteConfirmText === "I Agree to delete this balance account"
                        ? "bg-rose-500 hover:bg-rose-600 text-black shadow-lg"
                        : theme === 'neubrutalism' || theme === 'cozy-pixel'
                        ? "bg-neutral-200 text-neutral-400 cursor-not-allowed border-2 border-black"
                        : "bg-slate-800 text-slate-600 cursor-not-allowed"
                    }`}
                  >
                    Confirm Decommission
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL: SPEND DISTRIBUTION ANALYSIS */}
      <AnimatePresence>
        {showSpendDistribution && selectedHubAccount && (
          <div className={mStyle.overlay}>
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className={mStyle.panelSmall}
            >
              <button
                type="button"
                onClick={() => setShowSpendDistribution(false)}
                className={mStyle.closeBtn}
              >
                <X className="w-5 h-5" />
              </button>

              <div className={mStyle.headerBorder}>
                <div className={mStyle.iconBox}>
                  <Activity className="w-5 h-5" />
                </div>
                <div>
                  <span className={mStyle.tagText}>Analysis</span>
                  <h3 className={mStyle.titleText}>Spend Distribution</h3>
                </div>
              </div>

              <div className={`${mStyle.descText} mb-4 font-sans`}>
                Category allocation summary of total spending sourced through account <strong>"{selectedHubAccount.name}"</strong>:
              </div>

              {(() => {
                const data = getAccountExpenseDistribution();
                const totalSpend = data.reduce((sum, d) => sum + d.value, 0);

                if (data.length === 0) {
                  return (
                    <div className={`p-12 text-center rounded-xl border border-dashed text-slate-500 ${mStyle.borderLine}`}>
                      <p className="text-xs">No expense logs found mapped to this account yet.</p>
                    </div>
                  );
                }

                const COLORS = ["#10B981", "#6366F1", "#3B82F6", "#F43F5E", "#8B5CF6", "#F59E0B", "#64748B", "#EC4899", "#14B8A6"];

                return (
                  <div className="space-y-4">
                    {/* Render Pie Chart */}
                    <div className="h-[200px] w-full relative flex items-center justify-center">
                      <ResponsiveContainer width="100%" height="100%">
                        <ReChartsPieChart>
                          <Pie
                            data={data}
                            cx="50%"
                            cy="50%"
                            innerRadius={55}
                            outerRadius={75}
                            paddingAngle={3}
                            dataKey="value"
                          >
                            {data.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Pie>
                          <ReChartsTooltip
                            formatter={(value: any) => [`${currencySymbol}${parseFloat(value).toFixed(useDecimals ? 2 : 0)}`, 'Spent']}
                            contentStyle={{ 
                              backgroundColor: theme === 'neubrutalism' || theme === 'cozy-pixel' || theme === 'light' ? "#ffffff" : "#0A0B0E", 
                              borderColor: theme === 'neubrutalism' || theme === 'cozy-pixel' || theme === 'light' ? "#000000" : "#1E293B", 
                              borderRadius: "10px", 
                              color: theme === 'neubrutalism' || theme === 'cozy-pixel' || theme === 'light' ? "#000000" : "#ffffff" 
                            }}
                          />
                        </ReChartsPieChart>
                      </ResponsiveContainer>

                      {/* Dynamic middle balance text */}
                      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                        <span className="text-[9px] font-mono uppercase tracking-widest text-slate-500 font-bold">Total Outflow</span>
                        <span className={`text-xs font-black font-mono mt-0.5 ${theme === 'neubrutalism' || theme === 'cozy-pixel' || theme === 'light' ? 'text-black' : 'text-white'}`}>
                          {currencySymbol}{totalSpend.toLocaleString(undefined, { minimumFractionDigits: useDecimals ? 2 : 0, maximumFractionDigits: useDecimals ? 2 : 0 })}
                        </span>
                      </div>
                    </div>

                    {/* Numeric breakdown with tags */}
                    <div className="space-y-1.5 max-h-[140px] overflow-y-auto pr-1 font-sans">
                      {data.map((item, idx) => {
                        const percent = (item.value / totalSpend) * 105; // avoid div by zero if handled
                        const colHex = COLORS[idx % COLORS.length];
                        return (
                          <div key={item.name} className={`${mStyle.innerCardRaw} flex justify-between items-center text-xs p-1.5`}>
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="w-2.5 h-2.5 rounded-full shrink-0 block" style={{ backgroundColor: colHex }}></span>
                              <span className={`${mStyle.subText} font-medium truncate block`}>{item.name}</span>
                            </div>
                            <div className="text-right flex items-center gap-3 font-mono text-[10px] text-slate-400 shrink-0">
                              <span>{((item.value / (totalSpend || 1)) * 100).toFixed(1)}%</span>
                              <span className={`font-extrabold ${theme === 'neubrutalism' || theme === 'cozy-pixel' || theme === 'light' ? 'text-black font-black' : 'text-white'}`}>{currencySymbol}{item.value.toFixed(useDecimals ? 2 : 0)}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              <div className={mStyle.footerBorderClose}>
                <button
                  type="button"
                  onClick={() => setShowSpendDistribution(false)}
                  className={mStyle.btnSecondary}
                >
                  Close Analysis
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
