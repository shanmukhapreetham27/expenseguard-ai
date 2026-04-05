from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path
from uuid import uuid4

from .analysis import analyze_claim
from .models import ClaimPayload, DashboardMetrics, ExpenseClaim, ReviewDecision


def _seed_path() -> Path:
    current = Path(__file__).resolve()
    for parent in current.parents:
        candidate = parent / "data" / "claims" / "sample_claims.json"
        if candidate.exists():
            return candidate
    return current.parent / "data" / "claims" / "sample_claims.json"


def _load_seed_claims() -> list[ClaimPayload]:
    path = _seed_path()
    if not path.exists():
        return []
    raw_items = json.loads(path.read_text(encoding="utf-8"))
    return [ClaimPayload.model_validate(item) for item in raw_items]


def _now() -> datetime:
    return datetime.now(timezone.utc)


class ClaimRepository:
    def __init__(self) -> None:
        self._claims: dict[str, ExpenseClaim] = {}
        for payload in _load_seed_claims():
            self.create_claim(payload)

    def list_claims(self) -> list[ExpenseClaim]:
        return sorted(self._claims.values(), key=lambda item: item.created_at, reverse=True)

    def get_claim(self, claim_id: str) -> ExpenseClaim:
        return self._claims[claim_id]

    def create_claim(self, payload: ClaimPayload) -> ExpenseClaim:
        existing = self.list_claims()
        analysis = analyze_claim(payload, existing)
        status = "awaiting_more_info" if analysis.missing_fields else "ready_for_review"
        claim = ExpenseClaim(
            id=f"claim_{uuid4().hex[:10]}",
            created_at=_now(),
            status=status,
            analysis=analysis,
            **payload.model_dump(),
        )
        self._claims[claim.id] = claim
        return claim

    def apply_decision(self, claim_id: str, decision: ReviewDecision) -> ExpenseClaim:
        current = self.get_claim(claim_id)
        updated = current.model_copy(
            update={
                "status": decision.decision,
                "reviewer_note": f"{decision.reviewed_by}: {decision.reviewer_note or 'No reviewer note provided.'}",
            }
        )
        self._claims[claim_id] = updated
        return updated

    def metrics(self) -> DashboardMetrics:
        claims = self.list_claims()
        return DashboardMetrics(
            total_claims=len(claims),
            ready_for_review=sum(1 for claim in claims if claim.status == "ready_for_review"),
            awaiting_more_info=sum(1 for claim in claims if claim.status == "awaiting_more_info"),
            high_priority=sum(1 for claim in claims if claim.analysis.priority == "high"),
            duplicate_flagged=sum(1 for claim in claims if claim.analysis.duplicate_matches),
        )

