"use client";

import { ArrowRight, FilePlus2, ListPlus, Sparkles, WandSparkles } from "lucide-react";

interface AIPromptViewProps {
  prompt: string;
  setPrompt: (value: string) => void;
  mode: "create" | "add";
  setMode: (mode: "create" | "add") => void;
  onGenerate: () => void;
  error: string | null;
  hasExistingFields: boolean;
}

const suggestions = [
  "Gym membership",
  "Customer feedback",
  "Event registration",
  "Job application",
];

export function AIPromptView({
  prompt,
  setPrompt,
  mode,
  setMode,
  onGenerate,
  error,
  hasExistingFields,
}: AIPromptViewProps) {
  const canGenerate = prompt.trim().length >= 3;

  const useSuggestion = (suggestion: string) => {
    const prompts: Record<string, string> = {
      "Gym membership": "Create a gym membership registration form",
      "Customer feedback": "Create a customer feedback form",
      "Event registration": "Create an event registration form",
      "Job application": "Create a job application form",
    };

    setPrompt(prompts[suggestion] ?? suggestion);
  };

  return (
    <div className="mx-auto flex min-h-full w-full max-w-2xl flex-col px-4 py-7 sm:px-8 sm:py-10">
      {/* Intro */}
      <div className="mb-7">
        <div className="mb-4 flex size-11 items-center justify-center rounded-xl border border-emerald-500/20 bg-emerald-300/20 text-emerald-700 dark:border-emerald-300/20 dark:bg-emerald-300/10 dark:text-emerald-200">
          <Sparkles className="size-5" />
        </div>

        <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-emerald-700/65 dark:text-emerald-200/60">
          AI form generator
        </p>

        <h1 className="text-2xl font-semibold tracking-tight text-emerald-950 dark:text-white sm:text-3xl">
          What are you building?
        </h1>

        <p className="mt-2 max-w-xl text-sm leading-6 text-emerald-900/55 dark:text-emerald-50/50">
          Describe your form in your own words. We&apos;ll turn your idea into structured questions
          that you can review and customize.
        </p>
      </div>

      {/* Mode Selector */}
      {hasExistingFields && (
        <div className="mb-4 flex w-fit rounded-xl border border-emerald-900/10 bg-white/55 p-1 dark:border-white/10 dark:bg-white/[0.04]">
          <button
            type="button"
            onClick={() => setMode("create")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition ${
              mode === "create"
                ? "bg-emerald-300 text-emerald-950 shadow-sm"
                : "text-emerald-900/55 hover:bg-white/70 hover:text-emerald-950 dark:text-emerald-50/50 dark:hover:bg-white/[0.06] dark:hover:text-emerald-50"
            }`}
          >
            <FilePlus2 className="size-3.5" />
            New form
          </button>

          <button
            type="button"
            onClick={() => setMode("add")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition ${
              mode === "add"
                ? "bg-emerald-300 text-emerald-950 shadow-sm"
                : "text-emerald-900/55 hover:bg-white/70 hover:text-emerald-950 dark:text-emerald-50/50 dark:hover:bg-white/[0.06] dark:hover:text-emerald-50"
            }`}
          >
            <ListPlus className="size-3.5" />
            Add questions
          </button>
        </div>
      )}

      {/* Prompt Input */}
      <div
        className={`overflow-hidden rounded-xl border bg-white/75 shadow-sm transition dark:bg-white/[0.035] ${
          error
            ? "border-red-500/40 focus-within:ring-2 focus-within:ring-red-500/10"
            : "border-emerald-900/10 focus-within:border-emerald-500/40 focus-within:ring-2 focus-within:ring-emerald-500/10 dark:border-white/10 dark:focus-within:border-emerald-300/30"
        }`}
      >
        <textarea
          value={prompt}
          onChange={(event) => {
            setPrompt(event.target.value);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
              event.preventDefault();

              if (canGenerate) {
                onGenerate();
              }
            }
          }}
          placeholder={
            mode === "add"
              ? "e.g. Add questions about fitness goals and preferred workout times..."
              : "e.g. Create a gym membership registration form..."
          }
          maxLength={4000}
          rows={5}
          className="w-full resize-none border-0 bg-transparent px-4 py-4 text-sm leading-6 text-emerald-950 outline-none placeholder:text-emerald-900/35 focus:ring-0 dark:text-emerald-50 dark:placeholder:text-emerald-50/25 sm:py-5"
          autoFocus
        />

        {/* Input Footer */}
        <div className="flex items-center justify-between border-t border-emerald-900/10 bg-emerald-50/40 px-3 py-2.5 dark:border-white/10 dark:bg-white/[0.02]">
          <span className="text-[11px] tabular-nums text-emerald-900/40 dark:text-emerald-50/35">
            {prompt.length}/4000
          </span>

          <button
            type="button"
            disabled={!canGenerate}
            onClick={onGenerate}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-300 px-4 py-2.5 text-xs font-semibold text-emerald-950 shadow-sm transition hover:bg-emerald-200 disabled:pointer-events-none disabled:opacity-35"
          >
            <WandSparkles className="size-3.5" />
            Generate form
            <ArrowRight className="size-3.5" />
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <p className="mt-2.5 rounded-lg border border-red-500/15 bg-red-500/5 px-3 py-2 text-xs text-red-600 dark:text-red-300">
          {error}
        </p>
      )}

      {/* Suggestions */}
      <div className="mt-7">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-700/60 dark:text-emerald-200/55">
            Start with an idea
          </p>

          <Sparkles className="size-3.5 text-emerald-500/50 dark:text-emerald-200/40" />
        </div>

        <div className="flex flex-wrap gap-2">
          {suggestions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => useSuggestion(suggestion)}
              className="group inline-flex items-center gap-2 rounded-lg border border-emerald-900/10 bg-white/65 px-3 py-2.5 text-xs font-medium text-emerald-900/65 transition hover:border-emerald-500/30 hover:bg-emerald-50 hover:text-emerald-950 dark:border-white/10 dark:bg-white/[0.035] dark:text-emerald-50/60 dark:hover:border-emerald-300/25 dark:hover:bg-white/[0.07] dark:hover:text-emerald-50"
            >
              {suggestion}

              <ArrowRight className="size-3 opacity-40 transition group-hover:translate-x-0.5 group-hover:opacity-100" />
            </button>
          ))}
        </div>
      </div>

      {/* Trust Note */}
      <div className="mt-7 flex items-center gap-2 border-t border-emerald-900/10 pt-4 text-[11px] text-emerald-900/45 dark:border-white/10 dark:text-emerald-50/40">
        <span className="size-1.5 shrink-0 rounded-full bg-emerald-500/60" />

        <span>Nothing is saved until you choose to apply the draft.</span>
      </div>
    </div>
  );
}
