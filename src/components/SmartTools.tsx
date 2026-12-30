import React, { useState, useRef } from "react";
import { 
  Calculator, 
  Coins, 
  Users, 
  Camera, 
  Copy, 
  Check, 
  Plus, 
  Trash2, 
  Sparkles,
  RefreshCw,
  UserCheck,
  CheckCircle,
  AlertTriangle,
  XCircle,
  ExternalLink
} from "lucide-react";

// Exchange rates relative to USD (Comprehensive coverage across regions)
const EXCHANGE_RATES: Record<string, number> = {
  // Global Reserve / America
  USD: 1.00,
  CAD: 1.37,
  MXN: 18.30,
  
  // Europe
  EUR: 0.92,
  GBP: 0.79,
  CHF: 0.89,
  RUB: 89.00,

  // Southeast Asia
  MYR: 4.68,
  SGD: 1.35,
  IDR: 16250.00,
  THB: 36.70,
  PHP: 58.50,
  VND: 25400.00,

  // Asia
  INR: 83.20,
  JPY: 157.00,
  CNY: 7.25,
  KRW: 1370.00,
  HKD: 7.80,

  // South America
  BRL: 5.35,
  ARS: 900.05,
  CLP: 920.00,
  COP: 4000.00,
};

interface Item {
  name: string;
  price: number;
  assignedTo: string[]; // List of friend names
}

interface SmartToolsProps {
  currencySymbol?: string;
  customCategories?: string[];
  onAddLogs?: (newLogs: any[]) => void;
  activeTab?: 'calc' | 'currency' | 'splitter';
  onTabChange?: (tab: 'calc' | 'currency' | 'splitter') => void;
  theme?: string;
  useDecimals?: boolean;
}

