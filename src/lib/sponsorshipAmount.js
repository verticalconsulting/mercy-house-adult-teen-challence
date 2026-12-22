/*
 * Rules for the monthly student-sponsorship amount — browser copy.
 *
 * The authoritative copy lives in base44/shared/sponsorshipAmount.js and is
 * what the createSponsorshipCheckout backend function uses (the client is
 * never trusted for price). Browser code cannot load files from base44/,
 * so this is a mirror of that module. src/lib/__tests__/sponsorship-amount
 * asserts the two agree, so keep them identical.
 *
 * Whole dollars only.
 */

export const MIN_SPONSORSHIP_DOLLARS = 5;
export const MAX_SPONSORSHIP_DOLLARS = 5000;
export const DEFAULT_SPONSORSHIP_DOLLARS = 40;
export const SPONSORSHIP_PRESET_DOLLARS = [20, 40, 75, 100];

const WHOLE_DOLLAR_MESSAGE = 'Please enter a whole-dollar amount, such as 40.';

// "$1,000", "40", "40.00": optional $, plain digits or properly grouped
// thousands, optional .0 / .00 (anything else after the point is not whole).
const AMOUNT_PATTERN = /^\$?(\d+|\d{1,3}(?:,\d{3})+)(?:\.(\d{1,2}))?$/;

function fail(error) {
  return { ok: false, error };
}

function checkRange(dollars) {
  if (dollars < MIN_SPONSORSHIP_DOLLARS) {
    return fail(`The minimum sponsorship is $${MIN_SPONSORSHIP_DOLLARS} a month.`);
  }
  if (dollars > MAX_SPONSORSHIP_DOLLARS) {
    return fail(
      `The maximum online sponsorship is $${MAX_SPONSORSHIP_DOLLARS.toLocaleString('en-US')} a month. Please contact us for larger gifts.`
    );
  }
  return { ok: true, dollars, cents: dollars * 100 };
}

/**
 * @param {unknown} input a number of dollars or a string a donor typed
 * @returns {{ ok: true, dollars: number, cents: number } | { ok: false, error: string }}
 */
export function parseSponsorshipAmount(input) {
  if (typeof input === 'number') {
    if (!Number.isFinite(input)) return fail('Please enter a valid amount.');
    if (!Number.isInteger(input)) return fail(WHOLE_DOLLAR_MESSAGE);
    return checkRange(input);
  }

  if (typeof input === 'string') {
    const match = AMOUNT_PATTERN.exec(input.trim());
    if (!match) return fail(WHOLE_DOLLAR_MESSAGE);
    const [, whole, fraction] = match;
    if (fraction && /[1-9]/.test(fraction)) return fail(WHOLE_DOLLAR_MESSAGE);
    return checkRange(Number(whole.replace(/,/g, '')));
  }

  return fail('Please enter a valid amount.');
}