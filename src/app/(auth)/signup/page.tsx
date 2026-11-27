"use client";

import Link from "next/link";
import { useActionState } from "react";
import { ErrorText, Field, inputClass, SubmitButton } from "@/components/ui";
import { MIN_PASSWORD_LENGTH } from "@/lib/constants";
import { signup } from "../actions";

export default function SignupPage() {
  const [state, action] = useActionState(signup, undefined);

  return (
    <form action={action} className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">First-time sign up</h2>
        <p className="text-sm text-muted">
          For admins only. Drivers get their login from the admin.
        </p>
      </div>
      <Field label="Mobile number">
        <input name="phone" type="tel" inputMode="numeric" required className={inputClass} />
      </Field>
      <Field label="Full name">
        <input name="full_name" required autoComplete="name" className={inputClass} />
      </Field>
      <Field label="Username" hint="Shown on every entry you make, e.g. papa or harpreet_s">
        <input
          name="username"
          required
          autoCapitalize="none"
          pattern="[A-Za-z0-9_]{3,30}"
          className={inputClass}
        />
      </Field>
      <Field label="Password" hint={`At least ${MIN_PASSWORD_LENGTH} characters`}>
        <input
          name="password"
          type="password"
          required
          minLength={MIN_PASSWORD_LENGTH}
          autoComplete="new-password"
          className={inputClass}
        />
      </Field>
      <Field label="Confirm password">
        <input
          name="confirm"
          type="password"
          required
          minLength={MIN_PASSWORD_LENGTH}
          autoComplete="new-password"
          className={inputClass}
        />
      </Field>
      <ErrorText message={state?.error} />
      <SubmitButton>Create account</SubmitButton>
      <p className="text-center text-sm text-muted">
        Already registered?{" "}
        <Link href="/login" className="font-medium text-accent-fg underline">
          Log in
        </Link>
      </p>
    </form>
  );
}
