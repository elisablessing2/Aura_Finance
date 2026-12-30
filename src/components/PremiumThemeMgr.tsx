import React, { useState } from "react";
import { Sparkles, ChevronLeft, ChevronRight, Check } from "lucide-react";

interface PremiumThemeMgrProps {
  onBack: () => void;
  themePreference: string;
  handleThemePreferenceChange: (theme: "dark" | "light" | "system" | "terracotta" | "neubrutalism" | "cozy-pixel" | "midnight-pastel" | "vivid-ledger") => void;
}

interface ThemeItem {
  id: "terracotta" | "dark" | "light" | "system" | "neubrutalism" | "cozy-pixel" | "midnight-pastel" | "vivid-ledger";
  name: string;
  badge: string;
  description: string;
  primaryColor: string;
  surfaceColor: string;
  textColor: string;
  successColor: string;
  accentColor: string;
  fontHeading: string;
  fontBody: string;
  vibe: string;
  details: string[];
}

export default function PremiumThemeMgr({
  onBack,
  themePreference,
  handleThemePreferenceChange,
}: PremiumThemeMgrProps) {
  const [currentIndex, setCurrentIndex] = useState(0);

  const premiumThemes: ThemeItem[] = [
    {
      id: "vivid-ledger",
      name: "Vivid Ledger: Indigo Burst",
      badge: "Premium Vibrant Theme",
      description: "A high-energy, joyful theme featuring bold indigo primary containers paired with striking growth-lime success metrics and deep rounded geometries. Engineered for active, high-visibility cashflow tracking.",
      primaryColor: "#6366F1", // Indigo
      surfaceColor: "#F9F9FF", // Soft Lavender Tint
      textColor: "#111827", // Ink Dark
      successColor: "#BEF264", // Lime Growth
      accentColor: "#FBBF24", // Orange Insights/Attention
      fontHeading: "Plus Jakarta Sans Bold",
      fontBody: "Plus Jakarta Sans",
      vibe: "Vibrant and purposeful. Indigo primary curves, lime growth bars, and orange alert moments with generous rounded shapes.",
      details: [
        "Luminous Indigo HUD: High-impact headers with smooth responsive visual widgets",
        "Celebratory Indicators: Lime growth tones match savings goals and checklist achievements",
        "Attention Warnings: Dynamic amber indicators flag items moving close to limit boundaries",
        "Lavish Rounded Borders: Establishes organic 24px and 16px soft fluid shapes",
        "Bouncing Interactions: Interactive elements scale organically during tap feedback events"
      ]
    },
    {
      id: "midnight-pastel",
      name: "Midnight Pastel: Cosmic Glow",
      badge: "Premium Neon Theme",
      description: "A wise, celestial dark journey. Deep indigo space-gray surfaces accented with glowing starry purple and bioluminescent teal details. Evokes the quiet enchantment of a starry midnight sky to render your financial metrics like an RPG quest.",
      primaryColor: "#6C5CE7", // Starry Purple
      surfaceColor: "#1C1B1F", // Deep Indigo
      textColor: "#E6E1E5", // Off-White/Silver
      successColor: "#72E1D1", // Moonlit Teal
      accentColor: "#FDE68A", // Soft Gold
      fontHeading: "Archivo Narrow / Pixelify Sans",
      fontBody: "Space Grotesk",
      vibe: "Midnight Journey. Glowing dithered lights, dithered star patterns against a deep indigo night sky.",
      details: [
        "Cosmic Teal Shadows: Floating neon teal checkered elevations and glowing shadows",
        "RPG-Style Gauges: Visualizes active limits as glowing HP and magical MP meters",
        "Stellar Pulse Aesthetics: Celestial starry outlines with a starry midnight color theme",
        "Night Sage Coach: Renders AI coaches and suggestions against an elegant cosmic-dark layout",
        "Tactile Outlines: Structured deep purple outlines on card controls to guide visual reading"
      ]
    },
    {
      id: "cozy-pixel",
      name: "Cozy Pixel: 8-Bit Nostalgia",
      badge: "Premium Nostalgia Theme",
      description: "A gentle, pastel-washed retro environment reminiscent of classic farming simulators and cozy town builders. Translates your ledger into an interactive 8-bit adventure garden complete with heart-containers and mana-bars.",
      primaryColor: "#D4BFFF", // Soft Lavender
      surfaceColor: "#F8F9FA", // Off-White
      textColor: "#4A4A4A", // Soft Charcoal
      successColor: "#BFFFC7", // Mint Green
      accentColor: "#FFD1DC", // Baby Pink
      fontHeading: "Space Mono / Pixelify Sans",
      fontBody: "Space Mono / Inter",
      vibe: "Cozy RPG life. Soft dreamy pastels with chunky borders and blocky shadows.",
      details: [
        "Heart Container Meter: Pocket-sized retro heart icons denote your budget health reserves",
        "Chunky Retro Grids: Flat solid outlines and black hard offset shadows with zero blur",
        "Soft Dreamy Pastels: Calming lavender, pastel pink, and mint green tones",
        "Simulated RPG Items: Classifies transactions as cozy loot, quest tasks, or active encounters",
        "Pixel-Perfect Accents: Retro typography and pixel-friendly visual markers"
      ]
    },
    {
      id: "terracotta",
      name: "Terracotta Zen: Clay & Sage",
      badge: "Premium Organic Theme",
      description: "A warm, grounded, and physical-tactile palette inspired by organic sun-baked clay, linen paper texture, and natural sage leaves. Designed to reduce financial stress and promote calm, deep breathing and steady reflection.",
      primaryColor: "#E2725B", // Terracotta
      surfaceColor: "#FFF8F4", // Soft Cream
      textColor: "#2D2825", // Deep Charcoal
      successColor: "#93B49B", // Sage Green
      accentColor: "#D4A373", // Sand
      fontHeading: "Literata (Serif Style)",
      fontBody: "Inter / Rounded Sans",
      vibe: "Calming, organic, supportive, and deeply personal.",
      details: [
        "Sun-baked Clay Hue: Warm terracotta terracotta highlight tags and primary action buttons",
        "Organic Sage Green: Soft earthy success labels and fully achieved target goals",
        "Editorial Serif Typography: Classical literata headings paired with calm rounded body letters",
        "Paper Warmth Surface: Gentle off-white canvas reduces screen glare and eye strain",
        "Minimalist Borders: Fine hairline dividers and low-contrast soft shadows"
      ]
    },
    {
      id: "neubrutalism",
      name: "Neubrutalism: Raw Yellow Tech",
      badge: "Premium Brutalist Theme",
      description: "A loud, unapologetic, and functional aesthetic featuring electric highlight yellow, heavy black outlines, and offset shadows. Designed to stand out with razor-sharp geometric gridcards.",
      primaryColor: "#F8E14B", 
      surfaceColor: "#F4F4F4", 
      textColor: "#000000", 
      successColor: "#00D2D3", 
      accentColor: "#6C5CE7", 
      fontHeading: "Archivo Narrow Bold",
      fontBody: "Space Grotesk",
      vibe: "Money with Attitude. High-contrast, stark outlines & snappy geometry.",
      details: [
        "Electric Cyber Yellow: Loud, bright action prompts and high-interest highlights",
        "Raw Stark Geometry: Heavy solid outlines on widgets with zero curve rounds",
        "Hard Zero-Blur Shadows: Flat offset shadow panels in raw pitch-black shade",
        "Archivo Uppercase: Large, bold geometric display titles with attitude",
        "Flat Visual Plates: Completely solid element blocks rejecting gradients or blur effects"
      ]
    },
    {
      id: "dark",
      name: "Midnight Obsidian: Neon Emerald",
      badge: "Midnight Dark Mode",
      description: "Deep charcoal obsidian background coupled with vibrant neon laser emerald indicators. Sleek, high-tech, and comfortable on the eyes during late-night reviews with reduced device power consumption.",
      primaryColor: "#10B981", // Emerald
      surfaceColor: "#0A0B0E", // Obsidian Dark
      textColor: "#E2E8F0", // Slate Light
      successColor: "#10B981", // Emerald Green
      accentColor: "#3B82F6", // Laser Blue
      fontHeading: "Inter Bold Sans",
      fontBody: "Inter Sans-Serif",
      vibe: "High-contrast, professional, nocturnal tech elegance.",
      details: [
        "Laser Emerald Sparks: High-contrast rich neon green elements indicate healthy progress",
        "Obsidian Charcoal Canvas: Extremely dark eye-safe workspace minimizes glares",
        "Sleek Semi-Translucent Cells: Rounded slate glass blocks define subtle structure",
        "Auxiliary Royal Blue: Secondary insights represented by cold technical cyan indicators",
        "Modern Tech Typography: Minimalist geometric sans-serif fonts for clear readability"
      ]
    },
    {
      id: "light",
      name: "Frosted Glassmorphism: Luminous Silk",
      badge: "Minimalist Light Mode",
      description: "A luminous, highly polished light mode utilizing semi-translucent glass backdrops, subtle blurred backdrop effects, and delicate violet atmospheric gradients for a modern corporate look.",
      primaryColor: "#10B981", 
      surfaceColor: "#F8FAFC", 
      textColor: "#0F172A", 
      successColor: "#10B981", 
      accentColor: "#8B5CF6", // Violet Accents
      fontHeading: "Inter Semibold Sans",
      fontBody: "Inter Sans-Serif",
      vibe: "Luminous, modern, glassy transparency layers.",
      details: [
        "Frosted Accent Layers: Lucid glass card overlays reflecting clean backdrop blurs",
        "Soft Violet Highlights: Lavish pastel violet gradients denote critical focus tabs",
        "Luminous Gray Frame: Refreshing off-white aesthetic with plenty of negative space",
        "Fine Stroke Outlines: Hairline light grey borders define element groups cleanly",
        "Neutral Geometric Forms: Professional, balanced interface suitable for daily workspace logging"
      ]
    }
  ];

  const selectedTheme = premiumThemes[currentIndex];
  const isActive = themePreference === selectedTheme.id;

  // DRY helper for thematic wallet mockups
  const renderThemeMockup = (theme: ThemeItem) => {
    const isPixel = theme.id === "neubrutalism" || theme.id === "cozy-pixel" || theme.id === "midnight-pastel";
    return (
      <div 
        style={{ 
          backgroundColor: theme.surfaceColor, 
          color: theme.textColor,
          fontFamily: theme.id === "vivid-ledger"
            ? "'Plus Jakarta Sans', sans-serif"
            : theme.id === "terracotta" 
            ? "'Literata', Georgia, serif" 
            : theme.id === "neubrutalism" 
              ? "'Space Grotesk', sans-serif" 
              : (theme.id === "cozy-pixel" || theme.id === "midnight-pastel")
                ? "'Space Mono', monospace" 
                : "inherit",
          borderWidth: isPixel ? "3px" : theme.id === "vivid-ledger" ? "1.5px" : undefined,
          borderColor: theme.id === "neubrutalism" ? "#000000" : theme.id === "cozy-pixel" ? "#4A4A4A" : theme.id === "midnight-pastel" ? "#6C5CE7" : theme.id === "vivid-ledger" ? "#6366F1" : undefined,
          borderStyle: isPixel ? "solid" : theme.id === "vivid-ledger" ? "solid" : undefined,
          boxShadow: theme.id === "neubrutalism" 
            ? "4px 4px 0px 0px #000000" 
            : theme.id === "cozy-pixel" 
              ? "4px 4px 0px 0px #4A4A4A" 
              : theme.id === "midnight-pastel"
                ? "4px 4px 0px 0px #72E1D1" // Teal glow shadow
                : theme.id === "vivid-ledger"
                  ? "0 10px 25px -5px rgba(99, 102, 241, 0.25)"
                  : undefined,
          borderRadius: theme.id === "vivid-ledger" ? "24px" : isPixel ? "0px" : undefined,
        }}
        className={`p-4 ${isPixel ? '' : theme.id === 'vivid-ledger' ? 'rounded-2xl shadow-lg' : 'rounded-xl border border-dashed border-slate-300 dark:border-slate-800 shadow-sm'} space-y-3 select-none transition-all duration-300 w-full`}
      >
        <div className="flex justify-between items-center">
          <span className={`text-[9px] uppercase tracking-widest font-black ${isPixel ? '' : theme.id === 'vivid-ledger' ? 'text-[#6366F1]' : 'opacity-80 font-serif'}`}>
            {theme.id === 'vivid-ledger' ? 'VIVID PULSE HUD' : theme.id === 'cozy-pixel' ? 'QUEST: MONEY TENDING' : theme.id === 'midnight-pastel' ? 'QUEST: MIDNIGHT STARS' : 'Aura Wallet Mockup'}
          </span>
          <span 
            style={{ 
              backgroundColor: theme.id === 'neubrutalism' ? '#FF6B6B' : theme.id === 'cozy-pixel' ? '#FFD1DC' : theme.id === 'midnight-pastel' ? '#6C5CE7' : theme.id === 'vivid-ledger' ? '#BEF264' : theme.accentColor + "20", 
              color: theme.id === 'vivid-ledger' ? '#111827' : isPixel ? '#FFFFFF' : theme.accentColor,
              borderWidth: isPixel || theme.id === 'vivid-ledger' ? '1px' : '0px',
              borderStyle: isPixel || theme.id === 'vivid-ledger' ? 'solid' : 'none',
              borderColor: theme.id === 'vivid-ledger' ? '#BEF264' : theme.id === 'midnight-pastel' ? '#72E1D1' : '#4A4A4A',
              borderRadius: theme.id === 'vivid-ledger' ? '8px' : isPixel ? '0px' : undefined
            }} 
            className="px-1.5 py-0.5 rounded text-[8px] font-bold tracking-widest uppercase font-sans font-black"
          >
            {theme.id === 'vivid-ledger' ? 'VIBE: VIVID GROW' : theme.id === 'cozy-pixel' ? 'VIBE: COZY 8-BIT' : theme.id === 'midnight-pastel' ? 'VIBE: MAGIC GLOW' : 'Feeling: Reflective'}
          </span>
        </div>

        {/* Sample Content Details */}
        <div className="space-y-1 text-left">
          <p className="text-[10px] opacity-75 font-sans font-medium">
            {theme.id === 'vivid-ledger' ? 'TOTAL CASHFLOW (AVAILABLE)' : theme.id === 'cozy-pixel' ? 'HP (AVAILABLE BUDGET)' : theme.id === 'midnight-pastel' ? 'HP (MOONLIT BUDGET)' : 'Available Mindfulness Budget'}
          </p>
          <p className="text-sm sm:text-base font-black leading-none tracking-tight">
            RM 2,450.00
          </p>
        </div>

        {/* Success Green or standard metric */}
        <div className={`flex justify-between items-center pt-1.5 ${isPixel ? 'border-t-2' : 'border-t border-black/5 dark:border-white/5'}`} style={{ borderColor: theme.id === 'midnight-pastel' ? '#6C5CE7' : theme.id === 'vivid-ledger' ? '#6366F1' : '#000000' }}>
          <span className="text-[9px] font-sans flex items-center gap-1">
            <span 
              style={{ 
                backgroundColor: theme.id === 'cozy-pixel' ? '#BFFFC7' : theme.id === 'midnight-pastel' ? '#72E1D1' : theme.id === 'vivid-ledger' ? '#BEF264' : theme.primaryColor, 
                borderWidth: isPixel || theme.id === 'vivid-ledger' ? '1px' : '0px',
                borderStyle: isPixel || theme.id === 'vivid-ledger' ? 'solid' : 'none',
                borderColor: theme.id === 'vivid-ledger' ? '#BEF264' : theme.id === 'midnight-pastel' ? '#72E1D1' : '#4A4A4A'
              }} 
              className="w-1.5 h-1.5 rounded-full inline-block"
            />
            {theme.id === 'vivid-ledger' ? 'SAVINGS GROWTH' : theme.id === 'cozy-pixel' ? 'MP (SAVINGS LEVEL)' : theme.id === 'midnight-pastel' ? 'MP (STAR RESERVES)' : 'Pulse Wellness Trend'}
          </span>
          <span 
            className={`text-[10px] font-bold font-sans ${isPixel || theme.id === 'vivid-ledger' ? 'border-2 px-1 rounded-[0px]' : ''}`}
            style={{
              color: theme.id === 'vivid-ledger' ? '#111827' : theme.id === 'midnight-pastel' ? '#E6E1E5' : '#4A4A4A',
              borderColor: theme.id === 'vivid-ledger' ? '#BEF264' : theme.id === 'midnight-pastel' ? '#72E1D1' : '#4A4A4A',
              backgroundColor: theme.id === 'vivid-ledger' ? '#BEF264' : theme.id === 'midnight-pastel' ? '#1C1B1F' : theme.id === 'cozy-pixel' ? '#BFFFC7' : undefined,
              borderRadius: theme.id === 'vivid-ledger' ? '6px' : undefined
            }}
          >
            {theme.id === 'vivid-ledger' ? '🔥 STREAKING' : 
             theme.id === 'midnight-pastel' ? '🌙 NOCTURNAL' : 
             theme.id === 'cozy-pixel' ? '💖 FULL HP' : 
             theme.id === 'terracotta' ? '🍃 Sustained' : 
             theme.id === 'neubrutalism' ? '⚡ OPTIMIZED' : 
             theme.id === 'light' ? '🫧 LUMINOUS' : 
             theme.id === 'dark' ? '🟢 ECLIPSED' : 
             '🟢 Stable 96%'}
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto font-sans">
      {/* Back button header navigation row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-350 hover:text-emerald-600 dark:hover:text-emerald-400 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-2 rounded-xl cursor-pointer transition shadow-sm"
          >
            ← Back to Settings Menu
          </button>
          <h2 className="text-sm sm:text-base font-black text-slate-905 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 text-amber-500 animate-pulse" />
            <span>Premium Aesthetics</span>
          </h2>
        </div>
      </div>

      <div className="space-y-1">
        <span className="px-2.5 py-0.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold tracking-widest uppercase rounded-full">
          Responsive Theme Deck
        </span>
        <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
          Customize Visual Experience
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xl">
          Apply our fine-crafted color aesthetics to suit your design vibe. Instantly switch to the charming Pastel Pixel Art adventure garden, Terracotta Zen palette, Neubrutalism deck, or standard modes.
        </p>
      </div>

      {/* MOBILE VERTICAL CARD DECK - No arrow clicking or carousel, swipeless. Highly accessible */}
      <div className="block md:hidden space-y-4">
        {premiumThemes.map((theme) => {
          const isThemeActive = themePreference === theme.id;
          return (
            <div 
              key={theme.id} 
              className={`p-5 rounded-2xl bg-white dark:bg-[#161B22] border-2 transition-all ${
                isThemeActive 
                  ? 'border-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.15)]' 
                  : 'border-slate-200 dark:border-slate-800/80 shadow-md'
              } flex flex-col gap-4`}
            >
              <div className="flex justify-between items-start gap-2">
                <div>
                  <span className="text-[8.5px] uppercase tracking-wider font-extrabold px-2 py-0.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-650 dark:text-indigo-400">
                    {theme.badge}
                  </span>
                  <h4 className="text-sm font-black text-slate-900 dark:text-white mt-1.5 flex items-center gap-1.5">
                    {theme.name}
                  </h4>
                </div>
                {isThemeActive && (
                  <span className="flex items-center gap-1 text-[9px] font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-wider shrink-0 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-lg">
                    <Check className="w-3 h-3 stroke-[3]" /> Active
                  </span>
                )}
              </div>

              <p className="text-[11.5px] text-slate-500 dark:text-slate-400 leading-relaxed font-normal">
                {theme.description}
              </p>

              {/* Wallet Mockup */}
              <div className="py-1">
                {renderThemeMockup(theme)}
              </div>

              {/* Design outlines list */}
              <div className="space-y-1.5 text-left bg-slate-50 dark:bg-slate-900/40 p-3 rounded-xl border border-slate-100 dark:border-slate-800/70">
                <span className="text-[9px] uppercase font-black text-slate-500 tracking-wider">
                  Palette Outlines:
                </span>
                <ul className="space-y-1 text-[10px] text-slate-600 dark:text-slate-400">
                  {theme.details.slice(0, 3).map((detail, dIdx) => (
                    <li key={dIdx} className="flex items-start gap-1">
                      <span className="text-emerald-500 font-bold select-none">•</span>
                      <span>{detail}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Selector Action */}
              <button
                type="button"
                disabled={isThemeActive}
                onClick={() => handleThemePreferenceChange(theme.id)}
                className={`w-full py-2.5 px-3 rounded-xl font-bold text-xs transition duration-150 flex items-center justify-center gap-1.5 select-none cursor-pointer active:scale-97 ${
                  isThemeActive 
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20" 
                    : "bg-emerald-500 hover:bg-emerald-600 text-black shadow-md font-black"
                }`}
              >
                {isThemeActive ? (
                  <>
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                    <span>Currently Active</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Apply & Set Theme</span>
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>

      {/* DESKTOP TWO-COLUMN MULTI-DECK DASHBOARD - Highly professional sidebar list + sticky active live preview container */}
      <div className="hidden md:grid grid-cols-12 gap-6 items-start">
        {/* Left column: scrollable deck selectors */}
        <div className="col-span-12 lg:col-span-5 flex flex-col gap-3">
          {premiumThemes.map((theme, idx) => {
            const isThemeActive = themePreference === theme.id;
            const isThemeSelected = currentIndex === idx;
            return (
              <button
                key={theme.id}
                onClick={() => setCurrentIndex(idx)}
                type="button"
                className={`w-full text-left p-4 rounded-xl border-2 transition-all flex items-start justify-between gap-3 cursor-pointer ${
                  isThemeSelected
                    ? 'border-emerald-500 bg-emerald-500/5 dark:bg-emerald-500/[0.02] shadow-md ring-1 ring-emerald-500'
                    : isThemeActive
                      ? 'border-slate-310 dark:border-slate-800 bg-slate-50/40 dark:bg-[#161B22]/30'
                      : 'border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#161B22]/70 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[8px] uppercase tracking-wider font-extrabold px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                      {theme.id}
                    </span>
                    {isThemeActive && (
                      <span className="text-[8px] font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-widest">
                        ● Active
                      </span>
                    )}
                  </div>
                  <h4 className="text-xs font-bold text-slate-850 dark:text-white mt-1.5 truncate">
                    {theme.name}
                  </h4>
                  <p className="text-[10px] text-slate-400 dark:text-slate-500 truncate mt-0.5">
                    {theme.vibe}
                  </p>
                </div>
                <div className="shrink-0 flex items-center justify-center p-1 border rounded-lg bg-slate-100 dark:bg-slate-900 border-slate-205 dark:border-slate-800">
                  <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: theme.primaryColor }} />
                </div>
              </button>
            );
          })}
        </div>

        {/* Right column: Sticky interactive high-fidelity preview container elements */}
        <div className="col-span-12 lg:col-span-7 bg-white dark:bg-[#161B22] p-5.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-5 sticky top-24">
          <div className="flex justify-between items-start gap-3">
            <div>
              <span className="px-2 py-0.5 bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 text-[9px] font-black tracking-widest uppercase rounded-full">
                {selectedTheme.badge}
              </span>
              <h4 className="text-base font-bold text-slate-900 dark:text-white mt-1.5">
                {selectedTheme.name}
              </h4>
            </div>
            {isActive && (
              <span className="flex items-center gap-1 text-[9.5px] font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-wider bg-emerald-500/15 border border-emerald-500/20 px-2.5 py-1 rounded-full">
                <Check className="w-3.5 h-3.5 stroke-[2.5]" /> Active
              </span>
            )}
          </div>

          <p className="text-xs text-slate-505 dark:text-slate-400 leading-relaxed font-normal">
            {selectedTheme.description}
          </p>

          {/* Render layout live mockup */}
          <div className="py-1">
            {renderThemeMockup(selectedTheme)}
          </div>

          {/* Design system outlines breakdowns */}
          <div className="space-y-2 pt-3 border-t border-slate-150 dark:border-slate-800">
            <span className="text-[10px] uppercase font-black text-slate-550 dark:text-slate-400 font-mono tracking-wider block">
              Design Outlines & Accents:
            </span>
            <ul className="space-y-1 text-[11px] text-slate-600 dark:text-slate-400">
              {selectedTheme.details.map((detail, idx) => (
                <li key={idx} className="flex items-start gap-1.5">
                  <span className="text-emerald-500 font-bold select-none">•</span>
                  <span>{detail}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Apply select button inside sticky preview card */}
          <div className="pt-3 border-t border-slate-150 dark:border-slate-800">
            <button
              type="button"
              disabled={isActive}
              onClick={() => handleThemePreferenceChange(selectedTheme.id)}
              className={`w-full py-2.5 px-4 rounded-xl font-bold text-xs transition duration-200 flex items-center justify-center gap-2 select-none cursor-pointer active:scale-98 ${
                isActive 
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20" 
                  : "bg-emerald-500 hover:bg-emerald-600 active:scale-[0.99] text-[#0A0B0E] shadow-md shadow-emerald-500/15 font-black"
              }`}
            >
              {isActive ? (
                <>
                  <Check className="w-4 h-4 stroke-[3]" />
                  <span>Interactive Theme in Current Active Use</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 stroke-[2.5]" />
                  <span>Apply & Activate "{selectedTheme.name}" Style</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
