import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Copy, Download, Play, ShieldAlert, Webhook } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { copyText } from '../types';

export function DocsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [lang, setLang] = useState<'curl' | 'php' | 'js' | 'python'>('curl');
  const [pgAmount, setPgAmount] = useState('100.00');
  const [pgOrderId, setPgOrderId] = useState(`ORD_20261223_${Math.floor(1000 + Math.random() * 9000)}`);
  const [pgKey, setPgKey] = useState(user?.apiKey || '');
  const [pgResult, setPgResult] = useState<string>('');
  const [pgLoading, setPgLoading] = useState(false);

  const apiBase = `${window.location.origin}/api`;
  const activeKey = user?.apiKey || 'gurukey_xxxxxxxxxxxxxxxxxxxxxxxx';

  const snippets: Record<typeof lang, string> = {
    curl: `curl -X POST ${apiBase}/create-order \\
  -H "Content-Type: application/json" \\
  -d '{
    "api_key": "${activeKey}",
    "amount": "100.00",
    "order_id": "ORD_20261223_5019",
    "customer_mobile": "9876543210",
    "remark": "Order 1042 | Pro plan",
    "success_url": "${window.location.origin}/success",
    "failed_url": "${window.location.origin}/failed",
    "timeout_url": "${window.location.origin}/timeout"
  }'`,
    php: `<?php
$payload = [
    'api_key' => '${activeKey}',
    'amount' => '100.00',
    'order_id' => 'ORD_20261223_5019',
    'customer_mobile' => '9876543210',
    'remark' => 'Order 1042 | Pro plan',
    'success_url' => '${window.location.origin}/success',
    'failed_url' => '${window.location.origin}/failed',
    'timeout_url' => '${window.location.origin}/timeout'
];
$ch = curl_init('${apiBase}/create-order');
curl_setopt_array($ch, [
    CURLOPT_POST => true,
    CURLOPT_POSTFIELDS => json_encode($payload),
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_HTTPHEADER => ['Content-Type: application/json']
]);
$data = json_decode(curl_exec($ch), true);
curl_close($ch);
if (($data['status'] ?? '') === 'success') {
    header('Location: ' . $data['payment_url']);
    exit;
}`,
    js: `const res = await fetch('${apiBase}/create-order', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    api_key: '${activeKey}',
    amount: '100.00',
    order_id: 'ORD_20261223_5019',
    customer_mobile: '9876543210',
    remark: 'Order 1042 | Pro plan'
  })
});
const data = await res.json();
console.log('Payment URL:', data.payment_url);`,
    python: `import requests

resp = requests.post(
    "${apiBase}/create-order",
    json={
        "api_key": "${activeKey}",
        "amount": "100.00",
        "order_id": "ORD_20261223_5019",
        "customer_mobile": "9876543210",
        "remark": "Order 1042 | Pro plan"
    }
)
print(resp.json())`,
  };

  const runPlayground = async () => {
    setPgLoading(true);
    try {
      const resp = await fetch('/api/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          api_key: pgKey || activeKey,
          amount: pgAmount,
          order_id: pgOrderId,
          customer_mobile: '9876543210',
          remark: 'Docs Playground Test',
        }),
      });
      const json = await resp.json();
      setPgResult(JSON.stringify(json, null, 2));
      toast(resp.ok ? 'Order created via REST API!' : json.message || 'API error', resp.ok ? 'success' : 'error');
    } catch (err) {
      setPgResult(String(err));
    } finally {
      setPgLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f3f8fb] dark:bg-[#051018]">
      <header className="sticky top-0 z-30 bg-[#071822] text-white border-b border-cyan-500/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link to={user ? '/dashboard' : '/'} className="text-slate-300 hover:text-white inline-flex items-center gap-1.5 text-sm">
              <ArrowLeft className="w-4 h-4" /> Back
            </Link>
            <BrandLogo size={34} dark subtitle="DEVELOPER DOCS" />
          </div>
          <Link to={user ? '/api-keys' : '/auth/login'} className="guru-btn-primary py-2 text-xs">
            {user ? 'Open API Keys' : 'Sign In for Live Key'}
          </Link>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">
            GuruPay Gateway API Reference
          </h1>
          <p className="text-slate-600 dark:text-slate-300 mt-2 max-w-3xl">
            Authenticate every request by passing <code className="font-mono text-guru-600 bg-cyan-50 dark:bg-cyan-950/60 px-1.5 py-0.5 rounded">api_key</code> directly inside the JSON body (legacy <code className="font-mono">X-Guru-Key</code> header is also supported).
          </p>
        </div>

        {/* Base URL */}
        <div className="guru-card p-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Base Endpoint URL</div>
            <div className="font-mono text-sm sm:text-base font-bold text-slate-900 dark:text-white mt-1">{apiBase}</div>
          </div>
          <button
            onClick={async () => {
              const ok = await copyText(apiBase);
              toast(ok ? 'Base URL copied!' : 'Copy failed', ok ? 'success' : 'error');
            }}
            className="guru-btn-secondary py-2 text-xs"
          >
            <Copy className="w-3.5 h-3.5" /> Copy
          </button>
        </div>

        {/* Create Order */}
        <section className="guru-card p-6 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 font-mono text-xs font-bold">POST</span>
            <code className="font-mono text-sm font-bold">/api/create-order</code>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Creates a payment order, selects an active cashier via Smart Route (with duplicate-amount clash avoidance), and returns a unique <code className="font-mono">payment_url</code>.
          </p>

          <div className="flex flex-wrap gap-2">
            {(['curl', 'php', 'js', 'python'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setLang(tab)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold uppercase ${
                  lang === tab ? 'bg-guru-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="relative rounded-xl bg-[#071822] text-cyan-100 p-4 overflow-x-auto">
            <button
              onClick={async () => {
                await copyText(snippets[lang]);
                toast('Snippet copied!', 'success');
              }}
              className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] text-white"
            >
              Copy
            </button>
            <pre className="text-xs font-mono leading-relaxed">{snippets[lang]}</pre>
          </div>
        </section>

        {/* Interactive Playground */}
        <section className="guru-card p-6 space-y-4 border-cyan-300 dark:border-cyan-800">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Play className="w-4 h-4 text-guru-600" /> Live API Playground
          </h2>
          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">API Key</label>
              <input value={pgKey} onChange={(e) => setPgKey(e.target.value)} placeholder="Paste gurukey_..." className="guru-input font-mono text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Amount (INR)</label>
              <input value={pgAmount} onChange={(e) => setPgAmount(e.target.value)} className="guru-input" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Unique Order ID</label>
              <input value={pgOrderId} onChange={(e) => setPgOrderId(e.target.value)} className="guru-input font-mono text-xs" />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={runPlayground} disabled={pgLoading} className="guru-btn-primary">
              <Play className="w-4 h-4" /> {pgLoading ? 'Sending...' : 'Execute POST /api/create-order'}
            </button>
            <button
              onClick={() => setPgOrderId(`ORD_20261223_${Math.floor(1000 + Math.random() * 9000)}`)}
              className="guru-btn-secondary"
            >
              Randomize Order ID
            </button>
          </div>
          {pgResult && (
            <pre className="rounded-xl bg-[#071822] text-emerald-300 p-4 text-xs font-mono overflow-x-auto">{pgResult}</pre>
          )}
        </section>

        {/* Check Status & Webhooks */}
        <div className="grid md:grid-cols-2 gap-6">
          <section className="guru-card p-6 space-y-3">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-sky-100 text-sky-800 font-mono text-xs font-bold">POST</span>
              <code className="font-mono text-sm font-bold">/api/check-status</code>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">Returns status (`Pending`, `Success`, `Failed`, `Timeout`, `Refunded`), routed amount, and UTR.</p>
            <pre className="rounded-xl bg-[#071822] text-cyan-100 p-3 text-xs font-mono overflow-x-auto">{`{
  "api_key": "${activeKey.slice(0, 18)}...",
  "order_id": "ORD_20261223_5019"
}`}</pre>
          </section>

          <section className="guru-card p-6 space-y-3">
            <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
              <Webhook className="w-4 h-4 text-guru-600" /> Webhook JSON Payload
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">Includes optional HMAC-SHA256 <code className="font-mono">X-GuruPay-Signature</code> header.</p>
            <pre className="rounded-xl bg-[#071822] text-cyan-100 p-3 text-xs font-mono overflow-x-auto">{`{
  "order_id": "ORD_20261223_5019",
  "status": "Success",
  "amount": "100.00",
  "utr": "635712849102",
  "customer_mobile": "9876543210",
  "remark": "Order 1042 | Pro plan"
}`}</pre>
          </section>
        </div>

        <div className="rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 p-4 flex gap-3 text-xs text-amber-900 dark:text-amber-200">
          <ShieldAlert className="w-5 h-5 shrink-0" />
          <div>
            <strong>Security Requirement:</strong> Never fulfill orders based solely on browser redirect parameters (`?status=success&order_id=...`). Always verify server-side using <code className="font-mono">POST /api/check-status</code> or your webhook listener.
          </div>
        </div>

        {/* Downloadable Plugins */}
        <section className="space-y-4">
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Plugins &amp; Modules (Ready ZIP Downloads)</h2>
          <div className="grid md:grid-cols-3 gap-5">
            {[
              { name: 'WooCommerce', ver: 'v1.0.0 · WooCommerce 6+', desc: 'Classic & block checkout, HPOS ready, stores UTR on order.', url: '/downloads/gurupay-woocommerce.zip' },
              { name: 'WordPress', ver: 'v1.0.0 · No WooCommerce needed', desc: 'Shortcode [gurupay_payment amount="499" title="Fee"].', url: '/downloads/gurupay-wordpress.zip' },
              { name: 'WHMCS', ver: 'v1.3.0 · WHMCS 8.x', desc: 'Invoice payment gateway module with callback handler.', url: '/downloads/gurupay-whmcs.zip' },
            ].map((plg) => (
              <div key={plg.name} className="guru-card p-5 flex flex-col gap-3">
                <div>
                  <h3 className="font-bold text-lg text-slate-900 dark:text-white">{plg.name}</h3>
                  <div className="text-[11px] text-slate-500">{plg.ver}</div>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 flex-1">{plg.desc}</p>
                <a href={plg.url} download className="guru-btn-primary py-2 text-xs w-full">
                  <Download className="w-3.5 h-3.5" /> Download ZIP
                </a>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
