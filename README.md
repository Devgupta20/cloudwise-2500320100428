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
| **Frontend (UI)** | Next.js 15 App Router, React, Tailwind CSS, custom SVG charts on **Vercel Hobby Edge Network** | **PaaS** (Managed Web & Edge Hosting) | Delivers global static edge caching, SSR for `/scenario/{id}`, and zero server administration. |
| **Backend (API)** | Next.js Route Handlers (`/health`, `/api/estimate`, `/api/scenarios`, `/api/parse-workload`) on **Vercel Serverless Functions** | **PaaS / FaaS** (Serverless Compute) | Auto-scales per HTTP request, scales to zero when idle, and preserves stateless execution. |
| **Database** | PostgreSQL (`scenarios` table) on **Neon Free / Supabase Free** | **DBaaS / PaaS** (Managed Relational Database) | Persistent cloud storage for saved scenarios and side-by-side comparisons over pooled TLS SQL. |
| **Object Storage** | Not required (workload scenarios & 24-hour curves are compact JSONB records; PDF reports render vector-crisp client-side) | – | Avoids unnecessary object-store complexity and stays well within free Postgres limits. |
| **Source Code & CI/CD** | Public repository on **GitHub** (`Devgupta20`) | **SaaS** (Hosted Git & CI Integration) | Tracks steady commit history, triggers immutable Vercel deployments, and injects `VERCEL_GIT_COMMIT_SHA` for `/health`. |
| **Optional AI Parser** | Free Hugging Face Inference API (`HF_TOKEN`, `Qwen/Qwen2.5-7B-Instruct`) with built-in heuristic NLP fallback | **SaaS / Inference API** | Converts plain-English startup descriptions into structured 24-hour workloads without any paid card. |

---

## 4. Proof of Zero Cost

Every platform used in CloudWise operates strictly on a free tier:

| Service | Plan Used | Free Limits & Zero-Cost Notes |
|---|---|---|
| **GitHub** | Free Public Repository | Unlimited public repositories and Git commits. |
| **Vercel** | Hobby Plan (Free) | Personal non-commercial tier (~100 GB bandwidth, 100 GB-hrs serverless functions/month); pauses rather than billing on limit. |
| **Neon / Supabase** | Free Tier | Neon Free (1 GB storage, 100 compute-hrs, scales to zero after 5 min idle) / Supabase Free (500 MB Postgres, 5 GB egress). |
| **Hugging Face (Optional)** | Free Inference Tier | Card-free optional `HF_TOKEN`; built-in local deterministic parser runs with zero external API calls when unset. |

> **Zero-Cost Confirmation:** No credit card or debit card was entered on any platform, and no paid or pay-as-you-go plan was started.

---

## 5. Scaling to 800 Users

If all **800 students** access CloudWise simultaneously during evaluation:

1. **What happens at once:**
   - Static pages (`/`, `/how-we-decide`, SVG icons, JS/CSS bundles) are served directly from **Vercel's Edge CDN** with minimal origin load.
   - `POST /api/estimate` requests are **CPU-only stateless math** (< 2 ms each) and scale horizontally across independent Vercel serverless function instances.
   - `POST /api/scenarios` and `/scenario/{id}` hit the PostgreSQL database (`Neon` / `Supabase`).
2. **What fails first:**
   - **Database connection slots and cold-start wake latency fail first.** If 800 concurrent requests invoke dozens of serverless instances that each open unconstrained direct TCP connections to PostgreSQL, Postgres `max_connections` (typically 20–100 on free tiers) will exhaust and throw `too many clients` errors—plus if Neon scaled to zero during idle periods, the first burst experiences ~500 ms–1.5 s cold-wake latency.
3. **How elasticity handles it:**
   - **Compute elasticity:** Vercel automatically spawns parallel serverless instances for `/api/estimate` and `/health` without manual VM provisioning.
   - **Database connection protection:** CloudWise keeps `max: 3` connections per serverless pool instance in `src/lib/db.ts` and uses a pooled connection string (Neon `-pooler` / Supabase PgBouncer transaction pooler) so 800 concurrent students multiplex cleanly over a small pool of active Postgres backends.
   - **Caching & statelessness:** Calculation endpoints (`POST /api/estimate`) require zero DB round-trips, isolating the simulator from DB contention.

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

- **Live Demo:** *Pending Vercel deployment (add after connecting GitHub repo & Neon/Supabase `DATABASE_URL`)*
- **Health Endpoint:** *Pending Vercel deployment (`/health`)*
- **GitHub Repository:** `https://github.com/Devgupta20/cloudwise-2500320100428`
- **Demo Video (2–3 min):** *Pending recording & upload (unlisted YouTube or Google Drive)*

---

## 8. Declaration

This project is my own individual work created for Fundamental Cloud Computing (25VA302) Cloud Hackathon 2026 within the 48-hour window, and I can explain every file and design decision during the viva.

- **AI Tools Used:** Antigravity AI coding assistant was used to assist with Next.js/TypeScript scaffolding, SVG chart component implementation, unit test authoring, and architecture documentation; all requirements, ABES rate card formulas, and system parameters were reviewed and verified personally.
