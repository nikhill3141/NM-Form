"use client";

import {
  AlignLeft,
  ArrowLeft,
  Calendar,
  Check,
  CircleCheck,
  CircleDot,
  Clock,
  Hash,
  Link as LinkIcon,
  ListChecks,
  Mail,
  Phone,
  Sparkles,
  Star,
  Type,
} from "lucide-react";

import type { AIFormField, AIFormProposal } from "./AIGenerationWrapper";

interface AIReviewViewProps {
  proposal: AIFormProposal;
  mode: "create" | "add";
  onApply: () => void;
  onBack: () => void;
}

function FieldIcon({ type }: { type: AIFormField["type"] }) {
  const className = "size-4";

  switch (type) {
    case "email":
      return <Mail className={className} />;

    case "phone":
      return <Phone className={className} />;

    case "number":
      return <Hash className={className} />;

    case "date":
      return <Calendar className={className} />;

    case "time":
      return <Clock className={className} />;

    case "url":
      return <LinkIcon className={className} />;

    case "single_select":
      return <CircleDot className={className} />;

    case "multi_select":
      return <ListChecks className={className} />;

    case "rating":
      return <Star className={className} />;

    case "yes_no":
      return <CircleCheck className={className} />;

    case "long_text":
      return <AlignLeft className={className} />;

    default:
      return <Type className={className} />;
  }
}

