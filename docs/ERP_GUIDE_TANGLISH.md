# Rekha Caters ERP (ரேகா கேட்டர்ஸ்) — Complete Working & Testing Guide (Tanglish)

> **Modular Monolith Hybrid Catering OS** — Corporate Mess Contracts + Multi-Function Wedding/Event Catering + Crockery Gate Pass + CRM + HR/Onboarding/Attendance/Payroll + Billing/Payments + Live P&L + AI & Workflow Studio (**34 DAG-safe modules**).

---

## 1. Architecture Overview (Simple Explanation)

Indha application **3 layers**-aa build panni iruku:
1. **`packages/contracts`** — Shared Zod schemas, DTO types, and Domain Events (contract-first).
2. **`apps/api`** — Express + TypeScript + Prisma + PostgreSQL + Redis + MinIO (S3) backend (`http://localhost:4000`).
3. **`apps/web`** — React + Vite + Tailwind + React Flow + Recharts frontend (`http://localhost:8080` Docker / `5173` local).

**Key Market-ERP Highlights:**
- Oru Client Company-ku **multiple individual Mess Sites** manage pannalaam (Example: *XYZ Manufacturing*-ku **Sriperumbudur Plant Mess** & **Hosur Unit Mess** nu thani thani contracts, rate cards, meal timings, supervisors, deposits, billing & P&L!).
- **Corporate Mess** & **Wedding / Reception / Function Events** rendume ore ERP-la connected (Combined Raw Material Sheet → Shortage PR → Agencies → Bilingual English/தமிழ் PDF & WhatsApp → Equipment Gate Pass → Event Invoice → Payment Receipt → Live P&L).
- **Complete Payment Lifecycle**: Partial / Full collections, Multiple payment modes (`NEFT_RTGS`, `BANK_TRANSFER`, `UPI`, `CHEQUE`, `CASH`, `CARD`), UTR/Cheque number, Cheque Clearance (`PENDING_CLEARANCE` → `CLEARED` / **`BOUNCED` balance reversal**), Printable **Payment Receipt Voucher**, **AR Aging buckets**, and **Vendor / Agency Payouts**.
- **Single Source of Truth Business Profile**: `Settings` page-la Rekha Caters GSTIN, FSSAI, Address, Bank A/C, IFSC, UPI update panna, adhu **Tax Invoice, Payment Receipt, Event Quotation, Purchase Order, Gate Pass, Payslip** ellathulayu automatic-aa print aagum.
- **No Fake Hardcoded Stats**: Dashboard, Reports, Chart of Accounts Ledger, and AI Assistant ellame live state-lendhu calculate aagum.

---

## 2. Startup & Login Credentials

### Default Login
- **Email**: `owner@rekhacaters.com`
- **Password**: `Admin@123`

### Windows PowerShell 5.1 Commands (Full Verify + Docker Rebuild)
> **Important:** `cd C:\Projects\Catering-service` ku munadi poganum (never run from `C:\WINDOWS\system32`).

```powershell
cd C:\Projects\Catering-service

# Full verification + Prisma generate + Typecheck + Tests + Build + Docker Rebuild + DB Push
powershell -ExecutionPolicy Bypass -File scripts/verify.ps1 -WithPrisma -WithDocker -PushDb

# Re-seed latest Rekha Caters tenant & owner rows into Postgres (run once after branding update)
docker compose exec api npm run db:seed

# Optional: Check zero leftover old branding
Select-String -Path apps\web\src\**\*,apps\api\src\**\*,apps\api\prisma\* -Pattern "annapoorna" -CaseSensitive:$false
```

### Reset Frontend Demo Data (Fresh Seed)
- Browser-la edits ellam `localStorage` (`rekha_caters_erp_state_v1`)-la auto-save aagum.
- Fresh seed state venum na: **Settings → Local Interactive Storage → Reset Demo Data** click pannunga.

---

## 3. Complete ERP Workflow — End-to-End Business Flow

