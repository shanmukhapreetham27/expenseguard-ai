"use client";

import { FormEvent, useState } from "react";

import { ClaimAnalysis, ClaimPayload } from "@/lib/types";

type ClaimFormProps = {
  isBusy: boolean;
  analysisPreview: ClaimAnalysis | null;
  onPreview: (payload: ClaimPayload) => Promise<void>;
  onSubmit: (payload: ClaimPayload) => Promise<void>;
};

const starterText = [
  "Merchant: ",
  "Date: 2026-04-01",
  "Amount: JPY ",
  "Category: ",
  "Business purpose: ",
  "Receipt attached: yes"
].join("\n");

const emptyForm: ClaimPayload = {
  employee_name: "",
  employee_email: "",
  department: "",
  claim_title: "",
  claim_text: starterText,
  manager_name: null,
  submitted_amount_jpy: null,
  submitted_date: null,
  attachments: []
};

const splitCsv = (value: string) =>
  value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

export function ClaimForm({ isBusy, analysisPreview, onPreview, onSubmit }: ClaimFormProps) {
  const [form, setForm] = useState<ClaimPayload>(emptyForm);

  const payloadFromState = (current: ClaimPayload): ClaimPayload => ({
    ...current,
    manager_name: current.manager_name || null
  });

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await onSubmit(payloadFromState(form));
    setForm(emptyForm);
  };

  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">Claim Intake</p>
          <h2>Review a reimbursement before finance touches it</h2>
        </div>
        <span className="chip chip-accent">Extraction preview</span>
      </div>

      <form className="claim-form" onSubmit={(event) => void handleSubmit(event)}>
        <div className="form-grid">
          <label>
            Employee name
            <input
              required
              value={form.employee_name}
              onChange={(event) =>
                setForm((current) => ({ ...current, employee_name: event.target.value }))
              }
              placeholder="Yuki Tanaka"
            />
          </label>

          <label>
            Employee email
            <input
              required
              type="email"
              value={form.employee_email}
              onChange={(event) =>
                setForm((current) => ({ ...current, employee_email: event.target.value }))
              }
              placeholder="yuki.tanaka@company.internal"
            />
          </label>
        </div>

        <div className="form-grid">
          <label>
            Department
            <input
              required
              value={form.department}
              onChange={(event) => setForm((current) => ({ ...current, department: event.target.value }))}
              placeholder="Sales"
            />
          </label>

          <label>
            Manager
            <input
              value={form.manager_name ?? ""}
              onChange={(event) =>
                setForm((current) => ({ ...current, manager_name: event.target.value }))
              }
              placeholder="Akira Fujimoto"
            />
          </label>
        </div>

        <label>
          Claim title
          <input
            required
            value={form.claim_title}
            onChange={(event) => setForm((current) => ({ ...current, claim_title: event.target.value }))}
            placeholder="Client dinner after Osaka workshop"
          />
        </label>

        <div className="form-grid">
          <label>
            Submitted amount (JPY)
            <input
              type="number"
              value={form.submitted_amount_jpy ?? ""}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  submitted_amount_jpy: event.target.value ? Number(event.target.value) : null
                }))
              }
              placeholder="18400"
            />
          </label>

          <label>
            Submitted date
            <input
              type="date"
              value={form.submitted_date ?? ""}
              onChange={(event) =>
                setForm((current) => ({ ...current, submitted_date: event.target.value || null }))
              }
            />
          </label>
        </div>

        <label>
          Attachments (comma separated)
          <input
            value={form.attachments.join(", ")}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                attachments: splitCsv(event.target.value)
              }))
            }
            placeholder="receipt.jpg, invoice.pdf"
          />
        </label>

        <label>
          Receipt or invoice text
          <textarea
            required
            rows={8}
            value={form.claim_text}
            onChange={(event) => setForm((current) => ({ ...current, claim_text: event.target.value }))}
          />
        </label>

        <div className="form-actions">
          <button
            type="button"
            className="button button-secondary"
            disabled={isBusy}
            onClick={() => void onPreview(payloadFromState(form))}
          >
            Preview extraction
          </button>
          <button type="submit" className="button" disabled={isBusy}>
            Create claim
          </button>
        </div>
      </form>

      {analysisPreview ? (
        <div className="preview-card">
          <div className="preview-header">
            <h3>Extraction preview</h3>
            <span className={`pill priority-${analysisPreview.priority}`}>
              {analysisPreview.priority}
            </span>
          </div>
          <p>{analysisPreview.summary}</p>
          <div className="preview-grid">
            <div>
              <span className="meta-label">Vendor</span>
              <strong>{analysisPreview.extracted_fields.vendor_name ?? "Missing"}</strong>
            </div>
            <div>
              <span className="meta-label">Amount</span>
              <strong>
                {analysisPreview.extracted_fields.amount_jpy
                  ? `JPY ${analysisPreview.extracted_fields.amount_jpy.toLocaleString()}`
                  : "Missing"}
              </strong>
            </div>
            <div>
              <span className="meta-label">Category</span>
              <strong>{analysisPreview.extracted_fields.category ?? "Missing"}</strong>
            </div>
            <div>
              <span className="meta-label">Confidence</span>
              <strong>{Math.round(analysisPreview.confidence_score * 100)}%</strong>
            </div>
          </div>
          <ul className="tag-list">
            {analysisPreview.missing_fields.map((field) => (
              <li key={field} className="tag warning">
                Missing: {field.replaceAll("_", " ")}
              </li>
            ))}
            {analysisPreview.duplicate_matches.map((duplicate) => (
              <li key={duplicate.claim_id} className="tag danger">
                Duplicate: {duplicate.similarity_reason}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}

