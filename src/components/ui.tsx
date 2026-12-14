"use client";

import { useFormStatus } from "react-dom";
import { Pa } from "./pa";

export const inputClass =
  "w-full min-h-13 rounded-xl border-[1.5px] border-line-strong bg-canvas px-4 py-3 text-lg text-fg " +
  "placeholder:text-subtle transition-colors " +
  "focus:border-accent focus:outline-none focus:ring-3 focus:ring-accent/25";

export function Field({
  label,
  pa,
  hint,
  group = false,
  children,
}: {
  label: string;
  pa?: string;
  hint?: string;
  // true when the children are several controls (buttons, radios)
  group?: boolean;
  children: React.ReactNode;
}) {
  const title = (
    <>
      {label} {pa && <Pa className="text-muted">{pa}</Pa>}
    </>
  );
  const help = hint && <span className="mt-1 block text-[15px] text-muted">{hint}</span>;
  if (group) {
    return (
      <fieldset>
        <legend className="mb-1.5 font-semibold">{title}</legend>
        {children}
        {help}
      </fieldset>
    );
  }
  return (
    <label className="block">
      <span className="mb-1.5 block font-semibold">{title}</span>
      {children}
      {help}
    </label>
  );
}

const TONES = {
  accent: "bg-accent hover:bg-accent-hover",
  good: "bg-good hover:bg-good-hover",
  bad: "bg-bad hover:bg-bad-hover",
};

export function SubmitButton({
  children,
  pending: forcedPending,
  tone = "accent",
}: {
  children: React.ReactNode;
  pending?: boolean;
  tone?: keyof typeof TONES;
}) {
  const { pending } = useFormStatus();
  const busy = pending || forcedPending;
  return (
    <button
      type="submit"
      disabled={busy}
      className={`flex min-h-15 w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-xl font-bold text-white transition-colors active:scale-[0.99] disabled:opacity-60 ${TONES[tone]}`}
    >
      {busy ? (
        <>
          Please wait… <Pa>ਉਡੀਕ ਕਰੋ</Pa>
        </>
      ) : (
        children
      )}
    </button>
  );
}

export function ErrorText({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-xl border-2 border-bad/40 bg-bad-soft px-4 py-3 font-semibold text-bad-fg">
      {message}
    </p>
  );
}
