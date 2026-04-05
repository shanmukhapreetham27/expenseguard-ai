import {
  ClaimAnalysis,
  ClaimPayload,
  DashboardMetrics,
  ExpenseClaim,
  ExtractedFields
} from "@/lib/types";

const extractFields = (payload: ClaimPayload): ExtractedFields => {
  const line = (label: string) => {
    const match = payload.claim_text.match(new RegExp(`${label}:\\s*(.+)`, "i"));
    return match?.[1]?.trim() ?? null;
  };

  const amountMatch = payload.claim_text.match(/Amount:\s*JPY\s*([0-9,]+)/i);
  const receiptMatch = payload.claim_text.match(/Receipt attached:\s*(yes|no)/i);

  return {
    vendor_name: line("Merchant"),
    expense_date: line("Date"),
    amount_jpy: amountMatch ? Number(amountMatch[1].replaceAll(",", "")) : payload.submitted_amount_jpy,
    category: line("Category"),
    business_purpose: line("Business purpose"),
    receipt_attached: receiptMatch ? receiptMatch[1].toLowerCase() === "yes" : payload.attachments.length > 0
  };
};

const analyzePayload = (payload: ClaimPayload, existingClaims: ExpenseClaim[]): ClaimAnalysis => {
  const extracted = extractFields(payload);
  const missing_fields: string[] = [];
  if (!extracted.vendor_name) missing_fields.push("vendor_name");
  if (!extracted.expense_date) missing_fields.push("expense_date");
  if (!extracted.amount_jpy) missing_fields.push("amount_jpy");
  if (!extracted.business_purpose) missing_fields.push("business_purpose");
  if (!extracted.receipt_attached) missing_fields.push("receipt_or_invoice");
  if (!payload.manager_name) missing_fields.push("manager_name");

  const duplicate_matches = existingClaims
    .filter((claim) => {
      const other = claim.analysis.extracted_fields;
      return (
        claim.employee_email === payload.employee_email &&
        other.vendor_name === extracted.vendor_name &&
        other.amount_jpy === extracted.amount_jpy &&
        other.expense_date === extracted.expense_date
      );
    })
    .slice(0, 2)
    .map((claim) => ({
      claim_id: claim.id,
      similarity_reason: "Same employee, vendor, amount, and expense date",
      match_score: 0.96
    }));

  const priority =
    duplicate_matches.length || (extracted.amount_jpy ?? 0) >= 50000
      ? "high"
      : missing_fields.length
        ? "medium"
        : "low";

  const policy_flags: string[] = [];
  if (missing_fields.includes("receipt_or_invoice")) {
    policy_flags.push("Receipt or invoice is required before finance approval");
  }
  if ((extracted.amount_jpy ?? 0) >= 50000) {
    policy_flags.push("High-value claim should receive additional finance review");
  }
  if (!policy_flags.length) {
    policy_flags.push("Claim appears complete enough for reviewer triage");
  }

  return {
    extracted_fields: extracted,
    priority,
    missing_fields,
    policy_flags,
    duplicate_matches,
    summary: `${payload.employee_name} submitted ${payload.claim_title.toLowerCase()} for ${extracted.amount_jpy ? `JPY ${extracted.amount_jpy.toLocaleString()}` : "an unknown amount"}.`,
    recommended_action: duplicate_matches.length
      ? "Compare against previous claims before approval."
      : missing_fields.includes("receipt_or_invoice")
        ? "Request supporting documentation before approval."
        : (extracted.amount_jpy ?? 0) >= 50000
          ? "Escalate for additional finance confirmation."
          : "Proceed with standard reviewer triage.",
    confidence_score: 0.82
  };
};

const seedPayloads: ClaimPayload[] = [
  {
    employee_name: "Yuki Tanaka",
    employee_email: "yuki.tanaka@company.internal",
    department: "Sales",
    claim_title: "Client dinner after Osaka workshop",
    claim_text:
      "Merchant: Umami Grill Osaka\nDate: 2026-03-28\nAmount: JPY 18400\nCategory: Meal\nBusiness purpose: Customer dinner after workshop\nReceipt attached: yes",
    manager_name: "Akira Fujimoto",
    submitted_amount_jpy: 18400,
    submitted_date: "2026-03-29",
    attachments: ["receipt-osaka-dinner.jpg"]
  },
  {
    employee_name: "Yuki Tanaka",
    employee_email: "yuki.tanaka@company.internal",
    department: "Sales",
    claim_title: "Client dinner duplicate follow-up",
    claim_text:
      "Merchant: Umami Grill Osaka\nDate: 2026-03-28\nAmount: JPY 18400\nCategory: Meal\nBusiness purpose: Customer dinner after workshop\nReceipt attached: yes",
    manager_name: "Akira Fujimoto",
    submitted_amount_jpy: 18400,
    submitted_date: "2026-03-30",
    attachments: ["receipt-osaka-dinner-copy.jpg"]
  },
  {
    employee_name: "Rina Patel",
    employee_email: "rina.patel@company.internal",
    department: "Marketing",
    claim_title: "Campaign taxi expenses",
    claim_text:
      "Merchant: Tokyo Taxi Cooperative\nDate: 2026-03-25\nAmount: JPY 6200\nCategory: Transport\nBusiness purpose: Travel between event venue and hotel\nReceipt attached: no",
    manager_name: "Mika Hayashi",
    submitted_amount_jpy: 6200,
    submitted_date: "2026-03-26",
    attachments: []
  },
  {
    employee_name: "Daichi Mori",
    employee_email: "daichi.mori@company.internal",
    department: "Design",
    claim_title: "Conference registration reimbursement",
    claim_text:
      "Merchant: Design Forward Tokyo\nDate: 2026-03-15\nAmount: JPY 78000\nCategory: Conference\nBusiness purpose: UX leadership conference\nReceipt attached: yes",
    manager_name: "Tara Menon",
    submitted_amount_jpy: 78000,
    submitted_date: "2026-03-31",
    attachments: ["conference-invoice.pdf"]
  }
];

const timestamp = (index: number) => new Date(Date.now() - index * 4_200_000).toISOString();

export const mockClaims: ExpenseClaim[] = [];
seedPayloads.forEach((payload, index) => {
  const analysis = analyzePayload(payload, mockClaims);
  mockClaims.push({
    ...payload,
    id: `claim_mock_${index + 1}`,
    created_at: timestamp(index + 1),
    status: analysis.missing_fields.length ? "awaiting_more_info" : "ready_for_review",
    analysis
  });
});

export const buildMetrics = (claims: ExpenseClaim[]): DashboardMetrics => ({
  total_claims: claims.length,
  ready_for_review: claims.filter((claim) => claim.status === "ready_for_review").length,
  awaiting_more_info: claims.filter((claim) => claim.status === "awaiting_more_info").length,
  high_priority: claims.filter((claim) => claim.analysis.priority === "high").length,
  duplicate_flagged: claims.filter((claim) => claim.analysis.duplicate_matches.length > 0).length
});

export const previewMockClaim = (payload: ClaimPayload): ClaimAnalysis => analyzePayload(payload, mockClaims);

export const buildMockClaim = (payload: ClaimPayload, currentClaims: ExpenseClaim[]): ExpenseClaim => {
  const analysis = analyzePayload(payload, currentClaims);
  return {
    ...payload,
    id: `claim_mock_${Math.random().toString(36).slice(2, 8)}`,
    created_at: new Date().toISOString(),
    status: analysis.missing_fields.length ? "awaiting_more_info" : "ready_for_review",
    analysis
  };
};

