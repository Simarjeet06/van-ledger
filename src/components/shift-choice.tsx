import { SHIFT_LABELS, SHIFT_PA, type EntryShift } from "@/lib/constants";
import { Pa } from "./pa";

// Big tap targets for Day / Night (/ Van bills) instead of a dropdown.
export function ShiftChoice({
  name = "shift",
  options,
  defaultValue,
}: {
  name?: string;
  options: readonly EntryShift[];
  defaultValue?: EntryShift;
}) {
  return (
    <div className={`grid gap-2 ${options.length === 3 ? "grid-cols-3" : "grid-cols-2"}`}>
      {options.map((s) => (
        <label key={s} className="cursor-pointer">
          <input type="radio" name={name} value={s} required defaultChecked={s === defaultValue} className="peer sr-only" />
          <span className="flex min-h-15 flex-col items-center justify-center rounded-2xl border-2 border-line bg-surface px-2 py-2 text-center leading-tight font-bold text-ink transition-colors peer-checked:border-ink peer-checked:bg-ink peer-checked:text-white peer-focus-visible:outline-3 peer-focus-visible:outline-[#8fb6ff]">
            {s === "day" ? "☀ " : s === "night" ? "☾ " : ""}
            {SHIFT_LABELS[s]}
            <Pa className="text-sm">{SHIFT_PA[s]}</Pa>
          </span>
        </label>
      ))}
    </div>
  );
}
