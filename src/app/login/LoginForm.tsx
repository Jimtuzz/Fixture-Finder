"use client";
import { useActionState, useState } from "react";
import { btn, cx, ErrorNote, input, Label } from "@/components/ui";
import { authAction, type AuthState } from "./actions";

export function LoginForm({ next, email, startMode }: { next: string; email?: string; startMode: "signin" | "signup" }) {
  const [mode, setMode] = useState<"signin" | "signup" | "link">(startMode);
  const [state, action, pending] = useActionState<AuthState, FormData>(authAction, {});

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="mode" value={mode} />
      <input type="hidden" name="next" value={next} />
      {mode !== "link" && (
        <div className="grid grid-cols-2 rounded-xl bg-[#e4e8e4] p-1">
          {(
            [
              ["signin", "Sign in"],
              ["signup", "Create account"],
            ] as const
          ).map(([k, l]) => (
            <button key={k} type="button" onClick={() => setMode(k)} className={cx("h-9 rounded-lg text-sm font-semibold", mode === k ? "bg-white shadow-sm" : "text-muted")}>
              {l}
            </button>
          ))}
        </div>
      )}
      {mode === "signup" && (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="full_name">Your name</Label>
          <input id="full_name" name="full_name" className={input} autoComplete="name" />
        </div>
      )}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="email">Email</Label>
        <input id="email" name="email" type="email" required defaultValue={email} className={input} autoComplete="email" />
      </div>
      {mode !== "link" && (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="password" hint={mode === "signup" ? "· at least 8 characters" : undefined}>
            Password
          </Label>
          <input id="password" name="password" type="password" required minLength={8} className={input} autoComplete={mode === "signup" ? "new-password" : "current-password"} />
        </div>
      )}
      <ErrorNote message={state.error} />
      {state.info && <p className="rounded-xl bg-mint px-3.5 py-2.5 text-sm text-pitch">{state.info}</p>}
      <button type="submit" disabled={pending} className={cx(btn.primary, "h-12")}>
        {pending ? "Please wait…" : mode === "signin" ? "Sign in" : mode === "signup" ? "Create account" : "Email me a sign-in link"}
      </button>
      <button type="button" onClick={() => setMode(mode === "link" ? "signin" : "link")} className="text-sm font-semibold text-pitch">
        {mode === "link" ? "Use a password instead" : "Forgot your password? Email me a sign-in link"}
      </button>
    </form>
  );
}
