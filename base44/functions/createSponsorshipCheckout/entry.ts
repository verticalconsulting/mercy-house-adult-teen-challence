import Stripe from 'npm:stripe@17.5.0';
import { getSafeAppUrl } from '../../shared/security.ts';
import {
  DEFAULT_SPONSORSHIP_DOLLARS,
  parseSponsorshipAmount,
} from '../../shared/sponsorshipAmount.js';

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY'));

const SPONSORSHIP_PRODUCT_NAME = 'Mercy House Student Sponsorship';
const DEFAULT_AMOUNT_CENTS = DEFAULT_SPONSORSHIP_DOLLARS * 100; // $40.00 / month
// Virtuous project 32 — "Student Sponsorship" (code is the exact string in Virtuous).
const VIRTUOUS_PROJECT_CODE = 'Student Sponsorship';

/* Returns the Stripe Product for student sponsorships, creating it once. */
async function getOrCreateSponsorshipProduct(): Promise<Stripe.Product> {
  const found = await stripe.products.search({
    query: `name:'${SPONSORSHIP_PRODUCT_NAME}'`,
    limit: 1,
  });
  if (found.data[0]) return found.data[0];

  return stripe.products.create({
    name: SPONSORSHIP_PRODUCT_NAME,
    description: 'Monthly student sponsorship — Mercy House Adult & Teen Challenge',
  });
}

/*
 * Returns the recurring Stripe Price for the default $40 sponsorship plan,
 * creating it once and reusing it on every default-amount checkout. This is
 * the durable "plan" — a single Price object in Stripe. Custom amounts use an
 * inline price on the same product instead (see the handler).
 */
async function getOrCreateDefaultSponsorshipPrice(product: Stripe.Product) {
  const prices = await stripe.prices.list({
    product: product.id,
    active: true,
    type: 'recurring',
    limit: 100,
  });
  const existing = prices.data.find(
    (p) => p.recurring?.interval === 'month' && p.unit_amount === DEFAULT_AMOUNT_CENTS
  );
  if (existing) return existing;

  return stripe.prices.create({
    unit_amount: DEFAULT_AMOUNT_CENTS,
    currency: 'usd',
    recurring: { interval: 'month' },
    product: product.id,
    nickname: 'Student Sponsorship — $40/month',
  });
}

Deno.serve(async (req) => {
  try {
    const { email, residentId, residentName, embedded, amount } = await req.json();

    // Whole dollars per month. Missing means the $40 default (older clients).
    // Validated here, before any Stripe call: the browser is never trusted for price.
    const parsedAmount = parseSponsorshipAmount(amount ?? DEFAULT_SPONSORSHIP_DOLLARS);
    if (!parsedAmount.ok) {
      return Response.json({ error: parsedAmount.error }, { status: 400 });
    }

    const appUrl = getSafeAppUrl(req);

    const product = await getOrCreateSponsorshipProduct();
    const lineItem =
      parsedAmount.cents === DEFAULT_AMOUNT_CENTS
        ? { price: (await getOrCreateDefaultSponsorshipPrice(product)).id, quantity: 1 }
        : {
            price_data: {
              currency: 'usd',
              product: product.id,
              unit_amount: parsedAmount.cents,
              recurring: { interval: 'month' as const },
            },
            quantity: 1,
          };

    // Publishable keys are public by design (they ship to the browser). The
    // embedded form needs it; if it isn't configured we fall back to the
    // hosted redirect so sponsorship checkout never breaks.
    const publishableKey = Deno.env.get('STRIPE_PUBLISHABLE_KEY') || '';
    const useEmbedded = Boolean(embedded) && publishableKey.startsWith('pk_');

    const metadata = {
      base44_app_id: Deno.env.get('BASE44_APP_ID'),
      donation_type: 'student_sponsorship',
      virtuous_project_code: VIRTUOUS_PROJECT_CODE,
    };

    const common = {
      mode: 'subscription' as const,
      line_items: [lineItem],
      customer_email: email || undefined,
      billing_address_collection: 'required' as const,
      phone_number_collection: { enabled: true },
      subscription_data: {
        metadata: {
          ...metadata,
          resident_id: residentId || '',
          resident_name: residentName || '',
        },
      },
      metadata,
    };

    if (useEmbedded) {
      // 'embedded' is the ui_mode value for the SDK-pinned API version
      // (2024-12-18.acacia). Newer API versions rename it to 'embedded_page'.
      // Payment methods are left to the Dashboard so Apple Pay / Google Pay /
      // Link can appear.
      // Optional: a Dashboard payment method configuration (pmc_...). These IDs
      // are per mode (test vs live), so it comes from an env var, not code.
      const paymentMethodConfiguration = Deno.env.get('STRIPE_PAYMENT_METHOD_CONFIG') || undefined;
      const session = await stripe.checkout.sessions.create({
        ...common,
        payment_method_configuration: paymentMethodConfiguration,
        ui_mode: 'embedded',
        redirect_on_completion: 'if_required',
        return_url: `${appUrl}/donate-sponsor-student?sponsorship=success&session_id={CHECKOUT_SESSION_ID}`,
      });
      return Response.json({ client_secret: session.client_secret, publishable_key: publishableKey });
    }

    const session = await stripe.checkout.sessions.create({
      ...common,
      payment_method_types: ['card'],
      success_url: `${appUrl}/donate-sponsor-student?sponsorship=success`,
      cancel_url: `${appUrl}/donate-sponsor-student?sponsorship=cancelled`,
    });

    return Response.json({ url: session.url });
  } catch (error) {
    console.error('Sponsorship checkout error:', error);
    return Response.json(
      { error: error.message || 'Failed to create checkout session' },
      { status: 500 }
    );
  }
});