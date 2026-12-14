"use client";
import { useActionState } from "react";
import { requestLink, type LoginState } from "../actions";

export default function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(requestLink, {});
  if (state.sent)
    return (
      <p className="adm-ok">
        If that address is allowed into the admin, a sign-in link is on its way. It works for 20 minutes. Check the spam folder if it
        hasn&apos;t arrived in a minute.
      </p>
    );
  return (
    <form action={action}>
      {state.error && <p className="adm-err">{state.error}</p>}
      <label className="adm-muted" htmlFor="email">Your email address</label>
      <input id="email" name="email" type="email" autoComplete="email" required placeholder="you@padmalayaterryweaves.com" />
      <button className="adm-btn" type="submit" disabled={pending}>{pending ? "Sending…" : "Email me a sign-in link"}</button>
    </form>
  );
}
