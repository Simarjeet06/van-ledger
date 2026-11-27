"use client";

import Link from "next/link";
import { useActionState } from "react";
import { ErrorText, Field, inputClass, SubmitButton } from "@/components/ui";
import { login } from "../actions";

export default function LoginPage() {
  const [state, action] = useActionState(login, undefined);

  return (
    <form action={action} className="space-y-4">
      <h2 className="text-lg font-semibold">Log in</h2>
      <Field label="Mobile number">
        <input
          name="phone"
          type="tel"
          inputMode="numeric"
          autoComplete="tel"
          required
          placeholder="98xxxxxxxx"
          className={inputClass}
        />
      </Field>
      <Field label="Password / PIN">
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className={inputClass}
        />
      </Field>
      <ErrorText message={state?.error} />
      <SubmitButton>Log in</SubmitButton>
      <p className="text-center text-sm text-muted">
        First time (admin)?{" "}
        <Link href="/signup" className="font-medium text-accent-fg underline">
          Sign up
        </Link>
      </p>
    </form>
  );
}
