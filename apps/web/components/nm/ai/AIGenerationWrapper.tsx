"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, Sparkles, X } from "lucide-react";

import { AIPromptView } from "./AIPromptView";
import { AIGeneratingView } from "./AIGeneratingView";
import { AIReviewView } from "./AIReviewView";
import { trpc } from "~/trpc/client";

export type AIGenerationState = "prompt" | "generating" | "review";

export type AIFieldType =
  | "short_text"
  | "long_text"
  | "email"
  | "number"
  | "single_select"
  | "multi_select"
  | "phone"
  | "date"
  | "rating"
  | "yes_no"
  | "url"
  | "time";

export interface AIFormField {
  label: string;
  description: string | null;
  type: AIFieldType;
  placeholder: string | null;
  required: boolean;
  options: string[];
}

export interface AIFormProposal {
  title: string;
  description: string | null;
  fields: AIFormField[];
}

interface AIGenerationWrapperProps {
  open: boolean;
  onClose: () => void;
  onApply: (proposal: AIFormProposal, mode: "create" | "add") => void;
  existingFields?: AIFormField[];
  defaultMode?: "create" | "add";
}

export function AIGenerationWrapper({
  open,
  onClose,
  onApply,
  existingFields = [],
  defaultMode = "create",
}: AIGenerationWrapperProps) {
  const [state, setState] = useState<AIGenerationState>("prompt");
  const [prompt, setPrompt] = useState("");
  const [mode, setMode] = useState<"create" | "add">(defaultMode);
  const [proposal, setProposal] = useState<AIFormProposal | null>(null);
  const [error, setError] = useState<string | null>(null);

  const generateForm = trpc.form.generateWithAI.useMutation({
    onSuccess: (result) => {
      setProposal(result);
      setError(null);
      setState("review");
    },

    onError: (mutationError) => {
      setError(mutationError.message);
      setState("prompt");
    },
  });

  useEffect(() => {
    if (!open) return;

    setState("prompt");
    setProposal(null);
    setError(null);
    setPrompt("");
    setMode(defaultMode);
  }, [open, defaultMode]);

  const handleClose = () => {
    if (generateForm.isPending) return;

    onClose();
  };

  const handleGenerate = () => {
    const trimmedPrompt = prompt.trim();

    if (trimmedPrompt.length < 3) {
      setError("Tell us a little more about the form you want.");
      return;
    }

    setError(null);
    setState("generating");

    generateForm.mutate({
      prompt: trimmedPrompt,
      mode,
      existingFields,
    });
  };

  const handleBack = () => {
    if (generateForm.isPending) return;

    setState("prompt");
    setProposal(null);
    setError(null);
  };

  const handleApply = () => {
    if (!proposal) return;

    onApply(proposal, mode);

    onClose();

    setState("prompt");
    setProposal(null);
    setPrompt("");
    setError(null);
  };

  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/35 p-2 backdrop-blur-md sm:p-5">
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close AI generator"
        onClick={handleClose}
        disabled={generateForm.isPending}
        className="absolute inset-0 cursor-default bg-emerald-950/10 dark:bg-black/40"
      />

      {/* Main Window */}
      <div className="relative flex h-[min(760px,calc(100dvh-16px))] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-emerald-900/10 bg-white/95 shadow-2xl shadow-emerald-950/15 dark:border-white/10 dark:bg-[#091a11]/95 dark:shadow-black/50 sm:h-[min(760px,calc(100dvh-40px))] sm:rounded-3xl">
        {/* Header */}
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-emerald-900/10 bg-white/50 px-3 dark:border-white/10 dark:bg-white/[0.025] sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            {state !== "prompt" && (
              <button
                type="button"
                onClick={handleBack}
                disabled={generateForm.isPending}
                aria-label="Go back"
                className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-emerald-900/10 bg-white/65 text-emerald-900/60 transition hover:border-emerald-500/30 hover:bg-emerald-50 hover:text-emerald-800 disabled:pointer-events-none disabled:opacity-40 dark:border-white/10 dark:bg-white/[0.04] dark:text-emerald-50/60 dark:hover:bg-white/[0.08] dark:hover:text-emerald-100"
              >
                <ArrowLeft className="size-4" />
              </button>
            )}

            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-emerald-500/20 bg-emerald-300/20 text-emerald-700 dark:border-emerald-300/20 dark:bg-emerald-300/10 dark:text-emerald-200">
                <Sparkles className="size-4" />
              </div>

              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-emerald-950 dark:text-emerald-50">
                  {state === "review" ? "Review your draft" : "Create with AI"}
                </p>

                <p className="hidden text-[11px] text-emerald-900/45 dark:text-emerald-50/40 sm:block">
                  {state === "review"
                    ? "Make sure everything looks right"
                    : "Turn your idea into a beautiful form"}
                </p>
              </div>
            </div>
          </div>

          {/* Close Button */}
          <button
            type="button"
            onClick={handleClose}
            disabled={generateForm.isPending}
            aria-label="Close"
            className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-transparent text-emerald-900/45 transition hover:border-emerald-900/10 hover:bg-emerald-50 hover:text-emerald-900 disabled:pointer-events-none disabled:opacity-40 dark:text-emerald-50/45 dark:hover:border-white/10 dark:hover:bg-white/[0.06] dark:hover:text-emerald-50 sm:w-auto sm:px-3"
          >
            <X className="size-4 sm:hidden" />

            <span className="hidden text-xs font-medium sm:block">Close</span>
          </button>
        </header>

        {/* Content */}
        <main className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain bg-emerald-50/35 dark:bg-black/10">
          {state === "prompt" && (
            <AIPromptView
              prompt={prompt}
              setPrompt={setPrompt}
              mode={mode}
              setMode={setMode}
              onGenerate={handleGenerate}
              error={error}
              hasExistingFields={existingFields.length > 0}
            />
          )}

          {state === "generating" && <AIGeneratingView />}

          {state === "review" && proposal && (
            <AIReviewView
              proposal={proposal}
              mode={mode}
              onApply={handleApply}
              onBack={handleBack}
            />
          )}
        </main>
      </div>
    </div>
  );
}
