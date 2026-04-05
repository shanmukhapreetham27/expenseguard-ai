export type ClaimStatus =
  | "ready_for_review"
  | "awaiting_more_info"
  | "approved"
  | "rejected";

export type PriorityLevel = "low" | "medium" | "high";

export interface ClaimPayload {
  employee_name: string;
  employee_email: string;
  department: string;
  claim_title: string;
  claim_text: string;
  manager_name: string | null;
  submitted_amount_jpy: number | null;
  submitted_date: string | null;
  attachments: string[];
}

export interface ExtractedFields {
  vendor_name: string | null;
  expense_date: string | null;
  amount_jpy: number | null;
  category: string | null;
  business_purpose: string | null;
  receipt_attached: boolean | null;
}

export interface DuplicateMatch {
  claim_id: string;
  similarity_reason: string;
  match_score: number;
}

export interface ClaimAnalysis {
  extracted_fields: ExtractedFields;
  priority: PriorityLevel;
  missing_fields: string[];
  policy_flags: string[];
  duplicate_matches: DuplicateMatch[];
  summary: string;
  recommended_action: string;
  confidence_score: number;
}

export interface ExpenseClaim extends ClaimPayload {
  id: string;
  created_at: string;
  status: ClaimStatus;
  analysis: ClaimAnalysis;
  reviewer_note?: string | null;
}

export interface DashboardMetrics {
  total_claims: number;
  ready_for_review: number;
  awaiting_more_info: number;
  high_priority: number;
  duplicate_flagged: number;
}

export interface DashboardData {
  claims: ExpenseClaim[];
  metrics: DashboardMetrics;
  mode: "live" | "mock";
}

