/**
 * Shared money formatting and tax computation for Burger Republic.
 * All monetary values are in GBP (£). VAT rate from business config (% not decimal).
 */
export function formatPrice(pence: number): string {
  return `£${pence.toFixed(2)}`;
}

export interface TotalsInput {
  readonly subtotal: number;
  readonly discount: number;
  readonly deliveryFee: number;
  readonly taxRatePercent: number;
}

export interface TotalsOutput {
  readonly subtotal: number;
  readonly discount: number;
  readonly deliveryFee: number;
  readonly tax: number;
  readonly total: number;
  readonly taxRatePercent: number;
}

/** Compute order totals matching the server's formula:
 *  tax = (subtotal - discount + deliveryFee) * (taxRatePercent / 100)
 *  total = subtotal - discount + deliveryFee + tax
 */
export function computeTotals(input: TotalsInput): TotalsOutput {
  const taxable = input.subtotal - input.discount + input.deliveryFee;
  const tax = taxable * (input.taxRatePercent / 100);
  const total = taxable + tax;
  return {
    subtotal: input.subtotal,
    discount: input.discount,
    deliveryFee: input.deliveryFee,
    tax,
    total,
    taxRatePercent: input.taxRatePercent,
  };
}
