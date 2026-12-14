import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Heart, Loader2 } from 'lucide-react';

/*
 * Triggers a Stripe Checkout subscription for the $40/month student
 * sponsorship plan and redirects the donor to Stripe. Stripe is the
 * payment provider; the donation is synced to Virtuous after payment.
 */
export default function SponsorCheckoutButton({
  residentName,
  residentId,
  children,
  className,
  iconClass = 'w-5 h-5',
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSponsor = async () => {
    setError(null);

    // Stripe Checkout cannot render inside the builder's preview iframe, so
    // when framed we open a tab synchronously from the click (before any
    // await, to keep the user gesture) and send that tab to Stripe instead.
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
      });
      const url = res.data?.url;
      if (!url) {
        throw new Error('No checkout URL returned');
      }
      if (checkoutTab) {
        checkoutTab.location.replace(url);
      } else {
        window.location.assign(url);
      }
    } catch (e) {
      console.error('Sponsorship checkout error:', e);
      checkoutTab?.close();
      setError(e?.message || 'Unable to start checkout. Please try again.');
      setLoading(false);
    }
  };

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
    </>
  );
}