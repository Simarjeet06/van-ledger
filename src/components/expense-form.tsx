"use client";

import { useState } from "react";
import {
  ADMIN_ONLY_CATEGORIES,
  CATEGORY_LABELS,
  DRIVER_CATEGORIES,
  SHIFT_LABELS,
  type Category,
  type EntryShift,
  type Shift,
} from "@/lib/constants";
import type { EntryFormState } from "@/lib/entry-actions";
import { DateChoice } from "./date-choice";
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
      <Field label="Date">
        <DateChoice
          name="entry_date"
          today={today}
          yesterday={yesterday}
          isAdmin={isAdmin}
          defaultValue={initial?.entry_date}
        />
      </Field>

      <Field label="Category">
        <select
          name="category"
          required
          value={category}
          onChange={(e) => setCategory(e.target.value as Category)}
          className={inputClass}
        >
          <option value="" disabled>
            Choose…
          </option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {CATEGORY_LABELS[c]}
            </option>
          ))}
        </select>
      </Field>

      {isAdmin && category === "substitute" && (
        <Field
          label="Substitute replaced which driver?"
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
        <Field label="Shift" hint="Use Common for EMI, insurance and other van costs.">
          <select name="shift" required defaultValue={initial?.shift ?? ""} className={inputClass}>
            <option value="" disabled>
              Choose…
            </option>
            {(["day", "night", "common"] as const).map((s) => (
              <option key={s} value={s}>
                {SHIFT_LABELS[s]}
              </option>
            ))}
          </select>
        </Field>
      )}

      <Field label="Amount (₹)">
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

      <Field label="Reason">
        <input
          name="reason"
          required
          placeholder={category === "diesel" ? "Full tank" : "What was it for?"}
          defaultValue={initial?.reason}
          className={inputClass}
        />
      </Field>

      {category === "diesel" && (
        <Field label="Odometer reading (km)" hint="Optional. Helps work out the van's mileage.">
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
        hint={initial ? "Leave empty to keep the current photo." : "Optional but recommended."}
      >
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
