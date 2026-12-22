import React, { useState, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import { Heart, Loader2 } from 'lucide-react';
import { loadStripe } from '@stripe/stripe-js';
import { EmbeddedCheckoutProvider, EmbeddedCheckout } from '@stripe/react-stripe-js';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';

/*
 * Starts the $40/month student sponsorship subscription.
 *
 * Preferred path: Stripe Embedded Checkout inside a modal, so the donor never
 * leaves the site. The backend returns a client_secret + publishable key.
 * Fallback: if the backend can't do embedded (e.g. no publishable key
 * configured) it returns a hosted `url` and we redirect, exactly as before.
 *
 * Stripe is the payment provider; the gift is synced to Virtuous by the
 * stripeWebhook function after payment.
 */

// loadStripe must be called once per key, outside render.
const stripePromises = {};
function getStripe(publishableKey) {
  if (!stripePromises[publishableKey]) {
    stripePromises[publishableKey] = loadStripe(publishableKey);
  }
  return stripePromises[publishableKey];
}

export default function SponsorCheckoutButton({
  residentName,
  residentId,
  children,
  className,
  iconClass = 'w-5 h-5',
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [checkout, setCheckout] = useState(null); // { clientSecret, publishableKey }

  const handleSponsor = async () => {
    setError(null);

    // Stripe Checkout cannot render inside the builder's preview iframe, so
    // when framed we use the hosted flow: open a tab synchronously from the
    // click (before any await, to keep the user gesture) and send that tab to
    // Stripe. Everywhere else we use the embedded modal.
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
        embedded: !isFramed,
      });
      const { client_secret: clientSecret, publishable_key: publishableKey, url } = res.data || {};
      if (!isFramed && clientSecret && publishableKey) {
        setCheckout({ clientSecret, publishableKey });
        setLoading(false);
      } else if (url) {
        if (checkoutTab) {
          checkoutTab.location.replace(url);
        } else {
          window.location.assign(url);
        }
      } else {
        throw new Error('No checkout returned');
      }
    } catch (e) {
      console.error('Sponsorship checkout error:', e);
      checkoutTab?.close();
      setError(e?.message || 'Unable to start checkout. Please try again.');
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

  return (
    <>
      <button
        type="button"
        onClick={handleSponsor}
        disabled={loading}
        className={`inline-flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed ${className || ''}`}
      >
        {loading ? <Loader2 className={`${iconClass} animate-spin`} /> : <Heart className={iconClass} />}
        <span>{children || 'Become a Sponsor'}</span>
      </button>
      {error && (
        <p className="text-sm text-red-600 dark:text-red-400 mt-2 text-center">{error}</p>
      )}

      <Dialog open={Boolean(checkout)} onOpenChange={(open) => { if (!open) setCheckout(null); }}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto bg-white p-4 sm:p-6 text-slate-900">
          <DialogHeader>
            <DialogTitle>
              {residentName ? `Sponsor ${residentName}` : 'Sponsor a Student'} — $40/month
            </DialogTitle>
            <DialogDescription>
              Secure checkout via Stripe. Tax-deductible. Cancel anytime.
            </DialogDescription>
          </DialogHeader>
          {checkout && (
            <EmbeddedCheckoutProvider
              stripe={getStripe(checkout.publishableKey)}
              options={{ fetchClientSecret, onComplete: handleComplete }}
            >
              <EmbeddedCheckout />
            </EmbeddedCheckoutProvider>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
