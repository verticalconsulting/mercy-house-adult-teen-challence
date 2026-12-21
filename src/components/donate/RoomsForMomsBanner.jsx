import React from 'react';
import { ArrowDown } from 'lucide-react';

// Year-end "8 Rooms for Moms and Kids" campaign banner at the top of the Donate
// page. The copy is real text (not an image) so it stays readable and
// screen-reader friendly on phones; the button jumps to the giving form below.
export default function RoomsForMomsBanner() {
  const scrollToForm = () => {
    document.getElementById('giving-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section
      aria-labelledby="rooms-for-moms-heading"
      className="mb-12 overflow-hidden rounded-2xl border border-navy/15 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800"
    >
      <div className="h-1.5 w-full bg-gold" aria-hidden="true" />
      <div className="p-6 sm:p-8">
        <h2
          id="rooms-for-moms-heading"
          className="text-2xl font-bold leading-tight text-navy dark:text-gold sm:text-3xl md:text-4xl"
        >
          Help us finish 8 rooms for moms and their kids.
        </h2>
        <p className="mt-3 text-base leading-relaxed text-slate-700 dark:text-slate-300 md:text-lg">
          $25,000 covers one room. It&rsquo;s part of our $200,000 year-end goal for the Women&rsquo;s Center.
        </p>

        <div className="mt-6 rounded-xl bg-navy px-5 py-4 sm:px-6">
          <p className="text-base leading-relaxed text-white">
            To give to the campaign, choose{' '}
            <strong className="font-bold">
              &ldquo;Women&rsquo;s Center: 8 Rooms for Moms and Kids&rdquo;
            </strong>{' '}
            in the Gift Designation drop-down below.
          </p>
        </div>

        <button
          type="button"
          onClick={scrollToForm}
          className="rooms-banner-cta mt-6 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-md px-6 py-3 text-base font-bold transition-colors sm:w-auto"
        >
          Give to the 8 Rooms
          <ArrowDown className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}