/** Integer pence as pounds: 1250 -> "£12.50". */
export function formatPence(pence: number): string {
  return `£${(pence / 100).toFixed(2)}`;
}