```text
[1] Settings: Rekha Caters Business / GST / FSSAI / Bank / UPI Profile
      ↓
[2] CRM Lead → Tasting → Proposal → Convert to Company  (OR)  Direct "Book Event"
      ↓
[3] Corporate Mess Path:
    Companies → Mess & Contracts (Individual Mess Rate Card, Timings, Deposit, Docs)
      → Daily Meal Planning (Per-Mess Count & Overage Approval)
      → Kitchen Production Plans → Recipe Demand & Low Stock Check
      → Purchase PR/PO → GRN (Auto Stock In + Stock Movement Audit Log)
      → Auto-Bill Mess (Regular + Overage Multiplier + Discount + GST)
      ↓
[4] Wedding / Function Event Path:
    Event Bookings (Multi-Function Sub-Events: Haldi / Muhurtham / Reception)
      → Toggle Menu Dishes → Combined Raw Material Sheet (English / தமிழ்)
      → Auto Shortage PR → Assign External Agencies (Auto Expense + P&L)
      → Equipment / Crockery Gate Pass (Multi-item Dispatch → Return Inspection → Breakage Penalty)
      → Generate Event Invoice + Bilingual Quotation PDF / WhatsApp Share
      ↓
[5] Workforce & Payroll Path:
    Onboarding (KYC / FSSAI / Bank) → Activate Employee → Employees Directory
      → Attendance Muster & Shift Roster → Leave Approval (Auto syncs ON_LEAVE)
      → Salary Advances → Payroll Run (LOP + OT + PF/ESI/PT/TDS + Advance EMI)
      → Approve (Auto SALARIES Expense) → Disburse (NEFT Bank CSV + Printable Payslip)
      ↓
[6] Finance, Collections & Profitability:
    Billing (Tax Invoice PDF + WhatsApp Reminder)
      → Payments (Partial / Full Collection, Cheque Clear / Bounce Reversal, Receipt Voucher, AR Aging)
      → Vendor & Agency Payouts
      → Reports (Live P&L, Mess-Wise P&L, Event-Wise P&L, Chart of Accounts Ledger, CSV Export)
```

---

## 4. Module-by-Module Working Guide

### A. Settings & Business Profile (`/settings`)
- Rekha Caters Legal Name, Address, Phone, Email, **GSTIN**, **FSSAI #**, **Bank Name / A/C / IFSC**, **UPI ID**, Default GST %, Invoice Footer Note set pannalaam.
- Save pannina odane ella printable PDF documents-layum automatic-aa reflect aagum.

### B. CRM & Corporate Catering Pipeline (`/crm`)
- New corporate lead capture pannunga (source, city, expected daily meals, tasting date).
- Pipeline Kanban Board (`NEW → QUALIFIED → TASTING_SCHEDULED → PROPOSAL_SENT → NEGOTIATION → WON`).
- Lead drawer-la:
  - Activity timeline log (`CALL`, `EMAIL`, `MEETING`, `TASTING`, `NOTE`).
  - **Create Quotation** (BF/Lunch/Dinner/Snacks rates × 26 days + 5% GST).
  - **Convert to Client Company** (one-click Company + Campus + Contract creation).
  - **Book Event** button — lead details (Company, Contact, Phone, City, Pax) automatic-aa `/event-bookings` form-la pre-fill aagum!

### C. Client Companies (`/companies`) & Mess & Contracts (`/messes`)
- Oru company card-la: linked **Mess count**, site pills (direct link to `/messes/:messId`), Revenue, Gross %, Edit Company modal, Dynamic Form Builder custom fields.
- **`/messes` (Mess & Contracts Directory)**:
  - Filter by status (`ACTIVE`, `EXPIRING_SOON`, `EXPIRED`) & search by mess code/city/company.
  - Seed-la **4 messes** iruku: ABC OMR Tech Park Mess, **XYZ Sriperumbudur Plant Mess** (Expiring Soon), **XYZ Hosur Unit Mess**, NovaCare Adyar Dietary Kitchen.
  - **`+ Add Mess Site & Contract`** button vazhiya puthu mess site add pannalaam.
- **`/messes/:messId` (Individual Mess Detail — 5 Tabs)**:
  1. **Contract & Rate Card**: BF/Lunch/Dinner/Snacks rates, Meal schedule timings (enable/start/end), Min/Max daily meals, Overage % & Multiplier (e.g. `1.12x`), Security Deposit status (`PAID`/`PENDING`/`REFUNDED`), Supervisor contact, Special SLA Terms, Contract Document refs, **Renew Contract** (versioned Renewal History).
  2. **Daily Meal Counts**: Indha mess-ku mattum daily counts log, Approve/Reject overage.
  3. **Invoices & Auto-Bill**: Approved meal counts base panni **Regular + Overage + Discount + GST** automatic-aa calculate panni invoice generate pannum!
  4. **Payment Ledger**: Indha mess-oda invoices-ku payment history & quick collect.
  5. **Mess Profitability**: Live Revenue vs Food/Direct/Overhead Cost chart & Net Profit margin %.

