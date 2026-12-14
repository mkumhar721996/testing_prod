export default function Loading() {
  return (
    <div className="page" aria-busy="true">
      <div className="stack-sm">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="skeleton" style={{ height: "var(--density-row-height)" }} />
        ))}
      </div>
    </div>
  );
}
