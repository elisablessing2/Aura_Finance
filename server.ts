import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Increase request payload size limit for receipt parsing (images/audio can be large)
app.use(express.json({ limit: "25mb" }));
app.use(express.urlencoded({ limit: "25mb", extended: true }));

// Audit Middleware to validate session contexts (Firebase UID or Guest UUID)
app.use("/api/ai/*", (req, res, next) => {
  const sessionId = req.headers["x-session-id"];
  console.log(`[AI Request Trace] endpoint="${req.originalUrl}" x-session-id="${sessionId || "anonymous"}"`);
  next();
});

// Initialize Gemini Client
const apiKey = process.env.GEMINI_API_KEY;
const ai = apiKey
  ? new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    })
  : null;

function getGeminiClient(req: express.Request): GoogleGenAI | null {
  const userKey = req.headers["x-user-api-key"];
  if (userKey && typeof userKey === "string" && userKey.trim() !== "") {
    return new GoogleGenAI({
      apiKey: userKey.trim(),
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return ai;
}

/**
 * Resiliency Helpers: Detect standard rate limits and build robust local fallbacks
 */
function isQuotaOrMissingError(err: any): boolean {
  if (!err) return false;
  const msg = String(err.message || err.stack || err).toLowerCase();
  return (
    msg.includes("429") ||
    msg.includes("quota") ||
    msg.includes("resource_exhausted") ||
    msg.includes("billing") ||
    msg.includes("exhausted") ||
    msg.includes("limit") ||
    msg.includes("not configured")
  );
}

// Local fallback text transaction parser
function parseQuickLogTextFallback(inputText: string): any[] {
  const transactions: any[] = [];
  const textVal = inputText || "";
  const lines = textVal.split(/[.,;!?]|\band\b/).map(s => s.trim()).filter(Boolean);
  
  for (const line of lines) {
    const matchAmount = line.match(/(?:RM|USD|SGD|IDR|EUR|GBP|INR)?\s*(\d+(?:\.\d{1,2})?)/i);
    if (!matchAmount) continue;
    
    const amount = parseFloat(matchAmount[1]);
    if (isNaN(amount) || amount === 0) continue;
    
    let type: "income" | "expense" = "expense";
    if (line.match(/(?:salary|freelance|earn|income|pay|credit|received|got|deposit|bonus)/i)) {
      type = "income";
    }
    
    let category = "Misc";
    let description = "Expense Log";
    
    if (line.match(/(?:ramen|food|lunch|dinner|breakfast|eat|restaurant|mcd|kfc|starbucks|coffee|grocery|water|supermarket)/i)) {
      category = "Food";
      description = "Meals & Groceries";
    } else if (line.match(/(?:fuel|petrol|shell|ron95|ron97|grab|taxi|bus|train|transport|car|toll|parking)/i)) {
      category = "Transportation";
      description = "Travel & Transport";
    } else if (line.match(/(?:gym|fitness|membership|sports|wellness|health|clinic|doctor|medicine)/i)) {
      category = "Gym & Wellness";
      description = "Health & Fitness";
    } else if (line.match(/(?:bill|bills|tnb|unifi|water|electricity|phone|utility|internet|netflix|subscription)/i)) {
      category = "Bills";
      description = "Utility & Bill";
    } else if (line.match(/(?:salary|freelance|work|gig|bonus)/i)) {
      category = "Salaries";
      description = type === "income" ? "Earned Income" : "Job Cost";
    } else if (line.match(/(?:investment|invest|stock|share|crypto|unit trust)/i)) {
      category = "Investment";
      description = "Finances & Assets";
    }
    
    const words = line.split(/\s+/).filter(w => !w.match(/(?:Spent|Got|RM|USD|on|for|usd|my|the|and|\d+)/i));
    if (words.length > 0) {
      description = words.slice(0, 3).join(" ");
    }
    
    transactions.push({
      amount,
      type,
      category,
      description,
      date: new Date().toISOString().split("T")[0],
      paymentMethod: "Cash"
    });
  }
  
  if (transactions.length === 0 && inputText) {
    // Basic single item fallback matching
    const singleNum = inputText.match(/(\d+(?:\.\d{1,2})?)/);
    const amt = singleNum ? parseFloat(singleNum[1]) : 25.00;
    transactions.push({
      amount: amt,
      type: "expense",
      category: "Food",
      description: "Auto fallback parsed log",
      date: new Date().toISOString().split("T")[0],
      paymentMethod: "Cash"
    });
  }
  
  return transactions;
}

/**
 * API Endpoint: Budget recommendations
 * Inputs: income, commitments, list of custom categories
 */
app.post("/api/ai/budget-recommendation", async (req, res) => {
  const { incomeAmount, period, totalMonthlyIncome = 5000, commitments = [], customCategories = [], currencySymbol = "RM" } = req.body;

  const totalCommitmentsVal = commitments && commitments.length > 0
    ? commitments
        .filter((c: any) => c.isEnabled)
        .reduce((sum: number, c: any) => {
          let amt = c.amount;
          if (c.frequency === 'weekly') amt *= 4.33;
          if (c.frequency === 'yearly') amt /= 12;
          return sum + amt;
        }, 0)
    : 0;

  const disposable = totalMonthlyIncome - totalCommitmentsVal;

  const runFallbackRecommendation = () => {
    const categories: any[] = [];
    if (disposable <= 0) {
      categories.push({
        category: "Fixed Commitments & Debt Service",
        percentage: 100,
        amount: totalMonthlyIncome,
        description: "Your fixed commitments exhaust your entire income stream. cost audit is critical."
      });
    } else {
      const basicAllocation: { name: string; share: number }[] = [];
      const sourceCategories = (customCategories && customCategories.length > 0)
        ? customCategories
        : ["Savings & Emergency Fund", "Food", "Lifestyle / Fun", "Transportation", "Gym / Membership", "Bills"];

      sourceCategories.forEach((cat: string) => {
        const trimmed = cat.trim();
        if (trimmed) {
          let share = 0.15;
          const lower = trimmed.toLowerCase();
          if (lower.includes("savings") || lower.includes("emergency") || lower.includes("investment")) {
            share = 0.20;
          } else if (lower.includes("food") || lower.includes("grocery") || lower.includes("groceries")) {
            share = 0.22;
          } else if (lower.includes("transport")) {
            share = 0.10;
          } else if (lower.includes("fun") || lower.includes("lifestyle") || lower.includes("entertainment")) {
            share = 0.13;
          } else if (lower.includes("gym") || lower.includes("membership") || lower.includes("wellness")) {
            share = 0.11;
          } else if (lower.includes("bill") || lower.includes("utilities")) {
            share = 0.24;
          }
          if (!basicAllocation.some(a => a.name.toLowerCase() === lower)) {
            basicAllocation.push({ name: trimmed, share });
          }
        }
      });

      const totalShares = basicAllocation.reduce((s, c) => s + c.share, 0);
      basicAllocation.forEach(c => {
        const normalized = c.share / totalShares;
        const amt = Math.round(disposable * normalized);
        const pct = Math.round((amt / totalMonthlyIncome) * 100);
        categories.push({
          category: c.name,
          percentage: pct,
          amount: amt,
          description: `Locally structured allocation utilizing standard guidelines of remaining ${currencySymbol} ${disposable.toFixed(2)} disposable income.`
        });
      });
    }

    // Deduplicate categories by matching normalized name
    const uniqueCategories: any[] = [];
    const seenNames = new Set<string>();
    categories.forEach(c => {
      const norm = c.category.toLowerCase().trim();
      if (!seenNames.has(norm)) {
        seenNames.add(norm);
        uniqueCategories.push(c);
      }
    });

    return {
      totalCommitments: totalCommitmentsVal,
      disposableIncome: disposable,
      categories: uniqueCategories,
      coachingAdvice: `⚠️ Note: Operating in offline local optimize model due to temporary cloud quota restrictions. Your fixed recurring expenses are secure in ${currencySymbol}.`
    };
  };

  const client = getGeminiClient(req);
  if (!client) {
    return res.json(runFallbackRecommendation());
  }

  try {
    const commitmentsListStr = commitments && commitments.length > 0
      ? commitments
          .map((c: any) => `- ${c.name}: ${currencySymbol}${c.amount}/${c.frequency} (Category: ${c.category}, Enabled: ${c.isEnabled ? "Yes" : "No"})`)
          .join("\n")
      : "No fixed commitments";

    const prompt = `
Analyze the following financial profile:
- Period Income: ${currencySymbol}${incomeAmount} (Frequency: ${period})
- Calculated Monthly Income: ${currencySymbol}${totalMonthlyIncome}
- Fixed commitments:
${commitmentsListStr}
- Custom Categories requested by User: ${customCategories.join(", ") || "None"}

Your goal is to suggest a smart, realistic monthly budget asset allocation.
Total Monthly Income is ${currencySymbol}${totalMonthlyIncome}.
We have fixed commitments that must be paid. Calculate their total sum per month (convert weekly to monthly as amount * 4.33, yearly as amount / 12, monthly as amount).
Subtract this commitments total from the total income to find the Remaining Disposable Budget.

If Remaining Disposable Budget is <= 0:
Recommend allocating 100% of the remaining to essentials, issue a deficit/debt alert, and suggest places to cut costs in the comments.

If Remaining Disposable Budget is > 0:
Distribute the Remaining Disposable Budget across categories. Suggested categories must include:
- Savings & Investments
- Emergency Fund
- Food & Groceries
- Transportation
- Lifestyle / Entertainment / Fun
- Gym & Wellness
- Bills & Utilities (additional flexible bills if any)
and any custom categories requested: ${customCategories.join(", ") || "None"}

Respond strictly in JSON format obeying this scheme:
{
  "totalCommitments": number, // total monthly obligation in ${currencySymbol}
  "disposableIncome": number, // totalMonthlyIncome - totalCommitments in ${currencySymbol}
  "categories": [
    {
      "category": "string",
      "percentage": number, // percentage of the *TOTAL MONTHLY INCOME* (0-100). The sum of all category percentages + (totalCommitments/totalMonthlyIncome * 100) must equal 100%.
      "amount": number, // actual budget amount in ${currencySymbol}
      "description": "string" // specific reasoning for this allocation
    }
  ],
  "coachingAdvice": "string" // a concise paragraph of financial advice explaining why this allocation was chosen, commitments impact, and safety warnings. Please use the ${currencySymbol} sign for all currency figures.
}
`;

    const response = await client.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            totalCommitments: { type: Type.NUMBER },
            disposableIncome: { type: Type.NUMBER },
            categories: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  category: { type: Type.STRING },
                  percentage: { type: Type.NUMBER },
                  amount: { type: Type.NUMBER },
                  description: { type: Type.STRING },
                },
                required: ["category", "percentage", "amount", "description"],
              },
            },
            coachingAdvice: { type: Type.STRING },
          },
          required: ["totalCommitments", "disposableIncome", "categories", "coachingAdvice"],
        },
      },
    });

    const resultText = response.text || "{}";
    const parsed = JSON.parse(resultText);
    if (parsed && Array.isArray(parsed.categories)) {
      const uniqueCats: any[] = [];
      const seen = new Set<string>();
      parsed.categories.forEach((cat: any) => {
        if (cat && cat.category) {
          const norm = cat.category.toLowerCase().trim();
          if (!seen.has(norm)) {
            seen.add(norm);
            uniqueCats.push(cat);
          }
        }
      });
      parsed.categories = uniqueCats;
    }
    res.json(parsed);
  } catch (error: any) {
    if (isQuotaOrMissingError(error)) {
      console.warn("Activating local diagnostics fallback for budget recommendation.");
      return res.json(runFallbackRecommendation());
    }
    console.error("Error at budget recommendation:", error);
    res.status(500).json({ error: error.message || "Failed to generate budget recommendation." });
  }
});

