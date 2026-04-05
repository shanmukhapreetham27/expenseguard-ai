from app.analysis import analyze_claim
from app.models import ClaimPayload


def test_duplicate_detection_flags_similar_claim() -> None:
    first_payload = ClaimPayload(
        employee_name="Yuki Tanaka",
        employee_email="yuki.tanaka@company.internal",
        department="Sales",
        claim_title="Client dinner",
        claim_text=(
            "Merchant: Umami Grill Osaka\n"
            "Date: 2026-03-28\n"
            "Amount: JPY 18400\n"
            "Category: Meal\n"
            "Business purpose: Customer dinner after workshop\n"
            "Receipt attached: yes"
        ),
        manager_name="Akira",
        submitted_amount_jpy=18400,
        submitted_date="2026-03-29",
        attachments=["receipt.jpg"],
    )

    existing_analysis = analyze_claim(first_payload, [])

    class ExistingClaim:
        id = "claim_existing"
        employee_email = first_payload.employee_email
        analysis = existing_analysis

    second_analysis = analyze_claim(first_payload, [ExistingClaim()])

    assert second_analysis.duplicate_matches
    assert second_analysis.priority == "high"


def test_missing_receipt_creates_policy_flag() -> None:
    payload = ClaimPayload(
        employee_name="Rina Patel",
        employee_email="rina.patel@company.internal",
        department="Marketing",
        claim_title="Taxi expenses",
        claim_text=(
            "Merchant: Tokyo Taxi Cooperative\n"
            "Date: 2026-03-25\n"
            "Amount: JPY 6200\n"
            "Category: Transport\n"
            "Business purpose: Event travel\n"
            "Receipt attached: no"
        ),
        manager_name="Mika",
        submitted_amount_jpy=6200,
        submitted_date="2026-03-26",
        attachments=[],
    )

    analysis = analyze_claim(payload, [])

    assert "receipt_or_invoice" in analysis.missing_fields
    assert any("Receipt or invoice" in flag for flag in analysis.policy_flags)
