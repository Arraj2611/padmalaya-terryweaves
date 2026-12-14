// The sign-in link lands here. Signing in takes a press of the button (a POST), so mail scanners that open links
// can't use up or trigger a sign-in by themselves.
import { verifyToken } from "@/lib/admin/session";
import { confirmLink } from "../actions";

export const dynamic = "force-dynamic";

export default async function Auth({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t = "" } = await searchParams;
  const p = await verifyToken(t, "link");
  return (
    <main className="adm-card adm-login">
      <h1>Padmalaya admin</h1>
      {p ? (
        <form action={confirmLink}>
          <p className="adm-sub">Sign in as <b>{p.e}</b> on this device for 30 days.</p>
          <input type="hidden" name="t" value={t} />
          <button className="adm-btn" type="submit">Sign in</button>
        </form>
      ) : (
        <>
          <p className="adm-err">This link has expired or isn&apos;t valid.</p>
          <a className="adm-btn" href="/admin/login">Get a new link</a>
        </>
      )}
    </main>
  );
}
