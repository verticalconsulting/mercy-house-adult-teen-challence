import Stripe from 'npm:stripe@17.5.0';
import { getSafeAppUrl } from '../../shared/security.ts';

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY'));

const SPONSORSHIP_PRODUCT_NAME = 'Mercy House Student Sponsorship';
const SPONSORSHIP_AMOUNT_CENTS = 4000; // $40.00 / month
// Virtuous project 32 — "Student Sponsorship" (code is the exact string in Virtuous).
const VIRTUOUS_PROJECT_CODE = 'Student Sponsorship';

/*
 * Returns the recurring Stripe Price for the student sponsorship plan,
 * creating the Product + Price once and reusing them on every checkout.
 * This is the durable "plan" — a single Price object in Stripe shared by
 * all sponsorships, rather than an inline price created per checkout.
 */
async function getOrCreateSponsorshipPrice() {
  let product: Stripe.Product | undefined;

  const found = await stripe.products.search({
    query: `name:'${SPONSORSHIP_PRODUCT_NAME}'`,
    limit: 1,
  });
  product = found.data[0];

  if (!product) {
    product = await stripe.products.create({
      name: SPONSORSHIP_PRODUCT_NAME,
      description: 'Monthly student sponsorship — Mercy House Adult & Teen Challenge',
    });
  }

  const prices = await stripe.prices.list({
    product: product.id,
    active: true,
    type: 'recurring',
    limit: 100,
  });
  const existing = prices.data.find(
    (p) => p.recurring?.interval === 'month' && p.unit_amount === SPONSORSHIP_AMOUNT_CENTS
  );
  if (existing) return existing;

  return stripe.prices.create({
    unit_amount: SPONSORSHIP_AMOUNT_CENTS,
    currency: 'usd',
    recurring: { interval: 'month' },
    product: product.id,
    nickname: 'Student Sponsorship — $40/month',
  });
}

Deno.serve(async (req) => {
  try {
    const { email, residentId, residentName, embedded } = await req.json();
    const appUrl = getSafeAppUrl(req);

    const price = await getOrCreateSponsorshipPrice();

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
      line_items: [{ price: price.id, quantity: 1 }],
      customer_email: email || undefined,
      // Real route for the Sponsor a Student page (createPageUrl override).
      success_url: `${appUrl}/donate-sponsor-student?sponsorship=success`,
      cancel_url: `${appUrl}/donate-sponsor-student?sponsorship=cancelled`,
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