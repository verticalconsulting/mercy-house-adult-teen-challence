import { describe, it, expect } from 'vitest';
import {
  MIN_SPONSORSHIP_DOLLARS,
  MAX_SPONSORSHIP_DOLLARS,
  DEFAULT_SPONSORSHIP_DOLLARS,
  SPONSORSHIP_PRESET_DOLLARS,
  parseSponsorshipAmount,
} from '../sponsorshipAmount.js';
// The backend keeps its own copy of these rules, because browser code cannot
// import files from base44/. Every case here must hold for both.
import * as backend from '../../../base44/shared/sponsorshipAmount.js';

describe('sponsorship amount constants', () => {
  it('pins the agreed limits and default', () => {
    expect(MIN_SPONSORSHIP_DOLLARS).toBe(5);
    expect(MAX_SPONSORSHIP_DOLLARS).toBe(5000);
    expect(DEFAULT_SPONSORSHIP_DOLLARS).toBe(40);
    expect(SPONSORSHIP_PRESET_DOLLARS).toEqual([20, 40, 75, 100]);
  });

  it('has every preset valid and includes the default', () => {
    expect(SPONSORSHIP_PRESET_DOLLARS).toContain(DEFAULT_SPONSORSHIP_DOLLARS);
    for (const d of SPONSORSHIP_PRESET_DOLLARS) {
      expect(parseSponsorshipAmount(d).ok, `preset ${d}`).toBe(true);
    }
  });
});

describe('parseSponsorshipAmount', () => {
  it('accepts whole-dollar numbers and converts to cents exactly', () => {
    expect(parseSponsorshipAmount(40)).toEqual({ ok: true, dollars: 40, cents: 4000 });
    expect(parseSponsorshipAmount(5)).toEqual({ ok: true, dollars: 5, cents: 500 });
    expect(parseSponsorshipAmount(1234)).toEqual({ ok: true, dollars: 1234, cents: 123400 });
  });

  it.each([
    ['$1,000', 1000],
    [' 40 ', 40],
    ['40.00', 40],
    ['40.0', 40],
    ['$75', 75],
    ['1,250', 1250],
  ])('accepts the string %j', (input, dollars) => {
    expect(parseSponsorshipAmount(input)).toEqual({ ok: true, dollars, cents: dollars * 100 });
  });

  it('accepts the exact boundaries', () => {
    expect(parseSponsorshipAmount(5).ok).toBe(true);
    expect(parseSponsorshipAmount(5000).ok).toBe(true);
  });

  it('rejects below the minimum and above the maximum with a clear message', () => {
    const low = parseSponsorshipAmount(4);
    expect(low.ok).toBe(false);
    expect(low.error).toMatch(/\$5/);
    const zero = parseSponsorshipAmount(0);
    expect(zero.ok).toBe(false);
    const high = parseSponsorshipAmount(5001);
    expect(high.ok).toBe(false);
    expect(high.error).toMatch(/\$5,000/);
  });

  it.each([
    ['40.50'],
    ['40.5'],
    ['abc'],
    [''],
    ['   '],
    ['1e3'],
    ['-5'],
    ['0x20'],
    ['$'],
    ['4 0'],
    ['1,00'],
    ['$$40'],
  ])('rejects the string %j', (input) => {
    expect(parseSponsorshipAmount(input).ok).toBe(false);
  });

  it.each([
    [NaN],
    [Infinity],
    [-Infinity],
    [40.5],
    [true],
    [null],
    [undefined],
    [{}],
    [[40]],
    [-40],
  ])('rejects the non-amount value %j', (input) => {
    expect(parseSponsorshipAmount(input).ok).toBe(false);
  });

  it('gives a whole-dollar message for fractional amounts', () => {
    expect(parseSponsorshipAmount('40.50').error).toMatch(/whole/i);
    expect(parseSponsorshipAmount(40.5).error).toMatch(/whole/i);
  });
});

describe('browser copy stays in sync with the backend rules', () => {
  it('exposes the same constants', () => {
    expect(backend.MIN_SPONSORSHIP_DOLLARS).toBe(MIN_SPONSORSHIP_DOLLARS);
    expect(backend.MAX_SPONSORSHIP_DOLLARS).toBe(MAX_SPONSORSHIP_DOLLARS);
    expect(backend.DEFAULT_SPONSORSHIP_DOLLARS).toBe(DEFAULT_SPONSORSHIP_DOLLARS);
    expect(backend.SPONSORSHIP_PRESET_DOLLARS).toEqual(SPONSORSHIP_PRESET_DOLLARS);
  });

  it('parses the same inputs the same way', () => {
    const inputs = [5, 40, 5000, 4, 5001, 40.5, '$1,000', '40.00', 'abc', '', null, undefined, true, NaN];
    for (const input of inputs) {
      expect(backend.parseSponsorshipAmount(input), String(input)).toEqual(
        parseSponsorshipAmount(input)
      );
    }
  });
});