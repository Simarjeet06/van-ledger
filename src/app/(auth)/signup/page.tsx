"use client";

import Link from "next/link";
import { useActionState } from "react";
import { ErrorText, Field, inputClass, SubmitButton } from "@/components/ui";
import { MIN_PASSWORD_LENGTH } from "@/lib/constants";
import { signup } from "../actions";

export default function SignupPage() {
  const [state, action] = useActionState(signup, undefined);

  return (
    <form action={action} className="space-y-5">
      <div>
        <h2 className="font-display text-2xl font-bold">Create admin account</h2>
        <p className="text-muted">
          For admins only. Drivers get their login from the admin.
        </p>
      </div>
      <Field label="Mobile number" pa="ਮੋਬਾਈਲ ਨੰਬਰ">
        <input name="phone" type="tel" inputMode="numeric" required className={inputClass} />
      </Field>
      <Field label="Full name" pa="ਪੂਰਾ ਨਾਮ">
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
      <Field label="Password" pa="ਪਾਸਵਰਡ" hint={`At least ${MIN_PASSWORD_LENGTH} characters`}>
        <input
          name="password"
          type="password"
          required
          minLength={MIN_PASSWORD_LENGTH}
          autoComplete="new-password"
          className={inputClass}
        />
      </Field>
      <Field label="Type the password again" pa="ਪਾਸਵਰਡ ਦੁਬਾਰਾ">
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
      <p className="text-center text-[15px] text-muted">
        Already registered?{" "}
        <Link href="/login" className="font-semibold text-accent underline">
          Log in
        </Link>
      </p>
    </form>
  );
}
