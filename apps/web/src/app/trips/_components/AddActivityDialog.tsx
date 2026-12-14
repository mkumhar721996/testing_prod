"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { NewActivityInput } from "@/lib/trip-api";
import type { ActivityKind } from "@/lib/trip";

const kinds: ActivityKind[] = ["Sight", "Food", "Transport", "Stay", "Flight"];

interface Props {
  dayLabels: string[];
  onSubmit: (input: NewActivityInput) => Promise<void>;
  onCancel: () => void;
}

export function AddActivityDialog({ dayLabels, onSubmit, onCancel }: Props) {
  const [title, setTitle] = useState("");
  const [dayIndex, setDayIndex] = useState(0);
  const [time, setTime] = useState("10:00");
  const [kind, setKind] = useState<ActivityKind>("Sight");
  const [invalid, setInvalid] = useState(false);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const titleRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    titleRef.current?.focus();
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setInvalid(true);
      titleRef.current?.focus();
      return;
    }
    setInvalid(false);
    setFailed(false);
    setSaving(true);
    try {
      await onSubmit({ title: title.trim(), dayIndex, time, kind });
    } catch {
      setFailed(true);
      setSaving(false);
    }
  }

  return (
    <>
      <div className="backdrop" onClick={onCancel} />
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="add-title">
        <form className="stack" noValidate onSubmit={handleSubmit}>
          <h2 id="add-title" className="text-2xl font-semibold">
            Add activity
          </h2>
          <div className="field">
            <label htmlFor="a-title">Activity</label>
            <input
              ref={titleRef}
              className="input"
              id="a-title"
              required
              placeholder="Tram 28 to Graça"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              aria-invalid={invalid || undefined}
              aria-describedby={invalid ? "a-err" : undefined}
            />
            {invalid && (
              <p className="field-error" id="a-err" role="alert">
                Enter a name for this activity.
              </p>
            )}
          </div>
          <div className="grid grid-2">
            <div className="field">
              <label htmlFor="a-day">Day</label>
              <select className="input" id="a-day" value={dayIndex} onChange={(e) => setDayIndex(Number(e.target.value))}>
                {dayLabels.map((label, i) => (
                  <option key={label} value={i}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="a-time">Time</label>
              <input className="input" id="a-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
            </div>
          </div>
          <div className="field">
            <label htmlFor="a-kind">Type</label>
            <select className="input" id="a-kind" value={kind} onChange={(e) => setKind(e.target.value as ActivityKind)}>
              {kinds.map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </div>
          {failed && (
            <p className="field-error" role="alert">
              We could not add this activity. Try again.
            </p>
          )}
          <div className="form-actions">
            <button className="btn btn-secondary" type="button" onClick={onCancel}>
              Cancel
            </button>
            <button className="btn btn-primary" type="submit" disabled={saving}>
              {saving ? "Adding…" : "Add activity"}
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
