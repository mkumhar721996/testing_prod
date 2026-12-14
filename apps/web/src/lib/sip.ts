export const MIN_AMOUNT = 25;

export const AMOUNT_ERROR = `Enter an amount of at least $${MIN_AMOUNT}.`;

export function validateAmount(amount: number): boolean {
  return Number.isFinite(amount) && amount >= MIN_AMOUNT;
}

export function formatMoney(amount: number): string {
  return `$${amount.toLocaleString("en-US")}`;
}
