# CloudWise

![CloudWise Architecture Diagram](docs/architecture-diagram.png)

## 1. Project Overview

- **Project Name:** CloudWise
- **Student Name:** Dev Gupta
- **University Roll Number:** 2500320100428
- **Section:** CSE 15
- **Problem Chosen:** Problem 2 — CloudWise (Service-model and cost advisor)
- **Summary (13 words):** Recommends cloud service models, compares ABES Cloud costs, and simulates 24-hour elastic scaling.

---

## 2. System Parameters

All system parameters and ABES Cloud rate card prices are stored in a single configuration file: **[`src/config/cloudwise.config.ts`](src/config/cloudwise.config.ts)**.

| Parameter | Value | Config Key |
|---|---|---|
| Target utilisation | `70%` (`0.7`) per instance | `SYSTEM_PARAMETERS.targetUtilisation` |
| Minimum instances | `1`, at every hour | `SYSTEM_PARAMETERS.minInstances` |
| Scale-up delay | `1 hour` (new instance serves traffic from next hour) | `SYSTEM_PARAMETERS.scaleUpDelayHours` |
| Billing period | `30 days` (`720 hours`) | `SYSTEM_PARAMETERS.daysPerMonth` / `hoursPerMonth` |

Formula implemented in [`src/lib/calculator.ts`](src/lib/calculator.ts):

```text
Instances needed in hour h = max(minInstances, ceil(rps[h] / (instanceCapacity * targetUtilisation)))
```

---

## 3. Technical Architecture

CloudWise is built as a **stateless, cloud-native web application** with zero server memory or local disk persistence.

![CloudWise System Architecture](docs/architecture-diagram.png)

