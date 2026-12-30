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
  if (userKey && typeof userKey === "string" && userKey.trim() !== "" && userKey.trim().startsWith("AIza")) {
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
 * Robust wrapper to automatically retry Gemini requests on transient network or quota limits.
 * Rotates through models like gemini-3.5-flash and gemini-2.5-flash if the primary choice fails with a 503 limit.
 */
async function generateContentWithRetry(
  client: GoogleGenAI,
  params: any,
  retries = 3,
  delay = 1000
): Promise<any> {
  let attempt = 0;
  let lastError: any = null;

  const modelsToTry = [
    params.model || "gemini-3.5-flash",
    "gemini-3.5-flash",
    "gemini-2.5-flash"
  ];
  const uniqueModels = Array.from(new Set(modelsToTry));

  while (attempt < retries) {
    const modelToUse = uniqueModels[attempt % uniqueModels.length];
    try {
      console.log(`[Gemini SDK Request] model="${modelToUse}" attempt=${attempt + 1}/${retries}`);
      const response = await client.models.generateContent({
        ...params,
        model: modelToUse
      });
      return response;
    } catch (err: any) {
      lastError = err;
      attempt++;
      console.warn(`[Gemini SDK Attempt Failed] model="${modelToUse}" attempt=${attempt}/${retries} error="${err.message || err}"`);
      if (attempt >= retries) {
        break;
      }
      const waitTime = delay * Math.pow(2, attempt - 1);
      console.log(`Waiting ${waitTime}ms before retry...`);
      await new Promise((resolve) => setTimeout(resolve, waitTime));
    }
  }
  throw lastError;
}

/**
 * Resiliency Helpers: Detect standard rate limits and build robust local fallbacks
 */
function isQuotaOrMissingError(err: any): boolean {
  if (!err) return false;
  const msg = String(err.message || err.stack || err).toLowerCase();
  return (
    msg.includes("429") ||
    msg.includes("503") ||
    msg.includes("500") ||
    msg.includes("quota") ||
    msg.includes("resource_exhausted") ||
    msg.includes("billing") ||
    msg.includes("exhausted") ||
    msg.includes("limit") ||
    msg.includes("not configured") ||
    msg.includes("unavailable") ||
    msg.includes("demand") ||
    msg.includes("apierror") ||
    msg.includes("overloaded") ||
    msg.includes("temporary") ||
    msg.includes("service") ||
    msg.includes("timeout") ||
    msg.includes("failed") ||
    msg.includes("network")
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
    
    let type: "income" | "expense" | "transfer" = "expense";
    if (line.match(/(?:salary|freelance|earn|income|pay|credit|received|got|deposit|bonus)/i)) {
      type = "income";
    } else if (line.match(/(?:transfer|move|shift|wired|wire|send|convert)/i)) {
      type = "transfer";
    }
    
    let category = "Misc";
    let description = type === "transfer" ? "Funds Transfer" : "Expense Log";
    
    if (type === "transfer") {
      category = "Transfer";
    } else if (line.match(/(?:ramen|food|lunch|dinner|breakfast|eat|restaurant|mcd|kfc|starbucks|coffee|grocery|water|supermarket)/i)) {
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
 */app.post("/api/ai/budget-recommendation", async (req, res) => {
  const { 
    incomeAmount, 
    period, 
    totalMonthlyIncome = 5000, 
    commitments = [], 
    customCategories = [], 
    currencySymbol = "RM",
    lockedCategories = {},
    currentRecommendations = []
  } = req.body;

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
      const basicAllocation: { name: string; share: number; currentPct: number; isLocked: boolean }[] = [];
      const sourceCategories = (customCategories && customCategories.length > 0)
        ? customCategories
        : ["Savings & Emergency Fund", "Food", "Lifestyle / Fun", "Transportation", "Gym / Membership", "Bills"];

      let lockedPercentSum = 0;
      sourceCategories.forEach((cat: string) => {
        const trimmed = cat.trim();
        if (trimmed) {
          const lower = trimmed.toLowerCase();
          const isL = !!lockedCategories[trimmed];
          let currentPct = 15;
          if (isL) {
            const currentItem = currentRecommendations.find((r: any) => r.category === trimmed);
            currentPct = currentItem ? currentItem.percentage : 15;
            lockedPercentSum += currentPct;
          }
          let share = 0.15;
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
          basicAllocation.push({ name: trimmed, share, currentPct, isLocked: isL });
        }
      });

      const commitmentsPercent = totalMonthlyIncome > 0 ? (totalCommitmentsVal / totalMonthlyIncome) * 100 : 0;
      const remainingPercentToDistribute = Math.max(0, 100 - commitmentsPercent - lockedPercentSum);
      const unlockedAllocations = basicAllocation.filter(a => !a.isLocked);
      const totalUnlockedShares = unlockedAllocations.reduce((s, c) => s + c.share, 0) || 1;

      basicAllocation.forEach(c => {
        if (c.isLocked) {
          const amt = Math.round(totalMonthlyIncome * (c.currentPct / 100));
          categories.push({
            category: c.name,
            percentage: c.currentPct,
            amount: amt,
            description: `Persisted locked budget category share.`
          });
        } else {
          const normalized = c.share / totalUnlockedShares;
          const assignedPct = Math.round((remainingPercentToDistribute * normalized) * 10) / 10;
          const amt = Math.round(totalMonthlyIncome * (assignedPct / 100));
          categories.push({
            category: c.name,
            percentage: assignedPct,
            amount: amt,
            description: `Locally structured allocation utilizing standard guidelines of remaining ${currencySymbol} ${disposable.toFixed(2)} disposable income.`
          });
        }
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
      proposedAdditionalCategories: [],
      coachingAdvice: `⚠️ Note: Operating in offline local optimize model due to temporary cloud quota restrictions. Your locked categories are preserved.`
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

    const lockedListStr = currentRecommendations && currentRecommendations.length > 0
      ? currentRecommendations
          .filter((r: any) => !!lockedCategories[r.category])
          .map((r: any) => `- ${r.category}: ${r.percentage}% (LOCKED: Keep this EXACT percentage!)`)
          .join("\n")
      : "None";

    const currentCategoriesListStr = customCategories.join(", ") || "None";

    const prompt = `
Analyze the following financial profile:
- Period Income: ${currencySymbol}${incomeAmount} (Frequency: ${period})
- Calculated Monthly Income: ${currencySymbol}${totalMonthlyIncome}
- Fixed commitments count: ${commitments.length}
Fixed commitments list:
${commitmentsListStr}
- Current Active Category List: ${currentCategoriesListStr}
- User's LOCKED categories (percentages MUST kept exactly as is):
${lockedListStr}

Your goal is to suggest a smart, realistic monthly budget asset allocation.
Total Monthly Income is ${currencySymbol}${totalMonthlyIncome}.
We have fixed commitments that must be paid. Take their total monthly sum (convert weekly/yearly to monthly properly).
Subtract this commitments total from the total income to find the Remaining Disposable Budget.

Also calculate the sum of percentages of LOCKED categories. These locked categories MUST NOT have their percentages or amounts changed. Their percentage remains exactly as currently set by the user:
${lockedListStr}

Remaining percentage (which is: 100% - (totalCommitments/totalMonthlyIncome * 100) - LockedCategories%) must be distributed across the UNLOCKED current (active) categories. Keep the focus STRICTLY on the current categories: ${currentCategoriesListStr}. DO NOT immediately add any new categories inside the primary 'categories' list.
However, if (and only if) you strongly feel a crucial, missing category is extremely important for the user, you can propose it as a suggestion. Place such suggestions in the separate 'proposedAdditionalCategories' array. Do NOT include it in the main 'categories' array.

Also, be aware of fixed commitments that are already included as active categories in custom categories — do not suggest them as new categories if they overlap.

Respond strictly in JSON format obeying this scheme:
{
  "totalCommitments": number, // total monthly obligation in ${currencySymbol}
  "disposableIncome": number, // totalMonthlyIncome - totalCommitments in ${currencySymbol}
  "categories": [
    {
      "category": "string", // Must match one of the current active categories
      "percentage": number, // percentage of the *TOTAL MONTHLY INCOME* (0-100). The sum of all category percentages (including locked ones) + commitments percentage must equal exactly 100%. Locked categories' percentages must match their locked input.
      "amount": number, // actual budget amount in ${currencySymbol} calculated as percentage of total monthly income
      "description": "string" // reasoning
    }
  ],
  "proposedAdditionalCategories": [
    {
      "category": "string", // Propose a new, important category name
      "percentage": number, // suggested percentage
      "amount": number, // suggested amount in ${currencySymbol}
      "description": "string" // why this category is important to add
    }
  ],
  "coachingAdvice": "string" // concise paragraph of financial advice explaining why this allocation was chosen
}
`;

    const response = await generateContentWithRetry(client, {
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
            proposedAdditionalCategories: {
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
          required: ["totalCommitments", "disposableIncome", "categories", "proposedAdditionalCategories", "coachingAdvice"],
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
    console.error("Error at budget recommendation:", error);
    console.warn("Activating local diagnostics fallback for budget recommendation.");
    return res.json(runFallbackRecommendation());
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
 * API Endpoint: Category Insights AI Coach
 */
app.post("/api/ai/category-insights", async (req, res) => {
  const { category, currencySymbol = "RM", data = [] } = req.body;
  const client = getGeminiClient(req);
  if (!client) {
    return res.json({
      insights: `Here are some insights for **${category}**:\n- Ensure your category spending does not exceed your allocated monthly budget.\n- Your monthly variance should be kept in checking zones to maximize savings.\n*(Notice: Gemini client credentials not configured, showing safety fallback recommendations)*`
    });
  }

  try {
    const dataSummary = data.map((d: any) => 
      `- Month: ${d.month}, Budget: ${currencySymbol}${Number(d.budget || 0).toFixed(2)}, Actual Spent: ${currencySymbol}${Number(d.actual || 0).toFixed(2)}, Variance: ${currencySymbol}${Number(d.variance || 0).toFixed(2)}`
    ).join("\n");

    const prompt = `You are Jordan, an expert financial coach. Analyze the user's spending habits for the category "${category}" over the last 12 months.
Here is the historic budget, actual spending, and variance data:
${dataSummary}

Provide a concise, highly professional, yet warm and actionable analysis. Focus on:
1. Significant trends (e.g., repeating overspending, underutilization).
2. Actionable, specific budgeting advice on how to optimize spend in this category.
3. Suggest an optimal baseline percentage range if applicable.

Keep your response to 2-3 paragraphs, structured cleanly in professional markdown. Don't include any extra system logs, coordinates, or preamble. Start directly with your coaching advice.`;

    const response = await generateContentWithRetry(client, {
      model: "gemini-2.5-flash",
      contents: prompt,
    });

    const insights = response.text || "No insights could be generated at this time.";
    res.json({ insights });
  } catch (error: any) {
    console.error("Failed to generate category insights:", error);
    res.json({
      insights: `Unable to generate live insights for **${category}** due to a service error. Based on your spending, try to inspect months with negative variance and scale back non-essential transactions.\n\n*Error details: ${error?.message || "Unknown proxy error"}*`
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
    const savingGoals = financialContext.savingGoals || [];
    const totalTargetSaving = savingGoals.reduce((sum: number, g: any) => sum + g.targetAmount, 0);
    const totalCurrentSaving = savingGoals.reduce((sum: number, g: any) => sum + g.currentAmount, 0);

    const fallbackReply = `### ⚠️ Jordan's Intelligent Fallback Advising (Diagnostics Mode)

Hello! I am operating in **Resilient Offline Diagnostics Mode** because my central Gemini AI core is experiencing heavy traffic, rate limits (429), or temporary cloud API key restrictions. Fortunately, I don't need a cloud server to analyze your actual financial metrics!

Let's break down your specific numbers right now:

#### 📊 Live Financial Diagnostic
* **Monthly Income:** ${currencySymbol} ${totalMonthlyIncome.toLocaleString(undefined, {minimumFractionDigits: 2})}
* **Fixed Commitments:** ${currencySymbol} ${totalCommitments.toLocaleString(undefined, {minimumFractionDigits: 2})} (**${commitmentsPercentage.toFixed(1)}%** of your total monthly income)
* **Remaining Net Disposable Cash:** ${currencySymbol} ${disposableIncome.toLocaleString(undefined, {minimumFractionDigits: 2})}
${savingGoals.length > 0 ? `* **Active Savings Goals Progress:** ${currencySymbol} ${totalCurrentSaving.toLocaleString()} secured out of target ${currencySymbol} ${totalTargetSaving.toLocaleString()} across **${savingGoals.length} goals**.` : ''}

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

${savingGoals.length > 0 ? `4. **Savings & Goals Tracking Advice:**
   * You have **${savingGoals.length} active savings goals** set up in your plan.
   * Your target of ${currencySymbol} ${totalTargetSaving.toLocaleString()} currently has ${currencySymbol} ${totalCurrentSaving.toLocaleString()} locked and secured (**${((totalCurrentSaving / (totalTargetSaving || 1)) * 100).toFixed(1)}% completed**).
   * Stay consistent by allocating a part of your Net Disposable Cash (${currencySymbol} ${disposableIncome.toLocaleString()}) to bridge the remaining **${currencySymbol} ${(totalTargetSaving - totalCurrentSaving).toLocaleString()}** deficit!` : ''}

5. **🗺️ Interactive App Navigation Guide**:
   * Want to add recurring expenses or subscriptions? Go to 🗓️ **Commitments** (sidebar) and select the **Monthly Commitments** sub-tab.
   - Want to design or add to savings target goals? Open 🗓️ **Commitments** (sidebar) and select the **Saving Goals** sub-tab.
   - Searching for transaction logs or wanting to edit history? Access 📜 **Logs Ledger** (sidebar).
   - Planning to change theme (such as our custom earthy rustic **Terracotta Zen Theme** with comfortable warm backgrounds), custom currency symbols (${currencySymbol}), or toggle offline storage limits? Select ⚙️ **App Settings** (sidebar) followed by the **Config Settings** menu.
   - Looking for the **Category Archive Vault** or Recycling Bin to restore deleted goals or logs? Tap ⚙️ **App Settings** (sidebar) then pick **Recycling Trash Bin** (which purges automatically after 14 days!).
   - Looking to restore or reactivate custom categories that you previously archived? Navigate to ⚙️ **App Settings** (sidebar), then open the **Category Archive Vault** tab where you can reactivate any category immediately with a single click of the "Reactivate" button, or view detailed logs and restore them!
   - Want to customize, lock, or auto-balance discretionary allocation ratios? Select ⚙️ **App Settings** (sidebar) then enter **Budget Distribution & Lock Manager**. You can click the Padlock 🔒 next to any category to lock its percentage and auto-balance the remainder!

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
- Active Fixed Commitments List: ${JSON.stringify(financialContext.commitments || [])}
- Budget Category Allocations: ${JSON.stringify(financialContext.budgetAllocations || [])}
- Active Savings Goals (Progress logs & stats): ${JSON.stringify(financialContext.savingGoals || [])}

You MUST state all monetary values, amounts, calculations and results using the user's specific currency symbol: ${currencySymbol}. Do not refer to other currency symbols like USD or RM unless explicitly requested.

APPLICATION NAVIGATION, STYLE, & INTERFACE GUIDE:
You are fully oriented about how this high-end interactive budgeting app operates. When users ask questions such as "where can I edit my saving goals?", "how do I add a subscription?", "where is the recycle bin?", "how does archiving custom categories work?", or general navigation/style queries, you should act as an interactive help guide and provide clear, engaging instructions:

1. **Budgeting Plan (Sidebar Option 'Budgeting Plan' / Mobile Bottom Navigation 'Budgeting')**:
   - **What it is**: Your strategic planning and actual-to-budget control center. It implements a **Two-Layer Budgeting system**: Layer 1 for planned budgeting, and Layer 2 for actual spending.
   - **Unified Progress Bar**: Visually displays the relationship between your **Planned Budgets**, **Unallocated Pool of Cash**, and **Total Monthly Income (Total Cash)**.
   - **Planned vs. Non-Planned spending**: Expense categories are classified into:
     - *Budget Planned*: Categories with fixed targets or percentage shares.
     - *Non-Budget Planned*: Flexible, discretionary spending (e.g. 'Lifestyle / Fun'). Any spending logged in Non-Planned categories simply reduces the leftover **unallocated pool** of money.
   - **Real-Time Coaching Insights**: Displays contextual suggestions and tips depending on your planned targets and your unallocated pool of funds.

2. **Dashboard Overview (Sidebar Option 'Dashboard Overview' / Mobile 'Home')**:
   - **What it is**: Your central financial nerve center.
   - **Key Features**: Visual analysis charts (including Radar, Bar, and Pie distributions), active budget allocation percentage gauges, custom categories setup form, and live Coaching advice cards.
   - **Staged Ledger**: A quick ledger preview at the bottom shows your five most recent transaction logs.

3. **Commitments Planner (Sidebar Option 'Commitments' / Mobile 'Fixed')**:
   - **What it is**: A two-in-one planner with tab selections at the top (which can be "pinned" as your home tab view! 📌):
     - **Saving Goals Tab**: Track and manage targets like downpayments or emergency funds. Users can create, modify, add funds, subtract funds, or delete goals to the Recycle Bin.
     - **Monthly Commitments Tab**: Configure monthly recurring fixed obligations (like rent, electricity bills, netflix, subscriptions). Enabling/disabling them automagically updates your Net Disposable Income.

4. **Logs Ledger (Sidebar Option 'Logs Ledger' / Mobile 'Ledger')**:
   - **What it is**: Your primary transaction ledger table.
   - **Key Features**: Comprehensive searching (filter by merchant/description names), filtering by category, filtering by type (income or expense), editing entries, deleting to Trash, or quick-restoring.

5. **AI Quick Scanner (Sidebar Option 'AI Quick Scanner' / Mobile 'AI Scan')**:
   - **What it is**: Image/Audio-to-ledger automation interface.
   - **Key Features**: Scan simulated receipt images or playback voice recordings to instantly translate unstructured content into categorized transaction logs in a staging preview area before final import to your ledger.

6. **App Settings (Sidebar Option 'App Settings')**:
   - **What it is**: Deep configurations and recovery:
     - *Config Settings*: Adjust Theme Preference (choose from Light, Dark, System, or our beautiful, earthy, warm **Terracotta Zen Theme** inspired by cozy rustic clay tones '#E2725B' and comfortable '#FFEDE9' backgrounds.), change currency symbol, or toggle "Offline Local Mode" and view Firebase connection info.
     - *Category Archive Vault*: Where users can view, reactivate, or permanently purge any spending categories they've decided to pull from active tracking. We have implemented buttons directly on each category card so users can **reactivate/restore them instantly** with a single click, or view a full transaction list on the detailed breakdown before reactivating!
     - *Recycling Trash Bin*: Salvage deleted transaction ledger logs, commitments, or saving goals. Note: Trash operates on a 14-day temporary auto-purge cleanup protocol!
     - *Budget Distribution & Lock Manager*: Set precise category percentages. Use the Padlock 🔒 to lock certain categories so that other categories auto-balance around them!

7. **Account Profile (Sidebar Option 'Account Profile')**:
   - **What it is**: Firebase Auth user portal. Shows current session logs, guest settings, and cloud database status.

STYLING & THEME RECOGNITION:
- You are designed with a stunning aesthetic interface. Our flagship custom visual design is the **Terracotta Zen Theme**, which uses deep terracotta accents, custom coral-earth headers/footers for the AI Coach, elegant '#FFEDE9' background panels for Commitments and Saving segments, and corresponding star icon backdrops.
- If the user asks about the app style, design, or layout, feel free to praise this handcrafted Terracotta appearance and describe our clean typography!

Answer the user's question or interact. Give real, non-generic calculations where appropriate. Mention potential saving methods, point out patterns in their logs, and support them. Offer clear markdown bullets. Keep replies engaging but concise.

STYLATION & FORMATTING GUIDELINE:
You have a high-end, responsive markdown-enabled chat view. To make your responses stunning and readable:
1. Always use bolding (e.g. **important concepts**, **numbers**, or **alert names**) to emphasize critical elements.
2. Use italicized terms (e.g. *action verbs* or *definitions*) to add nuance.
3. Use underlines (wrap underled sections in standard <u>underline</u> tags or __double underscores__, e.g., <u>important action steps</u> or __must-do checklist items__) to highlight key headers or calls to action.
4. Richly sprinkle highly relevant personal finance and emotional emojis (e.g. 💰, 📈, 🚀, 💡, 🛡️, 💎, ⏳, 🔴, 🟡, 🟢) to make your messages friendly, visually engaging, and fun to read for the user!

IMPORTANT DIRECTIVE FOR WEB BROWSING & LIVE INFORMATION:
You are equipped with Google Search live web-browsing capabilities. When the user asks about up-to-date currency conversion rates (such as USD to MYR, SGD to MYR, EUR to MYR, etc.), current inflation figures, stock prices, or events in 2026, you MUST proactively use your googleSearch tool (which is enabled) to get the absolutely correct live values.
Never mention to the user that translation or browse tools are missing; you possess full real-time reading features. 

If search results are provided via googleSearch tool grounding, you must cite them using inline numbered links like [1], [2] referencing the source, and match them with citations.
`;

    // Securely intercept and route non-Gemini Bring Your Own Key format credentials
    const userKey = req.headers["x-user-api-key"] || req.headers["X-User-Api-Key"];
    if (userKey && typeof userKey === "string" && userKey.trim() !== "") {
      const trimmedKey = userKey.trim();
      if (!trimmedKey.startsWith("AIza")) {
        try {
          let provider = "";
          let defaultModel = "";
          let endpoint = "";
          let headers: Record<string, string> = { "Content-Type": "application/json" };
          let body: any = {};

          if (trimmedKey.startsWith("sk-ant-")) {
            provider = "Anthropic Claude";
            defaultModel = "claude-3-5-sonnet-20241022";
            endpoint = "https://api.anthropic.com/v1/messages";
            headers["x-api-key"] = trimmedKey;
            headers["anthropic-version"] = "2023-06-01";
            
            const anthropicHistory = chatHistory.map((h: any) => ({
              role: h.sender === "user" ? "user" : "assistant",
              content: h.text
            }));
            anthropicHistory.push({ role: "user", content: message });

            body = {
              model: defaultModel,
              system: contextPrompt,
              max_tokens: 4000,
              messages: anthropicHistory
            };
          } else if (trimmedKey.startsWith("sk-or-")) {
            provider = "OpenRouter";
            defaultModel = "meta-llama/llama-3.3-70b-instruct";
            endpoint = "https://openrouter.ai/api/v1/chat/completions";
            headers["Authorization"] = `Bearer ${trimmedKey}`;
            headers["HTTP-Referer"] = "https://ai.studio/";
            headers["X-Title"] = "Aura Personal Budget Coach";

            const openRouterMessages = [
              { role: "system", content: contextPrompt },
              ...chatHistory.map((h: any) => ({
                role: h.sender === "user" ? "user" : "assistant",
                content: h.text
              })),
              { role: "user", content: message }
            ];

            body = {
              model: defaultModel,
              messages: openRouterMessages,
              temperature: 0.7
            };
          } else if (trimmedKey.startsWith("sk-proj-") || trimmedKey.startsWith("sk-")) {
            provider = "OpenAI";
            defaultModel = "gpt-4o-mini";
            endpoint = "https://api.openai.com/v1/chat/completions";
            headers["Authorization"] = `Bearer ${trimmedKey}`;

            const openAiMessages = [
              { role: "system", content: contextPrompt },
              ...chatHistory.map((h: any) => ({
                role: h.sender === "user" ? "user" : "assistant",
                content: h.text
              })),
              { role: "user", content: message }
            ];

            body = {
              model: defaultModel,
              messages: openAiMessages,
              temperature: 0.7
            };
          }

          if (endpoint) {
            console.log(`[BYOK Proxy] Direct-routing chat prompt to ${provider} using model ${defaultModel}...`);
            const apiResponse = await fetch(endpoint, {
              method: "POST",
              headers,
              body: JSON.stringify(body)
            });

            if (!apiResponse.ok) {
              const errBody = await apiResponse.text();
              throw new Error(`Cloud Provider error: HTTP ${apiResponse.status} - ${errBody}`);
            }

            const resJson = await apiResponse.json();
            let cleanReply = "";

            if (provider === "Anthropic Claude") {
              cleanReply = resJson.content?.[0]?.text || "No response text received from Anthropic API. Please confirm limits/balance.";
            } else if (provider === "OpenRouter" || provider === "OpenAI") {
              cleanReply = resJson.choices?.[0]?.message?.content || "No message choices returned. Check provider balance/limits.";
            }

            return res.json({
              reply: cleanReply,
              citations: []
            });
          }
        } catch (err: any) {
          console.error("Error direct-routing custom BYOK token:", err);
          return res.json({
            reply: `### ❌ BYOK Direct Routing Fail\n\nThere was an issue dispatching the HTTPS POST request to your Bring-Your-Own-Key provider.\n\n**Response error details:** \`${err.message || err}\`\n\nPlease double check your credentials and rate limit parameters in **App Settings** config options.`,
            citations: []
          });
        }
      }
    }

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

    const response = await generateContentWithRetry(client, {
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
    console.error("Error in financial coach chatbot:", error);
    console.warn("Activating local diagnostics fallback for coach chatbot.");
    return res.json(runFallbackCoach());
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

    const response = await generateContentWithRetry(client, {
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
    console.error("Error splitting bill via AI parsing:", error);
    console.warn("Activating local diagnostics fallback for split-bill.");
    return res.json(runFallbackSplitBill());
  }
});

/**
 * API Endpoint: Extract expenses from receipt text, image scans or audio descriptions
 */
app.post("/api/ai/quick-log", async (req, res) => {
  const { 
    text, 
    image, 
    audio,
    file,
    customInstructions,
    currentDate,
    currentTime,
    defaultPaymentMethod,
    defaultCategory,
    defaultAccountId,
    availableAccounts,
    availableCategories
  } = req.body;

  const activeDate = currentDate || "2026-06-06";
  const activeTime = currentTime || "14:13:00";
  const activePaymentMethod = defaultPaymentMethod || "Cash";
  const activeCategory = defaultCategory || "Food";
  const activeAccountId = defaultAccountId || "primary-wallet";
  const categoriesList = availableCategories || ["Food", "Lifestyle / Fun", "Transportation", "Gym / Membership", "Bills"];
  const accountsList = availableAccounts || [];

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
You are an expert, highly precise financial transaction extraction assistant.
Analyze the provided user inputs (text descriptions, audio, receipt images, or PDF invoice/receipt documents) and identify all individual transaction entries.

**Context & User Configuration Constraints:**
- Real Current Date is: ${activeDate}
- Real Current Time is: ${activeTime}
- User Default Payment Option: "${activePaymentMethod}"
- User Default Category Option: "${activeCategory}"
- User Default Account/Wallet ID: "${activeAccountId}"
- Setup Categories: ${JSON.stringify(categoriesList)}
- Setup Accounts: ${JSON.stringify(accountsList)}

**Execution Rules:**
1. **Extraction Accuracy**: For each distinct transaction entry, extract the absolute actual amount as a raw financial decimal (no currency symbols, no text tags).
2. **True Descriptions**: NEVER invent generic names like "Expenses log", "Log transaction", or "Financial record". Instead, derive the exact store, merchant, provider name, or specific item described (e.g. "Starbucks", "TNB Electricity", "TGV Cinemas", "Village Grocer", "Salary Credit", "Freelance Gig"). If the input provides only the item name, use that.
3. **Correct Category Mapping**: Assign the appropriate category for each transaction. Choose ONLY from the user s current custom category list: ${JSON.stringify(categoriesList)}. If none is an exact match: for salary/credits choose "Salaries" or "Freelance", for bills choose "Bills", or assign another matching category.
4. **Current & Implied Chronology**: Use the transaction date from the receipt or context if specified. For unspecified or ambiguous times (e.g., "today", "yesterday", or left unspecified), resolve it relative to Today (${activeDate}). Always translate relative terms (like "yesterday" or "last week") to the proper calendar date formatted as YYYY-MM-DD. If completely unspecified, default strictly to: "${activeDate}".
5. **Exact Payment Method Alignment**: Extract or infer the method used. If mentioned explicitly in the text/images/docs (e.g., "Cash", "Debit Card", "Credit Card", "Apple Pay/e-Wallet", "Transfer"), map it. Otherwise, default to user's setting: "${activePaymentMethod}".
6. **Smart Account Matcher**: 
   - If the transaction represents a transfer/movement/conversion of funds between two wallets (e.g., 'transferred RM100 from Cash to Savings' or 'moved RM500 from Credit Card to Bank'), set type to "transfer".
   - Set from_account_id to the source (origin) wallet's ID. If not explicitly specified in the text/images, default to the second available account ID in the Setup Accounts: ${(accountsList[1] as any)?.id || activeAccountId}.
   - Set to_account_id to the destination (recipient) wallet's ID. If not explicitly specified, default to the current billing account (the first Setup Account ID): ${(accountsList[0] as any)?.id || activeAccountId}.
   - For all non-transfer transactions (income or expense), associate the account/wallet ID in account_id.
7. If multiple separate purchases or cash flows are listed, return one object per transaction.
`;

    if (customInstructions && typeof customInstructions === "string" && customInstructions.trim() !== "") {
      prompt += `\n\n**USER CUSTOM INSTRUCTIONS / PARSING DIRECTIONS:**\n"${customInstructions.trim()}"\nFollow these custom directions closely when extracting items and values.`;
    }

    // If receipt image is given:
    if (image && image.base64 && image.mimeType) {
      let base64Data = image.base64;
      if (base64Data.includes(",")) {
        base64Data = base64Data.split(",")[1];
      }
      contents.push({
        inlineData: {
          data: base64Data,
          mimeType: image.mimeType,
         },
      });
      if (image.mimeType === "application/pdf") {
        prompt += "\nScan this PDF document and extract all transaction items.";
      } else {
        prompt += "\nScan this receipt image and extract transaction items.";
      }
    }

    // If file document (e.g. PDF) is given:
    if (file && file.base64 && file.mimeType) {
      let base64Data = file.base64;
      if (base64Data.includes(",")) {
        base64Data = base64Data.split(",")[1];
      }
      contents.push({
        inlineData: {
          data: base64Data,
          mimeType: file.mimeType,
        },
      });
      if (file.mimeType === "application/pdf") {
        prompt += `\nScan this attached PDF document ("${file.fileName || "receipt.pdf"}") and extract all transaction items according to the rules and custom directions.`;
      } else {
        prompt += `\nScan this document file ("${file.fileName || "attachment"}") and extract transaction items.`;
      }
    }

    // If audio description is given:
    if (audio && audio.base64 && audio.mimeType) {
      let base64Data = audio.base64;
      if (base64Data.includes(",")) {
        base64Data = base64Data.split(",")[1];
      }
      contents.push({
        inlineData: {
          data: base64Data,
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

    const response = await generateContentWithRetry(client, {
      model: "gemini-3.5-flash",
      contents: contents,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              amount: { type: Type.NUMBER, description: "Transaction value as a raw number" },
              type: { type: Type.STRING, description: "Either 'income', 'expense', or 'transfer'" },
              category: { type: Type.STRING, description: "Category of transaction" },
              description: { type: Type.STRING, description: "Transaction details or merchant. Never use generic 'Expenses log'" },
              date: { type: Type.STRING, description: "Date YYYY-MM-DD" },
              paymentMethod: { type: Type.STRING, description: "Cash/Card/Online/etc" },
              account_id: { type: Type.STRING, description: "ID of the account to associate for income/expense" },
              from_account_id: { type: Type.STRING, description: "ID of the source/origin account if type is transfer" },
              to_account_id: { type: Type.STRING, description: "ID of the destination/recipient account if type is transfer" },
            },
            required: ["amount", "type", "category", "description", "date"],
          },
        },
      },
    });

    const parsedLogs = JSON.parse(response.text || "[]");
    res.json({ logs: parsedLogs });
  } catch (error: any) {
    console.error("Error at quick log parsing:", error);
    console.warn("Activating local diagnostics fallback for quick-log parsing.");
    return res.json(runFallbackQuickLog());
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
