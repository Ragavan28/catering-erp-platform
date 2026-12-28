# Annapoorna Catering ERP — Complete Tanglish Guide

> Indha guide-la **Logins, Testing Data, Menus, Working Flow, Docker/pgAdmin Setup, and Daily Run Commands** ellam ore edathula irukku!

---

## 1. Login & Access Details

| Service | URL | Login / Credentials |
|---------|-----|---------------------|
| **Frontend Web UI** | `http://localhost:8080` | **Login page ippo illa** — direct-ah Owner (`Rajesh Kumar · ACME Tenant`) mode-la open aagum (immediate testing-ku). |
| **PostgreSQL Seeded User** (`User` table) | `localhost:5433` | Email: `owner@annapoorna-erp.com` · Password: **`Admin@123`** · Role: `OWNER` (`permissions: ['*']`) · Tenant: `ACME-CATERING` (`Annapoorna Enterprise Catering Pvt Ltd`) |
| **pgAdmin 4 / PostgreSQL** | `localhost:5433` | Host: `localhost` · Port: **`5433`** · DB: `catering_erp` · User: `catering` · Password: **`catering_dev`** |
| **MinIO S3 Storage Console** | `http://localhost:9001` | User: `minioadmin` · Password: **`minioadmin`** |
| **Backend Live Health (Public)** | `http://localhost:4000/healthz` | Login thevai illa (`{"ok":true,"service":"catering-erp-api"}`) |
| **Redis** | `localhost:6379` | Internal cache & BullMQ queues |

> **Auth Note:**
> - Local dev (`npm run dev:api`): `ALLOW_DEMO_AUTH=true` irukkuradhaala `/api/v1/*` token illaama demo Owner-ah work aagum.
> - Docker (`NODE_ENV=production`): `/api/v1/*` Bearer JWT token kekkum (`401` = security working!). Next milestone-la `/api/v1/auth/login` + real Login UI connect pannalaam.

---

## 2. Testing Data & Menus Overview

### A. Client Companies & Contracts
*(PostgreSQL seed-la ABC & XYZ irukku; Web UI/API preview-la NovaCare-um add pannirukku)*

| Company | Industry | Location (Capacity) | Contract | Daily Avg | Monthly Revenue | Food Cost |
|---------|----------|---------------------|----------|-----------|-----------------|-----------|
| **ABC Technologies Pvt Ltd** (`ABC-TECH`) | IT & Software | Chennai OMR Campus (650 seats) | `CTR-ABC-2026-01` (Active, Net 30) | 540 meals | ₹14,80,000 | ₹6,90,000 |
| **XYZ Industrial Manufacturing** (`XYZ-MFG`) | Automotive | Sriperumbudur Plant Mess (1,200 seats) | `CTR-XYZ-2026-01` (Expiring Soon, Net 15) | 980 meals | ₹19,20,000 | ₹9,80,000 |
| **NovaCare Specialty Hospitals** (`NOVA-HOSP`) | Healthcare | Adyar Main Wing (400 seats) | `CTR-NOVA-2026-01` (Active, Net 30) | 340 meals | ₹8,60,000 | ₹3,90,000 |

### B. Food Catalog (8 Dishes — Studio Photos Ready!)

| Code | Dish | Type | Category | Base Price | Recipe Linked? | Image Path |
|------|------|------|----------|------------|----------------|------------|
| `IDLI` | Soft Idli & Sambar | VEG | TIFFIN | ₹45 | Yes | `/images/idli.jpg` |
| `DOSA` | Masala Dosa | VEG | TIFFIN | ₹65 | Yes | `/images/dosa.jpg` |
| `PONGAL` | Ven Pongal & Chutney | VEG | TIFFIN | ₹55 | Yes | `/images/pongal.jpg` |
| `POORI` | Poori Masala | VEG | TIFFIN | ₹60 | No (demo badge) | `/images/poori.jpg` |
| `VEG-MEAL` | South Indian Veg Meals | VEG | COMBO_MEAL | ₹125 | Yes | `/images/veg-meals.jpg` |
| `CHK-BIRYANI` | Chicken Dum Biryani | NON-VEG | BIRYANI | ₹185 | Yes | `/images/chicken-biryani.jpg` |
| `CHAPATI` | Chapati & Veg Kurma | VEG | BREAD | ₹95 | Yes | `/images/chapati-kurma.jpg` |
| `CHK-CURRY` | Spicy Chicken Curry | NON-VEG | CURRY | ₹145 | Yes | `/images/chicken-curry.jpg` |

### C. Company-Wise Menus (Date: `2026-12-28`)

