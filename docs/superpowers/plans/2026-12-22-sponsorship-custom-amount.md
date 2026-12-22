# Sponsorship Custom Amount Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans. Steps use checkbox syntax.

**Goal:** Let donors choose any monthly amount ($5–$5,000, whole dollars) when sponsoring a student; $40 stays the default.

**Architecture:** One pure module, `base44/shared/sponsorshipAmount.js`, owns the limits and parsing. The checkout function re-validates server-side (the client is never trusted for price) and the button imports the same module for the amount step. The Stripe webhook already syncs `invoice.total`, so Virtuous needs no change.

**Tech Stack:** Base44 Deno function, Stripe `npm:stripe@17.5.0` (API 2024-12-18.acacia, `ui_mode: 'embedded'`), React 18, Radix Dialog, vitest.

**Spec (design, approved in chat 2026-12-22):** amount step in the modal before Stripe; presets $20/$40/$75/$100 plus custom field; default $40; min $5, max $5,000; $40 keeps the reusable Stripe Price, other amounts use inline `price_data` on the same product; page marketing copy stays "$40"; Virtuous project code/metadata unchanged.

## Global Constraints

- Whole dollars only; limits `MIN_SPONSORSHIP_DOLLARS = 5`, `MAX_SPONSORSHIP_DOLLARS = 5000`, `DEFAULT_SPONSORSHIP_DOLLARS = 40`, `SPONSORSHIP_PRESET_DOLLARS = [20, 40, 75, 100]`.
- Missing `amount` in the request means $40 (keeps old clients working).
- Invalid amount → HTTP 400 with `{ error }`; never a 500.
- Never stage `.claude/` or `google-ads.yaml`.

## Review Focus

- `"$1,000"`, `" 40 "`, `"40.00"` parse; `"40.50"`, `"abc"`, `""`, `"1e3"`, `"-5"`, `"0x20"` are rejected.
- `NaN`, `Infinity`, `true`, objects, and non-integer numbers are rejected server-side.
- Boundaries: 4 rejected, 5 accepted, 5000 accepted, 5001 rejected.
- Dollars → cents has no float error (`cents === dollars * 100` for integers).
- Hosted fallback (framed preview) still opens its popup from the Continue click, not after an await.

---

### Task 1: Shared amount rules

**Files:** Create `base44/shared/sponsorshipAmount.js`; Test `src/lib/__tests__/sponsorship-amount.test.js`

**Produces:** constants above and `parseSponsorshipAmount(input: unknown): { ok: true, dollars: number, cents: number } | { ok: false, error: string }`.

- [ ] Write tests covering every Review Focus parse/boundary line above, plus presets all being valid and containing the default.
- [ ] Run `npx vitest run src/lib/__tests__/sponsorship-amount.test.js` — expect FAIL (module missing).
- [ ] Implement the module (strip whitespace, one leading `$`, thousands commas; accept `^\d+(\.0{1,2})?$` for strings; integers only for numbers).
- [ ] Run the test — expect PASS.
- [ ] Commit.

### Task 2: Checkout function accepts an amount

**Files:** Modify `base44/functions/createSponsorshipCheckout/entry.ts`

**Consumes:** `parseSponsorshipAmount`, `DEFAULT_SPONSORSHIP_DOLLARS` from Task 1.

- [ ] Read `amount` from the body; `undefined`/`null` → default; otherwise parse; on `!ok` return `Response.json({ error }, { status: 400 })` before any Stripe call.
- [ ] Split the product lookup out of `getOrCreateSponsorshipPrice` as `getOrCreateSponsorshipProduct()`; $40 keeps using the stored Price, any other amount uses `price_data { currency: 'usd', product: product.id, unit_amount: cents, recurring: { interval: 'month' } }` in `line_items`.
- [ ] Keep embedded/hosted branches, metadata and Virtuous project code unchanged.
- [ ] Verify: `npx vite build` passes.
- [ ] Commit.

### Task 3: Amount step in the sponsor button

**Files:** Modify `src/components/SponsorCheckoutButton.jsx`

**Consumes:** constants and `parseSponsorshipAmount` from Task 1.

- [ ] Clicking the button opens the modal on an amount step (no network call): preset chips, custom field, $40 preselected, inline validation message, "Continue to payment".
- [ ] Continue parses the amount, then runs the existing flow with `amount: dollars`. Framed preview: open the popup tab synchronously in the Continue click handler before any await.
- [ ] Payment step shows the chosen amount in the title and a "Change amount" control that returns to the amount step.
- [ ] Verify: `npx vite build`, `npx eslint src/components/SponsorCheckoutButton.jsx`, full `npx vitest run` (only the two pre-existing `/refer` SEO failures allowed).
- [ ] Commit.

### Task 4: PR

- [ ] Push `feature/sponsorship-custom-amount`, open PR against `main` with test plan (live click-through is post-deploy and human-gated; test-mode card `4242 4242 4242 4242` needs test keys).
