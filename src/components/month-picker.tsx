import { inputClass } from "./ui";

// Plain GET form so the month lives in the URL (?month=2026-11).
export function MonthPicker({
  month,
  extra,
}: {
  month: string;
  extra?: Record<string, string | undefined>;
}) {
  return (
    <form className="flex items-end gap-2">
      {Object.entries(extra ?? {}).map(([k, v]) =>
        v ? <input key={k} type="hidden" name={k} value={v} /> : null,
      )}
      <label className="block">
        <span className="mb-1 block text-xs font-medium text-muted">Month</span>
        <input type="month" name="month" defaultValue={month} className={`${inputClass} py-2`} />
      </label>
      <button className="rounded-lg border border-line-strong bg-surface px-3 py-2 text-sm font-medium hover:bg-raised">
        Show
      </button>
    </form>
  );
}
