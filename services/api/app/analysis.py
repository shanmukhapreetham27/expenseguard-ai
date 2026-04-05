from __future__ import annotations

import re

from .models import ClaimAnalysis, ClaimPayload, DuplicateMatch, ExpenseClaim, ExtractedFields


def _extract_line(pattern: str, text: str) -> str | None:
    match = re.search(pattern, text, flags=re.IGNORECASE)
    if not match:
        return None
    return match.group(1).strip()


def extract_fields(payload: ClaimPayload) -> ExtractedFields:
    amount_text = _extract_line(r"amount:\s*JPY\s*([0-9,]+)", payload.claim_text)
    receipt_text = _extract_line(r"receipt attached:\s*(yes|no)", payload.claim_text)

    return ExtractedFields(
        vendor_name=_extract_line(r"merchant:\s*(.+)", payload.claim_text),
        expense_date=_extract_line(r"date:\s*([0-9-]+)", payload.claim_text),
        amount_jpy=int(amount_text.replace(",", "")) if amount_text else payload.submitted_amount_jpy,
        category=_extract_line(r"category:\s*(.+)", payload.claim_text),
        business_purpose=_extract_line(r"business purpose:\s*(.+)", payload.claim_text),
        receipt_attached=(receipt_text.lower() == "yes") if receipt_text else (True if payload.attachments else None),
    )


def detect_missing_fields(payload: ClaimPayload, extracted: ExtractedFields) -> list[str]:
    missing: list[str] = []
    if not extracted.vendor_name:
        missing.append("vendor_name")
    if not extracted.expense_date:
        missing.append("expense_date")
    if not extracted.amount_jpy:
        missing.append("amount_jpy")
    if not extracted.business_purpose:
        missing.append("business_purpose")
    if extracted.receipt_attached is not True:
        missing.append("receipt_or_invoice")
    if not payload.manager_name:
        missing.append("manager_name")
    return missing


def policy_flags(payload: ClaimPayload, extracted: ExtractedFields, missing_fields: list[str]) -> list[str]:
    flags: list[str] = []
    if "receipt_or_invoice" in missing_fields:
        flags.append("Receipt or invoice is required before finance approval")
    if extracted.amount_jpy and extracted.amount_jpy >= 50000:
        flags.append("High-value claim should receive additional finance review")
    if extracted.category and extracted.category.lower() == "meal" and "customer" not in (extracted.business_purpose or "").lower():
        flags.append("Meal expenses should include explicit client or business context")
    if payload.submitted_amount_jpy and extracted.amount_jpy and payload.submitted_amount_jpy != extracted.amount_jpy:
        flags.append("Submitted amount does not match extracted receipt amount")
    if not missing_fields and extracted.receipt_attached:
        flags.append("Claim appears complete enough for reviewer triage")
    return flags


def find_duplicates(payload: ClaimPayload, extracted: ExtractedFields, existing_claims: list[ExpenseClaim]) -> list[DuplicateMatch]:
    matches: list[DuplicateMatch] = []
    for claim in existing_claims:
        other = claim.analysis.extracted_fields
        same_employee = claim.employee_email.lower() == payload.employee_email.lower()
        same_amount = other.amount_jpy and extracted.amount_jpy and other.amount_jpy == extracted.amount_jpy
        same_vendor = (
            other.vendor_name
            and extracted.vendor_name
            and other.vendor_name.lower() == extracted.vendor_name.lower()
        )
        same_date = other.expense_date and extracted.expense_date and other.expense_date == extracted.expense_date

        if same_employee and same_amount and same_vendor and same_date:
            matches.append(
                DuplicateMatch(
                    claim_id=claim.id,
                    similarity_reason="Same employee, vendor, amount, and expense date",
                    match_score=0.96,
                )
            )
        elif same_employee and same_amount and same_vendor:
            matches.append(
                DuplicateMatch(
                    claim_id=claim.id,
                    similarity_reason="Same employee, vendor, and amount",
                    match_score=0.81,
                )
            )
    return matches[:2]


def infer_priority(extracted: ExtractedFields, missing_fields: list[str], duplicates: list[DuplicateMatch]) -> str:
    if duplicates:
        return "high"
    if extracted.amount_jpy and extracted.amount_jpy >= 50000:
        return "high"
    if missing_fields:
        return "medium"
    return "low"


def build_summary(payload: ClaimPayload, extracted: ExtractedFields, missing_fields: list[str], duplicates: list[DuplicateMatch], priority: str) -> str:
    vendor = extracted.vendor_name or "unknown vendor"
    amount = f"JPY {extracted.amount_jpy:,}" if extracted.amount_jpy else "unknown amount"
    summary = (
        f"{payload.employee_name} submitted a {payload.claim_title.lower()} claim for {amount} "
        f"from {vendor}. Priority is {priority}."
    )
    if duplicates:
        return f"{summary} Similar claims were found and should be reviewed before approval."
    if missing_fields:
        return f"{summary} The claim is missing: {', '.join(field.replace('_', ' ') for field in missing_fields)}."
    return f"{summary} The claim appears complete enough for finance review."


def recommended_action(missing_fields: list[str], duplicates: list[DuplicateMatch], extracted: ExtractedFields) -> str:
    if duplicates:
        return "Pause approval and compare against prior claims for duplicate reimbursement risk."
    if "receipt_or_invoice" in missing_fields:
        return "Request supporting documentation before approval."
    if extracted.amount_jpy and extracted.amount_jpy >= 50000:
        return "Escalate for additional finance confirmation."
    return "Proceed with standard reviewer triage."


def analyze_claim(payload: ClaimPayload, existing_claims: list[ExpenseClaim]) -> ClaimAnalysis:
    extracted = extract_fields(payload)
    missing = detect_missing_fields(payload, extracted)
    duplicates = find_duplicates(payload, extracted, existing_claims)
    priority = infer_priority(extracted, missing, duplicates)
    flags = policy_flags(payload, extracted, missing)
    summary = build_summary(payload, extracted, missing, duplicates, priority)
    action = recommended_action(missing, duplicates, extracted)

    confidence = 0.58
    if extracted.vendor_name:
        confidence += 0.08
    if extracted.amount_jpy:
        confidence += 0.08
    if extracted.expense_date:
        confidence += 0.08
    if extracted.business_purpose:
        confidence += 0.06
    if duplicates:
        confidence += 0.06

    return ClaimAnalysis(
        extracted_fields=extracted,
        priority=priority,
        missing_fields=missing,
        policy_flags=flags,
        duplicate_matches=duplicates,
        summary=summary,
        recommended_action=action,
        confidence_score=round(min(confidence, 0.95), 2),
    )

