# Spec: Jan 30 show — New Year's Revolution (Etix) + show popup with flyer

- **Status:** Active
- **Date:** 2026-12-15
- **Related:** [dec4-gators-show-ticketing.md](./dec4-gators-show-ticketing.md), [post-show-site-reset.md](./post-show-site-reset.md),
  ADR [0003](../adrs/0003-static-ssg-content-only-cms.md), ADR [0009](../adrs/0009-per-show-ticketing-shared-registry.md)

## The show

| | |
|---|---|
| Title | **NEW YEAR'S REVOLUTION** |
| Presented by | Fight Opera & Casbah |
| Billing | Special music performance by Wake the Nile |
| Date | Saturday, January 30, 2027 |
| Times | Doors 7 PM · 8 PM – Midnight |
| Venue | Come and Take It Live, 2015 E Riverside Dr, Building 4, Austin, TX |
| Tagline | Make it a year to dismember! |
| Tickets | Etix (external): https://www.etix.com/ticket/p/69090062/new-years-revolution-austin-come-and-take-it-live |

Age limit and price are deliberately not shown (owner's call).

## Not our ticketing

We don't sell this show, so it is **not** added to the show registry (`src/lib/shows.ts`). That keeps it out
of checkout, `/attendees` and check-in. Registering it would also make it the door show via `doorShowAt()`.
No Stripe products, door SKUs, HubSpot property or QR passes.

## Show popup (new, reusable)

Any upcoming show that is **not** sold on-site, not sold out, and **has a flyer** gets a popup on `/shows`:

- Clicking anywhere on the row, or its "Get Tickets" button, opens a native `<dialog>` modal.
- Layout: the flyer on the left (on top on phones, where the ticket button sticks to the bottom so it's always
  reachable), the details on the right: "<presenters> present", title, billing line, When (date + times),
  Where (venue, street address, city + a Google Maps "Get Directions" link), tagline, and a gold pill
  **GET TICKETS** button (same style as the merch upsell popup) to `ticketsUrl` in a **new tab**.
- Clicking the flyer opens it full size in a new tab.
- Close: ×, Esc, or a click on the backdrop.
- Deep link: `/shows#<show _id>` opens the popup on load (`#show-2027-01-30`). The URL hash follows the popup.
- Shows without a flyer behave as before (plain link out); shows we ticket keep the ticket panel.

Files: `src/components/ShowPopup.astro` (new), `src/components/ShowCard.astro`.

### Content lives in Sanity (owner's choice)

The `show` type gained six optional fields, editable in Studio: **Flyer** (image + alt), **Presented by**,
**Billing line**, **Tagline**, **Times**, **Venue address**. Canonical source `studio/schemaTypes/documents/show.ts`;
the deployed (MCP-managed) schema was patched to match on 2026-12-15. Queries and the `Show` type select them.

## Home page CTA

The home "Get Tickets" button still prefers a registry show on sale online. When there is none, it now
falls back to the next upcoming show that has a flyer and a tickets URL: "Jan 30 New Year's Revolution —
Get Tickets" → `/shows#show-2027-01-30` (opens the popup). Change in `src/pages/index.astro`.

## Sanity content

`show-2027-01-30`: title "New Year's Revolution" (the row and popup render it in caps), date 2027-01-30 7 PM Central (doors, same convention as
Dec 4), venue/city/state, `ticketsUrl` = Etix, flyer uploaded from the owner's file, and the popup fields
above. Preview and production share one dataset, so this goes live on the next production build. Before the
merge, production renders the row with a plain "Get Tickets" link straight to Etix, which is correct.

## After the show

Nothing to do: the row greys out and strikes through on the first build after the date, the popup turns off
for past shows, and the home CTA moves on.