### D. Menus (`/menus`), Recipes (`/recipes`) & Kitchen (`/kitchen`)
- **Visual Menu Planner**: Drag-and-drop dish cards into company Breakfast/Lunch/Dinner/Snacks slots + Publish.
- **Food Catalog**: Veg/Non-Veg filter, Dish availability toggle, Add/Delete dish, Direct Recipe link.
- **Recipes**: Ingredient costing, yield scaling (e.g. 100 → 250 pax), versioning, wastage buffer %.
- **Meal Planning (`/meal-planning`)**: Individual **Mess selector** (auto-fills company & max contract count), Filter by mess & status, Approve / Reject / Delete.
- **Kitchen (`/kitchen`)**: Auto-created & **Manual Batch Plans** (`PLANNED → IN_PROGRESS → COMPLETED`), Food Wastage logs (>4% alert badge) & Delete option.

### E. Inventory (`/inventory`), Purchase (`/purchase`) & Crockery Gate Pass (`/equipment`)
- **Inventory**: Cards/Table toggle, **`+10` / `-10` Stock Adjustments**, **Edit & Delete SKU**, **Expiring (&lt;15d) filter**, and **Movements tab** (complete Stock In / Issue / GRN audit trail).
- **Purchase**: Manual & Event Shortage PRs, Approve / **Reject PR**, **Print PO**, **Receive Goods (GRN)** (stock automatic-aa increase aagum + Movement log!), **Suppliers Directory tab** (Add/Delete suppliers with GSTIN & payment terms), and **Pay Vendor** shortcut to `/payments`.
- **Crockery & Vessels Gate Pass (`/equipment`)**: Own & Rented catalog (Tamil & English names!), Delete SKU, **Multi-Item Gate Pass Dispatch Challan** (single challan-la multiple utensils add pannalaam), Bilingual EN/தமிழ் Print & WhatsApp share, **Return Inspection** (returned / damaged / missing → automatic breakage penalty expense!).

### F. Wedding & Event Bookings (`/event-bookings`)
- Switch language anytime: **EN / தமிழ்** toggle (Print & WhatsApp rendume Tamil-la maarum!).
- 3 Views: **Bookings**, **Monthly Calendar**, **Agencies Directory**.
- Inside each Event (5 Tabs):
  1. **Sub-Events**: Haldi / Muhurtham / Reception / Corporate Gala — add/delete functions, toggle dishes per function.
  2. **Raw Material Sheet**: Auto-combined ingredients across ALL sub-events, **Shortage count**, **Draft Shortage PR**, Print & WhatsApp sheet to market buyer.
  3. **Agencies**: Assign external serving crew / hired chefs / live counters (auto logs Expense + live P&L!).
  4. **Live Event P&L**: Revenue vs Food Cost vs Agency Cost vs Vessels/Breakage vs Net Profit BarChart.
  5. **Quotation PDF**: Live Rekha Caters GST/FSSAI/Bank/UPI header & footer, Print/Save PDF, WhatsApp share.
- Top buttons: **Confirm**, **Generate Invoice / Re-Bill**, **Gate Pass**, **Collect Payment**.

### G. Workforce: Onboarding (`/onboarding`), Employees (`/employees`), Attendance (`/attendance`), Payroll (`/payroll`)
- **Onboarding**: Candidate KYC, FSSAI medical certificate, Bank details, checklists → **Activate Employee**.
- **Employees**: Search & department filter, direct add, quick links to **Attendance** & **Payroll / Payslip**.
- **Attendance & Leave**: Shift Roster, Bulk Mark All Present, Leave Request approve pannina odane attendance muster-la `ON_LEAVE` sync aagum.
- **Payroll**: 5 tabs — **Payroll Runs** (Generate/Recalculate using live Attendance LOP + OT + Advances, Adjust bonus/deductions, Submit → Approve posts `SALARIES` expense → Disburse recovers advances, **NEFT Bank CSV** & **Register CSV**), **Payslips** (live `businessProfile` header, amount in words, Print PDF), **Salary Structures** (inline gross/PF/ESI edits), **Advances**, **PF/ESI/PT Statutory Summary**.

### H. Billing (`/billing`), Payments (`/payments`) & Reports (`/reports`)
- **Billing (`/billing`)**:
  - Tabs: **All Invoices** (filter by status/source/search), **Auto-Bill Messes** (select month & click bill for any mess!), **Custom Invoice** (itemized GST invoice with mess selector & discount).
  - Row actions: **Print Tax Invoice** (full GST breakdown, bank/UPI details, amount in words), **WhatsApp Reminder**, **Approve** (for high-value `PENDING_APPROVAL` invoices), **Void** (excludes from revenue & receivables).
