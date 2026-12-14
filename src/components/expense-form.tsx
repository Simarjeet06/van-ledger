"use client";

import { useState } from "react";
import {
  ADMIN_ONLY_CATEGORIES,
  CATEGORY_LABELS,
  CATEGORY_PA,
  DRIVER_CATEGORIES,
  SHIFT_LABELS,
  type Category,
  type EntryShift,
  type Shift,
} from "@/lib/constants";
import type { EntryFormState } from "@/lib/entry-actions";
import { DateChoice } from "./date-choice";
import { CATEGORY_ICONS, Icon } from "./icons";
import { Pa } from "./pa";
import { ShiftChoice } from "./shift-choice";
import { ErrorText, Field, inputClass, SubmitButton } from "./ui";
import { useEntryForm } from "./use-entry-form";

export type DriverOption = { id: string; full_name: string; shift: Shift };

export type ExpenseValues = {
  entry_date: string;
  shift: EntryShift;
  category: Category;
  amount: number;
  reason: string;
  odometer_km: number | null;
  driver_id: string | null;
};

export function ExpenseForm({
  action,
  isAdmin,
  today,
  yesterday,
  drivers = [],
  initial,
  submitLabel = "Save expense",
}: {
  action: (state: EntryFormState, formData: FormData) => Promise<EntryFormState>;
  isAdmin: boolean;
  today: string;
  yesterday: string;
  drivers?: DriverOption[];
  initial?: ExpenseValues;
  submitLabel?: string;
}) {
  const { onSubmit, pending, error } = useEntryForm(action);
  const [category, setCategory] = useState<Category | "">(initial?.category ?? "");
  const categories = isAdmin ? [...DRIVER_CATEGORIES, ...ADMIN_ONLY_CATEGORIES] : DRIVER_CATEGORIES;

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <Field group={!isAdmin} label="Date" pa="ਤਾਰੀਖ਼">
        <DateChoice
          name="entry_date"
          today={today}
          yesterday={yesterday}
          isAdmin={isAdmin}
          defaultValue={initial?.entry_date}
        />
      </Field>

      <fieldset>
        <legend className="mb-1.5 font-semibold">
          What for? <Pa className="text-muted">ਕਿਸ ਚੀਜ਼ ਦਾ?</Pa>
        </legend>
        <input type="hidden" name="category" value={category} />
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {categories.map((c) => {
            const on = c === category;
            return (
              <button
                key={c}
                type="button"
                aria-pressed={on}
                onClick={() => setCategory(c)}
                className={`flex min-h-22 flex-col items-center justify-center gap-0.5 rounded-2xl border-2 px-1 py-2 text-center leading-tight transition-colors ${
                  on ? "border-bad bg-bad-soft text-bad-fg" : "border-line bg-surface text-ink hover:border-line-strong"
                }`}
              >
                <Icon name={CATEGORY_ICONS[c]} size={28} />
                <span className="text-sm font-bold">{CATEGORY_LABELS[c]}</span>
                <Pa className="text-[13px]">{CATEGORY_PA[c]}</Pa>
              </button>
            );
          })}
        </div>
      </fieldset>

      {isAdmin && category === "substitute" && (
        <Field
          label="Substitute drove for which driver?"
          pa="ਕਿਸ ਦੀ ਥਾਂ?"
          hint="This amount is counted as expense for their shift and taken off their salary."
        >
          <select
            name="driver_id"
            required
            defaultValue={initial?.driver_id ?? ""}
            className={inputClass}
          >
            <option value="" disabled>
              Choose driver…
            </option>
            {drivers.map((d) => (
              <option key={d.id} value={d.id}>
                {d.full_name} ({SHIFT_LABELS[d.shift]} shift)
              </option>
            ))}
          </select>
        </Field>
      )}

      {isAdmin && category !== "substitute" && (
        <Field group label="Which shift?" pa="ਕਿਹੜੀ ਸ਼ਿਫਟ?" hint="Choose Van bills for EMI, insurance and other costs shared by both shifts.">
          <ShiftChoice options={["day", "night", "common"]} defaultValue={initial?.shift} />
        </Field>
      )}

      <Field label="Amount (₹)" pa="ਕਿੰਨੇ ਪੈਸੇ">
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

      <Field label="Note" pa="ਵੇਰਵਾ">
        <input
          name="reason"
          required
          placeholder={category === "diesel" ? "Full tank" : "What was it for?"}
          defaultValue={initial?.reason}
          className={inputClass}
        />
      </Field>

      {category === "diesel" && (
        <Field label="Odometer (km)" pa="ਮੀਟਰ ਰੀਡਿੰਗ" hint="Optional. Helps work out the van's mileage.">
          <input
            name="odometer_km"
            type="number"
            inputMode="numeric"
            min="0"
            step="1"
            defaultValue={initial?.odometer_km ?? undefined}
            className={inputClass}
          />
        </Field>
      )}

      <Field
        label={initial ? "Replace bill photo" : "Bill photo"}
        pa="ਬਿੱਲ ਦੀ ਫੋਟੋ"
        hint={initial ? "Leave empty to keep the current photo." : "Optional but recommended."}
      >
        <input
          name="photo"
          type="file"
          accept="image/*"
          capture="environment"
          className="block w-full text-sm text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-ink file:px-4 file:py-3 file:font-semibold file:text-white"
        />
      </Field>

      <ErrorText message={error} />
      {category ? (
        <SubmitButton pending={pending} tone="good">{submitLabel}</SubmitButton>
      ) : (
        <p className="rounded-2xl bg-raised px-4 py-4 text-center font-semibold text-muted">Choose what it was for first</p>
      )}
    </form>
  );
}
