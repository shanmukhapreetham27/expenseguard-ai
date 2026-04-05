from __future__ import annotations

import os

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from .analysis import analyze_claim
from .models import ClaimAnalysis, ClaimPayload, DashboardMetrics, ExpenseClaim, ReviewDecision
from .repository import ClaimRepository


app = FastAPI(
    title="ExpenseGuard AI API",
    description="Internal finance claim extraction and review service.",
    version="0.1.0",
)

allowed_origins = os.getenv("ALLOWED_ORIGINS", "http://localhost:3200").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in allowed_origins if origin.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

repository = ClaimRepository()


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/claims", response_model=list[ExpenseClaim])
def list_claims() -> list[ExpenseClaim]:
    return repository.list_claims()


@app.get("/api/metrics", response_model=DashboardMetrics)
def get_metrics() -> DashboardMetrics:
    return repository.metrics()


@app.post("/api/claims/analyze", response_model=ClaimAnalysis)
def analyze(payload: ClaimPayload) -> ClaimAnalysis:
    return analyze_claim(payload, repository.list_claims())


@app.post("/api/claims", response_model=ExpenseClaim)
def create_claim(payload: ClaimPayload) -> ExpenseClaim:
    return repository.create_claim(payload)


@app.post("/api/claims/{claim_id}/decision", response_model=ExpenseClaim)
def review_claim(claim_id: str, decision: ReviewDecision) -> ExpenseClaim:
    try:
        return repository.apply_decision(claim_id, decision)
    except KeyError as error:
        raise HTTPException(status_code=404, detail="Claim not found") from error