- **ABC Technologies (`ABC-TECH`):**
  - **Breakfast** (`PUBLISHED`, 480 serv, ₹68): Soft Idli & Sambar, Ven Pongal & Chutney
  - **Lunch** (`PUBLISHED`, 560 serv, ₹135): South Indian Veg Meals
  - **Dinner** (`DRAFT`, 320 serv, ₹120): Chapati & Veg Kurma
  - **Snacks** (`DRAFT`, 260 serv, ₹42): *(Empty — drag & drop test panna!)*
- **XYZ Industrial Manufacturing (`XYZ-MFG`):**
  - **Breakfast** (`PUBLISHED`, 920 serv, ₹58): Poori Masala, Masala Dosa
  - **Lunch** (`PUBLISHED`, 1,050 serv, ₹115): Chicken Dum Biryani
  - **Dinner** (`PUBLISHED`, 680 serv, ₹108): Masala Dosa, Spicy Chicken Curry
  - **Snacks** (`DRAFT`, 450 serv, ₹35): *(Empty — drag & drop test panna!)*

### D. Inventory, Supply, HR & Finance Seed Data
- **Inventory (6 items):**
  - Healthy: Sona Masoori Rice (`420 / min 150 kg`), Refined Sunflower Oil (`110 / min 40 L`)
  - **Low Stock Alerts (4):** Red Onion (`48 / min 80 kg`), Tomato (`35 / min 60 kg`), Chicken (`92 / min 120 kg`), Commercial LPG 19kg (`6 / min 10 cyl`)
- **Suppliers (3):** Kaveri Agro & Fresh Supplies, Deccan Poultry Farms, Bharath Industrial Fuels
- **Purchase Requests:** `PR-2026-1001` (`EVENT_SHORTAGE`, ₹38,240 — Pending Approval), `PR-2026-1002` (`AI_DRAFT`, ₹17,900 — Draft)
- **Meal Counts:**
  - ABC Lunch: `575` actual vs `520` contract (`APPROVED`)
  - **XYZ Lunch: `1,185` actual vs `1,050` contract (`PENDING_APPROVAL` — overage rule trigger aagum!)**
  - NovaCare Breakfast: `332` actual vs `340` contract (`APPROVED`)
- **Invoices (3):**
  - `INV-2026-0412` (ABC): ₹14,80,000 total / ₹9,80,000 paid (`PARTIAL`)
  - `INV-2026-0413` (XYZ): ₹19,20,000 total / ₹19,20,000 paid (`PAID`)
  - `INV-2026-0414` (NovaCare): ₹8,60,000 total / ₹0 paid (`PENDING_APPROVAL`)
- **Wastage Logs:** Chicken Dum Biryani `4.11%` (Alert > 4% rule), Veg Meals `2.21%` (Normal)
- **Employees (4):** Murugan Selvam (Head Chef), Anitha Krishnan (Menu Lead), Senthil Nathan (Site Supervisor), Deepa Sundaram (Store Officer)
- **Expenses (3):** LPG Refill (₹21,480), Van Diesel (₹18,500), Biodegradable Trays (₹24,000)
- **Business Rules (4):**
  1. `MEAL_OVERAGE_APPROVAL` — `actualCount > contractCount` → Manager approval required
  2. `HIGH_VALUE_INVOICE_OWNER` — `totalAmount > ₹2,50,000` → Owner approval required
  3. `LOW_STOCK_AUTO_PR` — `currentQuantity < minimumQuantity` → Draft PR
  4. `WASTAGE_THRESHOLD_ALERT` — `wastagePercent > 4%` → Kitchen Manager notification
- **Preloaded Workflow:** `MEAL_TO_PRODUCTION` (`v1`, Published) — Start → Check Stock → Stock Sufficient? → (Yes: Production Plan / No: Draft PR → Manager Approval → Production Plan) → End.

---

## 3. Indha ERP Eppadi Work Aagudhu? (12-Step Demo Flow)

`http://localhost:8080` open panni indha order-la test pannunga:

