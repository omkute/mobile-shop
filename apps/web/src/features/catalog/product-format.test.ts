import { describe, expect, it } from 'vitest';
import { describeSpecs, describeStock, formatMoney, stockTone } from './product-format';

describe('formatMoney', () => {
  it('formats paise as Indian rupees without trailing decimals', () => {
    expect(formatMoney({ amountCents: 7_990_000, currency: 'INR' })).toBe('₹79,900');
  });

  it('keeps paise when a price has a fractional rupee amount', () => {
    expect(formatMoney({ amountCents: 123_456, currency: 'INR' })).toBe('₹1,234.56');
  });
});

describe('stock presentation', () => {
  it('describes in-stock, low-stock, and sold-out states', () => {
    expect(describeStock(12)).toBe('In stock');
    expect(describeStock(3)).toBe('Only 3 left');
    expect(describeStock(0)).toBe('Sold out');
  });

  it('maps stock counts to visual tones', () => {
    expect(stockTone(12)).toBe('available');
    expect(stockTone(2)).toBe('low');
    expect(stockTone(0)).toBe('sold-out');
  });
});

describe('describeSpecs', () => {
  it('summarises the three specs a shopper compares first', () => {
    expect(
      describeSpecs({
        id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
        slug: 'iphone-15',
        brand: 'Apple',
        model: 'iPhone 15',
        description: 'A test iPhone.',
        price: { amountCents: 7_990_000, currency: 'INR' },
        stock: 2,
        imageUrl: '/images/iphone-15.svg',
        specs: { storageGb: 128, ramGb: 6, displayInches: 6.1, color: 'Blue' },
      }),
    ).toBe('128 GB · 6 GB RAM · 6.1″');
  });
});
