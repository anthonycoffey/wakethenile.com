/**
 * Dec 4 door pricing: two card-reader tickets instead of one.
 *
 *   Dec 4 — Door GA (before 11 PM)   $25
 *   Dec 4 — Door GA (after 11 PM)    $10
 *
 * Both carry SKU TICKET-DOOR-GA-DEC4 — the SKU is what grants admission
 * (DOOR_TICKET_SKUS in src/lib/shows.ts), so walk-ups on either price land on
 * /attendees with a ticket code exactly like the old $30 door ticket, with no
 * code deploy. `metadata.door_window` tells the two apart in Stripe reports.
 *
 * Also archives the old single $30 "Dec 4 — Door GA" so it can't be rung up by
 * mistake (reversible in the Stripe dashboard). See
 * docs/specs/active/dec4-gators-show-ticketing.md.
 *
 * Run:  node --env-file=.env scripts/setup-dec4-door-tiers.mjs
 * Idempotent: re-running finds the products by door_window and skips them.
 */
const stripeKey = process.env.STRIPE_SECRET_KEY;
if (!stripeKey) {
  console.error('Missing STRIPE_SECRET_KEY.');
  process.exit(1);
}

const SKU = 'TICKET-DOOR-GA-DEC4'; // MUST match DOOR_TICKET_SKUS in src/lib/shows.ts
const SHOW = '2026-12-04';
const IMAGE =
  'https://cdn.sanity.io/images/c7fly3e4/production/3d5bab1373a95ce09a93c56a1636b59b40c5663e-1500x2000.jpg?w=900&fm=jpg';
const VENUE = "Wake the Nile with special guests Gators, Maggie Mae's (Upstairs), Austin TX, Fri Dec 4 2026.";

const TIERS = [
  {
    window: 'before-11pm',
    name: 'Dec 4 — Door GA (before 11 PM)',
    nickname: 'Door GA Ticket — Dec 4, before 11 PM',
    amount: 2500,
    description: `General admission purchased at the door, arriving before 11 PM. ${VENUE}`,
  },
  {
    window: 'after-11pm',
    name: 'Dec 4 — Door GA (after 11 PM)',
    nickname: 'Door GA Ticket — Dec 4, after 11 PM',
    amount: 1000,
    description: `General admission purchased at the door, arriving after 11 PM. ${VENUE}`,
  },
];

async function stripe(method, path, body) {
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    method,
    headers: {
      authorization: `Bearer ${stripeKey}`,
      'content-type': 'application/x-www-form-urlencoded',
    },
    body: body ? new URLSearchParams(body).toString() : undefined,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`Stripe ${method} ${path} failed: ${data?.error?.message || res.status}`);
  return data;
}

async function activeDoorProducts() {
  const out = [];
  let startingAfter;
  for (let page = 0; page < 10; page++) {
    const qs = new URLSearchParams({ limit: '100', active: 'true' });
    if (startingAfter) qs.set('starting_after', startingAfter);
    const list = await stripe('GET', `products?${qs.toString()}`);
    out.push(...(list.data || []).filter((p) => p?.metadata?.sku === SKU));
    if (!list.has_more || !list.data?.length) break;
    startingAfter = list.data[list.data.length - 1].id;
  }
  return out;
}

async function main() {
  const existing = await activeDoorProducts();

  for (const t of TIERS) {
    let product = existing.find((p) => p.metadata?.door_window === t.window);
    if (product?.default_price) {
      const price = await stripe('GET', `prices/${product.default_price}`);
      console.log(`= ${t.name}: already priced at $${(price.unit_amount / 100).toFixed(2)} (${product.id})`);
      continue;
    }
    if (!product) {
      // No metadata.productId on purpose — that absence is the unlimited stock.
      product = await stripe('POST', 'products', {
        name: t.name,
        description: t.description,
        active: 'true',
        'images[0]': IMAGE,
        'metadata[sku]': SKU,
        'metadata[channel]': 'booth',
        'metadata[show]': SHOW,
        'metadata[door_window]': t.window,
      });
    }
    const price = await stripe('POST', 'prices', {
      product: product.id,
      currency: 'usd',
      unit_amount: String(t.amount),
      nickname: t.nickname,
    });
    await stripe('POST', `products/${product.id}`, { default_price: price.id });
    console.log(`+ ${t.name}: $${(t.amount / 100).toFixed(2)} — ${product.id} / ${price.id}`);
  }

  // The old single-price door ticket: same SKU, no door_window.
  for (const old of existing.filter((p) => !p.metadata?.door_window)) {
    await stripe('POST', `products/${old.id}`, { active: 'false' });
    console.log(`- archived ${old.name} (${old.id})`);
  }

  console.log('\nOpen Payment for Stripe on the reader phone and pull to refresh the Products tab.');
}

main().catch((e) => {
  console.error('\nFailed:', e.message);
  process.exit(1);
});
