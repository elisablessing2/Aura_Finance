# AI Budget Tracker & Coach

A full-stack Progressive Web App (PWA) for intelligent personal budgeting, commitment tracking, account management, and AI-powered financial coaching. Includes an ongoing Flutter migration path.

## ✨ Features

* **Budget Dashboard:** Central overview of income, expenses, and spending targets (`BudgetDashboard.tsx`).
* **Accounts Management:** Track balances and activity across multiple financial accounts (`AccountsPage.tsx`).
* **Commitments & Recurring Bills:** Manage recurring obligations and fixed expenses (`CommitmentsMgr.tsx`).
* **Matrix & Summary Views:** Detailed breakdowns and high-level financial summaries (`MatrixPage.tsx`, `SummaryPage.tsx`).
* **Smart Tools & AI Coach:** AI-assisted financial insights and message rendering (`SmartTools.tsx`, `RenderMessageText.tsx`).
* **Distribution & Settings:** Configure budget distribution rules, app preferences, premium themes, and trash recovery (`SettingsDistribution.tsx`, `SettingsConfig.tsx`, `PremiumThemeMgr.tsx`, `SettingsTrash.tsx`).
* **PWA Support:** Installable web app with manifest, custom icon, and service worker (`public/manifest.json`, `public/sw.js`).
* **Firebase Integration:** Configured with Firestore security rules and blueprint (`src/firebase.ts`, `firestore.rules`, `firebase-blueprint.json`).
* **Flutter Migration:** Parallel mobile codebase featuring Gemini AI integration and a budget math engine (`flutter_migration/`).

## 🛠️ Tech Stack

* **Frontend:** React, TypeScript, Vite, CSS
* **Backend:** Node.js / Express (`server.ts`)
* **Database & Auth:** Firebase / Firestore
* **Mobile (Migration):** Flutter / Dart, Gemini API

## 📁 Project Structure

```text
ai-budget-tracker-&-coach/
├── flutter_migration/              # Flutter mobile app migration
│   ├── MIGRATION.md
│   └── lib/
│       ├── main.dart
│       ├── models/models.dart
│       ├── services/gemini_service.dart
│       └── utils/budget_math_engine.dart
├── public/                         # PWA assets
│   ├── icon.svg
│   ├── manifest.json
│   └── sw.js
├── src/                            # React web application
│   ├── components/
│   │   ├── AccountsPage.tsx
│   │   ├── BudgetDashboard.tsx
│   │   ├── CommitmentsMgr.tsx
│   │   ├── MatrixPage.tsx
│   │   ├── PremiumThemeMgr.tsx
│   │   ├── RenderMessageText.tsx
│   │   ├── SettingsConfig.tsx
│   │   ├── SettingsDistribution.tsx
│   │   ├── SettingsTrash.tsx
│   │   ├── SmartTools.tsx
│   │   └── SummaryPage.tsx
│   ├── App.tsx
│   ├── firebase.ts
│   ├── index.css
│   ├── main.tsx
│   └── types.ts
├── .env.example                    # Environment variable template
├── .gitignore
├── firebase-applet-config.json
├── firebase-blueprint.json
├── firestore.rules
├── index.html
├── metadata.json
├── package.json
├── package-lock.json
├── README.md
├── server.ts                       # Backend server entry point
├── tsconfig.json
└── vite.config.ts

## 🚀 Getting Started

### Prerequisites
* Node.js (v18+ recommended)
* npm
* Firebase project (for Firestore & Auth)
* Flutter SDK (optional, only for `flutter_migration/`)

### Installation

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env` and fill in your API keys and Firebase credentials.
   ```bash
   cp .env.example .env
   ```

3. **Run the development server:**
   Check `package.json` for your exact scripts (typically):
   ```bash
   npm run dev
   ```

4. **Build for production:**
   ```bash
   npm run build
   ```
