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
| `ADMIN_EMAILS` | For `/admin` | none: comma-separated addresses allowed to sign in |
| `SESSION_SECRET` | For `/admin` | none: 32+ random characters (`openssl rand -hex 32`); changing it signs everyone out |
| `BLOB_READ_WRITE_TOKEN` | For `/admin` | set by Vercel when the private Blob store is connected |

## Deploying

The Vercel project is connected to this repository. `vercel.json` tells Vercel to build it as Next.js.

- Push to `main`: production deploy to padmalayaterryweaves.com.
- Push any other branch: a preview deploy with its own link. The form dry-runs there, because the mail key only exists in production.

## Admin: leads, dashboard and products (`/admin`)

A private area on the same domain. Sign-in is by emailed link (no passwords), only for the addresses in `ADMIN_EMAILS`.
The link opens a page with a Sign in button, so mail scanners that open links can't sign anyone in.

- **Dashboard:** follow-ups overdue, due today and this week (India time), the pipeline by stage, segment and grade, recent contacts.
- **Leads:** filterable list, a page per lead with one-tap WhatsApp, call and email (they open the app with the draft filled in; nothing sends by itself), a contact log that moves the stage and the next follow-up, CSV import that only fills blanks on leads already there.
- **WhatsApp slips:** when a buyer taps Send on WhatsApp in the catalogue, the list is saved as a lead marked "Not confirmed", with the slip number (PT-…) that is also in the message. Match it to the chat on the lead's page; a number that is already a lead gets the slip added to it. Or open any lead and enter the slip number (or paste the whole message) under "Attach a WhatsApp slip". In the history each design shows with its picture, colours, size and quantity (`lib/slip-read.ts` reads them back from the text). Answering twice, or logging the same words within a minute, is recorded once. A quote names only the main colour of a cloth, never its stripes (`quoteColours`).
- **On a phone:** "See the weave" on a design opens the large lens above the picture (`dockLoupe` in `lib/loupe.ts`); on the home page, hold a finger on a cloth. In the admin, Back and "Leads" return to the same filter and scroll position, and Remove and Sign out ask once more.
- **Log for many:** filter the leads, then log one message (a broadcast, a round of emails) on all of them at once: each gets the note, the new follow-up date, and moves from New lead to Contacted. Leads with no number or email for that channel are left out, suppliers start unticked, and the last one can be undone.
- **Excel and CSV:** the leads list downloads as Excel or CSV with the filters on screen; the dashboard downloads the whole CRM as one workbook (summary, follow-ups due, all leads, contact history); the product list downloads too.
- **Products:** edit any catalogue design's name, text, photo, order and visibility, add designs to the four open chapters, and edit chapter introductions. `/catalogue` picks changes up straight away. The built-in catalogue in `lib/catalogue.ts` stays the fallback, so the public site never depends on the store.

Data lives in a **private** Vercel Blob store as JSON (`crm/leads.json`, `catalogue/overrides.json`) and photos (`media/`). Each server keeps the last copy it read or wrote, so a save is usually one trip; the ETag check still refuses a save made from an old copy, and it is redone on the new one.
Preview and production deployments share that store. Lead data is never in the repository or the public bundle:
`proxy.ts` blocks `/admin` and `/api/admin` without a session, and every page, action and route checks again.
Website quote requests are saved as leads too (on previews they're marked as tests and no mail is sent).

Locally, without a Blob token, data goes to `.data/` (git-ignored) and the sign-in link prints in the terminal.

## Contact details

Phone, WhatsApp, emails and the mill address live in `lib/site.ts`; the email templates read the same values in `lib/mail.ts`.