- **Payments (`/payments`)**:
  - **Collect Payment Modal**: Select any open invoice, enter **Partial or Full amount**, Method (`NEFT_RTGS`, `BANK_TRANSFER`, `UPI`, `CHEQUE`, `CASH`, `CARD`), UTR/Cheque Ref, Date, Status (`CLEARED` or `PENDING_CLEARANCE`).
  - **Payment History & Receipt Voucher**: Print official **Payment Receipt Voucher**!
  - **Cheque Clearance Controls**: `PENDING_CLEARANCE` → **Mark Cleared** (reduces invoice balance) | `CLEARED` → **Mark Bounced** (automatic-aa invoice balance-a reverse panni `PARTIAL` or `ISSUED` aakidum!).
  - **AR Aging Buckets Chart**: Current, 1–30, 31–60, 61–90, 90+ days overdue.
  - **Vendor & Agency Payouts Tab**: Record payouts to grocery suppliers or external event agencies + CSV export.
- **Reports (`/reports`)**:
  - **100% Live P&L Statement** (Total Revenue − Food Cost − Payroll − Approved Expenses − Wastage = Net Profit).
  - **Mess-Wise Profitability Table** & **Event-Wise Profitability Table**.
  - **Live Chart of Accounts Ledger** (Receivables, Revenue, Expenses, Cash Collected) + **Export CSV**.

### I. AI Assistant (`/ai-assistant`), Workflows (`/workflows`), Config Studio (`/config-studio`), Module Registry (`/module-registry`), Audit Logs (`/audit-logs`)
- **AI Assistant**: Reads **live ERP state** (low stock SKUs, expiring messes, top margin company, receivables, pending cheques, latest payroll, 5-day forecast baseline). Draft-only human approval enforced!
- **Workflow Designer**: React Flow visual automation graph with versioning & rollback.
- **Configuration Studio**: Rules Engine, Dynamic Form Builder (fields reflect live in Companies onboarding!), Dashboard widget customization.
- **Module Registry**: All **34 modules** with DAG dependency validation & safe leaf-module toggle.
- **Audit Logs**: Search, Module filter, Action filter, CSV export.

---

## 5. Complete End-to-End Test Checklist (Step-by-Step)

Keezhe ulla test cases ellam order-aa try panni verify pannunga:

