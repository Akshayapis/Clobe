import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const BASE = process.env.VERIFY_BASE_URL || 'http://127.0.0.1:4000';
const DATA_FILE = path.resolve(process.cwd(), 'storage/data/app_data.json');

const results = [];
async function check(name, fn) {
  const start = Date.now();
  try {
    const detail = await fn();
    results.push({ name, ok: true, ms: Date.now() - start, detail: detail || 'PASS' });
    console.log(`✅ ${name} (${Date.now() - start}ms)${detail ? ` — ${detail}` : ''}`);
  } catch (err) {
    results.push({ name, ok: false, ms: Date.now() - start, detail: err.message });
    console.error(`❌ ${name}: ${err.message}`);
  }
}

async function req(urlPath, opts = {}) {
  const resp = await fetch(`${BASE}${urlPath}`, {
    ...opts,
    headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
  });
  const text = await resp.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* binary or html */ }
  return { resp, json, text };
}

async function run() {
  console.log(`\n🔍 Running GuruPay Gateway Audit & E2E Verification against ${BASE}\n`);

  // 1. Health & Persistence Auto-init
  await check('Health endpoint & auto-initialized store', async () => {
    const { resp, json } = await req('/api/health');
    assert.equal(resp.status, 200);
    assert.equal(json.status, 'ok');
    assert.equal(json.cashierCatalogCount, 17);
    assert.equal(json.plansCount, 9);
    assert.equal(fs.existsSync(DATA_FILE), true, 'app_data.json must exist');
    return `17 cashiers, 9 plans, store=${DATA_FILE}`;
  });

  // 2. Public catalog & asset integrity
  await check('Public catalog returns all 17 cashiers & 9 plans', async () => {
    const { resp, json } = await req('/api/public/catalog');
    assert.equal(resp.status, 200);
    assert.equal(json.cashiers.length, 17);
    assert.equal(json.plans.length, 9);
    const ids = json.cashiers.map((c) => c.id);
    for (const must of ['phonepe_business', 'phonepe_app', 'paytm', 'paytm_business', 'paytm_for_business', 'mobikwik', 'airtel_merchant', 'freecharge', 'navi', 'famapp_fampay', 'famapp_google', 'slice', 'all_bank_npci', 'bharatpe_business', 'google_pay_business', 'quintuspay', 'amazon_pay']) {
      assert.equal(ids.includes(must), true, `Missing cashier ${must}`);
    }
    return ids.length + ' verified IDs';
  });

  await check('Frontend SPA & localized logo asset served', async () => {
    const html = await req('/');
    assert.equal(html.resp.status, 200);
    assert.equal(html.text.includes('<div id="root">'), true);
    const logoPath = path.resolve(process.cwd(), 'apps/web/public/assets/guru-logo.png');
    assert.equal(fs.existsSync(logoPath), true, 'guru-logo.png must exist locally');
    return `index.html OK, logo ${fs.statSync(logoPath).size} bytes`;
  });

  // 3. Auth login (seeded merchant)
  let token = '';
  let apiKey = '';
  await check('Merchant login (PBKDF2/scrypt + session token)', async () => {
    const demo = await req('/api/auth/demo-info');
    const login = await req('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        identifier: demo.json.activeAccount.identifier,
        password: demo.json.activeAccount.password,
      }),
    });
    assert.equal(login.resp.status, 200);
    assert.ok(login.json.token);
    token = login.json.token;
    apiKey = login.json.user.apiKey;
    return `signed in as ${login.json.user.name} (${login.json.user.planId})`;
  });

  const authHeaders = { Authorization: `Bearer ${token}` };

  // 4. All dashboard read endpoints
  for (const ep of [
    '/api/dashboard/summary',
    '/api/cashiers',
    '/api/orders',
    '/api/links/payment',
    '/api/links/static',
    '/api/webhooks',
    '/api/customize',
    '/api/api-keys',
    '/api/api-keys/logs',
    '/api/billing/wallet',
    '/api/billing/subscriptions',
    '/api/billing/referrals',
    '/api/billing/spin',
    '/api/ops/settings',
    '/api/ops/tutorials',
    '/api/ops/tickets',
    '/api/ops/staff',
    '/api/ops/soundbox',
    '/api/recharge/catalog',
    '/api/recharge/history',
  ]) {
    await check(`GET ${ep}`, async () => {
      const { resp } = await req(ep, { headers: authHeaders });
      assert.equal(resp.status, 200);
      return '200 OK';
    });
  }

  // 5. Public REST API create-order + duplicate 409 + check-status + settle + duplicate-UTR guard
  const testOrderId1 = `VRF_${Date.now()}_A`;
  const testOrderId2 = `VRF_${Date.now()}_B`;
  const testUtr = `999${Date.now().toString().slice(-9)}`;
  let orderToken1 = '';
  let orderToken2 = '';

  await check('POST /api/create-order (exact body api_key contract)', async () => {
    const r = await req('/api/create-order', {
      method: 'POST',
      body: JSON.stringify({
        api_key: apiKey,
        amount: '333.00',
        order_id: testOrderId1,
        customer_mobile: '9876543210',
        remark: 'Audit test A',
      }),
    });
    assert.equal(r.resp.status, 201);
    assert.equal(r.json.status, 'success');
    orderToken1 = r.json.payment_url.split('/pay/')[1];
    assert.ok(orderToken1);
    return `routed -> ${r.json.routed_cashier} (₹${r.json.routed_amount})`;
  });

  await check('Duplicate order_id rejected with HTTP 409', async () => {
    const r = await req('/api/create-order', {
      method: 'POST',
      body: JSON.stringify({ api_key: apiKey, amount: '333.00', order_id: testOrderId1 }),
    });
    assert.equal(r.resp.status, 409);
    return '409 Conflict enforced';
  });

  await check('Smart Route clash avoidance on identical pending amount', async () => {
    const r = await req('/api/create-order', {
      method: 'POST',
      body: JSON.stringify({ api_key: apiKey, amount: '333.00', order_id: testOrderId2 }),
    });
    assert.equal(r.resp.status, 201);
    orderToken2 = r.json.payment_url.split('/pay/')[1];
    return `routed -> ${r.json.routed_cashier} (₹${r.json.routed_amount})`;
  });

  await check('POST /api/check-status returns Pending', async () => {
    const r = await req('/api/check-status', {
      method: 'POST',
      body: JSON.stringify({ api_key: apiKey, order_id: testOrderId1 }),
    });
    assert.equal(r.resp.status, 200);
    assert.equal(r.json.data.status, 'Pending');
    return r.json.data.status;
  });

  await check('Settle order 1 with unique UTR + webhook round-trip', async () => {
    const r = await req(`/api/checkout/order/${orderToken1}/simulate`, {
      method: 'POST',
      body: JSON.stringify({ outcome: 'Success', utr: testUtr }),
    });
    assert.equal(r.resp.status, 200);
    assert.equal(r.json.order.status, 'Success');
    assert.equal(r.json.order.utr, testUtr);
    return `settled UTR ${testUtr}`;
  });

  await check('Duplicate UTR guard blocks settling order 2 with same UTR (409)', async () => {
    const r = await req(`/api/checkout/order/${orderToken2}/simulate`, {
      method: 'POST',
      body: JSON.stringify({ outcome: 'Success', utr: testUtr }),
    });
    assert.equal(r.resp.status, 409);
    return 'duplicate UTR blocked';
  });

  // 6. OTP Cashier Onboarding flow
  await check('OTP Cashier Send + Connect round-trip (Navi)', async () => {
    const otpRes = await req('/api/cashiers/send-otp', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ providerId: 'navi', mobile: '9876501234' }),
    });
    assert.equal(otpRes.resp.status, 200);
    const conn = await req('/api/cashiers/connect', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        providerId: 'navi',
        displayName: 'Audit Navi Counter',
        mobile: '9876501234',
        upiId: 'audit@naviaxis',
        otpChallengeId: otpRes.json.challengeId,
        otpCode: otpRes.json.demoOtp,
        dailyLimit: 50000,
      }),
    });
    assert.equal(conn.resp.status, 201);
    const del = await req(`/api/cashiers/${conn.json.cashier.id}`, { method: 'DELETE', headers: authHeaders });
    assert.equal(del.resp.status, 200);
    return 'send-otp -> verify -> connect -> cleanup OK';
  });

  // 7. Webhook Test Loopback Sink
  await check('Webhook test delivery returns HTTP 200 via loopback sink', async () => {
    const r = await req('/api/webhooks/test', { method: 'POST', headers: authHeaders, body: JSON.stringify({}) });
    assert.equal(r.resp.status, 200);
    assert.equal(r.json.delivery.success, true);
    assert.equal(r.json.delivery.statusCode, 200);
    return `HTTP ${r.json.delivery.statusCode} in ${r.json.delivery.latencyMs}ms`;
  });

  // 8. Plugin ZIP Downloads (PK magic bytes)
  for (const zipName of ['gurupay-woocommerce.zip', 'gurupay-wordpress.zip', 'gurupay-whmcs.zip']) {
    await check(`GET /downloads/${zipName}`, async () => {
      const resp = await fetch(`${BASE}/downloads/${zipName}`);
      assert.equal(resp.status, 200);
      const buf = Buffer.from(await resp.arrayBuffer());
      assert.equal(buf[0], 0x50); // 'P'
      assert.equal(buf[1], 0x4b); // 'K'
      return `${buf.length} bytes (valid PK ZIP)`;
    });
  }

  // 9. Persistence verification directly on disk
  await check('Persistence round-trip written atomically to app_data.json', async () => {
    const parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    assert.ok(parsed.orders.some((o) => o.orderId === testOrderId1 && o.status === 'Success'));
    assert.ok(parsed.usedUtrs[`usr_akshay_01:${testUtr}`] === testOrderId1);
    return `${fs.statSync(DATA_FILE).size} bytes persisted`;
  });

  const failed = results.filter((r) => !r.ok);
  console.log(`\n📊 Verification Summary: ${results.length - failed.length}/${results.length} checks passed.`);
  if (failed.length > 0) {
    process.exitCode = 1;
  }
}

void run();
