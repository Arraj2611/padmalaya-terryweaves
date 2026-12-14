// The sign-in link lands here. Signing in takes a press of the button (a POST), so mail scanners that open links
// can't use up or trigger a sign-in by themselves.
import { verifyToken } from "@/lib/admin/session";
import AuthShell from "@/components/admin/AuthShell";
import { confirmLink } from "../actions";

export const dynamic = "force-dynamic";

export default async function Auth({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t = "" } = await searchParams;
  const p = await verifyToken(t, "link");
  return (
    <AuthShell>
      {p ? (
        <form action={confirmLink} className="auth-form">
          <p className="auth-kicker">One more step</p>
          <h1 className="auth-h">Sign in to the admin</h1>
          <p className="auth-sub">You&apos;re signing in as <b>{p.e}</b>. This device stays signed in for 30 days.</p>
          <input type="hidden" name="t" value={t} />
          <button className="auth-btn" type="submit">Sign in</button>
          <p className="auth-hint">Not you, or not your device? Just close this page.</p>
        </form>
      ) : (
        <div className="auth-form">
          <p className="auth-kicker">Link expired</p>
          <h1 className="auth-h">This link no longer works</h1>
          <p className="auth-sub">Sign-in links last 20 minutes, and a newer link replaces an older one.</p>
          <a className="auth-btn" href="/admin/login">Send me a new link</a>
        </div>
      )}
    </AuthShell>
  );
}
