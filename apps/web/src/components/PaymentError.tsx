export const PAYMENT_OUTCOMES = ["failed", "declined", "abandoned"] as const;

export function isPaymentOutcome(value: string | undefined): boolean {
  return PAYMENT_OUTCOMES.some((outcome) => outcome === value);
}

/** One message for a failed, declined or abandoned payment: the cart is never changed by any of them. */
export function PaymentError() {
  return (
    <div className="alert alert-danger" role="alert">
      <span>Your payment did not go through. Your cart is unchanged. Check your card details and try again.</span>
    </div>
  );
}
