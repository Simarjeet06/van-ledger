"use client";

import { useState } from "react";
import { CATEGORY_LABELS, CATEGORY_PA, DRIVER_CATEGORIES, type Category } from "@/lib/constants";
import type { EntryFormState } from "@/lib/entry-actions";
import { CATEGORY_ICONS, Icon } from "./icons";
import { Pa } from "./pa";
import { ErrorText, SubmitButton } from "./ui";
import { useEntryForm } from "./use-entry-form";

const QUICK_AMOUNTS = [100, 500, 1000, 1500];

function Step({ n, en, pa }: { n: number; en: string; pa: string }) {
  return (
    <span className="mb-2 flex items-center gap-2 text-lg font-bold">
      <span className="grid h-8 w-8 place-items-center rounded-full bg-ink text-[15px] text-white">{n}</span>
      {en} <Pa className="text-muted">{pa}</Pa>
    </span>
  );
}

// Three steps for drivers: what, how much, bill photo. Pictures instead of a
// dropdown, one-tap amounts, and today's date unless they say yesterday.
export function DriverExpenseForm({
  action,
  today,
  yesterday,
}: {
  action: (state: EntryFormState, formData: FormData) => Promise<EntryFormState>;
  today: string;
  yesterday: string;
}) {
  const { onSubmit, pending, error } = useEntryForm(action);
  const [category, setCategory] = useState<Category | "">("");
  const [amount, setAmount] = useState("");
  const [isYesterday, setIsYesterday] = useState(false);
  const [photoName, setPhotoName] = useState("");

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-6">
      <input type="hidden" name="entry_date" value={isYesterday ? yesterday : today} />
      <input type="hidden" name="category" value={category} />
      {/* The ledger needs a reason; for drivers the category says it. */}
      <input type="hidden" name="reason" value={category ? CATEGORY_LABELS[category] : ""} />

      <fieldset>
        <legend>
          <Step n={1} en="What for?" pa="ਕਿਸ ਚੀਜ਼ ਦਾ?" />
        </legend>
        <div className="grid grid-cols-3 gap-2">
          {DRIVER_CATEGORIES.map((c) => {
            const on = c === category;
            return (
              <button
                key={c}
                type="button"
                aria-pressed={on}
                onClick={() => setCategory(c)}
                className={`flex min-h-26 flex-col items-center justify-center gap-1 rounded-2xl border-3 px-1 py-2 text-center leading-tight transition-colors ${
                  on ? "border-bad bg-bad-soft text-bad-fg" : "border-line bg-surface text-ink hover:border-line-strong"
                }`}
              >
                <Icon name={CATEGORY_ICONS[c]} size={36} />
                <span className="text-[15px] font-bold">{CATEGORY_LABELS[c].split(" /")[0]}</span>
                <Pa className="text-sm">{CATEGORY_PA[c].split(" /")[0]}</Pa>
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset>
        <legend>
          <Step n={2} en="How much?" pa="ਕਿੰਨੇ ਪੈਸੇ?" />
        </legend>
        <label className="flex h-19 items-center gap-2 rounded-2xl border-3 border-accent px-4">
          <span className="text-4xl font-bold text-muted">₹</span>
          <span className="sr-only">Amount in rupees</span>
          <input
            name="amount"
            type="number"
            inputMode="decimal"
            min="1"
            step="0.01"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0"
            className="w-full min-w-0 bg-transparent text-[40px] font-bold text-fg tabular-nums outline-none placeholder:text-line-strong"
          />
        </label>
        <div className="mt-2 grid grid-cols-4 gap-1.5">
          {QUICK_AMOUNTS.map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setAmount(String(n))}
              className="min-h-12 rounded-xl border-[1.5px] border-line bg-soft text-base font-bold text-ink hover:border-line-strong"
            >
              ₹{n.toLocaleString("en-IN")}
            </button>
          ))}
        </div>
      </fieldset>

      <div>
        <Step n={3} en="Bill photo" pa="ਬਿੱਲ ਦੀ ਫੋਟੋ" />
        <label
          className={`flex min-h-16 cursor-pointer items-center justify-center gap-3 rounded-2xl border-2 px-4 text-lg font-bold ${
            photoName ? "border-good bg-good-soft text-good-fg" : "border-dashed border-ink bg-soft text-ink"
          }`}
        >
          <Icon name={photoName ? "check" : "camera"} size={30} />
          {photoName ? "Photo added ✓" : "Take photo"}
          <input
            name="photo"
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            onChange={(e) => setPhotoName(e.target.files?.[0]?.name ?? "")}
          />
        </label>
      </div>

      <p className="text-muted">
        Date: <b className="text-fg">{isYesterday ? "yesterday" : "today"}</b> ·{" "}
        <button
          type="button"
          onClick={() => setIsYesterday((v) => !v)}
          className="min-h-11 font-semibold text-accent underline"
        >
          {isYesterday ? "Change to today" : "It was yesterday?"}
        </button>
      </p>

      <ErrorText message={error} />
      <div className="sticky bottom-0 -mx-4 border-t border-line bg-canvas/95 px-4 pt-3 pb-4 backdrop-blur">
        {category ? (
          <SubmitButton pending={pending} tone="good">
            <Icon name="check" size={28} strokeWidth={3} /> Save <Pa className="font-bold">ਸੇਵ ਕਰੋ</Pa>
          </SubmitButton>
        ) : (
          <p className="flex min-h-15 items-center justify-center rounded-2xl bg-raised text-center text-lg font-semibold text-muted">
            Choose what it was for <Pa className="ml-1">ਪਹਿਲਾਂ ਚੁਣੋ</Pa>
          </p>
        )}
      </div>
    </form>
  );
}
