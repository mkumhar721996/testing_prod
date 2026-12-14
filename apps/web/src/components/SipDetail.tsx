"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { getSip, pauseSip, resumeSip, updateSipAmount, type SipPlan } from "@/lib/api";
import { formatMoney } from "@/lib/sip";
import { EditAmountDialog } from "./EditAmountDialog";
import { LineChart } from "./LineChart";
import { Toast, useToast } from "./Toast";

type Status = "loading" | "error" | "ready";

export function SipDetail() {
  const [status, setStatus] = useState<Status>("loading");
  const [plan, setPlan] = useState<SipPlan | null>(null);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, showToast] = useToast();

  const load = useCallback(() => {
    setStatus("loading");
    getSip().then(
      (p) => {
        setPlan(p);
        setStatus("ready");
      },
      () => setStatus("error"),
    );
  }, []);

  useEffect(load, [load]);

  async function togglePause() {
    if (!plan || busy) return;
    setBusy(true);
    try {
      const pausing = plan.status === "Active";
      const next = await (pausing ? pauseSip() : resumeSip());
      setPlan(next);
      showToast(pausing ? `SIP paused. No debit on ${next.nextDebit}` : `SIP resumed. Next debit ${next.nextDebit}`);
    } catch {
      showToast("Could not update the SIP. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function saveAmount(amount: number) {
    setPlan(await updateSipAmount(amount));
  }

  const gain = plan ? ((plan.currentValue - plan.totalInvested) / plan.totalInvested) * 100 : 0;

  return (
    <div className="page stack-lg">
      <nav aria-label="Breadcrumb">
        <ol className="breadcrumb">
          <li>
            <Link href="/">Overview</Link>
          </li>
          <li aria-current="page">SIP detail</li>
        </ol>
      </nav>

      {status === "loading" && (
        <div className="stack-sm" role="status" aria-label="Loading SIP plan" aria-busy="true">
          <div className="skeleton tile-skeleton" />
          <div className="skeleton row-skeleton" />
          <div className="skeleton row-skeleton" />
        </div>
      )}

      {status === "error" && (
        <div className="stack-lg">
          <div className="alert alert-danger" role="alert">
            <strong>The SIP plan could not be loaded</strong>
          </div>
          <div>
            <button className="btn btn-primary" type="button" onClick={load}>
              Try again
            </button>
          </div>
        </div>
      )}

      {status === "ready" && plan && (
        <>
          <div className="page-header">
            <div className="stack-sm">
              <h1 className="page-title">SIP detail</h1>
              <p className="text-muted text-sm">
                Index Growth Fund, monthly SIP{" "}
                <span className={`badge ${plan.status === "Active" ? "badge-success" : "badge-warning"}`}>
                  {plan.status}
                </span>
              </p>
            </div>
            <div className="page-actions cluster">
              <button className="btn btn-secondary" type="button" disabled={busy} onClick={togglePause}>
                {plan.status === "Active" ? "Pause SIP" : "Resume SIP"}
              </button>
              <button className="btn btn-primary" type="button" onClick={() => setEditing(true)}>
                Edit amount
              </button>
            </div>
          </div>

          <div className="grid-auto">
            <div className="card stat">
              <span className="stat-label">Monthly amount</span>
              <span className="stat-value">{formatMoney(plan.monthlyAmount)}</span>
            </div>
            <div className="card stat">
              <span className="stat-label">Next debit</span>
              <span className="stat-value">{plan.nextDebit}</span>
            </div>
            <div className="card stat">
              <span className="stat-label">Total invested</span>
              <span className="stat-value">{formatMoney(plan.totalInvested)}</span>
              <span className="stat-delta gain">
                {`Current value ${formatMoney(plan.currentValue)} (${gain >= 0 ? "+" : "−"}${Math.abs(gain).toFixed(1)}%)`}
              </span>
            </div>
          </div>

          <section className="card stack-sm">
            <h2 className="text-lg">Value over time</h2>
            <div className="chart-box">
              <LineChart
                label="Line chart of SIP value against amount invested"
                series={[
                  { id: "value", points: plan.value },
                  { id: "invested", points: plan.invested },
                ]}
              />
            </div>
          </section>

          <section className="stack-sm">
            <h2 className="text-xl">Past instalments</h2>
            <div className="table-wrap">
              <table className="table" aria-label="Past SIP instalments">
                <thead>
                  <tr>
                    <th scope="col">Date</th>
                    <th scope="col" className="num">Amount</th>
                    <th scope="col" className="num">Units</th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {plan.instalments.map((i) => (
                    <tr key={i.date}>
                      <td>{i.date}</td>
                      <td className="num">{formatMoney(i.amount)}</td>
                      <td className="num">{i.units.toFixed(2)}</td>
                      <td>
                        <span className="badge badge-success">{i.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {editing && (
            <EditAmountDialog
              amount={plan.monthlyAmount}
              onSave={saveAmount}
              onClose={() => setEditing(false)}
            />
          )}
        </>
      )}

      <Toast message={toast} />
    </div>
  );
}
