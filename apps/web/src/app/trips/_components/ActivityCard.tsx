import { formatMoney, kindBadge, type Activity } from "@/lib/trip";

export function ActivityCard({ activity }: { activity: Activity }) {
  return (
    <article className="card activity">
      <div className="activity-meta">
        <span className={`badge ${kindBadge[activity.kind]}`.trim()}>{activity.kind}</span>
        {activity.done && <span className="badge badge-success">Done</span>}
      </div>
      <strong className="wrap">{activity.title}</strong>
      <div className="activity-meta text-sm text-muted">
        <svg className="icon" aria-hidden="true">
          <use href="#i-clock" />
        </svg>
        <span>{activity.time}</span>
        {activity.cost > 0 && (
          <>
            <svg className="icon" aria-hidden="true">
              <use href="#i-tag" />
            </svg>
            <span>{formatMoney(activity.cost)}</span>
          </>
        )}
        <span className="text-faint activity-id">{activity.id}</span>
      </div>
    </article>
  );
}
