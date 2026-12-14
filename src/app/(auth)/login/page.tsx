"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Pa } from "@/components/pa";
import { ErrorText, Field, inputClass, SubmitButton } from "@/components/ui";
import { login } from "../actions";

export default function LoginPage() {
  const [state, action] = useActionState(login, undefined);
  const [showPin, setShowPin] = useState(false);

  return (
    <div className="flex flex-col gap-6">
      <form action={action} className="space-y-5">
        <Field label="Mobile number" pa="ਮੋਬਾਈਲ ਨੰਬਰ">
          <input
            name="phone"
            type="tel"
            inputMode="numeric"
            autoComplete="tel"
            required
            placeholder="98xxxxxxxx"
            className={`${inputClass} text-xl tracking-wide`}
          />
        </Field>
        <Field label="PIN" pa="ਪਿੰਨ">
          <div className="relative">
            <input
              name="password"
              type={showPin ? "text" : "password"}
              autoComplete="current-password"
              required
              className={`${inputClass} pr-20 text-xl tracking-[0.2em]`}
            />
            <button
              type="button"
              onClick={() => setShowPin((v) => !v)}
              className="absolute inset-y-0 right-0 min-w-16 px-4 text-[15px] font-semibold text-accent"
            >
              {showPin ? "Hide" : "Show"}
            </button>
          </div>
        </Field>
        <ErrorText message={state?.error} />
        <SubmitButton>
          Log in <Pa>ਲੌਗ ਇਨ</Pa>
        </SubmitButton>
        <p className="text-center text-[15px] text-muted">
          Forgot your PIN? Ask the owner.
          <Pa className="block">ਪਿੰਨ ਭੁੱਲ ਗਏ? ਮਾਲਕ ਨੂੰ ਪੁੱਛੋ।</Pa>
        </p>
      </form>
      <p className="border-t border-line pt-5 text-center text-[15px] text-muted">
        First time as admin?{" "}
        <Link href="/signup" className="font-semibold text-accent underline">
          Create your account
        </Link>
      </p>
    </div>
  );
}
