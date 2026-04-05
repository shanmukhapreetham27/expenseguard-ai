import {
  buildMetrics,
  buildMockClaim,
  mockClaims,
  previewMockClaim
} from "@/lib/mock-data";
import {
  ClaimAnalysis,
  ClaimPayload,
  DashboardData,
  DashboardMetrics,
  ExpenseClaim
} from "@/lib/types";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8200";

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {})
    },
    cache: "no-store"
  });

  if (!response.ok) {
    throw new Error(`Request failed: ${response.status}`);
  }

  return response.json() as Promise<T>;
}

export async function getDashboardData(): Promise<DashboardData> {
  try {
    const [claims, metrics] = await Promise.all([
      requestJson<ExpenseClaim[]>("/api/claims"),
      requestJson<DashboardMetrics>("/api/metrics")
    ]);

    return { claims, metrics, mode: "live" };
  } catch {
    return {
      claims: mockClaims,
      metrics: buildMetrics(mockClaims),
      mode: "mock"
    };
  }
}

export async function previewClaim(payload: ClaimPayload): Promise<ClaimAnalysis> {
  try {
    return await requestJson<ClaimAnalysis>("/api/claims/analyze", {
      method: "POST",
      body: JSON.stringify(payload)
    });
  } catch {
    return previewMockClaim(payload);
  }
}

export async function createClaim(payload: ClaimPayload, currentClaims: ExpenseClaim[]): Promise<ExpenseClaim> {
  try {
    return await requestJson<ExpenseClaim>("/api/claims", {
      method: "POST",
      body: JSON.stringify(payload)
    });
  } catch {
    return buildMockClaim(payload, currentClaims);
  }
}

export async function applyDecision(
  claimId: string,
  decision: "approved" | "awaiting_more_info" | "rejected",
  reviewer_note: string
): Promise<ExpenseClaim | null> {
  try {
    return await requestJson<ExpenseClaim>(`/api/claims/${claimId}/decision`, {
      method: "POST",
      body: JSON.stringify({
        decision,
        reviewed_by: "Finance Reviewer",
        reviewer_note
      })
    });
  } catch {
    return null;
  }
}

