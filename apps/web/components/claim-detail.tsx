"use client";

import { useEffect, useState } from "react";

import { ExpenseClaim } from "@/lib/types";

type ClaimDetailProps = {
  claim: ExpenseClaim | null;
  isBusy: boolean;
  onDecision: (
    claimId: string,
    decision: "approved" | "awaiting_more_info" | "rejected",
    note: string
  ) => Promise<void>;
};

export function ClaimDetail({ claim, isBusy, onDecision }: ClaimDetailProps) {
  const [note, setNote] = useState("");

  useEffect(() => {
    setNote("");
  }, [claim?.id]);

  if (!claim) {
    return (
      <section className="panel detail-panel empty-state">
        <p className="eyebrow">Reviewer Workspace</p>
        <h2>Select a claim</h2>
        <p>Choose a claim from the queue to inspect extracted fields, policy flags, and duplicate warnings.</p>
      </section>
    );
  }

  const handleDecision = async (decision: "approved" | "awaiting_more_info" | "rejected") => {
    await onDecision(claim.id, decision, note);
  };

  return (
    <section className="panel detail-panel">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">Reviewer Workspace</p>
          <h2>{claim.claim_title}</h2>
        </div>
        <span className={`pill priority-${claim.analysis.priority}`}>{claim.analysis.priority}</span>
      </div>

      <div className="detail-grid">
        <article className="detail-block">
          <h3>Extracted fields</h3>
          <ul className="key-value-list">
            <li>
              <span>Vendor</span>
              <strong>{claim.analysis.extracted_fields.vendor_name ?? "Missing"}</strong>
            </li>
            <li>
              <span>Expense date</span>
              <strong>{claim.analysis.extracted_fields.expense_date ?? "Missing"}</strong>
            </li>
            <li>
              <span>Amount</span>
              <strong>
                {claim.analysis.extracted_fields.amount_jpy
                  ? `JPY ${claim.analysis.extracted_fields.amount_jpy.toLocaleString()}`
                  : "Missing"}
              </strong>
            </li>
            <li>
              <span>Category</span>
              <strong>{claim.analysis.extracted_fields.category ?? "Missing"}</strong>
            </li>
          </ul>
          <p className="detail-copy">{claim.analysis.summary}</p>
        </article>

        <article className="detail-block">
          <h3>Policy and duplicate risk</h3>
          <ul className="plain-list stacked-list">
            {claim.analysis.policy_flags.map((flag) => (
              <li key={flag}>{flag}</li>
            ))}
            {!claim.analysis.policy_flags.length ? <li>No policy flags detected.</li> : null}
          </ul>

          <h4>Duplicate signals</h4>
          <ul className="plain-list stacked-list">
            {claim.analysis.duplicate_matches.length ? (
              claim.analysis.duplicate_matches.map((match) => (
                <li key={match.claim_id}>
                  {match.similarity_reason} ({Math.round(match.match_score * 100)}%)
                </li>
              ))
            ) : (
              <li>No duplicate matches detected.</li>
            )}
          </ul>
        </article>
      </div>

      <div className="detail-grid">
        <article className="detail-block">
          <h3>Documentation gaps</h3>
          <ul className="tag-list">
            {claim.analysis.missing_fields.length ? (
              claim.analysis.missing_fields.map((field) => (
                <li key={field} className="tag warning">
                  {field.replaceAll("_", " ")}
                </li>
              ))
            ) : (
              <li className="tag success">No missing fields detected</li>
            )}
          </ul>
          <p className="detail-copy">
            Recommended action: <strong>{claim.analysis.recommended_action}</strong>
          </p>
        </article>

        <article className="detail-block">
          <h3>Reviewer actions</h3>
          <label className="review-note">
            Reviewer note
            <textarea
              rows={4}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Add approval notes, duplicate rationale, or missing-document requests."
            />
          </label>

          <div className="form-actions">
            <button
              type="button"
              className="button"
              disabled={isBusy}
              onClick={() => void handleDecision("approved")}
            >
              Approve
            </button>
            <button
              type="button"
              className="button button-secondary"
              disabled={isBusy}
              onClick={() => void handleDecision("awaiting_more_info")}
            >
              Request info
            </button>
            <button
              type="button"
              className="button button-ghost"
              disabled={isBusy}
              onClick={() => void handleDecision("rejected")}
            >
              Reject
            </button>
          </div>

          {claim.reviewer_note ? (
            <p className="review-history">Latest reviewer note: {claim.reviewer_note}</p>
          ) : null}
        </article>
      </div>
    </section>
  );
}

