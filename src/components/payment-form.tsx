"use client";

import type { EntryFormState } from "@/lib/entry-actions";
import { DateChoice } from "./date-choice";
import { Pa } from "./pa";
import { ShiftChoice } from "./shift-choice";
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
      <Field group={!isAdmin} label="Date received" pa="ਤਾਰੀਖ਼">
        <DateChoice
          name="entry_date"
          today={today}
          yesterday={yesterday}
          isAdmin={isAdmin}
          defaultValue={initial?.entry_date}
        />
      </Field>

      <details
        open={!!initial && initial.period_from !== initial.period_to}
        className="rounded-2xl border border-line bg-soft px-4 py-3 open:pb-4"
      >
        <summary className="min-h-8 cursor-pointer font-semibold text-accent">
          Payment for more than one day? <Pa className="text-muted">ਇੱਕ ਤੋਂ ਵੱਧ ਦਿਨ?</Pa>
        </summary>
        <p className="mt-1 mb-3 text-[15px] text-muted">Leave empty if it is for the date above.</p>
        <div className="grid grid-cols-2 gap-2">
          <Field label="From" pa="ਤੋਂ">
            <input name="period_from" type="date" defaultValue={initial?.period_from} className={inputClass} />
          </Field>
          <Field label="To" pa="ਤੱਕ">
            <input name="period_to" type="date" defaultValue={initial?.period_to} className={inputClass} />
          </Field>
        </div>
      </details>

      {isAdmin && (
        <Field group label="Which shift?" pa="ਕਿਹੜੀ ਸ਼ਿਫਟ?">
          <ShiftChoice options={["day", "night"]} defaultValue={initial?.shift} />
        </Field>
      )}

      <Field label="Amount received (₹)" pa="ਕਿੰਨੇ ਪੈਸੇ ਆਏ">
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

      <Field label="Received from" pa="ਕਿਸ ਤੋਂ">
        <input
          name="payer"
          required
          placeholder="e.g. Amul depot"
          defaultValue={initial?.payer}
          className={inputClass}
        />
      </Field>

      <Field label="Note" pa="ਵੇਰਵਾ" hint="Optional.">
        <input name="note" defaultValue={initial?.note ?? ""} className={inputClass} />
      </Field>

      <Field label={initial ? "Replace receipt photo" : "Receipt photo"} pa="ਰਸੀਦ ਦੀ ਫੋਟੋ" hint="Optional.">
        <input
          name="photo"
          type="file"
          accept="image/*"
          capture="environment"
          className="block w-full text-sm text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-ink file:px-4 file:py-3 file:font-semibold file:text-white"
        />
      </Field>

      <ErrorText message={error} />
      <SubmitButton pending={pending}>{submitLabel}</SubmitButton>
    </form>
  );
}
