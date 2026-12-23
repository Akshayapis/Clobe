# Clobe — GuruPay Gateway Clone (Packaged ZIP)

All full-stack working source code is packaged directly inside **`gurupay-gateway-clone.zip`** in this repository root (no unpacked source folders committed).

## Archive Details
- **File:** `gurupay-gateway-clone.zip`
- **Size:** `2674.4 KB` (`2,738,595` bytes)
- **SHA-256:** `0a147e50a9cef9c97a45ce31cb41c5fb4dadeec3d30196a20c50e4b8715ea0e9`
- **Contents:** Full monorepo (`apps/web/`, `apps/api/`, `workers/`, `scripts/`, `storage/data/.gitkeep`, `package.json`, `package-lock.json`, `Dockerfile`, `docker-compose.yml`, `.env.example`, `.gitignore`, and full `README.md`). No `node_modules`, `.env`, `dist/`, or runtime `app_data.json`.

## Quick Start After Downloading
```bash
unzip gurupay-gateway-clone.zip -d gurupay-gateway
cd gurupay-gateway
npm install
npm run build && npm start   # Serves app + API on http://localhost:4000
# Or run with Docker: docker compose up --build -d
# Or run dev mode: npm run dev (Web :5173 + API :4000)
# Or run E2E audit suite: npm run verify
```

## Demo Accounts (Local Seed)
- **Active Business Plan (all 22 dashboard pages unlocked):** `akshay@gurupay.local` / `9876543210` / `DemoPass@2026`
- **Free Plan (Subscription Required gate):** `free@gurupay.local` / `9123456789` / `FreePass@2026`

## Note
Runs fully self-hosted with deterministic local adapters (`ADAPTER_MODE=local`) and auto-initialized atomic JSON persistence (`storage/data/app_data.json`). Real external bank/merchant private APIs are not called without live merchant credentials. Full documentation is inside `gurupay-gateway-clone.zip` (`README.md`).
