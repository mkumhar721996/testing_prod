"use client";

export default function EmployeesError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="page">
      <div className="alert alert-danger" role="alert">
        <div>
          <strong>We couldn&apos;t load employee records.</strong> Check your connection and try again. Nothing was changed.
          <div style={{ marginTop: "var(--space-1)" }}>
            <button className="btn btn-secondary btn-sm" type="button" onClick={reset}>
              Try again
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