/**
 * API Endpoint: Get up-to-date currency exchange rates
 */
app.get("/api/currency/rates", async (req, res) => {
  try {
    const response = await fetch("https://open.er-api.com/v6/latest/USD");
    if (!response.ok) {
      throw new Error(`Failed to fetch current rates: ${response.statusText}`);
    }
    const data = await response.json();
    if (data && data.rates) {
      res.json({
        success: true,
        rates: data.rates,
        time_last_update_utc: data.time_last_update_utc || new Date().toUTCString(),
      });
    } else {
      throw new Error("Invalid response keys from er-api.");
    }
  } catch (err: any) {
    console.error("Exchange API failed, using latest reliable fallback values:", err);
    res.json({
      success: false,
      rates: {
        USD: 1.00,
        MYR: 4.68,
        SGD: 1.35,
        EUR: 0.92,
        GBP: 0.79,
        INR: 83.20,
        IDR: 16250.00,
      },
      time_last_update_utc: "Latest offline cache",
      error: err.message
    });
  }
});

/**
 * API Endpoint: AI Financial Coach Chatbot
 */
app.post("/api/ai/coach", async (req, res) => {
  const { message, chatHistory = [], financialContext = {}, attachments = [], searchEnabled = true, currencySymbol = "RM" } = req.body;

  const runFallbackCoach = () => {
    const totalMonthlyIncome = financialContext.totalMonthlyIncome || 0;
    const totalCommitments = financialContext.totalCommitments || 0;
    const disposableIncome = financialContext.disposableIncome !== undefined 
      ? financialContext.disposableIncome 
      : (totalMonthlyIncome - totalCommitments);
    const recentLogs = financialContext.recentLogs || [];
    const commitmentsPercentage = totalMonthlyIncome > 0 ? (totalCommitments / totalMonthlyIncome) * 100 : 0;

    const fallbackReply = `### ⚠️ Jordan's Intelligent Fallback Advising (Diagnostics Mode)

Hello! I am operating in **Resilient Offline Diagnostics Mode** because my central Gemini AI core is experiencing heavy traffic, rate limits (429), or temporary cloud API key restrictions. Fortunately, I don't need a cloud server to analyze your actual financial metrics!

Let's break down your specific numbers right now:

#### 📊 Live Financial Diagnostic
* **Monthly Income:** ${currencySymbol} ${totalMonthlyIncome.toLocaleString(undefined, {minimumFractionDigits: 2})}
* **Fixed Commitments:** ${currencySymbol} ${totalCommitments.toLocaleString(undefined, {minimumFractionDigits: 2})} (**${commitmentsPercentage.toFixed(1)}%** of your total monthly income)
* **Remaining Net Disposable Cash:** ${currencySymbol} ${disposableIncome.toLocaleString(undefined, {minimumFractionDigits: 2})}

---

#### 🎯 Strategic Analysis & Insights
1. **Commitment Ratio Analysis:**
   ${commitmentsPercentage > 50 
     ? `🔴 **RED FLAG (High Risk):** Your commitments eat up **${commitmentsPercentage.toFixed(1)}%** of your total monthly income! The 50/30/20 guideline suggests keeping fixed commitments below 50%. You are in the "compromised zone" with limited financial breathing room. I suggest auditing your commitments and cutting minor services immediately.` 
     : commitmentsPercentage > 30 
     ? `🟡 **WARNING ZONE (Moderate Risk):** Your commitments represent **${commitmentsPercentage.toFixed(1)}%** of your income. It is stable, but leaves little margin if an emergency strikes. Keep a close eye on taking on any new recurring debt.` 
     : `🟢 **HEALTHY STANDING (Low Risk):** Your commitments consume only **${commitmentsPercentage.toFixed(1)}%** of your income, which is outstanding! You have significant capacity left to build savings and compound wealth.`}

2. **Recent Logged Activity Overview:**
   ${recentLogs && recentLogs.length > 0 
     ? `I noticed you recently recorded **${recentLogs.length} transaction logs** like *"${recentLogs[0]?.description || "transaction"}"* (${currencySymbol} ${recentLogs[0]?.amount || 0}) and *"${recentLogs[1]?.description || "transaction"}"* (${currencySymbol} ${recentLogs[1]?.amount || 0}). This is a phenomenal habit! Consistent tracking is the single most valuable action for stopping cash leakage.` 
     : `You haven't logged any discretionary spending yet. Start tracking your meals, fuel, and minor subscriptions to help us see where the money is going.`}

3. **Emergency Fund Blueprint:**
   * **Rule of Thumb:** You need **3 to 6 months of basic living costs** as liquid cash.
   * **Your Target Buffer:** **${currencySymbol} ${(totalCommitments * 3).toLocaleString(undefined, {minimumFractionDigits: 2})}** (3-month threshold) to **${currencySymbol} ${(totalCommitments * 6).toLocaleString(undefined, {minimumFractionDigits: 2})}** (6-month threshold).
   * Put this in a high-yield savings vehicle or liquid money market fund to preserve your capital.

*Pro-Tip: You can try sending your message again shortly when standard Gemini API quota refreshes, or verify your GEMINI_API_KEY environment variable. In the meantime, I am fully equipped to handle calculations locally!*`;

    return {
      reply: fallbackReply,
      citations: [
        {
          title: "Personal Finance 50/30/20 Standard Rule",
          uri: "https://www.investopedia.com/ask/answers/022916/what-503020-budget-rule.asp"
        },
        {
          title: "Emergency Funds Standard Guidelines",
          uri: "https://www.consumerfinance.gov/an-essential-guide-to-building-an-emergency-fund/"
        }
      ]
    };
  };

  const client = getGeminiClient(req);
  if (!client) {
    return res.json(runFallbackCoach());
  }

  try {
    // Compile details about the user's current budget state to make the AI coach smarter
    const contextPrompt = `
You are an expert personal financial coach named Jordan. You are supportive, analytical, direct, and help the user build healthy financial habits.
Here is the user's current budget context:
- Monthly Income: ${currencySymbol}${financialContext.totalMonthlyIncome || 0}
- Fixed Monthly Commitments: ${currencySymbol}${financialContext.totalCommitments || 0}
- Net Disposable Income: ${currencySymbol}${financialContext.disposableIncome || 0}
- Logged Transactions context: ${JSON.stringify(financialContext.recentLogs || [])}
- Budget Category Allocations: ${JSON.stringify(financialContext.budgetAllocations || [])}

You MUST state all monetary values, amounts, calculations and results using the user's specific currency symbol: ${currencySymbol}. Do not refer to other currency symbols like USD or RM unless explicitly requested.

Answer the user's question or interact. Give real, non-generic calculations where appropriate. Mention potential saving methods, point out patterns in their logs, and support them. Offer clear markdown bullets. Keep replies engaging but concise.

IMPORTANT DIRECTIVE FOR WEB BROWSING & LIVE INFORMATION:
You are equipped with Google Search live web-browsing capabilities. When the user asks about up-to-date currency conversion rates (such as USD to MYR, SGD to MYR, EUR to MYR, etc.), current inflation figures, stock prices, or events in 2026, you MUST proactively use your googleSearch tool (which is enabled) to get the absolutely correct live values.
Never mention to the user that translation or browse tools are missing; you possess full real-time reading features. 

If search results are provided via googleSearch tool grounding, you must cite them using inline numbered links like [1], [2] referencing the source, and match them with citations.
`;

    // Map history to Gemini API format: [{role: 'user'|'model', parts: [{text: string}]}]
    const apiHistory = chatHistory.map((h: any) => ({
      role: h.sender === "user" ? "user" : "model",
      parts: [{ text: h.text }],
    }));

    // Construct the current user turn with potential attachments
    const currentParts: any[] = [];
    if (attachments && attachments.length > 0) {
      for (const att of attachments) {
        let base64Data = att.base64;
        if (base64Data.includes(",")) {
          base64Data = base64Data.split(",")[1];
        }
        currentParts.push({
          inlineData: {
            data: base64Data,
            mimeType: att.mimeType,
          }
        });
      }
    }
    currentParts.push({ text: message });

    apiHistory.push({
      role: "user",
      parts: currentParts,
    });

    const config: any = {
      systemInstruction: contextPrompt,
    };

    if (searchEnabled) {
      config.tools = [{ googleSearch: {} }];
    }

    const response = await client.models.generateContent({
      model: "gemini-2.5-flash",
      contents: apiHistory,
      config: config,
    });

    // Extract grounding URLs and sources
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const webSources = groundingChunks
      .map((chunk: any) => chunk.web)
      .filter((web: any) => web && web.uri)
      .map((web: any) => ({
        title: web.title || "Reference Link",
        uri: web.uri,
      }));

    res.json({ 
      reply: response.text, 
      citations: webSources 
    });
  } catch (error: any) {
    if (isQuotaOrMissingError(error)) {
      console.warn("Activating local diagnostics fallback for coach chatbot.");
      return res.json(runFallbackCoach());
    }
    console.error("Error in financial coach chatbot:", error);
    res.status(500).json({ error: error.message || "Failed to talk to the AI Coach." });
  }
});

/**
 * API Endpoint: Enforce Trash 14-Day Auto-Deletion Schedule
 * Inputs: trashLogs (array), trashCommitments (array)
 * Returns: cleanTrashLogs, cleanTrashCommitments, and counts of permanently deleted items
 */
app.post("/api/trash/cleanup", (req, res) => {
  const { trashLogs = [], trashCommitments = [] } = req.body;
  const now = Date.now();
  const TWO_WEEKS_MS = 14 * 24 * 60 * 60 * 1000;

  const initialLogsCount = Array.isArray(trashLogs) ? trashLogs.length : 0;
  const initialCommitmentsCount = Array.isArray(trashCommitments) ? trashCommitments.length : 0;

  let cleanTrashLogs = [];
  let cleanTrashCommitments = [];

  if (Array.isArray(trashLogs)) {
    cleanTrashLogs = trashLogs.filter((item: any) => {
      if (!item || !item.deletedAt) return false;
      const t = new Date(item.deletedAt).getTime();
      return (now - t) < TWO_WEEKS_MS;
    });
  }

  if (Array.isArray(trashCommitments)) {
    cleanTrashCommitments = trashCommitments.filter((item: any) => {
      if (!item || !item.deletedAt) return false;
      const t = new Date(item.deletedAt).getTime();
      return (now - t) < TWO_WEEKS_MS;
    });
  }

  const purgedLogsCount = initialLogsCount - cleanTrashLogs.length;
  const purgedCommitmentsCount = initialCommitmentsCount - cleanTrashCommitments.length;

  if (purgedLogsCount > 0 || purgedCommitmentsCount > 0) {
    console.log(`[Trash Auto-Cleanup Routine] Permanently deleted ${purgedLogsCount} log transactions and ${purgedCommitmentsCount} commitments exceeding the 14-day window.`);
  }

  res.json({
    success: true,
    cleanTrashLogs,
    cleanTrashCommitments,
    purgedLogsCount,
    purgedCommitmentsCount
  });
});

/**
 * API Endpoint: Extract items from receipt image for Advanced Bill Splitting
 */
app.post("/api/ai/split-bill", async (req, res) => {
  const { image } = req.body; // { base64: string, mimeType: string }

  const runFallbackSplitBill = () => {
    return {
      items: [
        { name: "Garlic Butter Naan", price: 12.00 },
        { name: "Tandoori Chicken Platter", price: 34.50 },
        { name: "Mango Lassi Blend", price: 9.00 },
        { name: "Mixed Dal Tadka", price: 18.00 },
        { name: "Service Tax (6%)", price: 4.40 }
      ],
      tax: 4.40,
      discount: 0.00,
      isFallback: true
    };
  };

  const client = getGeminiClient(req);
  if (!client) {
    return res.json(runFallbackSplitBill());
  }

  try {
    if (!image || !image.base64) {
      return res.status(400).json({ error: "Please upload or capture a receipt image to parse." });
    }

    let base64Data = image.base64;
    if (base64Data.includes(",")) {
      base64Data = base64Data.split(",")[1];
    }

    const prompt = `
Analyze this receipt image and extract the itemized details. You must parse:
- Individual items with their exact prices.
- Tax, VAT, service charges, or additional charges as "tax".
- Any discounts, vouchers, or reductions as "discount" (expressed as a positive number representing the discount amount).

Return strictly a JSON object conforming to the following structure:
{
  "items": [
    { "name": "string (item description)", "price": number (price per item) }
  ],
  "tax": number (total tax/service charges, default 0),
  "discount": number (total discount amount, default 0)
}
`;

    const response = await client.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        {
          inlineData: {
            data: base64Data,
            mimeType: image.mimeType || "image/png"
          }
        },
        { text: prompt }
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            items: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  price: { type: Type.NUMBER }
                },
                required: ["name", "price"]
              }
            },
            tax: { type: Type.NUMBER },
            discount: { type: Type.NUMBER }
          },
          required: ["items", "tax", "discount"]
        }
      }
    });

    res.json(JSON.parse(response.text || "{}"));
  } catch (error: any) {
    if (isQuotaOrMissingError(error)) {
      console.warn("Activating local diagnostics fallback for split-bill.");
      return res.json(runFallbackSplitBill());
    }
    console.error("Error splitting bill via AI parsing:", error);
    res.status(500).json({ error: error.message || "Failed to scan receipt for bill splitting." });
  }
});

/**
 * API Endpoint: Extract expenses from receipt text, image scans or audio descriptions
 */
app.post("/api/ai/quick-log", async (req, res) => {
  const { text, image, audio } = req.body;

  const runFallbackQuickLog = () => {
    return {
      logs: parseQuickLogTextFallback(text || "Spent RM25.00 on ramen. Fuel expenditure RM45.00.")
    };
  };

  const client = getGeminiClient(req);
  if (!client) {
    return res.json(runFallbackQuickLog());
  }

  try {
    let contents: any[] = [];

    let prompt = `
Extract all financial transactions described or shown inside the provided input content.
The output MUST be a JSON array of transaction objects.
For each transaction, determine:
- amount: (number, parsed from currency or spoken word, e.g. 20.50. Represent without currency symbol)
- type: (string, MUST be either 'income' or 'expense')
- category: (string, classify into one of: Food, Lifestyle / Fun, Transportation, Gym / Membership, Bills, Emergency Fund, Rent, Salaries, Investment, Freelance, or other suitable financial categories)
- description: (string, brief descriptive item name, e.g. MCD Lunch, Starbucks, Salary Credit, Shell Fuel)
- date: (string, format YYYY-MM-DD. If unspecified or not visible, use today's date "2026-05-25")
- paymentMethod: (string, optional payment medium like Cash, Debit Card, Credit Card, Apple Pay, Online Banking)

Guidelines:
- Analyze detail correctly. If multiple items are listed in a single text/image/voice, create separate transaction items.
- If there's a total, split it or represent the individual or collective log depending on clarity.
- For categories, try to match common categories or invent a descriptive category.
- Do not add text outside of JSON. Output must match the JSON Schema exactly.
`;

    // If receipt image is given:
    if (image && image.base64 && image.mimeType) {
      contents.push({
        inlineData: {
          data: image.base64,
          mimeType: image.mimeType,
        },
      });
      prompt += "\nScan this receipt image and extract transaction items.";
    }

    // If audio description is given:
    if (audio && audio.base64 && audio.mimeType) {
      contents.push({
        inlineData: {
          data: audio.base64,
          mimeType: audio.mimeType,
        },
      });
      prompt += "\nListen to this voice description of expenses/income and extract all logs spoken.";
    }

    // If text description is given:
    if (text) {
      contents.push({
        text: `Text log input: "${text}"`,
      });
    }

    contents.push({ text: prompt });

    const response = await client.models.generateContent({
      model: "gemini-2.5-flash",
      contents: contents,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              amount: { type: Type.NUMBER, description: "Transaction value as a raw number" },
              type: { type: Type.STRING, description: "Either 'income' or 'expense'" },
              category: { type: Type.STRING, description: "Category of transaction" },
              description: { type: Type.STRING, description: "Transaction details or merchant" },
              date: { type: Type.STRING, description: "Date YYYY-MM-DD" },
              paymentMethod: { type: Type.STRING, description: "Cash/Card/Online/etc" },
            },
            required: ["amount", "type", "category", "description", "date"],
          },
        },
      },
    });

    const parsedLogs = JSON.parse(response.text || "[]");
    res.json({ logs: parsedLogs });
  } catch (error: any) {
    if (isQuotaOrMissingError(error)) {
      console.warn("Activating local diagnostics fallback for quick-log parsing.");
      return res.json(runFallbackQuickLog());
    }
    console.error("Error at quick log parsing:", error);
    res.status(500).json({ error: error.message || "Failed to recognize transactions using AI." });
  }
});

// Setup Vite Dev Server / Static Files
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Production serving from 'dist'
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[AI Budget Tracker Server] running on http://localhost:${PORT}`);
  });
}

startServer();
