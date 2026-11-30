# Padmalaya Terryweaves website

The site for Padmalaya Terryweaves, Solapur: Jacquard chaddars, terry towels and patta chaddars.

Live: https://www.padmalayaterryweaves.com

## Stack

- Next.js 16 (App Router), React 19, TypeScript
- GSAP with ScrollTrigger for the scroll-woven "How an order runs"
- A small canvas weaving engine (`lib/weave.ts`): every cloth on the page is drawn thread by thread
- Resend for the enquiry emails, through the route handler at `app/api/enquiry/route.ts`

## What moves, and where it lives

| Piece | File |
| --- | --- |
| Hero loom: lotus woven pick by pick, fringe knots, zari glint loops, tilts to the cursor | `components/LoomStage.tsx` |
| Loose threads drifting behind the hero, parting around the cursor | `components/ThreadStream.tsx` |
| Crossing woven ribbons (English and Marathi) | `components/Ribbons.tsx` |
| Product samples woven on scroll, colourway picker, swing when brushed, pick glass | `components/ProductRow.tsx`, `lib/loupe.ts` |
| Terry towel you can brush | `components/PileBand.tsx` |
| Chaddar border woven across the mill section and footer | `components/LiveBand.tsx` |
| Order steps woven over and under as you scroll | `components/Process.tsx` |
| Enquiry form: tabs, chips, progress threads, inline help, woven send | `components/OrderForm.tsx` |
| Knotted fringe at the foot of the page | `components/FootFringe.tsx` |

All canvases share one animation loop (`lib/ticker.ts`) and stop drawing when they're off screen.
With "reduce motion" switched on in the visitor's system settings, everything is shown finished and still.

## Run it locally

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build, includes the type check
```

Without `RESEND_API_KEY` the form does a dry run: it validates and shows the thank-you card, but sends nothing.

## Environment variables (Vercel → Project → Settings → Environment Variables)

| Name | Needed | Default |
| --- | --- | --- |
| `RESEND_API_KEY` | Production | none |
| `MAIL_FROM` | No | `Padmalaya Terryweaves <website@padmalayaterryweaves.com>` |
| `ENQUIRIES_TO` | No | `enquiries@padmalayaterryweaves.com` |
| `HELPDESK_TO` | No | `helpdesk@padmalayaterryweaves.com` |

## Deploying

The Vercel project is connected to this repository. `vercel.json` tells Vercel to build it as Next.js.

- Push to `main`: production deploy to padmalayaterryweaves.com.
- Push any other branch: a preview deploy with its own link. The form dry-runs there, because the mail key only exists in production.

## Contact details

Phone, WhatsApp, emails and the mill address live in `lib/site.ts`; the email templates read the same values in `lib/mail.ts`.
