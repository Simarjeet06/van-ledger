"use client";

import { SHIFT_LABELS } from "@/lib/constants";
import type { EntryFormState } from "@/lib/entry-actions";
import { DateChoice } from "./date-choice";
import { ErrorText, Field, inputClass, SubmitButton } from "./ui";
import { useEntryForm } from "./use-entry-form";

export type PaymentValues = {
  entry_date: string;
  period_from: string;
  period_to: string;
  shift: "day" | "night";
  amount: number;
  payer: string;
  note: string | null;
};

export function PaymentForm({
  action,
  isAdmin,
  today,
  yesterday,
  initial,
  submitLabel = "Save payment",
}: {
  action: (state: EntryFormState, formData: FormData) => Promise<EntryFormState>;
  isAdmin: boolean;
  today: string;
  yesterday: string;
  initial?: PaymentValues;
  submitLabel?: string;
}) {
  const { onSubmit, pending, error } = useEntryForm(action);

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <Field label="Date received">
        <DateChoice
          name="entry_date"
          today={today}
          yesterday={yesterday}
          isAdmin={isAdmin}
          defaultValue={initial?.entry_date}
        />
      </Field>

      <fieldset>
        <legend className="mb-1 text-sm font-medium text-muted">
          Covers which days? <span className="font-normal text-subtle">(for 2–3 days together)</span>
        </legend>
        <div className="grid grid-cols-2 gap-2">
          <Field label="From">
            <input
              name="period_from"
              type="date"
              required
              defaultValue={initial?.period_from ?? today}
              className={inputClass}
            />
          </Field>
          <Field label="To">
            <input
              name="period_to"
              type="date"
              required
              defaultValue={initial?.period_to ?? today}
              className={inputClass}
            />
          </Field>
        </div>
      </fieldset>

      {isAdmin && (
        <Field label="Shift">
          <select name="shift" required defaultValue={initial?.shift ?? ""} className={inputClass}>
            <option value="" disabled>
              Choose…
            </option>
            {(["day", "night"] as const).map((s) => (
              <option key={s} value={s}>
                {SHIFT_LABELS[s]}
              </option>
            ))}
          </select>
        </Field>
      )}

      <Field label="Amount received (₹)">
        <input
          name="amount"
          type="number"
          inputMode="decimal"
          min="1"
          step="0.01"
          required
          defaultValue={initial?.amount}
          className={inputClass}
        />
      </Field>

      <Field label="Received from">
        <input
          name="payer"
          required
          placeholder="e.g. Amul depot"
          defaultValue={initial?.payer}
          className={inputClass}
        />
      </Field>

      <Field label="Note">
        <input name="note" defaultValue={initial?.note ?? ""} className={inputClass} />
      </Field>

      <Field label={initial ? "Replace receipt photo" : "Receipt photo"} hint="Optional.">
        <input
          name="photo"
          type="file"
          accept="image/*"
          capture="environment"
          className="block w-full text-sm text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-line-strong file:px-3 file:py-2 file:font-medium"
        />
      </Field>

      <ErrorText message={error} />
      <SubmitButton pending={pending}>{submitLabel}</SubmitButton>
    </form>
  );
}
