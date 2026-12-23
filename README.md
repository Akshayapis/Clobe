# GuruPay Gateway — Self-Hosted Full-Stack Clone

A complete, self-contained, zero-stub full-stack re-implementation of **GuruPay Gateway** (`https://www.gurupaygateway.com`), featuring:

- **All 17 UPI Cashiers** with multi-step onboarding wizard (OTP Login, Merchant Token, Google Session, Direct Bank VPA, API/Seller Key)
- **Smart Route Engine** (`round_robin`, `least_load`, `priority`, `failover`), same-amount clash avoidance, daily volume caps, and global duplicate-UTR guard (`409 Conflict`)
- **All 22 Authenticated Dashboard Pages** matching the GuruPay sidebar & light/dark aesthetics
- **All 9 Subscription Plans** (`Basic ₹0` through `Enterprise Infinity ₹6,390/mo`) + **Subscription Required** gate view
- **Exact REST API Contracts**: `POST /api/create-order` & `POST /api/check-status` (`api_key` in JSON body, plus `X-Guru-Key` fallback), live API Playground in `/docs`, webhook loopback sink, and downloadable **WooCommerce**, **WordPress**, and **WHMCS** plugin `.zip` archives
- **Virtual SoundBox** (Web Speech API voice announcer in English/Hindi/Hinglish), **GuruRecharge** (Prepaid/Postpaid/DTH/Electricity/FASTag/Broadband), **Wallet**, **Refer to Earn**, **Spin Wheel**, **Support Tickets**, **Manage Staff**, and **Live Logs**
- **Auto-Initialized Atomic File-Backed Persistence** (`storage/data/app_data.json`) with mutex lock + temp-file + `fsync` + atomic rename (swappable via `STORAGE_DRIVER` config)

---

## Quick Start (Zero API Keys Required)

```bash
# 1. Install workspace dependencies
npm install

# 2. (Optional) copy .env.example to .env to customize ports/seed credentials
cp .env.example .env

# 3. Development mode (API on :4000, Web Vite on :5173 with /api proxy)
npm run dev

# 4. Production build & single-port serve (serves built SPA + API on :4000)
npm run build
npm start

# 5. Standalone background worker (optional — embedded worker is enabled by default)
npm run worker

# 6. Automated Audit & E2E Verification Suite
npm run verify

# 7. Package deliverable zip archive
npm run package
```

### Docker Deployment

```bash
docker compose up --build -d
```

---

## Default Local Demo Accounts (Override via `.env`)

- **Active Business Plan (`Akshay`)**: `akshay@gurupay.local` / `9876543210` / `DemoPass@2026` (all 22 pages unlocked)
- **Free Plan (`Subscription Required` gate demo)**: `free@gurupay.local` / `9123456789` / `FreePass@2026`

> Note: Passwords are stored salted & hashed using Node.js `crypto.scryptSync`. Never commit real credentials into `.env` or source code.

---

## Monorepo Layout

```
apps/
  api/          Express + TypeScript REST API, Smart Route engine, adapters, ZIP builder
  web/          React 19 + Vite + TypeScript + Tailwind CSS frontend (all 22+ routes)
workers/
  pending_watcher.ts   Background expiry watcher & session alert runner
storage/
  data/         Auto-created app_data.json (gitignored)
scripts/
  dev.mjs              Dual dev launcher
  audit_and_verify.mjs Automated E2E verification script
  package_zip.mjs      Clean deliverable ZIP packager + SHA-256 checksum
Dockerfile / docker-compose.yml / .env.example
```

---

## Local Adapters & Fallbacks

| External Service | Local Default Adapter | Env Override |
| --- | --- | --- |
| Database | Atomic JSON file (`storage/data/app_data.json`) | `STORAGE_DRIVER`, `DATA_FILE_PATH` |
| Cashier OTP / Session Verification | Deterministic local challenge generator displaying sandbox OTP in UI | `ADAPTER_MODE=local` |
| Webhooks | Real HTTP POST to local loopback sink (`/api/internal/webhook-sink`) or external URLs when `ADAPTER_MODE=live` | `ADAPTER_MODE`, `WEBHOOK_TIMEOUT_MS` |
| Telegram Alerts | Structured message logged to Live Logs | `TELEGRAM_BOT_TOKEN` |
| Email Alerts | Structured log adapter | `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS` |
| SoundBox | Browser Web Speech API (`speechSynthesis`) + visual fallback | Client-side |
| GuruRecharge | Deterministic commission & operator ref simulator | `ADAPTER_MODE=local` |
