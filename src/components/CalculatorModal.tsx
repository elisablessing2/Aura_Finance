import React, { useState } from "react";
import { X, Check } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface CalculatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApply: (val: string) => void;
  theme?: string;
  currencySymbol?: string;
}

export default function CalculatorModal({
  isOpen,
  onClose,
  onApply,
  theme = "dark",
  currencySymbol = "RM"
}: CalculatorModalProps) {
  const [calcInput, setCalcInput] = useState("");
  const [calcResult, setCalcResult] = useState<string | null>(null);

  const handleCalcBtn = (val: string) => {
    if (val === "C") {
      setCalcInput("");
      setCalcResult(null);
    } else if (val === "⌫") {
      setCalcInput((prev) => prev.slice(0, -1));
    } else if (val === "CE") {
      setCalcInput((prev) => {
        const trimmed = prev.trim();
        const match = trimmed.match(/^(.*?[+\-*/()]\s*)[0-9.]+%?$/);
        if (match) {
          return match[1];
        }
        if (/^[0-9.]+%?$/.test(trimmed)) {
          return "";
        }
        return prev.slice(0, -1);
      });
    } else if (val === "+/-") {
      setCalcInput((prev) => {
        if (!prev) return "-";
        const match = prev.match(/^(.*?)((?:-)?\d*\.?\d+)(%?)$/);
        if (match) {
          const prefix = match[1];
          let numberPart = match[2];
          const suffix = match[3];
          if (numberPart.startsWith("-")) {
            numberPart = numberPart.substring(1);
          } else {
            numberPart = "-" + numberPart;
          }
          return prefix + numberPart + suffix;
        }
        if (prev.endsWith("-")) {
          return prev.slice(0, -1);
        } else {
          return prev + "-";
        }
      });
    } else if (val === "=") {
      try {
        const sanitized = calcInput.replace(/[^0-9+\-*/().%]/g, "");
        if (sanitized) {
          let expr = sanitized;
          while (expr.includes("%")) {
            const pctIdx = expr.indexOf("%");
            let yStart = pctIdx - 1;
            while (yStart >= 0 && /[0-9.]/.test(expr[yStart])) {
              yStart--;
            }
            yStart++;
            const yStr = expr.substring(yStart, pctIdx);
            const Y = parseFloat(yStr);
            if (isNaN(Y)) {
              expr = expr.substring(0, pctIdx) + "/100" + expr.substring(pctIdx + 1);
              continue;
            }
            let opIdx = yStart - 1;
            while (opIdx >= 0 && /\s/.test(expr[opIdx])) {
              opIdx--;
            }
            if (opIdx >= 0 && (expr[opIdx] === "+" || expr[opIdx] === "-")) {
              const op = expr[opIdx];
              let xEnd = opIdx - 1;
              while (xEnd >= 0 && /\s/.test(expr[xEnd])) {
                xEnd--;
              }
              if (xEnd >= 0) {
                if (expr[xEnd] === ")") {
                  let parenCount = 1;
                  let xStart = xEnd - 1;
                  while (xStart >= 0 && parenCount > 0) {
                    if (expr[xStart] === ")") parenCount++;
                    else if (expr[xStart] === "(") parenCount--;
                    xStart--;
                  }
                  xStart++;
                  if (parenCount === 0) {
                    const baseExpr = expr.substring(xStart, xEnd + 1);
                    const replacement = `${baseExpr} ${op} (${baseExpr} * (${Y} / 100))`;
                    expr = expr.substring(0, xStart) + replacement + expr.substring(pctIdx + 1);
                    continue;
                  }
                }
                let xStart = xEnd;
                while (xStart >= 0 && /[0-9.]/.test(expr[xStart])) {
                  xStart--;
                }
                xStart++;
                if (xStart <= xEnd) {
                  const baseExpr = expr.substring(xStart, xEnd + 1);
                  const replacement = `${baseExpr} ${op} (${baseExpr} * (${Y} / 100))`;
                  expr = expr.substring(0, xStart) + replacement + expr.substring(pctIdx + 1);
                  continue;
                }
              }
            }
            const replacement = `(${Y} / 100)`;
            expr = expr.substring(0, yStart) + replacement + expr.substring(pctIdx + 1);
          }
          const res = Function(`"use strict"; return (${expr})`)();
          // Use unformatted pure number value for exact apply support
          const numericRes = Number(res);
          if (!isNaN(numericRes)) {
            setCalcResult(numericRes.toFixed(2));
          } else {
            setCalcResult("Error");
          }
        }
      } catch (e) {
        setCalcResult("Error");
      }
    } else {
      setCalcInput((prev) => prev + val);
    }
  };

  const handleApply = () => {
    // If we have a calculated result, let's apply it! Otherwise try to evaluate input.
    let valToApply = "0";
    if (calcResult && calcResult !== "Error") {
      valToApply = calcResult;
    } else if (calcInput) {
      try {
        const sanitized = calcInput.replace(/[^0-9+\-*/().%]/g, "");
        const res = Function(`"use strict"; return (${sanitized})`)();
        const numericRes = Number(res);
        if (!isNaN(numericRes)) {
          valToApply = numericRes.toFixed(2);
        }
      } catch {
        // Fallback
      }
    }
    // Clean trailing .00 if needed (but standard numeric parsing handles decimals perfectly)
    onApply(valToApply);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 bg-black/60 dark:bg-black/85 backdrop-blur-xs flex items-center justify-center p-4 z-[9999]">
        {/* Backdrop Tap dismiss */}
        <div className="absolute inset-0 cursor-default" onClick={onClose} />

        <motion.div
          className={`w-full max-w-xs relative z-10 p-5 rounded-2xl flex flex-col space-y-4 border ${
            theme === 'cozy-pixel'
              ? 'bg-[#FCF2EA] border-[#4A4A4A] border-2 shadow-[4px_4px_0px_#4A4A4A] text-[#4A4A4A]'
              : theme === 'neubrutalism'
                ? 'bg-white border-black border-2 shadow-[4px_4px_0px_#000000] text-black'
                : 'bg-[#161B22] border-slate-205 dark:border-slate-800 shadow-2xl text-slate-100'
          }`}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
        >
          {/* Header */}
          <div className="flex justify-between items-center pb-2 border-b border-slate-200 dark:border-slate-800">
            <span className="text-[10px] font-bold uppercase tracking-widest font-mono">Ledger Calculator</span>
            <button
              onClick={onClose}
              className="p-1 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-lg transition text-slate-400 hover:text-slate-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Calculator Screen */}
          <div className="bg-slate-50 dark:bg-[#0A0B0E] p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col justify-end text-right min-h-[64px] shadow-inner font-mono">
            <span className="text-[11px] text-slate-500 truncate">{calcInput || "0"}</span>
            {calcResult !== null && (
              <span className="text-lg font-black text-emerald-600 dark:text-emerald-400 mt-0.5">{calcResult}</span>
            )}
          </div>

          {/* Grid stack buttons */}
          <div className="grid grid-cols-4 gap-1.5">
            {[
              "C", "CE", "⌫", "/",
              "7", "8", "9", "*",
              "4", "5", "6", "-",
              "1", "2", "3", "+",
              "0", ".", "%", "="
            ].map((btn) => {
              let btnClass = "";
              if (theme === 'neubrutalism') {
                if (btn === "C" || btn === "CE" || btn === "⌫") {
                  btnClass = "bg-rose-100 text-rose-700 hover:bg-rose-200 border border-black font-semibold uppercase text-xs rounded py-2 active:scale-95 transition";
                } else if (btn === "=") {
                  btnClass = "bg-amber-400 text-black hover:bg-amber-500 font-bold border border-black rounded py-2 active:scale-95 transition shadow-[1px_1px_0px_#000000]";
                } else if (["+", "-", "*", "/", "%"].includes(btn)) {
                  btnClass = "bg-[#EDE7F6] text-purple-700 hover:bg-purple-100 border border-black font-semibold rounded py-2 transition";
                } else {
                  btnClass = "bg-white text-black hover:bg-slate-100 border border-black font-semibold rounded py-2 active:scale-95 transition";
                }
              } else if (theme === 'cozy-pixel') {
                if (btn === "C" || btn === "CE" || btn === "⌫") {
                  btnClass = "bg-[#FFCDD2] text-rose-800 hover:bg-rose-200 border-2 border-[#4A4A4A] font-bold text-xs rounded-none py-2";
                } else if (btn === "=") {
                  btnClass = "bg-[#FFE5E2] text-[#4A4A4A] hover:bg-[#FFD1DC] font-black border-2 border-[#4A4A4A] rounded-none py-2";
                } else if (["+", "-", "*", "/", "%"].includes(btn)) {
                  btnClass = "bg-[#E8F0FE] text-indigo-805 hover:bg-indigo-100 border-2 border-[#4A4A4A] rounded-none py-2 font-bold";
                } else {
                  btnClass = "bg-white text-[#4A4A4A] hover:bg-orange-50 border-2 border-[#4A4A4A] rounded-none py-2 font-bold";
                }
              } else {
                // High contrast dark/light gradient defaults
                if (btn === "C" || btn === "CE" || btn === "⌫") {
                  btnClass = "bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 text-xs rounded-lg font-bold transition py-2 cursor-pointer border border-[#F43F5E]/15";
                } else if (btn === "=") {
                  btnClass = "bg-emerald-500 hover:bg-emerald-600 text-black rounded-lg font-black transition py-2 cursor-pointer shadow-md text-sm active:scale-95";
                } else if (["+", "-", "*", "/", "%"].includes(btn)) {
                  btnClass = "bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 rounded-lg font-extrabold transition py-2 cursor-pointer border border-emerald-500/20";
                } else {
                  btnClass = "bg-slate-50 hover:bg-slate-100 dark:bg-[#0A0B0E] dark:hover:bg-slate-900 text-slate-800 dark:text-slate-300 rounded-lg font-bold transition py-2 cursor-pointer border border-slate-200 dark:border-slate-800/80 active:scale-95";
                }
              }

              return (
                <button
                  key={btn}
                  type="button"
                  onClick={() => handleCalcBtn(btn)}
                  className={btnClass}
                >
                  {btn}
                </button>
              );
            })}
          </div>

          {/* Action button */}
          <button
            type="button"
            onClick={handleApply}
            className="w-full bg-emerald-500 hover:bg-emerald-600 hover:scale-[1.02] text-black font-extrabold text-xs py-2.5 rounded-xl uppercase tracking-wider transition duration-200 shadow-lg flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Check className="w-4 h-4 text-black" />
            <span>Apply Result to Amount</span>
          </button>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
