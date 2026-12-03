import type { Fleet } from "@/lib/data";
import { formatPlate } from "@/lib/fleet";
import { Field, inputClass } from "./ui";

// Form fields shared by "Add a van" and a van's Details tab.
export function FleetFields({ fleet }: { fleet?: Fleet }) {
  return (
    <>
      <Field label="Name" hint="What the family calls it, e.g. Van 2">
        <input name="name" required maxLength={40} defaultValue={fleet?.name} className={inputClass} />
      </Field>
      <Field label="Number plate" hint="Optional, e.g. PB 10 AB 1234">
        <input
          name="reg_number"
          autoCapitalize="characters"
          defaultValue={fleet?.reg_number ? formatPlate(fleet.reg_number) : undefined}
          className={`${inputClass} uppercase`}
        />
      </Field>
      <Field label="Vehicle" hint="Optional, e.g. Bolero">
        <input name="vehicle" defaultValue={fleet?.vehicle ?? undefined} className={inputClass} />
      </Field>
      <Field label="Route / area" hint="Optional">
        <input name="route" defaultValue={fleet?.route ?? undefined} className={inputClass} />
      </Field>
      <Field label="Notes" hint="Optional: insurance renewal, EMI end date…">
        <textarea name="notes" rows={3} defaultValue={fleet?.notes ?? undefined} className={inputClass} />
      </Field>
    </>
  );
}
