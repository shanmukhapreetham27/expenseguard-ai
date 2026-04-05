from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


ClaimStatus = Literal[
    "ready_for_review",
    "awaiting_more_info",
    "approved",
    "rejected",
]

PriorityLevel = Literal["low", "medium", "high"]


class ClaimPayload(BaseModel):
    employee_name: str = Field(..., min_length=2)
    employee_email: str = Field(..., min_length=5)
    department: str = Field(..., min_length=2)
    claim_title: str = Field(..., min_length=5)
    claim_text: str = Field(..., min_length=20)
    manager_name: str | None = None
    submitted_amount_jpy: int | None = None
    submitted_date: str | None = None
    attachments: list[str] = Field(default_factory=list)


class ExtractedFields(BaseModel):
    vendor_name: str | None = None
    expense_date: str | None = None
    amount_jpy: int | None = None
    category: str | None = None
    business_purpose: str | None = None
    receipt_attached: bool | None = None


class DuplicateMatch(BaseModel):
    claim_id: str
    similarity_reason: str
    match_score: float


class ClaimAnalysis(BaseModel):
    extracted_fields: ExtractedFields
    priority: PriorityLevel
    missing_fields: list[str] = Field(default_factory=list)
    policy_flags: list[str] = Field(default_factory=list)
    duplicate_matches: list[DuplicateMatch] = Field(default_factory=list)
    summary: str
    recommended_action: str
    confidence_score: float


class ExpenseClaim(ClaimPayload):
    id: str
    created_at: datetime
    status: ClaimStatus
    analysis: ClaimAnalysis
    reviewer_note: str | None = None


class ReviewDecision(BaseModel):
    decision: Literal["approved", "awaiting_more_info", "rejected"]
    reviewed_by: str = Field(..., min_length=2)
    reviewer_note: str | None = None


class DashboardMetrics(BaseModel):
    total_claims: int
    ready_for_review: int
    awaiting_more_info: int
    high_priority: int
    duplicate_flagged: int

