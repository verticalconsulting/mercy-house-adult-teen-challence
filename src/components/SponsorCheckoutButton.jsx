import React, { useState, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import { Heart, Loader2 } from 'lucide-react';
import { loadStripe } from '@stripe/stripe-js';
import { EmbeddedCheckoutProvider, EmbeddedCheckout } from '@stripe/react-stripe-js';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import {
  DEFAULT_SPONSORSHIP_DOLLARS,
  SPONSORSHIP_PRESET_DOLLARS,
  MIN_SPONSORSHIP_DOLLARS,
  MAX_SPONSORSHIP_DOLLARS,
  parseSponsorshipAmount,
} from '../../base44/shared/sponsorshipAmount.js';

/*
 * Starts a monthly student sponsorship subscription.
 *
 * Clicking the button opens a modal. Step 1 lets the donor choose a monthly
 * amount ($40 by default, any whole-dollar amount in range). Step 2 is Stripe
 * Embedded Checkout inside the modal, so the donor never leaves the site. The
 * backend returns a client_secret + publishable key.
 * Fallback: if the backend can't do embedded (e.g. no publishable key
 * configured) it returns a hosted `url` and we redirect.
 *
 * Stripe is the payment provider; the gift is synced to Virtuous by the
 * stripeWebhook function after payment. The amount is re-validated by the
 * backend — the checks here are only for a faster, friendlier message.
 */

// loadStripe must be called once per key, outside render.
const stripePromises = {};
function getStripe(publishableKey) {
  if (!stripePromises[publishableKey]) {
    stripePromises[publishableKey] = loadStripe(publishableKey);
  }
  return stripePromises[publishableKey];
}

const DEFAULT_AMOUNT_TEXT = String(DEFAULT_SPONSORSHIP_DOLLARS);

export default function SponsorCheckoutButton({
  residentName,
  residentId,
  children,
  className,
  iconClass = 'w-5 h-5',
}) {
  const [open, setOpen] = useState(false);
  const [amountText, setAmountText] = useState(DEFAULT_AMOUNT_TEXT);
  const [amountError, setAmountError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [checkout, setCheckout] = useState(null); // { clientSecret, publishableKey, dollars }

  const parsed = parseSponsorshipAmount(amountText);

  const resetAndClose = () => {
    setOpen(false);
    setCheckout(null);
    setAmountText(DEFAULT_AMOUNT_TEXT);
    setAmountError(null);
    setError(null);
    setLoading(false);
  };

  const handleContinue = async (event) => {
    event?.preventDefault();
    setError(null);

    const result = parseSponsorshipAmount(amountText);
    if (!result.ok) {
      setAmountError(result.error);
      return;
    }
    setAmountError(null);

    // Stripe Checkout cannot render inside the builder's preview iframe, so
    // when framed we use the hosted flow: open a tab synchronously from the
    // click (before any await, to keep the user gesture) and send that tab to
    // Stripe. Everywhere else we use the embedded form in this modal.
    const isFramed = window.self !== window.top;
    let checkoutTab = null;
    if (isFramed) {
      checkoutTab = window.open('', '_blank');
      if (!checkoutTab) {
        setError('Allow popups to continue to checkout.');
        return;
      }
      checkoutTab.opener = null;
    }

    setLoading(true);
    try {
      const res = await base44.functions.invoke('createSponsorshipCheckout', {
        residentName: residentName || '',
        residentId: residentId || '',
        amount: result.dollars,
        embedded: !isFramed,
      });
      const { client_secret: clientSecret, publishable_key: publishableKey, url } = res.data || {};
      if (!isFramed && clientSecret && publishableKey) {
        setCheckout({ clientSecret, publishableKey, dollars: result.dollars });
        setLoading(false);
      } else if (url) {
        if (checkoutTab) {
          checkoutTab.location.replace(url);
          resetAndClose();
        } else {
          window.location.assign(url);
        }
      } else {
        throw new Error('No checkout returned');
      }
    } catch (e) {
      console.error('Sponsorship checkout error:', e);
      checkoutTab?.close();
      setError(e?.response?.data?.error || e?.message || 'Unable to start checkout. Please try again.');
      setLoading(false);
    }
  };

  const fetchClientSecret = useCallback(
    () => Promise.resolve(checkout?.clientSecret),
    [checkout?.clientSecret]
  );

  // Payment finished inside the modal (no redirect needed): land on the
  // success banner. A hard navigation also lets analytics see the conversion.
  const handleComplete = useCallback(() => {
    window.location.assign('/donate-sponsor-student?sponsorship=success');
  }, []);

  const title = residentName ? `Sponsor ${residentName}` : 'Sponsor a Student';

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`inline-flex items-center justify-center gap-2 ${className || ''}`}
      >
        <Heart className={iconClass} />
        <span>{children || 'Become a Sponsor'}</span>
      </button>

      <Dialog open={open} onOpenChange={(next) => { if (!next) resetAndClose(); }}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto bg-white p-4 sm:p-6 text-slate-900">
          {checkout ? (
            <>
              <DialogHeader>
                <DialogTitle>{title} — ${checkout.dollars.toLocaleString('en-US')}/month</DialogTitle>
                <DialogDescription>
                  Secure checkout via Stripe. Tax-deductible. Cancel anytime.
                </DialogDescription>
              </DialogHeader>
              <button
                type="button"
                onClick={() => setCheckout(null)}
                className="self-start text-sm font-semibold text-navy underline underline-offset-2 hover:text-navy/80"
              >
                ← Change amount
              </button>
              <EmbeddedCheckoutProvider
                stripe={getStripe(checkout.publishableKey)}
                options={{ fetchClientSecret, onComplete: handleComplete }}
              >
                <EmbeddedCheckout />
              </EmbeddedCheckoutProvider>
            </>
          ) : (
            <form onSubmit={handleContinue} noValidate>
              <DialogHeader>
                <DialogTitle>{title}</DialogTitle>
                <DialogDescription>
                  Choose your monthly gift. Tax-deductible. Cancel anytime.
                </DialogDescription>
              </DialogHeader>

              <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-2" role="group" aria-label="Suggested monthly amounts">
                {SPONSORSHIP_PRESET_DOLLARS.map((dollars) => {
                  const selected = parsed.ok && parsed.dollars === dollars;
                  return (
                    <button
                      key={dollars}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => { setAmountText(String(dollars)); setAmountError(null); }}
                      className={`rounded-lg border-2 px-3 py-3 text-lg font-bold transition-colors ${
                        selected
                          ? 'border-navy bg-navy text-white'
                          : 'border-slate-300 bg-white text-slate-900 hover:border-navy'
                      }`}
                    >
                      ${dollars}
                    </button>
                  );
                })}
              </div>

              <label htmlFor="sponsor-amount" className="block mt-5 text-sm font-semibold text-slate-700">
                Or enter another amount
              </label>
              <div className="mt-1 flex items-center rounded-lg border-2 border-slate-300 focus-within:border-navy bg-white">
                <span className="pl-3 text-lg font-bold text-slate-500" aria-hidden="true">$</span>
                <input
                  id="sponsor-amount"
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  value={amountText}
                  onChange={(e) => { setAmountText(e.target.value); setAmountError(null); }}
                  aria-invalid={Boolean(amountError)}
                  aria-describedby="sponsor-amount-help"
                  className="w-full bg-transparent px-2 py-3 text-lg font-bold text-slate-900 outline-none"
                />
                <span className="pr-3 text-sm font-semibold text-slate-500">/month</span>
              </div>
              <p id="sponsor-amount-help" className="mt-1 text-xs text-slate-500">
                Whole dollars, ${MIN_SPONSORSHIP_DOLLARS}–${MAX_SPONSORSHIP_DOLLARS.toLocaleString('en-US')}.
              </p>
              {(amountError || error) && (
                <p role="alert" className="mt-2 text-sm text-red-600">{amountError || error}</p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-navy px-6 py-4 text-lg font-bold text-gold hover:bg-navy/90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Heart className="w-5 h-5" />}
                <span>
                  {parsed.ok
                    ? `Continue — $${parsed.dollars.toLocaleString('en-US')}/month`
                    : 'Continue to payment'}
                </span>
              </button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
