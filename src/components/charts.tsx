"use client";

import { useState } from "react";
import { formatRupees } from "@/lib/dates";

// Categorical slots 1 and 2 (blue, orange), dark-mode steps validated on the card surface.
const EARNINGS = "#338ced";
const EXPENSES = "#e76624";

type Day = { date: string; earnings: number; expenses: number };

// Daily earnings vs expenses for one month: paired bars on one shared axis,
// with a tooltip on hover or tap for each day.
export function DailyChart({ days }: { days: Day[] }) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(1, ...days.flatMap((d) => [d.earnings, d.expenses]));
  const width = 640;
  const height = 180;
  const pad = { top: 8, bottom: 22, left: 4 };
  const plotH = height - pad.top - pad.bottom;
  const slot = (width - pad.left) / days.length;
  const barW = Math.max(2, Math.min(8, (slot - 4) / 2));
  const y = (v: number) => pad.top + plotH - (v / max) * plotH;
  const shown = active !== null ? days[active] : null;

  return (
    <figure className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <div className="flex gap-4 text-muted">
          <Legend color={EARNINGS} label="Earnings" />
          <Legend color={EXPENSES} label="Expenses" />
        </div>
        <p className="min-h-5 text-muted" aria-live="polite">
          {shown ? (
            <>
              <span className="font-medium text-fg">{Number(shown.date.slice(8))}:</span>{" "}
              earned {formatRupees(shown.earnings)} · spent {formatRupees(shown.expenses)}
            </>
          ) : (
            <span className="text-subtle">Tap a day to see amounts</span>
          )}
        </p>
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full"
        role="img"
        aria-label="Daily earnings and expenses this month"
        onMouseLeave={() => setActive(null)}
      >
        <line
          x1={pad.left}
          x2={width}
          y1={pad.top + plotH}
          y2={pad.top + plotH}
          stroke="#353d4c"
        />
        {days.map((d, i) => {
          const cx = pad.left + slot * i + slot / 2;
          const dayNum = Number(d.date.slice(8));
          return (
            <g key={d.date}>
              {active === i && (
                <rect x={cx - slot / 2} y={pad.top} width={slot} height={plotH} fill="#1d222d" />
              )}
              <Bar x={cx - barW - 1} w={barW} top={y(d.earnings)} base={pad.top + plotH} color={EARNINGS} />
              <Bar x={cx + 1} w={barW} top={y(d.expenses)} base={pad.top + plotH} color={EXPENSES} />
              {(dayNum === 1 || dayNum % 5 === 0) && (
                <text x={cx} y={height - 6} textAnchor="middle" fontSize="11" fill="#7d8597">
                  {dayNum}
                </text>
              )}
              {/* hit target covers the whole day column */}
              <rect
                x={cx - slot / 2}
                y={0}
                width={slot}
                height={height}
                fill="transparent"
                onMouseEnter={() => setActive(i)}
                onClick={() => setActive(i)}
              />
            </g>
          );
        })}
      </svg>
    </figure>
  );
}

function Bar({ x, w, top, base, color }: { x: number; w: number; top: number; base: number; color: string }) {
  const h = base - top;
  if (h <= 0) return null;
  const r = Math.min(4, w / 2, h);
  // rounded at the data end, square on the baseline
  const d = `M${x},${base} V${top + r} Q${x},${top} ${x + r},${top} H${x + w - r} Q${x + w},${top} ${x + w},${top + r} V${base} Z`;
  return <path d={d} fill={color} />;
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: color }} />
      {label}
    </span>
  );
}

// Expenses by category: one hue, sorted, with every value labelled.
export function CategoryBars({ rows }: { rows: { label: string; amount: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.amount));
  if (rows.length === 0) return <p className="text-sm text-subtle">No expenses this month.</p>;
  return (
    <ul className="space-y-2">
      {rows.map((r) => (
        <li key={r.label} className="grid grid-cols-[7.5rem_1fr_auto] items-center gap-2 text-sm">
          <span className="truncate text-muted">{r.label}</span>
          <span className="h-2.5 rounded-r bg-raised">
            <span
              className="block h-full rounded-r"
              style={{ width: `${(r.amount / max) * 100}%`, background: EARNINGS }}
            />
          </span>
          <span className="text-right font-medium tabular-nums">{formatRupees(r.amount)}</span>
        </li>
      ))}
    </ul>
  );
}
