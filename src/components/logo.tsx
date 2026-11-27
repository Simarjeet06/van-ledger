// Small van mark used in the header and on the login screen.
export function Logo({ size = 32 }: { size?: number }) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent-fg ring-1 ring-accent/30"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" width={size * 0.6} height={size * 0.6} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 16V7a1 1 0 0 1 1-1h10v10" />
        <path d="M14 9h4l3 3.5V16h-2" />
        <path d="M9 16h6" />
        <circle cx="7" cy="16.5" r="1.8" />
        <circle cx="17" cy="16.5" r="1.8" />
      </svg>
    </span>
  );
}
