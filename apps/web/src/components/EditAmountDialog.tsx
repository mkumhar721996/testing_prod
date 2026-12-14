"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ApiError } from "@/lib/api";
import { AMOUNT_ERROR, MIN_AMOUNT, validateAmount } from "@/lib/sip";

interface Props {
  amount: number;
  onSave: (amount: number) => Promise<void>;
  onClose: () => void;
}

export function EditAmountDialog({ amount, onSave, onClose }: Props) {
  const [value, setValue] = useState(String(amount));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    inputRef.current?.focus();
    return () => opener?.focus?.();
  }, []);

  async function save() {
    const next = Number(value);
    if (value.trim() === "" || !validateAmount(next)) {
      setError(AMOUNT_ERROR);
      return;
    }
    setSaving(true);
    try {
      await onSave(next);
      onClose();
    } catch (err) {
      setError(err instanceof ApiError && err.body?.message ? err.body.message : "Could not save the new amount. Try again.");
      setSaving(false);
    }
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Escape") {
      onClose();
      return;
    }
    if (e.key !== "Tab") return;
    const focusable = dialogRef.current?.querySelectorAll<HTMLElement>("input, button:not([disabled])");
    if (!focusable || focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  return (
    <>
      <div className="backdrop" onClick={onClose} />
      <div
        ref={dialogRef}
        className="modal card stack"
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-sip-h"
        onKeyDown={onKeyDown}
      >
        <h2 id="edit-sip-h" className="text-xl">Edit monthly amount</h2>
        <div className="field">
          <label htmlFor="sip-amount-input">Monthly amount (USD)</label>
          <input
            ref={inputRef}
            className="input"
            id="sip-amount-input"
            type="number"
            min={MIN_AMOUNT}
            value={value}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "sip-amount-error" : "sip-amount-hint"}
            onChange={(e) => setValue(e.target.value)}
          />
          <span className="field-hint" id="sip-amount-hint">
            The new amount applies from the next debit on Jan 5.
          </span>
          {error && (
            <span className="field-error" id="sip-amount-error" role="alert">
              {error}
            </span>
          )}
        </div>
        <div className="form-actions cluster">
          <button className="btn btn-secondary" type="button" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-primary" type="button" disabled={saving} onClick={save}>
            Save changes
          </button>
        </div>
      </div>
    </>
  );
}
