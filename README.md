# Clobe — GuruPay Gateway (Node + React + Python + PHP · All 17 Cashier Bots)

All full-stack working source code is packaged inside **`gurupay-gateway-clone.zip`** in this repository root (no unpacked source folders committed).

## Inside `gurupay-gateway-clone.zip`
1. **Node.js + React + TypeScript Full-Stack Panel** (`apps/api/`, `apps/web/`, `workers/`, `scripts/`, `Dockerfile`, `docker-compose.yml`)
   - All 22 dashboard routes, all 9 plans, all 17 cashiers, Smart Route clash avoidance, global duplicate-UTR `409` guard, SoundBox, GuruRecharge, plugin ZIP downloads
   - **All 17 Cashier Verification Bots** (`apps/api/src/services/cashierBots.ts` + `/cashiers` Bot Console)
   - **Zero-API-Key SMS / Android Notification Webhook Ingest** (`POST /api/ingest/upi-alert` with `X-Ingest-Key` — works with MacroDroid, Tasker, SMS Forwarder)
2. **Standalone Pure Python 3.11+ Engine (`pyphp-gateway/python/`)** — ZERO `pip install` needed!
   - `app.py` (dashboard + REST API + checkout on `:8088`), `drivers.py` (all 17 cashier parsers), `db.py` (SQLite + UNIQUE UTR guard), `imap_bot.py` (Gmail IMAP App Password poller), `watcher.py` (auto-reconciliation + webhook cron), `verify_python.py` (22/22 E2E checks)
3. **Standalone Pure PHP 8.x Engine (`pyphp-gateway/php/`)** — cPanel / XAMPP / Shared Hosting Ready
   - `CashierBots.php` (all 17 cashier parsers), `db.php` (PDO SQLite), `api/{create-order,check-status,ingest-alert}.php`, `cron/watcher.php`, `imap_bot.php`, `pay.php`, `index.php`, `.htaccess`

## Quick Start After Unzipping
```bash
unzip gurupay-gateway-clone.zip -d gurupay-gateway
cd gurupay-gateway

# Option 1: Node.js + React Full-Stack (:4000)
npm install && npm run build && npm start

# Option 2: Pure Python 3.11+ Zero-Dependency (:8088)
cd pyphp-gateway/python && python3 verify_python.py && python3 app.py

# Option 3: Pure PHP 8.x (cPanel / XAMPP)
# Upload pyphp-gateway/php/ to public_html/ and add cron: * * * * * php /path/to/cron/watcher.php
```

## Demo Accounts (Node + React Local Seed)
- **Active Business Plan (all 22 pages unlocked):** `akshay@gurupay.local` / `9876543210` / `DemoPass@2026`
- **Free Plan (Subscription Required gate):** `free@gurupay.local` / `9123456789` / `FreePass@2026`

## Honest Technical Note
No software can scrape private PhonePe / Paytm / GPay / BharatPe / Slice / Navi bank servers with zero credentials. Real self-hosted gateways verify incoming UPI payments without paid gateway APIs by reading **your own incoming bank SMS / Android notifications** (`POST /api/ingest/upi-alert`), **Gmail/IMAP email credit alerts** (App Password), or **official merchant callbacks/API tokens** when configured. Python (`22/22`) and Node+React (`36/36 + 17/17 bots`) were verified live; `php` CLI was unavailable in the build sandbox, so PHP files were structurally checked.
