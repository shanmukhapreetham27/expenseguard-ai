"use client";

import { ExpenseClaim } from "@/lib/types";

type ClaimQueueProps = {
  claims: ExpenseClaim[];
  search: string;
  onSearchChange: (value: string) => void;
  selectedId: string | null;
  onSelect: (claimId: string) => void;
};

const statusLabel: Record<ExpenseClaim["status"], string> = {
  ready_for_review: "Ready",
  awaiting_more_info: "Need info",
  approved: "Approved",
  rejected: "Rejected"
};

export function ClaimQueue({
  claims,
  search,
  onSearchChange,
  selectedId,
  onSelect
}: ClaimQueueProps) {
  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">Finance Queue</p>
          <h2>Flagged claims and review candidates</h2>
        </div>
        <span className="chip">{claims.length} claims</span>
      </div>

      <label className="search-box">
        Search claims
        <input
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search by title, employee, or vendor"
        />
      </label>

      <div className="queue-list">
        {claims.map((claim) => (
          <button
            key={claim.id}
            type="button"
            className={`queue-card ${selectedId === claim.id ? "queue-card-active" : ""}`}
            onClick={() => onSelect(claim.id)}
          >
            <div className="queue-topline">
              <span className={`pill priority-${claim.analysis.priority}`}>
                {claim.analysis.priority}
              </span>
              <span className="pill neutral">{statusLabel[claim.status]}</span>
            </div>
            <h3>{claim.claim_title}</h3>
            <p>
              {claim.employee_name} · {claim.department}
            </p>
            <div className="queue-meta">
              <span>{claim.analysis.extracted_fields.vendor_name ?? "Unknown vendor"}</span>
              <span>
                {claim.analysis.extracted_fields.amount_jpy
                  ? `JPY ${claim.analysis.extracted_fields.amount_jpy.toLocaleString()}`
                  : "Amount missing"}
              </span>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}

