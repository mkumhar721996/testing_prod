import type { CheckoutIssue } from "@/lib/api";
import { formatPence } from "@/lib/money";

export function CheckoutIssues({ issues }: { issues: CheckoutIssue[] }) {
  return (
    <div className="alert alert-danger" role="alert">
      <div className="stack stack-sm">
        <span>Some items in your cart need your attention before you can pay.</span>
        <ul className="stack stack-sm">
          {issues.map((issue) => (
            <li key={issue.menuItemId} className="cluster">
              <span>{issue.name}</span>
              {issue.reason === "unavailable" ? (
                <span className="badge badge-danger">Unavailable</span>
              ) : (
                <>
                  <span className="badge badge-danger">Price changed</span>
                  {issue.newPricePence !== undefined && <span>Now {formatPence(issue.newPricePence)}</span>}
                  {issue.previousPricePence !== undefined && (
                    <span className="text-muted">was {formatPence(issue.previousPricePence)}</span>
                  )}
                </>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
