import { formatRupees } from "@/lib/dates";
import type { ShiftTotals } from "@/lib/summary";

const COLUMNS = [
  { key: "day", label: "Day" },
  { key: "night", label: "Night" },
  { key: "common", label: "Common" },
  { key: "total", label: "Total" },
] as const;

// Day / Night / Common / Total side by side.
export function ShiftTable({
  rows,
}: {
  rows: { label: string; totals: ShiftTotals; emphasis?: boolean; sign?: "+" | "−" }[];
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[28rem] text-sm">
        <thead>
          <tr className="border-b border-line text-left text-subtle">
            <th className="py-2 pr-2 font-medium"></th>
            {COLUMNS.map((c) => (
              <th key={c.key} className="py-2 pl-2 text-right font-medium">
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.label}
              className={row.emphasis ? "border-t-2 border-line-strong font-semibold" : "border-b border-line"}
            >
              <td className="py-2 pr-2 text-muted">{row.label}</td>
              {COLUMNS.map((c) => {
                const value = row.totals[c.key];
                return (
                  <td
                    key={c.key}
                    className={`py-2 pl-2 text-right tabular-nums ${
                      row.emphasis && value < 0 ? "text-bad-fg" : ""
                    } ${c.key === "total" ? "font-semibold" : ""}`}
                  >
                    {value === 0 && !row.emphasis ? "—" : formatRupees(value)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
