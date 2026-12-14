"use client";

import { useCallback, useEffect, useState, type CSSProperties } from "react";
import { countActivities, countLabel, filterDays, formatMoney, type Filter, type Trip } from "@/lib/trip";
import { fetchTrip, postActivity, type NewActivityInput } from "@/lib/trip-api";
import { ActivityCard } from "./ActivityCard";
import { AddActivityDialog } from "./AddActivityDialog";
import { Toast } from "./Toast";

type Status = "loading" | "error" | "ready";

const filters: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "Sight", label: "Sights" },
  { id: "Food", label: "Food" },
  { id: "Transport", label: "Transport" },
];

const TOAST_MS = 4000;

export function TripItinerary({ tripId }: { tripId: string }) {
  const [trip, setTrip] = useState<Trip | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [filter, setFilter] = useState<Filter>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const load = useCallback(
    (isStale: () => boolean = () => false) => {
      setStatus("loading");
      fetchTrip(tripId)
        .then((t) => {
          if (isStale()) return;
          setTrip(t);
          setStatus("ready");
        })
        .catch(() => {
          if (!isStale()) setStatus("error");
        });
    },
    [tripId],
  );

  useEffect(() => {
    let stale = false;
    load(() => stale);
    return () => {
      stale = true;
    };
  }, [load]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), TOAST_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  async function share() {
    if (!trip) return;
    try {
      await navigator.clipboard?.writeText(window.location.href);
    } catch {
      // Clipboard access can be denied; the confirmation is still shown.
    }
    setToast(`Link to ${trip.name} copied`);
  }

  async function addActivity(input: NewActivityInput) {
    if (!trip) return;
    const activity = await postActivity(trip.id, input);
    setTrip((prev) =>
      prev && {
        ...prev,
        days: prev.days.map((d, i) => (i === input.dayIndex ? { ...d, activities: [...d.activities, activity] } : d)),
      },
    );
    setFilter("all");
    setDialogOpen(false);
    setToast(`Activity added to Day ${input.dayIndex + 1}`);
  }

  const total = trip ? countActivities(trip.days) : 0;
  const shown = trip ? filterDays(trip.days, filter) : [];
  const name = trip?.name ?? "Trip itinerary";

  return (
    <div className="page">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <a href="#" onClick={notPartOfDesign(setToast)}>
          Boards
        </a>{" "}
        <span aria-hidden="true">/</span>{" "}
        <a href="#" onClick={notPartOfDesign(setToast)}>
          Trips
        </a>{" "}
        <span aria-hidden="true">/</span> <span aria-current="page">{name}</span>
      </nav>
      <header className="page-header">
        <div className="stack-sm">
          <h1 className="page-title">{name}</h1>
          {trip && (
            <p className="text-muted">
              {trip.dates}, {trip.travellers.length} travellers: {trip.travellers.join(" and ")}
            </p>
          )}
        </div>
        <div className="page-actions">
          <button className="btn btn-secondary" type="button" onClick={share} disabled={!trip}>
            <svg className="icon" aria-hidden="true">
              <use href="#i-users" />
            </svg>
            Share trip
          </button>
          <button className="btn btn-primary" type="button" onClick={() => setDialogOpen(true)} disabled={!trip}>
            <svg className="icon" aria-hidden="true">
              <use href="#i-plus" />
            </svg>
            Add activity
          </button>
        </div>
      </header>

      <div className="page-body stack">
        {status === "loading" && <LoadingColumns />}
        {status === "error" && (
          <div className="alert alert-danger" role="alert">
            <div className="stack-sm">
              <strong>We could not load this trip</strong>
              <span>Your plans are safe. Check your connection and try again.</span>
              <div>
                <button className="btn btn-secondary btn-sm" type="button" onClick={() => load()}>
                  Try again
                </button>
              </div>
            </div>
          </div>
        )}
        {status === "ready" && trip && total === 0 && (
          <div className="empty-state">
            <h2 className="text-xl font-semibold">No activities planned yet</h2>
            <p className="text-muted">Add flights, stays, sights and meals, and they appear here day by day.</p>
            <button className="btn btn-primary" type="button" onClick={() => setDialogOpen(true)}>
              <svg className="icon" aria-hidden="true">
                <use href="#i-plus" />
              </svg>
              Add an activity
            </button>
          </div>
        )}
        {status === "ready" && trip && total > 0 && (
          <>
            <div className="trip-summary">
              <div className="card stat">
                <span className="stat-label">Days</span>
                <span className="stat-value">{trip.days.length}</span>
              </div>
              <div className="card stat">
                <span className="stat-label">Activities</span>
                <span className="stat-value">{total}</span>
              </div>
              <div className="card stat">
                <span className="stat-label">Spent of {formatMoney(trip.budget)}</span>
                <span className="stat-value">{formatMoney(trip.spent)}</span>
                <div
                  className="progress"
                  role="progressbar"
                  aria-label="Budget used"
                  aria-valuenow={percent(trip.spent, trip.budget)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  style={{ "--progress": `${percent(trip.spent, trip.budget)}%` } as CSSProperties}
                >
                  <span />
                </div>
              </div>
            </div>

            <div className="toolbar">
              <div className="cluster" role="group" aria-label="Filter by activity type">
                {filters.map((f) => (
                  <button
                    key={f.id}
                    className="chip"
                    type="button"
                    aria-pressed={filter === f.id}
                    onClick={() => setFilter(f.id)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <span className="toolbar-spacer" />
              <span className="text-muted text-sm" role="status">
                {countLabel(countActivities(shown))}
              </span>
            </div>

            <div className="days-scroll" tabIndex={0} role="region" aria-label="Trip days, scroll sideways for more">
              <div className="kanban">
                {shown.map((day) => (
                  <section key={day.label} className="kanban-col day-col" aria-label={day.label}>
                    <div className="col-head">
                      <h2 className="text-lg font-semibold">{day.label}</h2>
                      <span className="text-sm text-muted">{day.date}</span>
                    </div>
                    <div className="day-list">
                      {day.activities.length ? (
                        day.activities.map((a) => <ActivityCard key={a.id} activity={a} />)
                      ) : (
                        <p className="text-muted text-sm">Nothing planned. Add an activity for this day.</p>
                      )}
                    </div>
                  </section>
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      {dialogOpen && trip && (
        <AddActivityDialog dayLabels={trip.days.map((d) => d.label)} onSubmit={addActivity} onCancel={() => setDialogOpen(false)} />
      )}
      <Toast message={toast} />
    </div>
  );
}

function percent(spent: number, budget: number): number {
  return budget > 0 ? Math.min(100, Math.round((spent / budget) * 100)) : 0;
}

function notPartOfDesign(setToast: (m: string) => void) {
  return (e: { preventDefault: () => void }) => {
    e.preventDefault();
    setToast("Boards and Trips are not part of this design");
  };
}

function LoadingColumns() {
  return (
    <div className="days-scroll" role="status" aria-busy="true" aria-label="Loading trip days">
      <div className="kanban">
        {[2, 1, 2].map((cards, i) => (
          <div key={i} className="kanban-col day-col">
            <div className="skeleton skeleton-title" />
            {Array.from({ length: cards }, (_, c) => (
              <div key={c} className="skeleton skeleton-card" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
