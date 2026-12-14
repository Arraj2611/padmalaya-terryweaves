// The frame around the admin sign-in pages: a woven indigo panel with the lotus on one side, the form on the other.
// On a phone the panel becomes a band across the top.
import LotusMark from "@/components/LotusMark";

export default function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth">
      <aside className="auth-panel" aria-hidden="true">
        <div className="auth-damask" />
        <div className="auth-brand">
          <LotusMark className="auth-lotus" shineId="auth-shine" />
          <p className="auth-name">
            <span>PADMALAYA</span>
            <span>TERRYWEAVES</span>
          </p>
          <p className="auth-deva">पद्मालय टेरीवीव्स</p>
        </div>
        <p className="auth-line">The mill office: leads, follow-ups and the catalogue, in one place.</p>
        <div className="auth-border" />
        <div className="auth-fringe" />
      </aside>
      <main className="auth-main">
        <div className="auth-card">{children}</div>
        <p className="auth-foot">Private to the Padmalaya team · Solapur</p>
      </main>
    </div>
  );
}
