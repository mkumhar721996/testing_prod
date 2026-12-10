export default function Loading() {
  return (
    <div className="page" aria-busy="true">
      <div className="page-body">
        <div className="card stack">
          <span className="skeleton" />
          <span className="skeleton" />
          <span className="skeleton" />
        </div>
      </div>
    </div>
  );
}
