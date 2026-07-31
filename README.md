# InsightIQ — Company Research Assistant (Account Plan Generator)

Conversational AI research assistant that generates structured **account plans**
(market analysis, competitor landscape, SWOT) from multi-source data, with
clarification prompts on conflicting data, chat/voice editing, and export.

## Architecture

```
├── backend/               Node.js + Express + PostgreSQL
│   ├── server.js          Entry point (API + static frontend)
│   ├── db.js              pg pool + schema bootstrap
│   ├── middleware/auth.js JWT auth + role-based access control
│   ├── routes/            auth, plans (CRUD), chat (agent orchestration)
│   ├── agent/             rule-based research engine + mock multi-source data
│   └── scripts/seed.js    Demo seed (workspace, users, sample plans)
├── database/
│   ├── schema.sql         Idempotent PostgreSQL schema
│   └── seed.sql           (reference copy of demo data)
└── frontend/              Vanilla HTML/CSS/JS SPA
    ├── pages/             login, register, dashboard, chat, company, history
    ├── css/               theme (login.css) + shared app.css
    └── js/                api layer + per-page logic
```

## Features

- **Authentication (Page 0)** — token-based login/register with workspace creation.
- **Chat interface** — natural-language prompts; intent detection (generate plan,
  market analysis, competitors, SWOT, summary, conversational edits).
- **Synthesis dashboard** — real-time view of account plans split into market
  analysis, competitor landscape, and SWOT panels (auto-refresh).
- **Interactive clarification prompt** — modal triggers when the agent finds
  conflicting source data ("I'm finding conflicting information about X, should I
  dig deeper?"); resolving updates the plan.
- **Editing & export** — update sections via structured JSON editor or via chat
  ("update market analysis: …"), plus voice dictation (Web Speech API). Export as
  Markdown or JSON.
- **Data management** — multi-source web + enterprise mock data flows through a
  central conversational state manager (messages, plans, clarifications in PSQL).
- **Validation & access control** — JWT + RBAC: `admin`/`manager` edit any plan,
  `rep` edits only their own; workspace isolation on every query.

## Setup

Requirements: Node 18+, PostgreSQL 16 running locally.

```bash
# 1. Create database
createdb insightiq

# 2. Install backend deps
cd backend && npm install

# 3. (Optional) environment overrides
cp .env.example .env

# 4. Seed demo data (workspace + users + sample plans)
npm run seed

# 5. Run the server
npm start
```

Open http://localhost:3000/pages/login.html

**Demo users** (password `Password123!`):
- `admin@insightiq.dev` — admin (edit/delete any plan)
- `manager@insightiq.dev` — manager (edit/delete any plan)
- `rep@insightiq.dev` — rep (edit own plans only)

## Try it

1. Log in as any demo user.
2. In **Research Assistant**, ask: `Generate an account plan for Snowflake` —
   the agent flags a conflicting threat assessment and pops a clarification
   modal.
3. `Generate an account plan for Salesforce` triggers a revenue conflict.
4. Edit sections conversationally: `Update market analysis: focus on European expansion`.
5. Open a plan → **Export MD / Export JSON**, finalize, or delete.
6. Log in as a second rep in the same workspace to see RBAC read-only on others' plans.