| Layer | Technology & Hosting | Service Model | Why This Choice |
|---|---|---|---|
| **Frontend (UI)** | Next.js 15 App Router, React, Tailwind CSS, custom SVG charts on **Render Free Web Service** | **PaaS** (Managed Web & SSR Hosting) | Serves the full SSR + static React UI over HTTPS with Git-driven builds and zero VM patching. |
| **Backend (API)** | Next.js Route Handlers (`/health`, `/api/estimate`, `/api/scenarios`, `/api/parse-workload`) on **Render Free Web Service** (Node runtime) | **PaaS** (Managed Stateless Web Service) | Hosts REST endpoints in the same unified Next.js origin (zero CORS issues), sleeps when idle, and holds zero local disk/memory state. |
| **Database** | PostgreSQL (`scenarios` table) on **Neon Free** (`-pooler` connection) | **DBaaS / PaaS** (Serverless Managed PostgreSQL) | Persistent cloud storage for saved scenarios and side-by-side comparisons over pooled TLS SQL (Render's free Postgres is explicitly avoided per hackathon rules). |
| **Object Storage** | Not required (workload scenarios & 24-hour curves are compact JSONB records; PDF reports render vector-crisp client-side) | – | Avoids unnecessary object-store complexity and stays well within Neon's 1 GB free limit. |
| **Source Code & CI/CD** | Public repository on **GitHub** (`Devgupta20`) | **SaaS** (Hosted Git & CI Integration) | Tracks steady commit history, triggers automatic Render deployments on `main`, and injects `RENDER_GIT_COMMIT` for `/health`. |
| **Optional AI Parser** | Free Hugging Face Inference API (`HF_TOKEN`, `Qwen/Qwen2.5-7B-Instruct`) with built-in heuristic NLP fallback | **SaaS / Inference API** | Converts plain-English startup descriptions into structured 24-hour workloads without any paid card. |

---

## 4. Proof of Zero Cost

Every platform used in CloudWise operates strictly on a free tier:

| Service | Plan Used | Free Limits & Zero-Cost Notes |
|---|---|---|
| **GitHub** | Free Public Repository | Unlimited public repositories and Git commits. |
| **Render** | Free Web Service | 750 free instance hours/month; sleeps after 15 min idle (~1 min cold wake); never billed. Render's free Postgres is **not** used. |
| **Neon** | Free Tier | 1 GB storage per project, 100 compute-hours, scales to zero after 5 min idle, no expiry, no credit card. |
| **Hugging Face (Optional)** | Free Inference Tier | Card-free optional `HF_TOKEN`; built-in local deterministic parser runs with zero external API calls when unset. |

> **Zero-Cost Confirmation:** No credit card or debit card was entered on any platform, and no paid or pay-as-you-go plan was started.

---

## 5. Scaling to 800 Users

If all **800 students** access CloudWise simultaneously during evaluation:

1. **What happens at once:**
   - If the Render Free instance slept after 15 minutes idle, the first incoming requests queue ~30–60 seconds while the container wakes; once warm, static JS/CSS chunks are served with HTTP cache headers and `POST /api/estimate` executes pure stateless CPU math (< 2 ms per request).
   - Scenario saves/reads (`/api/scenarios`, `/scenario/{id}`, `/compare`) query Neon PostgreSQL over TLS.
2. **What fails first:**
   - **Cold-start queue & single-instance CPU/RAM saturation on Render Free (512 MB RAM, 0.1–0.5 shared vCPU)** fail first under 800 simultaneous SSR/API connections, followed by **PostgreSQL `max_connections` exhaustion** if concurrent workers open unconstrained direct sockets or Neon wakes from zero-scale.
3. **How elasticity handles it:**
   - **Horizontal Compute Elasticity:** Moving the stateless app to auto-scaling serverless functions (e.g., Vercel serverless functions) or multi-instance PaaS auto-scaling lets traffic fan out across parallel instances automatically because nothing lives in local server memory or disk.
   - **Database Connection Pooling:** CloudWise connects to Neon's **`-pooler`** endpoint with `max: 3` sockets per Node process in `src/lib/db.ts`, multiplexing hundreds of concurrent users cleanly without exhausting PostgreSQL connections.
   - **Workload Isolation:** `POST /api/estimate` requires zero DB round-trips, isolating the main calculator and charts from database contention.

---

## 6. Setup and API

### Local Setup

1. Clone the repository:
   ```bash
   git clone https://github.com/Devgupta20/cloudwise-2500320100428.git
   cd cloudwise-2500320100428
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Configure environment variables by copying `.env.example` to `.env.local`:
   - `DATABASE_URL` — PostgreSQL connection string from Neon Free or Supabase Free (required for saving/comparing scenarios)
   - `HF_TOKEN` — *(Optional)* Free Hugging Face token for LLM workload parsing (falls back cleanly to deterministic parser if blank)
   - `GIT_COMMIT_SHA` — *(Optional)* Commit SHA override when running outside Vercel Git builds
4. Run unit/API tests and start the dev server:
   ```bash
   npm test
   npm run dev
   ```

### REST API Endpoints

| Method & Path | Purpose |
|---|---|
| `GET /health` (and `GET /api/health`) | Mandatory health check returning `{ "roll_no": "2500320100428", "problem": 2, "commit": "<sha>" }`. |
| `POST /api/estimate` | Evaluates a 24-hour workload against Page 1 parameters & ABES Cloud rate card; returns recommendation, 30-day costs (compute, storage, transfer), 24h elasticity simulation, SLA breach hours, mixed plan, and break-even curve. |
| `GET /api/estimate` | Returns endpoint documentation and a sample request payload. |
| `GET /api/scenarios` | Lists recent saved scenarios from PostgreSQL. |
| `POST /api/scenarios` | Validates, evaluates, saves a scenario to PostgreSQL, and returns `{ id, shareUrl, estimate }`. |
| `GET /api/scenarios/{id}` | Fetches a saved scenario and recomputes metrics against current `cloudwise.config.ts`. |
| `DELETE /api/scenarios/{id}` | Deletes a saved scenario by ID. |
| `POST /api/parse-workload` | Bonus plain-English workload parser (`{ "prompt": "..." }`) returning structured workload JSON. |

#### Example `POST /api/estimate` Request

```json
{
  "name": "ABES College ERP Portal",
  "users": 1200,
  "trafficCurve": [5, 4, 4, 4, 5, 12, 35, 110, 260, 310, 290, 250, 220, 270, 240, 190, 120, 75, 50, 45, 35, 22, 12, 8],
  "storageGb": 250,
  "dataOutGb": 180,
  "osControlNeeded": false,
  "dataOnCampus": true,
  "communityShared": false,
  "vmSize": "medium"
}
```

#### Example `POST /api/estimate` Response (Abbreviated)

```json
{
  "ok": true,
  "recommendation": {
    "serviceModel": "PaaS",
    "deploymentModel": "Hybrid",
    "triggeredRuleIds": ["D1", "S3"],
    "headline": "PaaS on Hybrid Cloud",
    "peakToAvgRatio": 2.89
  },
  "costComparison": {
    "options": [
      { "id": "on_demand_iaas", "computeInr": 8160, "storageInr": 500, "transferInr": 900, "totalInr": 9560 },
      { "id": "reserved_iaas", "computeInr": 10368, "storageInr": 500, "transferInr": 900, "totalInr": 11768 },
      { "id": "mixed_iaas", "computeInr": 5856, "storageInr": 500, "transferInr": 900, "totalInr": 7256 },
      { "id": "paas", "computeInr": 7380, "storageInr": 500, "transferInr": 900, "totalInr": 8780 },
      { "id": "saas", "computeInr": 180000, "storageInr": 0, "transferInr": 0, "totalInr": 180000 },
      { "id": "on_premise", "computeInr": 19333.33, "storageInr": 0, "transferInr": 0, "totalInr": 19333.33 }
    ]
  },
  "elasticity": {
    "peakNeededInstances": 3,
    "overProvisioningWastePct": 52.78,
    "moneySavedByScalingInr": 9120,
    "slaBreachHours": [8, 9]
  }
}
```

---

## 7. Important Links

- **Live Demo:** https://cloudwise-2500320100428.onrender.com
- **Health Endpoint:** https://cloudwise-2500320100428.onrender.com/health
- **Sample Shareable Scenario:** https://cloudwise-2500320100428.onrender.com/scenario/cw-f4790392
- **GitHub Repository:** https://github.com/Devgupta20/cloudwise-2500320100428
- **Demo Video (2–3 min):** *Pending screen recording & upload (unlisted YouTube or Google Drive)*

---

## 8. Declaration

This project is my own individual work created for Fundamental Cloud Computing (25VA302) Cloud Hackathon 2026 within the 48-hour window, and I can explain every file and design decision during the viva.

- **AI Tools Used:** Antigravity AI coding assistant was used to assist with Next.js/TypeScript scaffolding, SVG chart component implementation, unit test authoring, and architecture documentation; all requirements, ABES rate card formulas, and system parameters were reviewed and verified personally.
