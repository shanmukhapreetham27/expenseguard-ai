# ExpenseGuard AI

ExpenseGuard AI is an internal finance operations tool for reviewing reimbursement claims and invoice-like submissions before they reach a human approver. It combines structured field extraction, policy checks, duplicate detection, and reviewer notes in a single workflow.

This project is intentionally scoped to feel like a strong internship deliverable: realistic enough to demonstrate business impact, but still small enough to explain clearly in a GitHub repo, final presentation, or interview.

## What it does

- Accepts expense claims with receipt or invoice text
- Extracts structured fields such as amount, vendor, date, and category
- Checks each claim against internal reimbursement policy rules
- Flags duplicate or near-duplicate submissions
- Produces reviewer-friendly summaries and risk labels
- Supports approve, reject, and request-more-info actions from a dashboard

## Why it fits AI research and content roles

- Shows how dense claim information can be condensed into clear reviewer-facing summaries
- Highlights explainable outputs, risk communication, and structured decision support
- Shows practical AI-style document processing with deterministic business rules
- Uses `Python`, `FastAPI`, `TypeScript`, `Next.js`, and `Docker`
- Maps cleanly to future `GCP + OCR + Vertex AI` architecture

## Tech stack

- Frontend: `Next.js 14`, `React`, `TypeScript`
- Backend: `FastAPI`, `Pydantic`
- Data layer: sample reimbursement claims with extracted text
- Infra: `Docker`, `docker-compose`
- Future production path: `Document AI`, `Vertex AI`, `Cloud Run`, `Firestore`

## Repository structure

```text
expenseguard-ai/
  apps/web/              # Next.js finance reviewer dashboard
  services/api/          # FastAPI extraction and policy service
  data/claims/           # Sample reimbursement documents
  docs/                  # Architecture and resume notes
```

## API endpoints

- `GET /health`
- `GET /api/claims`
- `GET /api/metrics`
- `POST /api/claims/analyze`
- `POST /api/claims`
- `POST /api/claims/{claim_id}/decision`

## Local setup

### Option 1: Docker

```bash
docker compose up --build
```

### Option 2: Run separately

Backend:

```bash
cd services/api
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8200
```

Frontend:

```bash
cd apps/web
npm install
npm run dev -- -p 3200
```

## Example use cases

- Detecting missing receipts before finance review
- Flagging high-value claims for additional approval
- Catching duplicate reimbursement attempts
- Summarizing expense risk for a reviewer queue

## GCP evolution path

- Use `Document AI` or OCR pipelines for receipt parsing
- Replace rule-only extraction with `Vertex AI` structured extraction
- Deploy services to `Cloud Run`
- Persist claims and decisions in `Firestore` or `Cloud SQL`
- Send finance review events through `Pub/Sub`

## Resume-ready impact framing

- Built an AI-assisted expense review tool using `Next.js`, `TypeScript`, `FastAPI`, and `Docker` to streamline reimbursement and invoice checks
- Implemented field extraction, policy validation, duplicate detection, and reviewer summaries for finance operations
- Designed the system to evolve toward `GCP Document AI + Vertex AI` powered document workflows

## Communication angle

- Useful for discussing how AI can summarize policy-heavy financial information into faster, more explainable decisions
- Demonstrates concise risk communication for a professional review workflow
