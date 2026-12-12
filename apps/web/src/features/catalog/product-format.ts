import type { ProductSummary } from '@volt/contracts';

export function formatMoney(money: { amountCents: number; currency: 'INR' }): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: money.currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(money.amountCents / 100);
}

export function describeStock(stock: number): string {
  if (stock === 0) return 'Sold out';
  if (stock <= 3) return `Only ${stock} left`;
  return 'In stock';
}

export function stockTone(stock: number): 'sold-out' | 'low' | 'available' {
  if (stock === 0) return 'sold-out';
  if (stock <= 3) return 'low';
  return 'available';
}

export function describeSpecs(product: ProductSummary): string {
  const { storageGb, ramGb, displayInches } = product.specs;
  return `${storageGb} GB · ${ramGb} GB RAM · ${displayInches}″`;
}
