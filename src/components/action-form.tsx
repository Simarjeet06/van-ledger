"use client";

import { useActionState, useEffect, useRef } from "react";
import type { ActionState } from "@/app/admin/actions";
import { ErrorText, SubmitButton } from "./ui";

// Small form wrapper for admin actions that report { error } or { ok }.
export function ActionForm({
  action,
  submitLabel,
  resetOnSuccess = false,
  className = "space-y-3",
  children,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  submitLabel: string;
  resetOnSuccess?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const [state, formAction] = useActionState(action, undefined);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.ok && resetOnSuccess) formRef.current?.reset();
  }, [state, resetOnSuccess]);

  return (
    <form ref={formRef} action={formAction} className={className}>
      {children}
      <ErrorText message={state?.error} />
      {state?.ok && (
        <p role="status" className="rounded-lg border border-good/30 bg-good-soft px-3 py-2 text-sm text-good-fg">
          {state.ok}
        </p>
      )}
      <SubmitButton>{submitLabel}</SubmitButton>
    </form>
  );
}
