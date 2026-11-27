"use client";

import { useFormStatus } from "react-dom";

export const inputClass =
  "w-full rounded-xl border border-line-strong bg-canvas px-3.5 py-3 text-base text-fg " +
  "placeholder:text-subtle transition-colors " +
  "focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30";

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-muted">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-subtle">{hint}</span>}
    </label>
  );
}

export function SubmitButton({
  children,
  pending: forcedPending,
}: {
  children: React.ReactNode;
  pending?: boolean;
}) {
  const { pending } = useFormStatus();
  const busy = pending || forcedPending;
  return (
    <button
      type="submit"
      disabled={busy}
      className="w-full rounded-xl bg-accent px-4 py-3 text-base font-semibold text-white shadow-lg shadow-accent/20 transition-colors hover:bg-accent-hover active:scale-[0.99] disabled:opacity-60"
    >
      {busy ? "Please wait…" : children}
    </button>
  );
}

export function ErrorText({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-xl border border-bad/30 bg-bad-soft px-3 py-2 text-sm text-bad-fg">
      {message}
    </p>
  );
}