| # | Test Scenario | Steps to Execute | Expected Result |
|---|--------------|-----------------|-----------------|
| 1 | **Business Profile Sync** | `Settings` → Phone/Address/GSTIN/UPI edit → `Save Business Profile` | `Billing → Print Invoice`, `Event Bookings → Quotation PDF`, `Payroll → Payslip` ellathulayu updated details kaatanum |
| 2 | **Create Individual Mess** | `Mess & Contracts` → `+ Add Mess Site & Contract` → XYZ Manufacturing keela `Test Mess` create | Card list-la & `Companies → XYZ` card-la Mess count increase aaganum |
| 3 | **Renew Expiring Mess** | Open **XYZ Sriperumbudur Plant Mess** → `Renew Contract` → New End Date `2028-01-15`, Lunch Rate `125` | Status `EXPIRING_SOON` → `ACTIVE`, Renewal History v1 add aaganum |
| 4 | **Meal Count → Approval → Kitchen Plan** | `Meal Planning` → Select Mess → Actual > Contract → Save → `Approve` | Status `APPROVED`, Kitchen page-la auto Batch Plan create aaganum |
| 5 | **Mess Auto-Bill (Overage + GST)** | Open Mess Detail → `Invoices & Auto-Bill` tab → Month pick → `Generate Bill` | Regular + Overage multiplier + Discount + GST calculated invoice Billing-la varanum |
| 6 | **Custom Itemized GST Invoice** | `Billing` → `Custom Invoice` → Fill client, line item, qty, rate, discount, GST% → Save | Invoice number create aagi `All Invoices` list-la kaatanum |
| 7 | **Approve & Void Invoice** | `Billing` → High-value invoice `Approve`; another test invoice `Void` | Void invoice Dashboard Revenue & Pending Collections-la irundhu exclude aaganum |
| 8 | **Partial → Full Payment** | `Payments` → `Collect Payment` → Invoice balance-la half amount `UPI` (`CLEARED`) → balance amount `NEFT_RTGS` | First payment-ku `PARTIAL`, second payment-ku `PAID`; Receipt Voucher print aaganum |
| 9 | **Cheque Clearance & Bounce Reversal** | `Payments` → Pay via `CHEQUE` (`PENDING_CLEARANCE`) → `Mark Cleared` → aparam `Mark Bounced` | `PENDING`-la balance kuraiya koodathu; `CLEARED`-la kuraiyanum; `BOUNCED`-la automatic-aa balance reverse aagi invoice `PARTIAL`/`ISSUED` aaganum! |
| 10 | **Vendor Payout** | `Purchase` → Receive GRN → `Pay Vendor` (or `Payments → Vendor Payouts`) → Save | Payout history-la reflect aagi CSV export-la varanum |
| 11 | **CRM → Book Event Pre-Fill** | `CRM & Leads` → Select any lead → `Book Event` | `/event-bookings` open aagi New Event form-la lead Name, Phone, City, Pax pre-filled-aa irukanum |
| 12 | **Event Raw Material → Shortage PR → Bilingual PDF** | `Event Bookings` → Switch `EN / தமிழ்` → `Raw Material Sheet` → `Draft Shortage PR` → `Quotation PDF` | Tamil header & WhatsApp link work aaganum; Purchase-la `EVENT_SHORTAGE` PR create aaganum |
| 13 | **Multi-Item Gate Pass & Breakage Penalty** | `Equipment` → `Dispatch` → `+ Add Another Item` (2 utensils) → Save → `Return Inspection` (1 damaged) | Available stock drop & restore aaganum; Breakage charge `Expenses` & Event P&L-la auto add aaganum |
| 14 | **Inventory Movements & Expiry Filter** | `Inventory` → `+10` / `-10` → Click `Movements` tab → Click `Expiring (<15d)` | Audit trail-la exact delta & balance after kaatanum; expiring items filter aaganum |
| 15 | **Leave → Attendance → Payroll → NEFT CSV** | `Attendance` → Approve Leave → `Payroll` → `Generate` → `Approve` → `Disburse` → `NEFT Bank CSV` | `ON_LEAVE` sync, `SALARIES` expense auto-post, Advance EMI recovery, Printable Payslip & CSV download |
| 16 | **Live Reports & AI Assistant** | `Reports` (P&L, Mess-Wise, Event-Wise, Ledger CSV) → `AI Assistant` → Run prompt | Zero hardcoded figures; numbers ella edits-kum udane update aaganum |
| 17 | **Persistence Check** | Browser refresh (`F5`) pannunga | All created messes, payments, invoices, events, staff persist aaganum! |

---

## 6. Useful API Endpoints (Quick Backend Reference)

- **Messes & Contracts**: `GET/POST /api/v1/messes`, `GET /api/v1/messes/:id`, `POST /api/v1/messes/:id/renew`, `POST /api/v1/messes/:id/generate-bill`
- **Payments & Payouts**: `GET /api/v1/payments/history`, `POST /api/v1/payments/collect`, `PATCH /api/v1/payments/:id/status`, `GET/POST /api/v1/vendor-payments`
- **Business Profile**: `GET/PUT /api/v1/business-profile`
- **Events & Equipment**: `GET/POST /api/v1/events`, `POST /api/v1/events/:id/sub-events`, `GET/POST /api/v1/equipment`, `POST /api/v1/equipment/dispatch`, `POST /api/v1/equipment/dispatches/:id/return`
- **CRM & HR/Payroll**: `/api/v1/crm/leads`, `/api/v1/hr/onboardings`, `/api/v1/hr/attendance`, `/api/v1/hr/leaves`, `/api/v1/hr/payroll/runs`
- **Health & OpenAPI**: `GET /healthz`, `GET /api/v1/openapi.json` (34 module manifests)

---

## 7. Troubleshooting

- **Old `Annapoorna` name db-la theriyudha?**
  `docker compose exec api npm run db:seed` run pannunga, browser-la `Settings → Reset Demo Data` & logout/login pannunga.
- **Prisma schema changes Docker-la apply aagala?**
  Docker startup automatic-aa push pannaathu — `powershell -ExecutionPolicy Bypass -File scripts/verify.ps1 -WithPrisma -WithDocker -PushDb` run pannunga (or `docker compose exec api npx prisma db push`).
- **Windows-la `Cannot find module` / contracts TS error?**
  `scripts/verify.ps1` automatic-aa `packages/contracts/dist` copy pannum `apps/api/node_modules` & `apps/web/node_modules`-ku. Always `verify.ps1` vazhiya build pannunga.
