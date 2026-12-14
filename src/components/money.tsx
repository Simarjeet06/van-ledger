import Link from "next/link";
import { formatRupees } from "@/lib/dates";
import { Icon, type IconName } from "./icons";
import { Pa } from "./pa";

// A white card with a fine border; the building block of admin pages.
export function Card({ className = "", children }: { className?: string; children: React.ReactNode }) {
  return <section className={`rounded-2xl border border-line bg-surface p-5 ${className}`}>{children}</section>;
}

export function CardTitle({ en, pa, children }: { en: string; pa?: string; children?: React.ReactNode }) {
  return (
    <h2 className="text-xl font-bold">
      {en} {pa && <Pa className="text-muted">{pa}</Pa>}
      {children}
    </h2>
  );
}

// "Came in − Went out = Left" as three panels, for the dark band.
export function MoneySum({
  cameIn,
  wentOut,
  wentOutNote,
}: {
  cameIn: number;
  wentOut: number;
  wentOutNote?: string;
}) {
  const left = cameIn - wentOut;
  return (
    <div className="flex flex-wrap items-stretch gap-2.5">
      <Panel icon="in" tint="bg-in-soft text-in" label="Came in" pa="ਆਏ" value={cameIn} valueClass="text-in" />
      <Sign>−</Sign>
      <Panel
        icon="out"
        tint="bg-bad-soft text-bad-fg"
        label="Went out"
        pa="ਗਏ"
        value={wentOut}
        valueClass="text-bad-fg"
        note={wentOutNote}
      />
      <Sign>=</Sign>
      <div
        className={`flex min-w-0 flex-[1_1_220px] items-center gap-3.5 rounded-2xl px-4 py-4 text-white ${
          left < 0 ? "bg-bad-hover" : "bg-good"
        }`}
      >
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-white/20">
          <Icon name="wallet" size={26} strokeWidth={2} />
        </span>
        <div className="min-w-0">
          <p className="text-[15px] text-white/85">
            {left < 0 ? "Loss" : "Left in hand"} <Pa>{left < 0 ? "ਘਾਟਾ" : "ਬਚੇ"}</Pa>
          </p>
          <p className="text-[28px] leading-tight font-bold whitespace-nowrap tabular-nums">
            {formatRupees(Math.abs(left))}
          </p>
        </div>
      </div>
    </div>
  );
}

function Sign({ children }: { children: string }) {
  return (
    <span aria-hidden="true" className="self-center text-3xl font-light text-ink-fg/70">
      {children}
    </span>
  );
}

function Panel({
  icon,
  tint,
  label,
  pa,
  value,
  valueClass,
  note,
}: {
  icon: IconName;
  tint: string;
  label: string;
  pa: string;
  value: number;
  valueClass: string;
  note?: string;
}) {
  return (
    <div className="flex min-w-0 flex-[1_1_220px] items-center gap-3.5 rounded-2xl bg-white px-4 py-4 text-fg">
      <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-full ${tint}`}>
        <Icon name={icon} size={26} strokeWidth={2.4} />
      </span>
      <div className="min-w-0">
        <p className="text-[15px] text-muted">
          {label} <Pa>{pa}</Pa>
        </p>
        <p className={`text-[28px] leading-tight font-bold whitespace-nowrap tabular-nums ${valueClass}`}>
          {formatRupees(value)}
        </p>
        {note && <p className="text-sm text-muted">{note}</p>}
      </div>
    </div>
  );
}

const TILE_TONES = {
  in: { bg: "bg-in hover:bg-in-hover", fg: "text-in" },
  out: { bg: "bg-bad hover:bg-bad-hover", fg: "text-bad" },
  ink: { bg: "bg-ink hover:bg-ink-2", fg: "text-ink" },
};

// Big button for an everyday job, with a picture and both languages.
export function ActionTile({
  href,
  tone,
  symbol,
  icon,
  en,
  pa,
}: {
  href: string;
  tone: keyof typeof TILE_TONES;
  symbol?: string;
  icon?: IconName;
  en: string;
  pa: string;
}) {
  const t = TILE_TONES[tone];
  return (
    <Link
      href={href}
      className={`flex min-h-23 items-center gap-3.5 rounded-2xl px-4 py-4 text-white transition-colors ${t.bg}`}
    >
      <span
        aria-hidden="true"
        className={`grid h-13 w-13 shrink-0 place-items-center rounded-full bg-white text-[32px] leading-none font-semibold ${t.fg}`}
      >
        {icon ? <Icon name={icon} size={28} strokeWidth={2} /> : symbol}
      </span>
      <span>
        <span className="block text-[19px] font-bold">{en}</span>
        <Pa className="block">{pa}</Pa>
      </span>
    </Link>
  );
}