export default function SmartTools({ 
  currencySymbol = "RM",
  customCategories,
  onAddLogs,
  activeTab,
  onTabChange,
  theme,
  useDecimals = true
}: SmartToolsProps) {
  const formatPrice = (val: number) => val.toFixed(useDecimals ? 2 : 0);

  // Navigation inside the tools container
  const [localActiveSubTab, setLocalActiveSubTab] = useState<'calc' | 'currency' | 'splitter'>('calc');
  
  const activeSubTab = activeTab !== undefined ? activeTab : localActiveSubTab;
  const setActiveSubTab = (tab: 'calc' | 'currency' | 'splitter') => {
    if (onTabChange) {
      onTabChange(tab);
    } else {
      setLocalActiveSubTab(tab);
    }
  };
  const [showSplitterDisclaimer, setShowSplitterDisclaimer] = useState(true);

  // --- Calculator State ---
  const [calcInput, setCalcInput] = useState("");
  const [calcResult, setCalcResult] = useState<string | null>(null);

  const handleCalcBtn = (val: string) => {
    if (val === "C") {
      setCalcInput("");
      setCalcResult(null);
    } else if (val === "⌫" || val === "Backspace") {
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
        // Find the last segment of continuous digits (and dots)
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
        // Fallback:
        if (prev.endsWith("-")) {
          return prev.slice(0, -1);
        } else {
          return prev + "-";
        }
      });
    } else if (val === "=") {
      try {
        // Safe evaluation fallback with robust contextual percentage support
        const sanitized = calcInput.replace(/[^0-9+\-*/().%]/g, "");
        if (sanitized) {
          // Process percentages based on preceding operator structure
          let expr = sanitized;
          while (expr.includes("%")) {
            const pctIdx = expr.indexOf("%");
            let yStart = pctIdx - 1;
            while (yStart >= 0 && /[0-9.]/.test(expr[yStart])) {
              yStart--;
            }
            yStart++; // adjust back to first digit of percentage value
            const yStr = expr.substring(yStart, pctIdx);
            const Y = parseFloat(yStr);
            
            if (isNaN(Y)) {
              expr = expr.substring(0, pctIdx) + "/100" + expr.substring(pctIdx + 1);
              continue;
            }
            
            // Look for the operator preceding the percentage value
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
                // If the base operand is wrapped in parentheses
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
                
                // Otherwise, the base is a simple numeric value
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
            
            // For multiplication, division, or non-operator fallback, convert to fraction of 100
            const replacement = `(${Y} / 100)`;
            expr = expr.substring(0, yStart) + replacement + expr.substring(pctIdx + 1);
          }
          
          const res = Function(`"use strict"; return (${expr})`)();
          setCalcResult(Number(res).toLocaleString(undefined, { maximumFractionDigits: 4 }));
        }
      } catch (e) {
        setCalcResult("Error");
      }
    } else {
      setCalcInput((prev) => prev + val);
    }
  };

  // --- Currency Converter State ---
  const [currencyAmount, setCurrencyAmount] = useState("100");
  const [fromCurrency, setFromCurrency] = useState("USD");
  const [toCurrency, setToCurrency] = useState("MYR");
  const [rates, setRates] = useState<Record<string, number>>(EXCHANGE_RATES);
  const [ratesUpdatedTime, setRatesUpdatedTime] = useState<string>("Offline cache");
  const [isUpdatingRates, setIsUpdatingRates] = useState<boolean>(false);
  const [copiedConversion, setCopiedConversion] = useState(false);

  const fetchRates = async () => {
    setIsUpdatingRates(true);
    try {
      const response = await fetch("/api/currency/rates");
      if (response.ok) {
        const data = await response.json();
        if (data.rates) {
          const fetchedRates: Record<string, number> = {};
          Object.keys(EXCHANGE_RATES).forEach(cur => {
            if (data.rates[cur] !== undefined) {
              fetchedRates[cur] = data.rates[cur];
            } else {
              fetchedRates[cur] = EXCHANGE_RATES[cur];
            }
          });
          setRates(fetchedRates);
          if (data.time_last_update_utc) {
            setRatesUpdatedTime(new Date(data.time_last_update_utc).toLocaleString());
          } else {
            setRatesUpdatedTime(new Date().toLocaleString());
          }
        }
      }
    } catch (e) {
      console.error("Error fetching rates, utilizing fallback standard rates", e);
    } finally {
      setIsUpdatingRates(false);
    }
  };

  React.useEffect(() => {
    fetchRates();
  }, []);

  const handleSwapCurrencies = () => {
    const temp = fromCurrency;
    setFromCurrency(toCurrency);
    setToCurrency(temp);
  };

  const getConvertedAmount = (): string => {
    const amt = parseFloat(currencyAmount) || 0;
    const rateFrom = rates[fromCurrency] || 1;
    const rateTo = rates[toCurrency] || 1;
    const converted = (amt / rateFrom) * rateTo;
    return converted.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  // --- Advanced AI Bill Splitter State ---
  const [friends, setFriends] = useState<string[]>(["Me"]);
  const [newFriend, setNewFriend] = useState("");
  const [scantStatus, setScantStatus] = useState<string | null>(null);
  const [scantSuccess, setScantSuccess] = useState<"success" | "warning" | "error" | null>(null);
  const [isScanningBill, setIsScanningBill] = useState(false);
  const [splitterImage, setSplitterImage] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);

  // Parsed item list
  const [receiptItems, setReceiptItems] = useState<Item[]>([]);
  const [receiptTax, setReceiptTax] = useState(0.00); // e.g. service tax/GST
  const [receiptDiscount, setReceiptDiscount] = useState(0.00); // discount voucher
  const [receiptServiceCharge, setReceiptServiceCharge] = useState(0.00); // service charge / tip

  const handleLoadExampleReceipt = () => {
    setFriends(["Me", "Sarah", "Devon"]);
    setReceiptItems([
      { name: "Crispy Seabass Steak", price: 42.00, assignedTo: ["Me"] },
      { name: "Wagyu Garlic Fried Rice", price: 58.00, assignedTo: ["Sarah", "Devon"] },
      { name: "Premium Match Milk Matcha", price: 16.00, assignedTo: ["Sarah"] },
      { name: "Truffle Parmigiano Fries", price: 24.00, assignedTo: ["Me", "Sarah", "Devon"] },
    ]);
    setReceiptTax(14.00);
    setReceiptDiscount(10.00);
    setReceiptServiceCharge(6.00);
    setScantStatus("Interactive example loaded! You can now assign items or copy receipts.");
    setScantSuccess("success");
  };

  const handleClearSplitter = () => {
    setFriends(["Me"]);
    setNewFriend("");
    setReceiptItems([]);
    setReceiptTax(0.00);
    setReceiptDiscount(0.00);
    setReceiptServiceCharge(0.00);
    setSplitterImage(null);
    setScantStatus("Form reset. Ready for new split!");
    setScantSuccess("success");
  };

  const [taxSplitMode, setTaxSplitMode] = useState<"proportional" | "equal">("proportional");
  const [serviceChargeSplitMode, setServiceChargeSplitMode] = useState<"proportional" | "equal">("proportional");
  const [copiedText, setCopiedText] = useState(false);

  // States for adding custom items in Step 3
  const [newItemName, setNewItemName] = useState("");
  const [newItemPrice, setNewItemPrice] = useState("");

  const handleAddReceiptItem = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedPrice = parseFloat(newItemPrice);
    if (newItemName.trim() && !isNaN(parsedPrice) && parsedPrice >= 0) {
      setReceiptItems([
        ...receiptItems,
        {
          name: newItemName.trim(),
          price: parsedPrice,
          assignedTo: ["Me"]
        }
      ]);
      setNewItemName("");
      setNewItemPrice("");
    }
  };

  const handleRemoveReceiptItem = (indexToRemove: number) => {
    setReceiptItems(receiptItems.filter((_, idx) => idx !== indexToRemove));
  };

  // Camera elements helper references
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Backup effect to auto-bind the stream when camera components mount on re-render
  React.useEffect(() => {
    if (cameraActive && streamRef.current && videoRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(e => console.error("Video play error in backup effect:", e));
    }
  }, [cameraActive]);

  // Start direct/native device camera capture
  const startCamera = async () => {
    try {
      setCameraActive(true);
      setScantStatus("Initializing device camera...");
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" }
      });
      streamRef.current = stream;
      
      // Attempt immediate attach (if already mounted)
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(e => console.error(e));
      }
      
      // Small timeout to allow DOM to render and mount video tag before attaching stream
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(e => console.error("Delayed attach video error:", e));
        }
      }, 100);

      setScantStatus(null);
    } catch (err) {
      console.error("Camera permissions error:", err);
      setScantStatus("Failed to access device camera. Please check browser permissions.");
      setCameraActive(false);
    }
  };

  // Snap photo frame to scan with AI
  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/png");
        setSplitterImage(dataUrl);
        stopCamera();
        handleAISplitReceipt(dataUrl);
      }
    }
  };

  // Close stream
  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  // Upload custom file locally
  const handleLocalReceiptUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        setSplitterImage(base64);
        handleAISplitReceipt(base64);
      };
      reader.readAsDataURL(file);
    }
  };

  // Trigger Gemini API Parser inside server
  const handleAISplitReceipt = async (base64String: string) => {
    setIsScanningBill(true);
    setScantStatus("Gemini is reading receipt text structure...");
    setScantSuccess("warning");
    try {
      const customKey = localStorage.getItem("aura_custom_gemini_api_key") || "";
      const response = await fetch("/api/ai/split-bill", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          ...(customKey ? { "x-user-api-key": customKey } : {})
        },
        body: JSON.stringify({
          image: {
            base64: base64String,
            mimeType: "image/png"
          }
        })
      });

      if (!response.ok) {
        throw new Error("Unable to parse. Make sure receipt has clear text.");
      }

      const parsedData = await response.json();
      if (parsedData.items && parsedData.items.length > 0) {
        const itemAllocations: Item[] = parsedData.items.map((it: any) => ({
          name: it.name,
          price: parseFloat(it.price) || 0,
          assignedTo: ["Me"] // default assign to person
        }));
        setReceiptItems(itemAllocations);
        setReceiptTax(parseFloat(parsedData.tax) || 0);
        setReceiptDiscount(parseFloat(parsedData.discount) || 0);
        
        if (parsedData.isFallback) {
          setScantStatus("Scan unsuccessful (Gemini API key not configured). Loaded fallback sample receipt.");
          setScantSuccess("warning");
        } else {
          setScantStatus("AI Split scanned successfully!");
          setScantSuccess("success");
         }
      } else {
        setScantStatus("No items detected. Loaded sample receipt data.");
        setScantSuccess("warning");
      }
    } catch (e: any) {
      console.error(e);
      setScantStatus("Scan failed. Sample parsed receipt loaded for custom splitting.");
      setScantSuccess("error");
    } finally {
      setIsScanningBill(false);
    }
  };

  // Dynamic Friends Session Manager
  const handleAddFriend = (e: React.FormEvent) => {
    e.preventDefault();
    if (newFriend.trim() && !friends.includes(newFriend.trim())) {
      setFriends([...friends, newFriend.trim()]);
      setNewFriend("");
    }
  };

  const handleRemoveFriend = (name: string) => {
    setFriends(friends.filter(f => f !== name));
    // Remove assignment associations
    setReceiptItems(receiptItems.map(item => ({
      ...item,
      assignedTo: item.assignedTo.filter(f => f !== name)
    })));
  };

  // Map item assignments toggling - completely immutable to trigger instant, reliable React rerenders
  const toggleItemAssignment = (itemIdx: number, partner: string) => {
    setReceiptItems(prevItems => 
      prevItems.map((item, idx) => 
        idx === itemIdx 
          ? {
              ...item,
              assignedTo: item.assignedTo.includes(partner)
                ? item.assignedTo.filter(p => p !== partner)
                : [...item.assignedTo, partner]
            }
          : item
      )
    );
  };

  // Helper to assign or clear all friends immediately (high-impact convenient UX)
  const splitWithAll = (itemIdx: number) => {
    setReceiptItems(prevItems =>
      prevItems.map((item, idx) => {
        if (idx !== itemIdx) return item;
        const allAssigned = friends.every(f => item.assignedTo.includes(f));
        return {
          ...item,
          assignedTo: allAssigned ? [] : [...friends]
        };
      })
    );
  };

  // Proportional math splitter calculation!
  // Subtotal calculated -> Contribution portion computed -> advanced equal/proportional split rules applied
  const calculateSplitBreakdown = () => {
    const breakdown: Record<string, { subtotal: number; itemsList: string[]; taxShare: number; serviceChargeShare: number; discountShare: number; total: number }> = {};
    
    // Initialize friends
    friends.forEach(f => {
      breakdown[f] = { subtotal: 0, itemsList: [], taxShare: 0, serviceChargeShare: 0, discountShare: 0, total: 0 };
    });

    let totalCalculatedSubtotal = 0;

    // First, pass through each item and split the item's cost amongst checked/assigned people
    receiptItems.forEach(item => {
      const assigneesCount = item.assignedTo.length;
      if (assigneesCount > 0) {
        const splitPrice = item.price / assigneesCount;
        item.assignedTo.forEach(person => {
          if (breakdown[person]) {
            breakdown[person].subtotal += splitPrice;
            const shareText = assigneesCount > 1
              ? `• ${item.name} (${currencySymbol} ${splitPrice.toFixed(2)} - 1/${assigneesCount} share of ${currencySymbol} ${item.price.toFixed(2)})`
              : `• ${item.name} (${currencySymbol} ${splitPrice.toFixed(2)})`;
            breakdown[person].itemsList.push(shareText);
          }
        });
        totalCalculatedSubtotal += item.price;
      }
    });

    // Count friends participating in this bill split (subtotal > 0)
    const activeParticipants = friends.filter(friend => breakdown[friend] && breakdown[friend].subtotal > 0);
    const activeCount = activeParticipants.length;

    // Advanced proportional / equal allocation of tax, service charges, and discounts
    friends.forEach(person => {
      const target = breakdown[person];
      if (totalCalculatedSubtotal > 0 && target.subtotal > 0) {
        // Calculate the discount rate as Total Discount / Total Subtotal (percentage reduction weight)
        const discountRate = receiptDiscount / totalCalculatedSubtotal;
        target.discountShare = target.subtotal * discountRate;

        // Apply chosen split mode for tax & fees
        if (taxSplitMode === "equal") {
          target.taxShare = activeCount > 0 ? (receiptTax / activeCount) : 0;
        } else {
          const proportion = target.subtotal / totalCalculatedSubtotal;
          target.taxShare = proportion * receiptTax;
        }

        // Apply chosen split mode for service charge / delivery fees
        if (serviceChargeSplitMode === "equal") {
          target.serviceChargeShare = activeCount > 0 ? (receiptServiceCharge / activeCount) : 0;
        } else {
          const proportion = target.subtotal / totalCalculatedSubtotal;
          target.serviceChargeShare = proportion * receiptServiceCharge;
        }

        // Final total owed for this participant
        target.total = target.subtotal + target.taxShare + target.serviceChargeShare - target.discountShare;
      }
    });

    return { breakdown, totalCalculatedSubtotal };
  };

  const { breakdown, totalCalculatedSubtotal } = calculateSplitBreakdown();

  // Generate clean, formatted shareable clipboard text
  const shareableText = () => {
    const totalGrandOwes = totalCalculatedSubtotal + receiptTax + receiptServiceCharge - receiptDiscount;
    const premiumBadges = ["🔮", "💎", "⚜️", "🌟", "👑", "💫", "🪙", "🧿", "🍀", "🍷"];
    
    let output = `⚜️ *AURA SMART SPLIT* ⚜️\n`;
    output += `════════════════════════\n`;
    output += `🧾 *RECEIPT OVERVIEW*\n`;
    output += `────────────────────────\n`;
    output += `🌐 *Grand Total:* *${currencySymbol} ${totalGrandOwes.toFixed(2)}*\n`;
    output += `▫️ Subtotal: ${currencySymbol} ${totalCalculatedSubtotal.toFixed(2)}\n`;
    if (receiptTax > 0) {
      output += `▫️ Taxes & Fees: +${currencySymbol} ${receiptTax.toFixed(2)}\n`;
    }
    if (receiptServiceCharge > 0) {
      output += `▫️ Service Charge: +${currencySymbol} ${receiptServiceCharge.toFixed(2)}\n`;
    }
    if (receiptDiscount > 0) {
      output += `▫️ Discounts Applied: -${currencySymbol} ${receiptDiscount.toFixed(2)}\n`;
    }
    output += `════════════════════════\n`;
    output += `👥 *INDIVIDUAL SPLITS*\n`;
    output += `────────────────────────\n`;

    friends.forEach((f, fidx) => {
      const bObj = breakdown[f];
      if (bObj && bObj.total > 0) {
        const badge = premiumBadges[fidx % premiumBadges.length];
        output += `${badge} *${f.toUpperCase()}* owes *${currencySymbol} ${bObj.total.toFixed(2)}*\n`;
        output += `  ───────────\n`;
        
        bObj.itemsList.forEach(itemStr => {
          const trimmed = itemStr.replace(/^•\s*/, '');
          const openParenIdx = trimmed.indexOf(' (');
          if (openParenIdx !== -1) {
            const name = trimmed.substring(0, openParenIdx);
            const detailsText = trimmed.substring(openParenIdx + 2, trimmed.length - 1);
            
            const containsMetaSeparator = detailsText.includes(' - ');
            const pricePart = containsMetaSeparator ? detailsText.split(' - ')[0] : detailsText;
            const metaPart = containsMetaSeparator ? detailsText.split(' - ')[1] : null;
            
            if (metaPart) {
              output += `  ▫️ ${name}: *${pricePart}* _(shared)_\n`;
            } else {
              output += `  ▫️ ${name}: *${pricePart}*\n`;
            }
          } else {
            output += `  ▫️ ${trimmed}\n`;
          }
        });

        const details = [];
        if (bObj.taxShare > 0 || bObj.serviceChargeShare > 0 || bObj.discountShare > 0) {
          details.push(`Sub: ${currencySymbol} ${bObj.subtotal.toFixed(2)}`);
          if (bObj.taxShare > 0) details.push(`Tax: +${currencySymbol} ${bObj.taxShare.toFixed(2)}`);
          if (bObj.serviceChargeShare > 0) details.push(`Svc: +${currencySymbol} ${bObj.serviceChargeShare.toFixed(2)}`);
          if (bObj.discountShare > 0) details.push(`Disc: -${currencySymbol} ${bObj.discountShare.toFixed(2)}`);
          output += `  _📋 ${details.join('  |  ')}_\n`;
        }
        output += `  ───────────\n`;
      }
    });

    output += `_Shared via Aura Smart Coach_`;
    return output;
  };

  const handleCopyToClipboard = () => {
    navigator.clipboard.writeText(shareableText());
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 2000);
  };

  return (
    <div id="aura-smart-utilities-card" className="bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden mt-6">
      {/* Header Utilities Selector */}
      <div id="aura-smart-utilities-top-bar" className="bg-white dark:bg-[#11141B] px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap justify-between items-center gap-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-emerald-650 dark:text-emerald-400 animate-pulse" />
          <h3 className="text-xs font-bold text-slate-950 dark:text-white uppercase tracking-wider">Aura Intelligent Smart Utilities</h3>
        </div>

        {/* Action segment sub tabs */}
        <div className="grid grid-cols-3 sm:flex gap-1 p-1 bg-slate-50 dark:bg-[#0A0B0E] rounded-xl border border-slate-200 dark:border-slate-850 font-medium w-full sm:w-auto">
          <button
            onClick={() => setActiveSubTab('calc')}
            className={`px-1 py-1.5 sm:px-3 sm:py-1.5 rounded-lg text-[9px] sm:text-[10px] font-bold uppercase tracking-wider transition cursor-pointer flex items-center justify-center ${activeSubTab === 'calc' ? 'bg-emerald-500 text-black shadow-md' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'}`}
          >
            <div className="flex items-center gap-1 justify-center">
              <Calculator className="w-3.5 h-3.5" />
              <span className="sm:hidden block truncate">Calc</span>
              <span className="hidden sm:inline">Calculator</span>
            </div>
          </button>
          <button
            onClick={() => setActiveSubTab('currency')}
            className={`px-1 py-1.5 sm:px-3 sm:py-1.5 rounded-lg text-[9px] sm:text-[10px] font-bold uppercase tracking-wider transition cursor-pointer flex items-center justify-center ${activeSubTab === 'currency' ? 'bg-emerald-500 text-black shadow-md' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'}`}
          >
            <div className="flex items-center gap-1 justify-center">
              <Coins className="w-3.5 h-3.5" />
              <span className="sm:hidden block truncate">Rates</span>
              <span className="hidden sm:inline">Currency</span>
            </div>
          </button>
          <button
            onClick={() => setActiveSubTab('splitter')}
            className={`px-1 py-1.5 sm:px-3 sm:py-1.5 rounded-lg text-[9px] sm:text-[10px] font-bold uppercase tracking-wider transition cursor-pointer flex items-center justify-center ${activeSubTab === 'splitter' ? 'bg-emerald-500 text-black shadow-md' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'}`}
          >
            <div className="flex items-center gap-1 justify-center">
              <Users className="w-3.5 h-3.5" />
              <span className="sm:hidden block truncate">Split</span>
              <span className="hidden sm:inline">AI Bill Splitter</span>
            </div>
          </button>
        </div>
      </div>

      {/* Utilities Main Display Frame */}
      <div className="p-5 sm:p-6">
        
        {/* Sub-tab: Calculator */}
        {activeSubTab === 'calc' && (
          <div id="smart-tool-calc" className="max-w-xs mx-auto space-y-4">
            {/* Screen */}
            <div className="bg-slate-100 dark:bg-[#0A0B0E] p-4 rounded-xl border border-slate-300 dark:border-slate-800 flex flex-col justify-end text-right min-h-[72px] shadow-inner font-mono">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300 truncate">{calcInput || "0"}</span>
              {calcResult !== null && (
                <span className="text-xl font-black text-emerald-700 dark:text-emerald-400 mt-1">{calcResult}</span>
              )}
            </div>

            {/* Matrix buttons */}
            <div className="grid grid-cols-4 gap-2">
              {[
                "C", "CE", "⌫", "+/-",
                "(", ")", "%", "/",
                "7", "8", "9", "*",
                "4", "5", "6", "-",
                "1", "2", "3", "+",
                "0", "00", ".", "="
              ].map((btn) => {
                let btnClass = "";
                if (theme === 'terracotta') {
                  if (btn === "C" || btn === "CE" || btn === "⌫") {
                    btnClass = "bg-rose-100 text-rose-750 hover:bg-rose-200 border border-rose-300 font-bold text-base";
                  } else if (btn === "=") {
                    btnClass = "bg-[#E2725B] text-white hover:bg-[#D0624C] font-extrabold border border-[#E2725B] shadow-md text-base active:scale-95";
                  } else if (["+", "-", "*", "/", "(", ")", "%", "+/-"].includes(btn)) {
                    btnClass = "bg-[#FCF2EA] text-[#E2725B] hover:bg-[#F2E5DB] border border-[#EADAC9] font-bold text-base";
                  } else {
                    btnClass = "bg-white text-[#2D2825] hover:bg-orange-50 border border-[#EADAC9] font-black text-base active:scale-95";
                  }
                } else {
                  btnClass = (btn === "C" || btn === "CE" || btn === "⌫") ? "bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-250 dark:border-rose-500/30 hover:bg-rose-100 dark:hover:bg-rose-500/25 font-bold text-sm" :
                    btn === "=" ? "bg-emerald-500 text-black hover:bg-emerald-600 font-extrabold shadow-[0_0_12px_rgba(16,185,129,0.3)] text-base" :
                    ["+", "-", "*", "/", "(", ")", "%", "+/-"].includes(btn) ? "bg-slate-200 dark:bg-[#11141B] text-emerald-750 dark:text-emerald-400 hover:bg-slate-300 dark:hover:bg-slate-800 border border-slate-350 dark:border-slate-800 font-bold text-base" :
                    "bg-white dark:bg-slate-900 text-black dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 border-2 border-slate-350 dark:border-slate-700 shadow-md font-black text-base transform hover:scale-[1.02] active:scale-95";
                }
                return (
                  <button
                    key={btn}
                    onClick={() => handleCalcBtn(btn)}
                    className={`py-3 rounded-lg transition cursor-pointer select-none font-sans ${btnClass}`}
                  >
                    {btn}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Sub-tab: Currency Converter */}
        {activeSubTab === 'currency' && (
          <div id="smart-tool-currency" className="max-w-md mx-auto space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              
              {/* Value Input */}
              <div className="sm:col-span-5 space-y-1">
                <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">Base Amount</label>
                <div className="relative">
                  <input
                    type="number"
                    value={currencyAmount}
                    onChange={e => setCurrencyAmount(e.target.value)}
                    className="w-full bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 text-xs text-slate-850 dark:text-slate-100 font-mono focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                  />
                  <span className="absolute right-3 top-2.5 text-[10px] text-slate-400 dark:text-slate-500 uppercase font-bold">{fromCurrency}</span>
                </div>
              </div>

              {/* Swap action button */}
              <div className="sm:col-span-2 flex justify-center pt-4">
                <button
                  onClick={handleSwapCurrencies}
                  className="p-2.5 rounded-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-850 hover:border-emerald-500/30 text-emerald-600 dark:text-emerald-400 transition transform hover:rotate-180 duration-300 cursor-pointer"
                  title="Swap Currencies"
                >
                  <RefreshCw className="h-4 w-4" />
                </button>
              </div>

              {/* Targets selectors list */}
              <div className="sm:col-span-5 space-y-4">
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">From</label>
                    <select
                      value={fromCurrency}
                      onChange={e => setFromCurrency(e.target.value)}
                      className="w-full bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 rounded-xl px-2 py-2.5 text-xs text-slate-800 dark:text-slate-300 focus:outline-none cursor-pointer"
                    >
                      {Object.keys(rates).map(cur => (
                        <option key={cur} value={cur}>{cur}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">To</label>
                    <select
                      value={toCurrency}
                      onChange={e => setToCurrency(e.target.value)}
                      className="w-full bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-700 rounded-xl px-2 py-2.5 text-xs text-slate-800 dark:text-slate-300 focus:outline-none cursor-pointer"
                    >
                      {Object.keys(rates).map(cur => (
                        <option key={cur} value={cur}>{cur}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

            </div>

            {/* Results output panel */}
            <div className="bg-slate-50 dark:bg-[#0A0B0E] p-4 rounded-xl border border-slate-200 dark:border-slate-800 text-center font-mono space-y-3">
              <div>
                <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Live Mid-Market Exchange rate Conversion</span>
                <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                  {parseFloat(currencyAmount).toLocaleString()} {fromCurrency} = {getConvertedAmount()} {toCurrency}
                </div>
                <span className="text-[9px] text-slate-505 dark:text-slate-600 block mt-1">
                  1 {fromCurrency} ≈ {((rates[toCurrency] || 1) / (rates[fromCurrency] || 1)).toFixed(4)} {toCurrency}
                </span>
                
                <div className="flex justify-center pt-2.5 pb-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      const textToCopy = `${parseFloat(currencyAmount).toLocaleString()} ${fromCurrency} = ${getConvertedAmount()} ${toCurrency}`;
                      navigator.clipboard.writeText(textToCopy);
                      setCopiedConversion(true);
                      setTimeout(() => setCopiedConversion(false), 2000);
                    }}
                    className="px-3.5 py-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-bold text-[10px] uppercase tracking-wider rounded-lg transition border border-emerald-500/20 hover:border-emerald-500/40 flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedConversion ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-500 animate-pulse" />
                        <span>Result Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-emerald-500" />
                        <span>Copy Result</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800/60 flex flex-wrap gap-2 justify-between items-center text-[10px] text-slate-500">
                <span className="truncate">Rates update: {ratesUpdatedTime}</span>
                <button 
                  onClick={fetchRates}
                  disabled={isUpdatingRates}
                  className="px-2.5 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/30 text-emerald-600 dark:text-emerald-400 font-extrabold rounded-lg transition disabled:opacity-50 cursor-pointer flex items-center gap-1 shrink-0"
                >
                  <RefreshCw className={`w-3 h-3 ${isUpdatingRates ? 'animate-spin' : ''}`} />
                  {isUpdatingRates ? "Updating..." : "Refresh rates"}
                </button>
              </div>
            </div>

            <div className="pt-1.5 flex justify-center">
              <a 
                href={`https://www.xe.com/currencyconverter/convert/?Amount=${parseFloat(currencyAmount) || 100}&From=${fromCurrency}&To=${toCurrency}`}
                target="_blank" 
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-1.5 text-[10px] text-emerald-400 hover:text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 px-3 py-2.5 rounded-xl hover:bg-emerald-500/15 transition font-semibold"
                referrerPolicy="no-referrer"
              >
                <ExternalLink className="w-3 h-3" />
                Cross-Compare on XE.com External Converter
              </a>
            </div>
          </div>
        )}

        {/* Sub-tab: Advanced AI Bill Splitter */}
        {activeSubTab === 'splitter' && (
          <div id="smart-tool-splitter" className="space-y-6">
            {/* Disclaimer block - Goal 5 Requirement */}
            {showSplitterDisclaimer && (
              <div className="bg-amber-500/5 border border-amber-500/20 p-3.5 rounded-xl text-amber-400 text-xs flex items-start gap-2.5 justify-between">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="w-4.5 h-4.5 shrink-0 text-amber-500 mt-0.5" />
                  <div>
                    <p className="font-bold uppercase tracking-wider text-[9px] text-amber-400">Ephemeral Session Advisory</p>
                    <p className="text-[10px] text-slate-400 mt-0.5 leading-normal">
                      Receipt items, assigned friends, and split allocations inside this helper tool are stored in session-only memory. These values are not persisted to your permanent database cloud registry. Please draft logs or copy split receipt logs before closing the session.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowSplitterDisclaimer(false)}
                  className="text-slate-500 hover:text-slate-350 font-bold text-xs shrink-0 cursor-pointer self-start p-0.5"
                  title="Dismiss advice"
                >
                  ×
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
              
              {/* Matrix Control Left Col: Receipts capturing inputs and Friends Managers */}
              <div className="xl:col-span-4 space-y-4">
                
                {/* 1. Receipts scanning triggers */}
                <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 bg-white dark:bg-slate-900/30 space-y-3">
                  <label className="text-xs font-bold text-slate-800 dark:text-slate-300 block uppercase tracking-widest">Step 1: Receipt Photo Scan</label>
                  
                  {cameraActive ? (
                    <div className="space-y-2">
                      <div className="relative border border-emerald-500 rounded-xl overflow-hidden bg-black max-h-[180px] flex items-center justify-center">
                        <video ref={videoRef} className="w-full h-auto object-cover" autoPlay playsInline></video>
                        <canvas ref={canvasRef} className="hidden"></canvas>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={capturePhoto}
                          className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-black font-bold text-[10px] py-1.5 rounded-lg text-center cursor-pointer"
                        >
                          Snap Frame
                        </button>
                        <button
                          onClick={stopCamera}
                          className="px-2.5 bg-rose-500/10 text-rose-600 dark:text-rose-400 text-[10px] border border-rose-500/20 rounded-lg hover:bg-rose-500/20 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={startCamera}
                        className="py-2.5 px-3 bg-slate-50 dark:bg-[#0A0B0E] hover:bg-slate-100 dark:hover:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700/80 rounded-xl text-[10px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Camera className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> Use Camera
                      </button>
                      <label className="py-2.5 px-3 bg-slate-50 dark:bg-[#0A0B0E] hover:bg-slate-100 dark:hover:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700/80 rounded-xl text-[10px] font-bold flex items-center justify-center gap-1.5 cursor-pointer text-center" style={{ cursor: 'pointer' }}>
                        <span>Select Photo</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleLocalReceiptUpload}
                          className="hidden"
                        />
                      </label>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200 dark:border-slate-800/40">
                    <button
                      onClick={handleLoadExampleReceipt}
                      className="py-1.5 px-2 bg-slate-50 dark:bg-[#0A0B0E] hover:bg-slate-100 dark:hover:bg-emerald-500/10 text-slate-700 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 border border-slate-200 dark:border-slate-800 rounded-lg text-[9px] font-bold flex items-center justify-center gap-1 cursor-pointer transition uppercase tracking-wider"
                    >
                      <RefreshCw className="w-2.5 h-2.5 text-emerald-600 dark:text-emerald-400" /> Load Example
                    </button>
                    <button
                      onClick={handleClearSplitter}
                      className="py-1.5 px-2 bg-slate-55/10 dark:bg-[#0A0B0E] hover:bg-rose-500/10 text-rose-600 dark:text-slate-450 hover:text-rose-500 dark:hover:text-rose-450 border border-slate-200 dark:border-slate-800 rounded-lg text-[9px] font-bold flex items-center justify-center gap-1 cursor-pointer transition uppercase tracking-wider"
                    >
                      <Trash2 className="w-2.5 h-2.5 text-rose-650 dark:text-rose-400" /> Reset Empty
                    </button>
                  </div>

                  {scantStatus && (
                    <div className={`text-[11px] font-medium p-2.5 rounded-lg border flex items-start gap-2 ${
                      scantSuccess === "success"
                        ? "bg-emerald-500/15 border-emerald-500/20 text-emerald-400"
                        : scantSuccess === "error"
                        ? "bg-rose-500/10 border-rose-500/20 text-rose-450 font-bold animate-pulse"
                        : "bg-amber-500/10 border-amber-500/20 text-amber-400 font-semibold"
                    }`}>
                      {scantSuccess === "success" ? (
                        <CheckCircle className="w-3.5 h-3.5 shrink-0 text-emerald-400 mt-0.5" />
                      ) : scantSuccess === "error" ? (
                        <XCircle className="w-3.5 h-3.5 shrink-0 text-rose-400 mt-0.5" />
                      ) : (
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-500 mt-0.5" />
                      )}
                      <span>{scantStatus}</span>
                    </div>
                  )}
                </div>

                {/* 2. Friends roster session list */}
                <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 bg-white dark:bg-slate-900/30 space-y-3">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-300 block uppercase tracking-widest">Step 2: Friend List Manager</span>
                  
                  <form onSubmit={handleAddFriend} className="flex gap-1.5">
                    <input
                      type="text"
                      value={newFriend}
                      onChange={e => setNewFriend(e.target.value)}
                      placeholder="e.g. Samuel"
                      className="flex-1 bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-750 text-xs px-2.5 py-1.5 rounded-lg text-slate-850 dark:text-white focus:outline-none focus:border-emerald-500/50"
                    />
                    <button
                      type="submit"
                      className="bg-emerald-500 hover:bg-emerald-600 text-black font-bold px-2 rounded-lg text-xs cursor-pointer"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </form>

                  <div className="flex flex-wrap gap-1.5 max-h-[120px] overflow-y-auto pr-1">
                    {friends.map(f => (
                      <div
                        key={f}
                        className="flex items-center gap-1 text-[10px] font-bold py-1 px-2.5 bg-slate-50 dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 rounded-full"
                      >
                        <span>{f}</span>
                        {f !== "Me" && (
                          <button
                            onClick={() => handleRemoveFriend(f)}
                            className="text-rose-500 dark:text-rose-400 hover:text-rose-700 font-bold ml-1 cursor-pointer"
                          >
                            ×
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

              </div>

              {/* Dynamic Items-Friends Checklist Matrix Center */}
              <div className="xl:col-span-8 space-y-4">
                <div className="relative overflow-hidden border border-slate-200 dark:border-slate-800 rounded-xl p-4 bg-white/70 dark:bg-slate-900/15 space-y-3 overflow-x-auto shadow-xl">
                  {/* Glowing background circles for visual depth */}
                  <div className="absolute -right-16 -bottom-16 w-48 h-48 rounded-full bg-emerald-400/25 dark:bg-emerald-500/15 blur-2xl pointer-events-none z-0" />
                  <div className="absolute -left-16 -top-16 w-48 h-48 rounded-full bg-indigo-400/20 dark:bg-indigo-500/12 blur-2xl pointer-events-none z-0" />
                  <div className="absolute top-[30%] left-[40%] w-32 h-32 rounded-full bg-purple-400/15 dark:bg-purple-500/8 blur-xl pointer-events-none z-0" />

                  <div className="relative z-10 flex flex-col space-y-3">
                    <span className="text-xs font-bold text-slate-850 dark:text-slate-200 block uppercase tracking-widest px-4 pt-3">Step 3: Receipt Item Assignment Matrix</span>
                  
                  {/* Manually Add Item to Splitter */}
                  <div className="px-4 py-3 bg-slate-50 dark:bg-slate-950/40 rounded-xl border border-slate-200 dark:border-slate-850 m-4 space-y-2">
                    <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest block">Add custom receipt item</span>
                    <form onSubmit={handleAddReceiptItem} className="flex gap-2 items-center flex-wrap sm:flex-nowrap">
                      <input
                        type="text"
                        value={newItemName}
                        onChange={e => setNewItemName(e.target.value)}
                        placeholder="e.g. Garlic Naan"
                        className="flex-1 min-w-[120px] bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-750 text-xs px-2.5 py-1.5 rounded-lg text-slate-850 dark:text-white font-medium focus:outline-none focus:border-emerald-500/50"
                      />
                      <div className="relative w-28 shrink-0">
                        <span className="absolute left-2.5 top-2.5 text-[10px] font-mono text-slate-500">{currencySymbol}</span>
                        <input
                          type="number"
                          step="0.01"
                          value={newItemPrice}
                          onChange={e => setNewItemPrice(e.target.value)}
                          placeholder="0.00"
                          className="w-full bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-750 text-xs pl-8 pr-2.5 py-1.5 rounded-lg text-slate-850 dark:text-white font-mono focus:outline-none focus:border-emerald-500/50"
                        />
                      </div>
                      <button
                        type="submit"
                        className="bg-emerald-500 hover:bg-emerald-600 text-black font-extrabold text-xs px-3.5 py-1.5 rounded-lg cursor-pointer transition flex items-center gap-1 shrink-0"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Add Item</span>
                      </button>
                    </form>
                  </div>

                  {/* Desktop View Table */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300">
                      <thead className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-mono border-b border-slate-200 dark:border-slate-800/80">
                        <tr>
                          <th className="py-2.5 px-4 font-semibold">Item & Unit Cost</th>
                          <th className="py-2.5 px-4 font-semibold">Price</th>
                          <th className="py-2.5 px-4 font-semibold text-center">Split Assignment Checkbox Matrix</th>
                          <th className="py-2.5 px-4 font-semibold text-center w-12">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/40">
                        {receiptItems.length === 0 ? (
                          <tr>
                            <td colSpan={4} className="py-8 px-4 text-center text-slate-500 italic">
                              No items in the receipt yet. Fill out the "Add custom receipt item" form above, or try scanning/uploading a receipt image!
                            </td>
                          </tr>
                        ) : (
                          receiptItems.map((item, itemIdx) => (
                            <tr key={`${item.name}-${itemIdx}`} className="hover:bg-slate-50 dark:hover:bg-slate-900/30 transition">
                              <td className="py-3 px-4">
                                <span className="font-semibold text-slate-800 dark:text-slate-200">{item.name}</span>
                                <div className="text-[10px] text-slate-500 mt-0.5">
                                  {item.assignedTo.length > 0 
                                    ? `Shared by: ${item.assignedTo.join(", ")} (${currencySymbol} ${(item.price / item.assignedTo.length).toFixed(2)} each)` 
                                    : "❌ Not assigned to anyone yet"}
                                </div>
                              </td>
                              <td className="py-3 px-4 font-mono font-semibold text-slate-800 dark:text-slate-200">{currencySymbol} {item.price.toFixed(2)}</td>
                              <td className="py-3 px-4">
                                <div className="flex justify-center items-center gap-2">
                                  {friends.map(partner => {
                                    const checked = item.assignedTo.includes(partner);
                                    return (
                                      <button
                                        key={partner}
                                        onClick={() => toggleItemAssignment(itemIdx, partner)}
                                        className={`py-1.5 px-2.5 rounded-md border text-[10px] font-mono font-semibold flex items-center gap-1 cursor-pointer transition ${
                                          checked 
                                            ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-600 dark:text-emerald-400 font-bold" 
                                            : "bg-white dark:bg-[#0A0B0E] border-slate-200 dark:border-slate-800 text-slate-650 dark:text-slate-500 hover:text-slate-900 dark:hover:text-slate-300"
                                        }`}
                                        title={`Assign item to ${partner}`}
                                      >
                                        {checked ? <UserCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <div className="w-3 h-3 border border-slate-300 dark:border-slate-700 rounded-full" />}
                                        <span>{partner}</span>
                                      </button>
                                    );
                                  })}

                                  {/* Quick Everyone split shortcut */}
                                  <button
                                    onClick={() => splitWithAll(itemIdx)}
                                    className={`py-1.5 px-2 rounded-md border text-[10px] font-sans font-bold flex items-center gap-1 cursor-pointer transition active:scale-95 ${
                                      friends.every(f => item.assignedTo.includes(f))
                                        ? "bg-indigo-500/20 border-indigo-505/42 text-indigo-650 dark:text-indigo-400"
                                        : "bg-indigo-50 dark:bg-indigo-950/20 border-indigo-200 dark:border-indigo-900/40 text-indigo-655 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-900/30"
                                    }`}
                                    title="Toggle assign to everyone"
                                  >
                                    <Users className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                                    <span>Everyone</span>
                                  </button>
                                </div>
                              </td>
                              <td className="py-3 px-4 text-center">
                                <button
                                  onClick={() => handleRemoveReceiptItem(itemIdx)}
                                  className="p-1.5 text-rose-500 hover:text-rose-600 hover:bg-rose-500/10 rounded cursor-pointer transition"
                                  title="Delete Item"
                                >
                                  <Trash2 className="w-3.5 h-3.5 mx-auto" />
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile View Card Grid Stack: Optimized for touch targets & avoids squishing */}
                  <div className="block md:hidden space-y-3 px-2 pb-2">
                    {receiptItems.length === 0 ? (
                      <div className="py-8 px-4 text-center text-slate-500 italic border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                        No items in the receipt yet. Fill out the "Add custom receipt item" form above, or try scanning/uploading a receipt image!
                      </div>
                    ) : (
                      receiptItems.map((item, itemIdx) => {
                        const hasAssignees = item.assignedTo.length > 0;
                        return (
                          <div 
                            key={`${item.name}-${itemIdx}`} 
                            className="bg-white dark:bg-[#0A0B0E]/60 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 space-y-3"
                          >
                            <div className="flex justify-between items-start gap-2">
                              <div className="space-y-0.5">
                                <h4 className="font-bold text-xs text-slate-800 dark:text-slate-200">{item.name}</h4>
                                <span className="font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-md">{currencySymbol} {item.price.toFixed(2)}</span>
                              </div>
                              <button
                                onClick={() => handleRemoveReceiptItem(itemIdx)}
                                className="p-2 text-rose-500 hover:text-rose-600 bg-rose-50 dark:bg-rose-950/10 hover:bg-rose-100 dark:hover:bg-rose-950/30 rounded-lg cursor-pointer transition border border-rose-250/50 dark:border-rose-900/30"
                                title="Delete Item"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>

                            <div className="pt-2 border-t border-slate-100 dark:border-slate-800/60">
                              <div className="flex justify-between items-center mb-1.5">
                                <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest block">Assign to:</span>
                                <button
                                  type="button"
                                  onClick={() => splitWithAll(itemIdx)}
                                  className={`text-[9px] px-2 py-0.5 rounded border flex items-center gap-1 font-bold cursor-pointer transition active:scale-95 ${
                                    friends.every(f => item.assignedTo.includes(f))
                                      ? "bg-indigo-505/15 border-indigo-500/30 text-indigo-650 dark:text-indigo-400"
                                      : "bg-indigo-50 dark:bg-indigo-950/20 border-indigo-150 dark:border-indigo-900/30 text-indigo-650 dark:text-indigo-455 hover:bg-indigo-100 dark:hover:bg-indigo-950/30"
                                  }`}
                                >
                                  <Users className="w-2.5 h-2.5 text-indigo-500 dark:text-indigo-400" />
                                  <span>Everyone</span>
                                </button>
                              </div>
                              <div className="grid grid-cols-2 gap-2">
                                {friends.map(partner => {
                                  const checked = item.assignedTo.includes(partner);
                                  return (
                                    <button
                                      key={partner}
                                      onClick={() => toggleItemAssignment(itemIdx, partner)}
                                      className={`py-2.5 px-3 rounded-lg border text-[11px] font-mono font-bold flex items-center justify-center gap-1.5 cursor-pointer transition duration-150 ${
                                        checked 
                                          ? "bg-emerald-500/15 border-emerald-500/50 text-emerald-650 dark:text-emerald-450 font-extrabold shadow-[0_0_8px_rgba(16,185,129,0.1)]" 
                                          : "bg-white dark:bg-[#0A0B0E] border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-305"
                                      }`}
                                      title={`Toggle ${partner}`}
                                    >
                                      {checked ? <UserCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-105" /> : <div className="w-3.5 h-3.5 border border-slate-300 dark:border-slate-705 rounded-full" />}
                                      <span className="truncate">{partner}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                            
                            <div className="text-[10px] text-slate-700 dark:text-slate-400 bg-slate-50 dark:bg-slate-950/60 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-850/60 flex justify-between items-center">
                              <span>Per Person:</span>
                              <strong className={hasAssignees ? "text-emerald-600 dark:text-emerald-400 font-mono font-bold" : "text-rose-500"}>
                                {hasAssignees 
                                  ? `${currencySymbol} ${(item.price / item.assignedTo.length).toFixed(2)}` 
                                  : "❌ Unassigned"}
                              </strong>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Manual configuration of tax/discount totals */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 border-t border-slate-200 dark:border-slate-800/80 bg-slate-50 dark:bg-slate-900/30">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest block">Receipt Total Tax & Fees ({currencySymbol})</label>
                      <input
                        type="number"
                        step="0.01"
                        value={receiptTax}
                        onChange={e => setReceiptTax(parseFloat(e.target.value) || 0)}
                        className="w-full bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-750 text-xs px-2.5 py-1.5 rounded-lg text-slate-800 dark:text-slate-200 font-mono focus:outline-none focus:border-emerald-500/50"
                      />
                      <div className="flex gap-1 mt-1.5 bg-slate-100 dark:bg-slate-950 p-0.5 rounded-lg border border-slate-200 dark:border-slate-850">
                        <button
                          type="button"
                          onClick={() => setTaxSplitMode("proportional")}
                          className={`flex-1 py-1 text-[9px] font-bold uppercase tracking-wider rounded-md transition cursor-pointer ${
                            taxSplitMode === "proportional"
                              ? "bg-slate-250 dark:bg-slate-800 text-emerald-600 dark:text-emerald-400"
                              : "text-slate-500 hover:text-slate-350"
                          }`}
                        >
                          Proportional
                        </button>
                        <button
                          type="button"
                          onClick={() => setTaxSplitMode("equal")}
                          className={`flex-1 py-1 text-[9px] font-bold uppercase tracking-wider rounded-md transition cursor-pointer ${
                            taxSplitMode === "equal"
                              ? "bg-slate-255 dark:bg-slate-800 text-emerald-600 dark:text-emerald-400"
                              : "text-slate-500 hover:text-slate-350"
                          }`}
                        >
                          Split Equally
                        </button>
                      </div>
                    </div>
                    
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest block">Receipt Total Service Charge ({currencySymbol})</label>
                      <input
                        type="number"
                        step="0.01"
                        value={receiptServiceCharge}
                        onChange={e => setReceiptServiceCharge(parseFloat(e.target.value) || 0)}
                        className="w-full bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-750 text-xs px-2.5 py-1.5 rounded-lg text-slate-800 dark:text-slate-205 font-mono focus:outline-none focus:border-emerald-500/50"
                      />
                      <div className="flex gap-1 mt-1.5 bg-slate-100 dark:bg-slate-950 p-0.5 rounded-lg border border-slate-200 dark:border-slate-850">
                        <button
                          type="button"
                          onClick={() => setServiceChargeSplitMode("proportional")}
                          className={`flex-1 py-1 text-[9px] font-bold uppercase tracking-wider rounded-md transition cursor-pointer ${
                            serviceChargeSplitMode === "proportional"
                              ? "bg-slate-250 dark:bg-slate-800 text-emerald-600 dark:text-emerald-400"
                              : "text-slate-500 hover:text-slate-350"
                          }`}
                        >
                          Proportional
                        </button>
                        <button
                          type="button"
                          onClick={() => setServiceChargeSplitMode("equal")}
                          className={`flex-1 py-1 text-[9px] font-bold uppercase tracking-wider rounded-md transition cursor-pointer ${
                            serviceChargeSplitMode === "equal"
                              ? "bg-slate-255 dark:bg-slate-800 text-emerald-600 dark:text-emerald-400"
                              : "text-slate-500 hover:text-slate-350"
                          }`}
                        >
                          Split Equally
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest block">Receipt Total Discounts / Vouchers ({currencySymbol})</label>
                      <input
                        type="number"
                        step="0.01"
                        value={receiptDiscount}
                        onChange={e => setReceiptDiscount(parseFloat(e.target.value) || 0)}
                        className="w-full bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-750 text-xs px-2.5 py-1.5 rounded-lg text-slate-850 dark:text-slate-200 font-mono focus:outline-none focus:border-emerald-500/50"
                      />
                      <span className="text-[9px] text-slate-500 block mt-2 text-center italic">Applied using proportional discount rate weight</span>
                    </div>
                  </div>
                  
                  </div> {/* Closes relative z-10 wrapper */}
                </div>
              </div>

            </div>

            {/* Split Breakdown Outcomes Summary Table */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
              <div className="bg-white dark:bg-[#0A0B0E] border border-slate-200 dark:border-slate-800 p-4 rounded-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div className="space-y-1">
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-205 uppercase tracking-wider">Dynamic owes sum breakdown</p>
                  <p className="text-[10px] text-slate-500">
                    Each person pays their designated item subtotal + a {taxSplitMode === "equal" ? "equal (flat split)" : "proportional (%)"} share of the {currencySymbol} {receiptTax} tax + {serviceChargeSplitMode === "equal" ? "equal (flat split)" : "proportional (%)"} share of the {currencySymbol} {receiptServiceCharge} service charge minus a proportional discount of the {currencySymbol} {receiptDiscount} discount.
                  </p>
                </div>
                
                <button
                  onClick={handleCopyToClipboard}
                  className="bg-emerald-500 hover:bg-emerald-600 font-bold text-black text-xs py-2 px-4 rounded-xl transition flex items-center gap-1.5 shadow-lg shrink-0 cursor-pointer"
                >
                  {copiedText ? <Check className="w-4 h-4 text-black" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedText ? "Copied clipboard!" : "Copy Shareable WhatsApp Receipt"}</span>
                </button>
              </div>

              {/* Grid of Friends debts */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-6">
                {friends.map(partner => {
                  const bObj = breakdown[partner];
                  const hasOwes = bObj && bObj.total > 0;
                  return (
                    <div
                      key={partner}
                      className={`relative bg-slate-50 dark:bg-[#0A0B0E] p-6 rounded-2xl border transition duration-300 flex flex-col justify-between ${
                        hasOwes 
                          ? "border-slate-200 dark:border-slate-800 shadow-[0_12px_24px_-10px_rgba(0,0,0,0.1)] dark:shadow-[0_12px_24px_-10px_rgba(0,0,0,0.6)] hover:border-emerald-500/30" 
                          : "border-slate-200 dark:border-slate-850 opacity-40 border-dashed animate-none"
                      }`}
                    >
                      {/* Decorative serrated receipt top edge for active ones */}
                      {hasOwes && (
                        <div className="absolute top-0 inset-x-0 h-1 bg-[radial-gradient(circle,transparent_40%,#e2e8f0_45%)] dark:bg-[radial-gradient(circle,transparent_40%,#11141B_45%)] bg-[length:8px_8px] bg-repeat-x pointer-events-none" />
                      )}

                      <div className="space-y-4">
                        {/* Receipt Header */}
                        <div className="flex justify-between items-center pb-2 border-b border-slate-205 dark:border-slate-800/40">
                          <div>
                            <span className="text-[9px] uppercase font-mono tracking-widest text-slate-500 block">Statement For</span>
                            <span className="font-bold text-sm text-slate-800 dark:text-slate-100 uppercase tracking-wide">{partner}</span>
                          </div>
                          {hasOwes ? (
                            <span className="text-[9px] font-mono uppercase bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full font-bold">
                              Owes Share
                            </span>
                          ) : (
                            <span className="text-[9px] font-mono uppercase bg-slate-100 dark:bg-slate-900 text-slate-500 dark:text-slate-600 border border-slate-200 dark:border-slate-850 px-2 py-0.5 rounded-full">
                              Settle
                            </span>
                          )}
                        </div>

                        {/* Grand Total display */}
                        <div className="py-2">
                          <span className="text-[9px] uppercase font-mono tracking-widest text-slate-500 block mb-0.5">Amount Owed</span>
                          <span className={`text-2xl font-black font-mono tracking-tight block ${hasOwes ? "text-emerald-650 dark:text-emerald-400" : "text-slate-400 dark:text-slate-600"}`}>
                            {currencySymbol} {hasOwes ? bObj.total.toFixed(useDecimals ? 2 : 0) : (useDecimals ? "0.00" : "0")}
                          </span>
                        </div>

                        {/* Perforated Divider */}
                        <div className="border-t border-dashed border-slate-200 dark:border-slate-800 my-2" />

                        {/* Invoice Items Block */}
                        <div className="space-y-1.5">
                          <span className="text-[9px] uppercase font-mono tracking-widest text-slate-500 block font-bold mb-1">Itemized Allocations</span>
                          {hasOwes ? (
                            <div className="max-h-[140px] overflow-y-auto space-y-1.5 pr-1 scrollbar-thin">
                              {bObj.itemsList.map((itemStr, sidx) => {
                                // Dynamic inline parsed item list layout helper
                                const trimmed = itemStr.replace(/^•\s*/, '');
                                const openParenIdx = trimmed.indexOf(' (');
                                if (openParenIdx !== -1) {
                                  const name = trimmed.substring(0, openParenIdx);
                                  const details = trimmed.substring(openParenIdx + 2, trimmed.length - 1);
                                  
                                  const containsMetaSeparator = details.includes(' - ');
                                  const pricePart = containsMetaSeparator ? details.split(' - ')[0] : details;
                                  const metaPart = containsMetaSeparator ? details.split(' - ')[1] : null;

                                  return (
                                    <div key={sidx} className="flex justify-between items-start gap-2 py-1.5 border-b border-slate-150 dark:border-slate-850 last:border-0 font-sans">
                                      <div className="min-w-0 flex-1">
                                        <span className="text-[11px] text-slate-700 dark:text-slate-300 font-semibold block truncate leading-tight">{name}</span>
                                        {metaPart && (
                                          <span className="text-[9px] text-slate-400 dark:text-slate-500 block leading-normal truncate">{metaPart}</span>
                                        )}
                                      </div>
                                      <span className="text-[11px] font-mono font-bold text-slate-600 dark:text-slate-300 shrink-0 whitespace-nowrap">
                                        {pricePart}
                                      </span>
                                    </div>
                                  );
                                }
                                return (
                                  <div key={sidx} className="text-[11px] text-slate-600 dark:text-slate-300 py-1 border-b border-slate-150 dark:border-slate-850 last:border-0 leading-normal font-sans">
                                    {trimmed}
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <span className="text-slate-500 dark:text-slate-600 text-[10px] italic block py-2">No personal items allocated to this user.</span>
                          )}
                        </div>

                        {/* Perforated Divider */}
                        {hasOwes && <div className="border-t border-dashed border-slate-800 my-2" />}

                        {/* Adjustments Math table */}
                        {hasOwes && (
                          <div className="space-y-1.5 pt-1 text-[10px] font-sans">
                            <div className="flex justify-between text-slate-500">
                              <span>Item Subtotal:</span>
                              <span className="font-mono text-slate-300">{currencySymbol} {bObj.subtotal.toFixed(useDecimals ? 2 : 0)}</span>
                            </div>
                            {bObj.taxShare > 0 && (
                              <div className="flex justify-between text-slate-500">
                                <span className="truncate">Tax ({taxSplitMode === "equal" ? "Equal" : "Proportional"}):</span>
                                <span className="font-mono text-amber-500/80">+{currencySymbol} {bObj.taxShare.toFixed(useDecimals ? 2 : 0)}</span>
                              </div>
                            )}
                            {bObj.serviceChargeShare > 0 && (
                              <div className="flex justify-between text-slate-500">
                                <span className="truncate">Svc. Charge ({serviceChargeSplitMode === "equal" ? "Equal" : "Proportional"}):</span>
                                <span className="font-mono text-amber-500/80">+{currencySymbol} {bObj.serviceChargeShare.toFixed(useDecimals ? 2 : 0)}</span>
                              </div>
                            )}
                            {bObj.discountShare > 0 && (
                              <div className="flex justify-between text-slate-500">
                                <span className="truncate">Discount (Proportional):</span>
                                <span className="font-mono text-rose-450">-{currencySymbol} {bObj.discountShare.toFixed(useDecimals ? 2 : 0)}</span>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>
        )}

      </div>
    </div>
  );
}