1. **Dashboard (`/`)** — Monthly Revenue, Net Profit, Meals Served, Pending Collections, Meal Trend chart, Company Profit chart, Food preview cards, Low-stock alerts, AI Copilot card.
2. **Companies (`/companies`)** — **Onboard Company** click pannunga → core fields + **Dynamic Form Builder custom fields** (`Catering Tier`, `Halal`, `Monthly Budget`, `Service Style`) live-ah render aagum.
3. **Menus (`/menus`)** — Left panel-la irundhu **any dish card-ai drag panni** Breakfast / Lunch / Dinner / Snacks slot-la drop pannunga → **Publish Visual Menu** click pannunga. **Food Item Gallery** tab-la photos + `AI Review` badge check pannalam.
4. **Meal Planning (`/meal-planning`)** — XYZ Lunch overage card-la **"Approve & Trigger Event Chain"** click pannunga → automatic-ah **Purchase** page-la `PR-AUTO-*` shortage draft create aagum + **Kitchen** page-la batch plan varum + **Audit Logs**-la record aagum.
5. **Recipes (`/recipes`)** — Servings input `500` → `1200` maathunga → Rice, Chicken, Onion, Tomato, Oil quantity wastage buffer-oda auto-scale aagum.
6. **Inventory (`/inventory`)** — **Cards / Table** toggle panni visual stock alerts & expiry dates paarunga.
7. **Billing & Payments (`/billing`, `/payments`)** — Invoice `ruleVersion` badge paarunga; **Payments**-la **"Mark Collected"** click panna status `PAID` aagi pending balance update aagum.
8. **Workflow Designer (`/workflows`)** — React Flow canvas-la 13 node types add pannunga, connect pannunga, rename pannunga → **Validate DAG** → **Dry-Run Test** → **Publish v2** → Version History-la **Rollback** try pannunga.
9. **Configuration Studio (`/config-studio`)** —
   - **FORMS:** Pudhu field add/reorder/delete pannunga (14 field types) → **Companies** page-la instant-ah reflect aagum.
   - **RULES:** Pudhu safe AST rule (`GT`/`LT`/`EQ` — zero `eval`/SQL) create pannunga.
   - **UI LAYOUT:** Dashboard widgets Hide/Show or move pannunga → **Dashboard**-la live-ah layout maarum.
   - **VERSIONS:** `pricing.default_markup` v1-ku **Rollback** panna immutable **v3** create aagum.
10. **Module Registry (`/module-registry`)** —
    - `Inventory Management`-la **Disable** click pannunga → **Orange dependency warning** varum (block pannum, data safe).
    - `Meal Forecasting`-la **Disable** click pannunga → safe-ah disable aagum.
11. **AI Assistant (`/ai-assistant`)** — 4 modes: **Business Q&A**, **Meal Forecasting** (confidence band chart), **NL → Workflow** (draft generate → Designer link), **Invoice Extractor** (review-required draft).
12. **Audit Logs (`/audit-logs`)** — Neenga panna **ella actions-um** timestamp + actor + module + action badge-oda list aagum.

---

## 4. Daily Useful Commands (Git Bash)

### Docker Full Stack
```bash
cd /c/Projects/Catering-service
docker compose up -d          # Start all 5 containers
docker compose ps             # Running status check
docker compose down           # Stop all containers
docker compose up --build     # Code change panna apparam rebuild
```

### Local Development (Docker illaama)
```bash
npm run install:all           # Zero-symlink Windows-safe install
npm run typecheck             # TypeScript check
npm run test                  # Vitest automated tests
npm run dev:api               # Backend (:4000)
npm run dev:web               # Frontend (:5173)
```

### Database (Prisma & pgAdmin)
```bash
cd /c/Projects/Catering-service/apps/api
npx prisma db push            # Push schema tables to Postgres (port 5433)
npm run db:seed               # Load sample ERP data
npx prisma studio             # Browser DB GUI (http://localhost:5555)
```

### GitHub Push
```bash
cd /c/Projects/Catering-service
git status                    # .env / node_modules list-la irukka koodadhu!
git add .
git commit -m "your message"
git push
```

> **Note:** `.env`, `apps/api/.env`, `node_modules/`, `dist/`, `uploads/` ellam `.gitignore`-la irukkuradhaala GitHub-ku push aagadhu!

---

## 5. Current Status vs Next Milestones

- **Ippo Ready:**
  - 29-module Modular Monolith, shared Zod contracts, DAG Module Registry, Event Bus + outbox, AST Rules Engine, immutable Workflow Engine, Config Engine, Form Builder, MediaService (S3/MinIO/local), AI Gateway (mock/OpenAI/Gemini/Anthropic), React SaaS UI, 8 food photos, Docker full stack, and 40+ PostgreSQL tables pushed & seeded.
  - UI currently runs on synchronized **in-memory Interactive Studio Preview** state (page refresh panna changes reset aagum).
- **Next Milestones:**
  1. `POST /api/v1/auth/login` + Real Login UI (`owner@annapoorna-erp.com` / `Admin@123`).
  2. Live PostgreSQL Prisma repository adapters wired to every API route & frontend TanStack Query call.
  3. Direct image upload pipeline into MinIO S3 bucket (`http://localhost:9001`).
