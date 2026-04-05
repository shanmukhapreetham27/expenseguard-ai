"use client";

import { startTransition, useDeferredValue, useEffect, useState } from "react";

import { ClaimDetail } from "@/components/claim-detail";
import { ClaimForm } from "@/components/claim-form";
import { ClaimQueue } from "@/components/claim-queue";
import { applyDecision, createClaim, getDashboardData, previewClaim } from "@/lib/api";
import { buildMetrics } from "@/lib/mock-data";
import { ClaimAnalysis, ClaimPayload, DashboardMetrics, ExpenseClaim } from "@/lib/types";

const emptyMetrics: DashboardMetrics = {
  total_claims: 0,
  ready_for_review: 0,
  awaiting_more_info: 0,
  high_priority: 0,
  duplicate_flagged: 0
};

export default function HomePage() {
  const [claims, setClaims] = useState<ExpenseClaim[]>([]);
  const [metrics, setMetrics] = useState<DashboardMetrics>(emptyMetrics);
  const [mode, setMode] = useState<"live" | "mock">("mock");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [analysisPreview, setAnalysisPreview] = useState<ClaimAnalysis | null>(null);
  const [search, setSearch] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState("Loading finance dashboard...");

  const deferredSearch = useDeferredValue(search);

  useEffect(() => {
    void loadDashboard();
  }, []);

  const loadDashboard = async () => {
    setIsBusy(true);
    const dashboard = await getDashboardData();
    setClaims(dashboard.claims);
    setMetrics(dashboard.metrics);
    setMode(dashboard.mode);
    setSelectedId((current) => current ?? dashboard.claims[0]?.id ?? null);
    setStatusMessage(
      dashboard.mode === "live"
        ? "Connected to FastAPI finance review service."
        : "Running in demo mode with local sample claims."
    );
    setIsBusy(false);
  };

  const filteredClaims = claims.filter((claim) => {
    const haystack =
      `${claim.claim_title} ${claim.employee_name} ${claim.analysis.extracted_fields.vendor_name ?? ""}`.toLowerCase();
    return haystack.includes(deferredSearch.toLowerCase());
  });

  const selectedClaim =
    filteredClaims.find((claim) => claim.id === selectedId) ??
    claims.find((claim) => claim.id === selectedId) ??
    null;

  const handlePreview = async (payload: ClaimPayload) => {
    setIsBusy(true);
    const analysis = await previewClaim(payload);
    setAnalysisPreview(analysis);
    setStatusMessage("Extraction preview generated.");
    setIsBusy(false);
  };

  const handleSubmit = async (payload: ClaimPayload) => {
    setIsBusy(true);
    const created = await createClaim(payload, claims);
    startTransition(() => {
      setClaims((current) => {
        const updated = [created, ...current];
        setMetrics(buildMetrics(updated));
        return updated;
      });
      setSelectedId(created.id);
      setAnalysisPreview(null);
      setStatusMessage("New claim added to the finance queue.");
    });
    setIsBusy(false);
  };

  const handleDecision = async (
    claimId: string,
    decision: "approved" | "awaiting_more_info" | "rejected",
    note: string
  ) => {
    setIsBusy(true);
    const liveUpdated = await applyDecision(claimId, decision, note);

    startTransition(() => {
      setClaims((current) => {
        const updated = current.map((claim) =>
          claim.id === claimId
            ? {
                ...claim,
                status: liveUpdated?.status ?? decision,
                reviewer_note:
                  liveUpdated?.reviewer_note ?? `Finance Reviewer: ${note || "Updated from dashboard."}`
              }
            : claim
        );
        setMetrics(buildMetrics(updated));
        return updated;
      });
      setStatusMessage(`Claim marked as ${decision.replaceAll("_", " ")}.`);
    });

    setIsBusy(false);
  };

  return (
    <main className="page-shell">
      <section className="hero">
        <div>
          <p className="eyebrow">Finance Operations Accelerator</p>
          <h1>ExpenseGuard AI</h1>
          <p className="hero-copy">
            A claim review dashboard that extracts receipt fields, checks reimbursement policy, and
            surfaces duplicate risk before a finance approver spends manual review time.
          </p>
        </div>
        <div className="hero-aside">
          <span className={`mode-badge ${mode}`}>{mode === "live" ? "API live" : "Demo mode"}</span>
          <p>{statusMessage}</p>
        </div>
      </section>

      <section className="metrics-grid">
        <article className="metric-card">
          <span>Total claims</span>
          <strong>{metrics.total_claims}</strong>
        </article>
        <article className="metric-card">
          <span>Ready</span>
          <strong>{metrics.ready_for_review}</strong>
        </article>
        <article className="metric-card">
          <span>Need info</span>
          <strong>{metrics.awaiting_more_info}</strong>
        </article>
        <article className="metric-card">
          <span>High priority</span>
          <strong>{metrics.high_priority}</strong>
        </article>
        <article className="metric-card">
          <span>Duplicate flagged</span>
          <strong>{metrics.duplicate_flagged}</strong>
        </article>
      </section>

      <section className="workspace-grid">
        <ClaimForm
          isBusy={isBusy}
          analysisPreview={analysisPreview}
          onPreview={handlePreview}
          onSubmit={handleSubmit}
        />
        <ClaimQueue
          claims={filteredClaims}
          search={search}
          onSearchChange={setSearch}
          selectedId={selectedId}
          onSelect={setSelectedId}
        />
      </section>

      <ClaimDetail claim={selectedClaim} isBusy={isBusy} onDecision={handleDecision} />
    </main>
  );
}

