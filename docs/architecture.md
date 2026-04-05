# ExpenseGuard AI Architecture

## Problem

Finance and operations teams lose time reviewing expense claims that arrive with missing receipts, incomplete fields, or repeated submissions. Manual review becomes even slower when reviewers need to re-check policy thresholds or compare similar claims by hand.

ExpenseGuard AI reduces this review burden by extracting structure from expense text and surfacing policy risks before the claim reaches an approver.

## Core components

- `Next.js dashboard`
  - claim intake form
  - extraction preview
  - finance review queue
  - risk and duplicate insights
- `FastAPI service`
  - field extraction
  - policy validation
  - duplicate matching
  - reviewer decision handling
- `Sample claim corpus`
  - seeded reimbursement documents with receipt-style text
  - easy to replace later with OCR or document APIs

## Claim lifecycle

```mermaid
flowchart LR
    A["Employee submits claim"] --> B["FastAPI analyze endpoint"]
    B --> C["Field extraction"]
    C --> D["Policy rule checks"]
    D --> E["Duplicate detection"]
    E --> F["Reviewer summary and risk score"]
    F --> G["Finance dashboard in Next.js"]
```

## AI design choice

The current version uses transparent deterministic extraction so the project stays easy to run and explain. The architecture intentionally keeps extraction isolated so it can later be replaced with:

- `Document AI` OCR parsing
- `Vertex AI` structured extraction for receipts and invoices
- confidence-based human review escalation

## Example GCP deployment

```mermaid
flowchart TD
    U["Employees / Finance Reviewers"] --> W["Next.js frontend on Cloud Run"]
    W --> A["FastAPI API on Cloud Run"]
    A --> D["Document AI / OCR"]
    A --> V["Vertex AI"]
    A --> F["Firestore or Cloud SQL"]
    A --> P["Pub/Sub finance review events"]
```

## Future improvements

- Receipt image upload with OCR
- cost-center validation and budget coding
- Slack or email nudges for missing documentation
- exception analytics for finance leadership
- fraud-style anomaly scoring across repeated vendors and employees

