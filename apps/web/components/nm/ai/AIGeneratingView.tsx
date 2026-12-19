"use client";

import { useEffect, useState } from "react";
import { Check, Sparkles } from "lucide-react";

const stages = ["Understanding your idea", "Structuring the questions", "Refining the form"];

export function AIGeneratingView() {
  const [activeStage, setActiveStage] = useState(0);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setActiveStage((current) => Math.min(current + 1, stages.length - 1));
    }, 1800);

    return () => window.clearInterval(interval);
  }, []);

  return (
    <div className="flex min-h-full items-center justify-center px-4 py-10 sm:px-6">
      <div className="w-full max-w-md">
        {/* AI Indicator */}
        <div className="mb-7 flex items-center gap-3">
          <div className="relative flex size-11 shrink-0 items-center justify-center rounded-xl border border-emerald-500/20 bg-emerald-300/20 text-emerald-700 dark:border-emerald-300/20 dark:bg-emerald-300/10 dark:text-emerald-200">
            <Sparkles className="size-5" />

            <span className="absolute inset-0 animate-ping rounded-xl bg-emerald-400/10" />
          </div>

          <div>
            <p className="text-sm font-semibold text-emerald-950 dark:text-emerald-50">
              Growing your form
            </p>

            <p className="mt-0.5 text-xs text-emerald-900/50 dark:text-emerald-50/45">
              A moment while we shape your idea.
            </p>
          </div>
        </div>

        {/* Progress Container */}
        <div className="overflow-hidden rounded-xl border border-emerald-900/10 bg-white/65 shadow-sm shadow-emerald-950/5 dark:border-white/10 dark:bg-white/[0.035]">
          {stages.map((stage, index) => {
            const completed = index < activeStage;
            const active = index === activeStage;

            return (
              <div
                key={stage}
                className={`flex items-center gap-3 px-4 py-4 transition-colors ${
                  index !== stages.length - 1
                    ? "border-b border-emerald-900/10 dark:border-white/10"
                    : ""
                }`}
              >
                {/* Status Icon */}
                <div
                  className={`flex size-7 shrink-0 items-center justify-center rounded-full border transition-all duration-300 ${
                    completed
                      ? "border-emerald-500 bg-emerald-400 text-emerald-950 dark:border-emerald-300 dark:bg-emerald-300"
                      : active
                        ? "border-emerald-500/50 bg-emerald-300/15 text-emerald-700 dark:border-emerald-300/50 dark:bg-emerald-300/10 dark:text-emerald-200"
                        : "border-emerald-900/10 bg-white/70 text-emerald-900/30 dark:border-white/10 dark:bg-white/[0.04] dark:text-emerald-50/25"
                  }`}
                >
                  {completed ? (
                    <Check className="size-3.5" />
                  ) : (
                    <span
                      className={`size-1.5 rounded-full ${
                        active
                          ? "animate-pulse bg-emerald-500 dark:bg-emerald-300"
                          : "bg-emerald-900/20 dark:bg-white/20"
                      }`}
                    />
                  )}
                </div>

                {/* Stage Label */}
                <span
                  className={`text-xs font-medium transition-colors ${
                    active || completed
                      ? "text-emerald-950 dark:text-emerald-50"
                      : "text-emerald-900/35 dark:text-emerald-50/30"
                  }`}
                >
                  {stage}
                </span>

                {active && (
                  <span className="ml-auto flex items-center gap-1.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-200">
                    <span className="size-1.5 animate-pulse rounded-full bg-emerald-500 dark:bg-emerald-300" />
                    Working
                  </span>
                )}

                {completed && (
                  <span className="ml-auto text-[10px] font-medium text-emerald-700/60 dark:text-emerald-200/50">
                    Complete
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <p className="mt-4 text-center text-[11px] leading-5 text-emerald-900/40 dark:text-emerald-50/35">
          Your questions are being carefully structured.
        </p>
      </div>
    </div>
  );
}