function FieldPreview({ field }: { field: AIFormField }) {
  const simpleInputTypes = ["short_text", "email", "phone", "number", "url", "date", "time"];

  return (
    <div
      data-lenis-prevent
      className="group overflow-hidden rounded-xl border border-emerald-900/10 bg-white/75 transition hover:border-emerald-500/25 dark:border-white/10 dark:bg-white/[0.035] dark:hover:border-emerald-300/20"
    >
      {/* Question Header */}
      <div className="flex items-start gap-3 px-3.5 py-3.5 sm:px-4">
        <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border border-emerald-500/15 bg-emerald-300/15 text-emerald-700 dark:border-emerald-300/15 dark:bg-emerald-300/10 dark:text-emerald-200">
          <FieldIcon type={field.type} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <p className="text-sm font-medium leading-5 text-emerald-950 dark:text-emerald-50">
              {field.label}

              {field.required && (
                <span className="ml-1 text-emerald-600 dark:text-emerald-300">*</span>
              )}
            </p>

            <span className="hidden shrink-0 rounded-md border border-emerald-900/10 bg-emerald-50/70 px-2 py-1 text-[9px] font-medium capitalize text-emerald-800/55 dark:border-white/10 dark:bg-white/[0.04] dark:text-emerald-100/45 sm:block">
              {field.type.replaceAll("_", " ")}
            </span>
          </div>

          {field.description && (
            <p className="mt-1 text-[11px] leading-4 text-emerald-900/50 dark:text-emerald-50/45">
              {field.description}
            </p>
          )}
        </div>
      </div>

      {/* Field Preview */}
      <div className="border-t border-emerald-900/10 px-3.5 py-3 dark:border-white/10 sm:px-4">
        {/* Simple Inputs */}
        {simpleInputTypes.includes(field.type) && (
          <div className="rounded-lg border border-emerald-900/10 bg-emerald-50/60 px-3 py-2.5 text-xs text-emerald-900/40 dark:border-white/10 dark:bg-black/15 dark:text-emerald-50/35">
            {field.placeholder || "Your answer"}
          </div>
        )}

        {/* Long Text */}
        {field.type === "long_text" && (
          <div className="min-h-16 rounded-lg border border-emerald-900/10 bg-emerald-50/60 px-3 py-2.5 text-xs text-emerald-900/40 dark:border-white/10 dark:bg-black/15 dark:text-emerald-50/35">
            {field.placeholder || "Your answer"}
          </div>
        )}

        {/* Single Select */}
        {field.type === "single_select" && (
          <div className="flex flex-wrap gap-2">
            {(field.options ?? []).map((option) => (
              <div
                key={option}
                className="inline-flex items-center gap-2 rounded-lg border border-emerald-900/10 bg-white/60 px-3 py-2 text-xs text-emerald-900/65 dark:border-white/10 dark:bg-white/[0.035] dark:text-emerald-50/60"
              >
                <span className="size-3 rounded-full border border-emerald-900/25 dark:border-white/25" />
                {option}
              </div>
            ))}
          </div>
        )}

        {/* Multi Select */}
        {field.type === "multi_select" && (
          <div className="flex flex-wrap gap-2">
            {(field.options ?? []).map((option) => (
              <div
                key={option}
                className="inline-flex items-center gap-2 rounded-lg border border-emerald-900/10 bg-white/60 px-3 py-2 text-xs text-emerald-900/65 dark:border-white/10 dark:bg-white/[0.035] dark:text-emerald-50/60"
              >
                <span className="size-3 rounded border border-emerald-900/25 dark:border-white/25" />
                {option}
              </div>
            ))}
          </div>
        )}

        {/* Yes / No */}
        {field.type === "yes_no" && (
          <div className="grid grid-cols-2 gap-2">
            {["Yes", "No"].map((option) => (
              <div
                key={option}
                className="rounded-lg border border-emerald-900/10 bg-white/60 px-3 py-2.5 text-center text-xs text-emerald-900/65 dark:border-white/10 dark:bg-white/[0.035] dark:text-emerald-50/60"
              >
                {option}
              </div>
            ))}
          </div>
        )}

        {/* Rating */}
        {field.type === "rating" && (
          <div className="flex flex-wrap gap-1.5">
            {Array.from({ length: 5 }).map((_, index) => (
              <div
                key={index}
                className="flex size-8 items-center justify-center rounded-lg border border-emerald-900/10 bg-white/60 text-[11px] text-emerald-800/60 dark:border-white/10 dark:bg-white/[0.035] dark:text-emerald-100/55"
              >
                <Star className="size-3.5" />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function AIReviewView({ proposal, mode, onApply, onBack }: AIReviewViewProps) {
  const questionLabel = proposal.fields.length === 1 ? "question" : "questions";

  return (
    <div
      data-lenis-prevent
      className="mx-auto w-full max-w-2xl px-4 py-6 pb-28 sm:px-8 sm:py-8 sm:pb-28"
    >
      {/* Intro */}
      {/* <div className="mb-6">
        <div className="mb-3 flex items-center gap-2">
          <div className="flex size-8 items-center justify-center rounded-lg border border-emerald-500/15 bg-emerald-300/15 text-emerald-700 dark:border-emerald-300/15 dark:bg-emerald-300/10 dark:text-emerald-200">
            <Sparkles className="size-4" />
          </div>

          <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-700/65 dark:text-emerald-200/60">
            AI generated draft
          </span>
        </div>

        <h1 className="text-2xl font-semibold tracking-tight text-emerald-950 dark:text-white">
          {mode === "add" ? "Your new questions are ready" : "Your form is ready"}
        </h1>

        <p className="mt-2 text-sm leading-5 text-emerald-900/55 dark:text-emerald-50/50">
          Review the generated structure below. You can customize every question directly in the
          builder after applying.
        </p>
      </div> */}

      {/* Form Summary */}
      <section className="mb-6 rounded-xl border border-emerald-900/10 bg-white/70 px-4 py-4 shadow-sm shadow-emerald-950/5 dark:border-white/10 dark:bg-white/[0.035] sm:px-5 sm:py-5">
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-700/60 dark:text-emerald-200/55">
          {mode === "add" ? "Suggested addition" : "Your new form"}
        </p>

        <h2 className="mt-2 text-lg font-semibold tracking-tight text-emerald-950 dark:text-emerald-50 sm:text-xl">
          {proposal.title}
        </h2>

        {proposal.description && (
          <p className="mt-2 text-xs leading-5 text-emerald-900/55 dark:text-emerald-50/50 sm:text-sm">
            {proposal.description}
          </p>
        )}

        <div className="mt-4 flex items-center gap-2 border-t border-emerald-900/10 pt-3 text-[11px] text-emerald-900/50 dark:border-white/10 dark:text-emerald-50/45">
          <span className="flex size-5 items-center justify-center rounded-md bg-emerald-300/20 text-emerald-700 dark:text-emerald-200">
            <Check className="size-3" />
          </span>

          <span className="font-medium">
            {proposal.fields.length} {questionLabel} generated
          </span>
        </div>
      </section>

      {/* Questions */}
      <section>
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <p className="text-sm font-semibold text-emerald-950 dark:text-emerald-50">Questions</p>

            <p className="mt-0.5 text-[11px] text-emerald-900/45 dark:text-emerald-50/40">
              Preview of your generated fields
            </p>
          </div>

          <span className="rounded-full border border-emerald-500/15 bg-emerald-300/15 px-2.5 py-1 text-[10px] font-medium text-emerald-800 dark:border-emerald-300/15 dark:text-emerald-200">
            Ready to review
          </span>
        </div>

        <div className="space-y-2.5">
          {proposal.fields.map((field, index) => (
            <div key={`${field.label}-${index}`} className="relative">
              <span className="absolute -left-7 top-5 hidden w-5 text-right text-[10px] font-medium tabular-nums text-emerald-900/35 dark:text-emerald-50/30 sm:block">
                {String(index + 1).padStart(2, "0")}
              </span>

              <FieldPreview field={field} />
            </div>
          ))}
        </div>
      </section>

      {/* Bottom Actions */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-emerald-900/10 bg-white/90 px-3 py-3 backdrop-blur-xl dark:border-white/10 dark:bg-[#091a11]/90 sm:px-6">
        <div className="mx-auto flex w-full max-w-2xl items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-lg border border-transparent px-3 py-2.5 text-xs font-medium text-emerald-900/60 transition hover:border-emerald-900/10 hover:bg-emerald-50 hover:text-emerald-950 dark:text-emerald-50/55 dark:hover:border-white/10 dark:hover:bg-white/[0.05] dark:hover:text-emerald-50"
          >
            <ArrowLeft className="size-3.5" />
            Change idea
          </button>

          <button
            type="button"
            onClick={onApply}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-300 px-4 py-2.5 text-xs font-semibold text-emerald-950 shadow-sm transition hover:bg-emerald-200"
          >
            <Check className="size-3.5" />
            Apply to builder
          </button>
        </div>
      </div>
    </div>
  );
}
