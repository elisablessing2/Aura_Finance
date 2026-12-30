import React from "react";

interface RenderMessageTextProps {
  text: string;
}

export default function RenderMessageText({ text }: RenderMessageTextProps) {
  if (!text) return null;
  const lines = text.split("\n");

  return (
    <div className="space-y-1.5 leading-relaxed break-words">
      {lines.map((line, lineIdx) => {
        let isBullet = false;
        let displayLine = line;

        // Match bullet lists starting with "* " or "- "
        if (line.trim().startsWith("* ") || line.trim().startsWith("- ")) {
          isBullet = true;
          // Strip the bullet marker
          displayLine = line.trim().replace(/^[\*\-]\s+/, "");
        }

        const regex = /(\*\*.*?\*\*|\*.*?\*|<u>.*?<\/u>|__.*?__|_[^_]+?_)/g;
        const parts = displayLine.split(regex);

        const parsedElements = parts.map((part, pIdx) => {
          if (part.startsWith("**") && part.endsWith("**")) {
            return (
              <strong key={pIdx} className="font-extrabold text-[#0D0F14] dark:text-white">
                {part.slice(2, -2)}
              </strong>
            );
          }
          if (part.startsWith("*") && part.endsWith("*")) {
            return (
              <em key={pIdx} className="italic text-slate-700 dark:text-slate-350">
                {part.slice(1, -1)}
              </em>
            );
          }
          if (part.startsWith("_") && part.endsWith("_") && !part.startsWith("__")) {
            return (
              <em key={pIdx} className="italic text-slate-700 dark:text-slate-350">
                {part.slice(1, -1)}
              </em>
            );
          }
          if (part.startsWith("<u>") && part.endsWith("</u>")) {
            return (
              <span key={pIdx} className="underline decoration-emerald-500/50 decoration-2 underline-offset-2 font-semibold text-[#0D0F14] dark:text-white">
                {part.slice(3, -4)}
              </span>
            );
          }
          if (part.startsWith("__") && part.endsWith("__")) {
            return (
              <span key={pIdx} className="underline decoration-emerald-500/50 decoration-2 underline-offset-2 font-semibold text-[#0D0F14] dark:text-white">
                {part.slice(2, -2)}
              </span>
            );
          }
          return part;
        });

        if (isBullet) {
          return (
            <div key={lineIdx} className="flex items-start gap-2 pl-2">
              <span className="text-emerald-500 dark:text-emerald-400 font-black shrink-0 mt-1 select-none">•</span>
              <div className="flex-1 text-slate-850 dark:text-slate-205">{parsedElements}</div>
            </div>
          );
        }

        // Check if it's a heading like "#### 📊 Title" or "### Title"
        if (line.trim().startsWith("#")) {
          const depth = (line.match(/^#+/) || [""])[0].length;
          const headingText = line.replace(/^#+\s*/, "");
          const headingParts = headingText.split(regex).map((part, pIdx) => {
            if (part.startsWith("**") && part.endsWith("**")) {
              return <strong key={pIdx}>{part.slice(2, -2)}</strong>;
            }
            return part;
          });

          if (depth === 1 || depth === 2) {
            return (
              <h2 key={lineIdx} className="text-xs sm:text-sm font-black text-[#0D0F14] dark:text-white uppercase tracking-wider pt-2 border-b border-slate-200 dark:border-slate-800 pb-1 mt-3">
                {headingParts}
              </h2>
            );
          } else if (depth === 3) {
            return (
              <h3 key={lineIdx} className="text-[11px] sm:text-xs font-black text-[#0D0F14] dark:text-white uppercase tracking-wider pt-1.5 mt-2">
                {headingParts}
              </h3>
            );
          } else {
            return (
              <h4 key={lineIdx} className="text-[10px] sm:text-[11px] font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wide mt-1.5">
                {headingParts}
              </h4>
            );
          }
        }

        return (
          <p key={lineIdx} className="min-h-[1.25em] text-slate-850 dark:text-slate-205">
            {parsedElements}
          </p>
        );
      })}
    </div>
  );
}
