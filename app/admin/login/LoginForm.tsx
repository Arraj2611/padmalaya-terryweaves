"use client";
import { useActionState, useState } from "react";
import { requestLink, type LoginState } from "../actions";

export default function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(requestLink, {});
  const [email, setEmail] = useState("");
  const [again, setAgain] = useState(false);

  if (state.sent && !again)
    return (
      <div className="auth-sent" role="status">
        <svg className="auth-env" viewBox="0 0 64 48" aria-hidden="true">
          <rect x="2" y="6" width="60" height="40" rx="5" />
          <path d="M4 10l28 20 28-20" />
          <circle cx="54" cy="8" r="7" className="dot" />
        </svg>
        <h1 className="auth-h">Check your inbox</h1>
        <p className="auth-sub">
          If {email ? <b>{email}</b> : "that address"} is on the team list, a sign-in link is on its way. It works for 20 minutes.
        </p>
        <p className="auth-hint">Nothing after a minute? Look in Spam or Promotions.</p>
        <button type="button" className="auth-text-btn" onClick={() => setAgain(true)}>Use a different address or send again</button>
      </div>
    );

  return (
    <form action={(fd) => { setAgain(false); return action(fd); }} className="auth-form">
      <p className="auth-kicker">Admin</p>
      <h1 className="auth-h">Welcome back</h1>
      <p className="auth-sub">No password to remember. Enter your work email and we&apos;ll send you a link that signs you in.</p>
      {state.error && <p className="auth-alert">{state.error}</p>}
      <label className="auth-label" htmlFor="email">Work email</label>
      <div className="auth-field">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16v12H4z" /><path d="M4 7l8 6 8-6" /></svg>
        <input
          id="email" name="email" type="email" autoComplete="email" inputMode="email" required autoFocus
          placeholder="you@padmalayaterryweaves.com" value={email} onChange={(e) => setEmail(e.target.value)}
        />
      </div>
      <button className="auth-btn" type="submit" disabled={pending}>
        {pending ? <span className="auth-spin" aria-hidden="true" /> : null}
        {pending ? "Sending your link" : "Email me a sign-in link"}
      </button>
      <p className="auth-hint">Only team addresses can sign in. You stay signed in on this device for 30 days.</p>
    </form>
  );
}
