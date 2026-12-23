import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BellRing,
  Check,
  Code2,
  Link2,
  Palette,
  QrCode as QrIcon,
  ShieldCheck,
  Sparkles,
  Webhook,
  Zap,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { MerchantIcon } from '../components/MerchantIcon';
import { apiRequest } from '../api/client';
import { copyText, formatINR, type CashierCatalogItem, type SubscriptionPlan } from '../types';
import { useToast } from '../components/Toast';

const THEME_PRESETS = [
  { id: 'cyan', label: 'Teal Theme', color: '#0282AD' },
  { id: 'blue', label: 'Blue Theme', color: '#2563eb' },
  { id: 'purple', label: 'Purple Theme', color: '#7c3aed' },
  { id: 'green', label: 'Green Theme', color: '#059669' },
];

export function LandingPage() {
  const { toast } = useToast();
  const [cashiers, setCashiers] = useState<CashierCatalogItem[]>([]);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [previewTheme, setPreviewTheme] = useState(THEME_PRESETS[0]);
  const [showApps, setShowApps] = useState(true);
  const [showQr, setShowQr] = useState(true);
  const [primaryIdx, setPrimaryIdx] = useState(0);

  useEffect(() => {
    apiRequest<{ cashiers: CashierCatalogItem[]; plans: SubscriptionPlan[] }>('/api/public/catalog')
      .then((res) => {
        setCashiers(res.cashiers);
        setPlans(res.plans);
      })
      .catch(() => {});
  }, []);

  const curlSnippet = `curl -X POST ${window.location.origin}/api/create-order \\
  -H "Content-Type: application/json" \\
  -d '{
    "api_key": "gurukey_your_api_key",
    "amount": "1499.00",
    "order_id": "ORD0099",
    "customer_mobile": "9876543210",
    "success_url": "https://yourwebsite.com/success",
    "failed_url": "https://yourwebsite.com/failed",
    "timeout_url": "https://yourwebsite.com/timeout"
  }'`;

  const demoCashiers = cashiers.slice(0, 6);

  return (
    <div className="min-h-screen bg-[#f4f9fb] text-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-[#071822]/95 backdrop-blur border-b border-cyan-500/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/">
            <BrandLogo size={38} dark />
          </Link>
          <nav className="hidden md:flex items-center gap-6 text-sm text-slate-300 font-medium">
            <a href="#how-it-works" className="hover:text-white transition">How it Works</a>
            <a href="#cashiers" className="hover:text-white transition">17 Cashiers</a>
            <a href="#pricing" className="hover:text-white transition">Pricing</a>
            <Link to="/docs" className="hover:text-white transition">API Docs</Link>
          </nav>
          <div className="flex items-center gap-2.5">
            <Link to="/auth/login" className="text-sm font-medium text-slate-200 hover:text-white px-3 py-2">
              Sign In
            </Link>
            <Link to="/auth/register" className="guru-btn-primary py-2 px-4 text-xs sm:text-sm">
              Create Free Account
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#06141d] via-[#0a2333] to-[#061924] text-white pt-16 pb-20">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_20%,rgba(14,165,233,0.18),transparent_48%)]" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" /> 0% Holding · Instant Bank Settlement · 17 UPI Apps
            </span>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[54px] font-bold leading-[1.08] tracking-tight">
              Accept UPI Payments <span className="text-[#2ab8e6]">Directly</span> To Your Bank Account
            </h1>
            <p className="text-slate-300 text-base sm:text-lg max-w-2xl leading-relaxed">
              Connect your own UPI merchant accounts — PhonePe, Paytm, Google Pay Business, BharatPe, MobiKwik, Navi, FamApp, Slice, Amazon Pay &amp; all NPCI banks. No wallet. No fund holding. Verified instantly with Smart Route.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to="/auth/register" className="guru-btn-primary px-6 py-3 text-base">
                Start Accepting Payments <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/auth/login"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-cyan-400/30 bg-white/5 hover:bg-white/10 text-white font-semibold transition"
              >
                Open Merchant Dashboard
              </Link>
            </div>
            <div className="flex flex-wrap gap-6 pt-2 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5"><Check className="w-4 h-4 text-emerald-400" /> Duplicate-UTR Proof</span>
              <span className="inline-flex items-center gap-1.5"><Check className="w-4 h-4 text-emerald-400" /> Signed Webhooks</span>
              <span className="inline-flex items-center gap-1.5"><Check className="w-4 h-4 text-emerald-400" /> Built-in SoundBox &amp; GuruRecharge</span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-cyan-500/25 bg-[#091f2e]/90 backdrop-blur p-5 shadow-2xl space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold tracking-widest text-cyan-300 uppercase">Live Verification</span>
                <span className="px-2 py-0.5 rounded-full bg-white/10 text-slate-300">sample data</span>
              </div>
              {[
                { name: 'Ananya K.', ord: 'ORD1041 · UPI', amt: '₹1,499.00', status: 'VERIFIED', ok: true },
                { name: 'Rohan S.', ord: 'ORD1040 · UPI', amt: '₹499.00', status: 'WAITING', ok: false },
                { name: 'Vikram S.', ord: 'ORD1039 · QR', amt: '₹999.00', status: 'VERIFIED', ok: true },
              ].map((tx) => (
                <div
                  key={tx.ord}
                  className="flex items-center justify-between gap-3 rounded-xl bg-white/[0.04] border border-white/10 px-4 py-3"
                >
                  <div>
                    <div className="font-semibold text-sm text-white">{tx.name}</div>
                    <div className="text-xs text-slate-400 font-mono">{tx.ord}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-sm text-white">{tx.amt}</div>
                    <div
                      className={`text-[10px] font-bold tracking-wider ${
                        tx.ok ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                    >
                      {tx.status}
                    </div>
                  </div>
                </div>
              ))}
              <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
                <span>Smart Route Engine</span>
                <span className="text-cyan-300 font-semibold">Round-robin · 10 min window</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 py-20">
        <div className="text-center max-w-2xl mx-auto mb-12 space-y-2">
          <div className="text-xs font-bold tracking-[0.2em] text-guru-600 uppercase">How it works</div>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">Live in three simple steps</h2>
          <p className="text-slate-600">No wallet, no fund holding. Your customer pays your own account and Guru Pay confirms it for you.</p>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {[
            { num: '01', title: 'Connect your account', desc: 'Link your UPI merchant app with a quick OTP login, token, or direct VPA. Add as many as you like.' },
            { num: '02', title: 'Customer pays', desc: 'Share a payment link, static QR standee, or create an order through the REST API.' },
            { num: '03', title: 'Verified instantly', desc: 'Smart Route matches the payment, enforces unique UTR guards, marks the order paid and fires your webhook.' },
          ].map((step) => (
            <div key={step.num} className="guru-card p-6 space-y-3">
              <div className="text-3xl font-display font-bold text-guru-600/35">{step.num}</div>
              <h3 className="text-xl font-bold text-slate-900">{step.title}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* All 17 Supported Cashiers */}
      <section id="cashiers" className="bg-white border-y border-[#dcecf2] py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12 space-y-2">
            <div className="text-xs font-bold tracking-[0.2em] text-guru-600 uppercase">Bring your own account</div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold">Connect All {cashiers.length || 17} Supported UPI Merchant Apps</h2>
            <p className="text-slate-600">OTP login, no plaintext passwords, one-tap on/off switch, and automatic failover across your cashiers.</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
            {cashiers.map((item) => (
              <div
                key={item.id}
                className="flex flex-col items-center text-center gap-2 p-4 rounded-2xl border border-slate-200 hover:border-guru-600 bg-[#f9fcfd] hover:shadow-md transition"
              >
                <MerchantIcon providerId={item.id} size={46} />
                <div className="text-xs font-bold text-slate-800 leading-tight">{item.name}</div>
                <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-cyan-50 text-cyan-700 border border-cyan-100">
                  {item.authBadge}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Branding + Routing Console */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-20 grid lg:grid-cols-2 gap-8">
        {/* Branding Preview */}
        <div className="guru-card p-6 sm:p-8 space-y-5">
          <div>
            <div className="text-xs font-bold tracking-[0.2em] text-guru-600 uppercase">Your brand</div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold mt-1">Customize Your Checkout Page</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {THEME_PRESETS.map((p) => (
              <button
                key={p.id}
                onClick={() => setPreviewTheme(p)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                  previewTheme.id === p.id ? 'text-white border-transparent' : 'bg-white text-slate-700 border-slate-200'
                }`}
                style={previewTheme.id === p.id ? { backgroundColor: p.color } : undefined}
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className="flex gap-4 text-xs font-medium text-slate-700">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={showApps} onChange={(e) => setShowApps(e.target.checked)} /> UPI Apps
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={showQr} onChange={(e) => setShowQr(e.target.checked)} /> QR Code
            </label>
          </div>
          <div className="rounded-2xl border border-slate-200 overflow-hidden shadow-lg max-w-sm mx-auto bg-white">
            <div className="px-4 py-3 text-white flex items-center gap-2.5" style={{ backgroundColor: previewTheme.color }}>
              <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center font-bold">G</div>
              <div>
                <div className="text-sm font-bold leading-tight">GlobalPay Solutions</div>
                <div className="text-[11px] opacity-85">Payment amount ₹1,499.00</div>
              </div>
            </div>
            <div className="p-4 space-y-3">
              {showQr && (
                <div className="h-24 rounded-xl bg-slate-100 border border-dashed border-slate-300 flex items-center justify-center text-xs text-slate-500">
                  <QrIcon className="w-5 h-5 mr-2" /> Dynamic UPI QR Preview
                </div>
              )}
              {showApps && (
                <div className="grid grid-cols-2 gap-2">
                  {['PhonePe', 'Paytm', 'GPay', 'MobiKwik'].map((app) => (
                    <div key={app} className="text-center text-xs font-semibold py-2 rounded-lg border border-slate-200 text-slate-700">
                      {app}
                    </div>
                  ))}
                </div>
              )}
              <div className="w-full text-center text-white text-sm font-bold py-2.5 rounded-xl" style={{ backgroundColor: previewTheme.color }}>
                Pay Now
              </div>
            </div>
          </div>
        </div>

        {/* Routing Console Preview */}
        <div className="rounded-2xl bg-[#071822] text-white p-6 sm:p-8 border border-cyan-500/20 space-y-5">
          <div>
            <div className="text-xs font-bold tracking-[0.2em] text-cyan-400 uppercase">Cashier Routing Console</div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold mt-1">Smart Cashier Routing &amp; Automatic Failover</h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
            {[
              { k: 'Supported apps', v: String(cashiers.length || 17) },
              { k: 'Payment window', v: '10 min' },
              { k: 'Verification', v: 'Automatic' },
              { k: 'Routing', v: 'Round-robin' },
            ].map((s) => (
              <div key={s.k} className="rounded-xl bg-white/5 border border-white/10 p-3">
                <div className="text-[10px] text-slate-400 uppercase tracking-wide">{s.k}</div>
                <div className="text-sm font-bold text-cyan-300 mt-1">{s.v}</div>
              </div>
            ))}
          </div>
          <div className="space-y-2">
            <div className="text-xs text-slate-300">Interactive preview — tap a cashier to make it primary:</div>
            <div className="grid sm:grid-cols-2 gap-2.5">
              {demoCashiers.map((c, idx) => (
                <button
                  key={c.id}
                  onClick={() => setPrimaryIdx(idx)}
                  className={`flex items-center justify-between gap-2 p-3 rounded-xl border text-left transition ${
                    primaryIdx === idx
                      ? 'bg-cyan-500/20 border-cyan-400'
                      : 'bg-white/[0.03] border-white/10 hover:bg-white/[0.07]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <MerchantIcon providerId={c.id} size={32} />
                    <span className="text-xs font-semibold truncate">{c.shortName}</span>
                  </div>
                  {primaryIdx === idx && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-400 text-[#061822]">
                      Primary
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Services */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-20">
        <div className="text-center max-w-2xl mx-auto mb-12 space-y-2">
          <div className="text-xs font-bold tracking-[0.2em] text-guru-600 uppercase">Our Services</div>
          <h2 className="font-display text-3xl sm:text-4xl font-bold">Everything You Need To Accept Payments</h2>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[
            { icon: Link2, title: 'Payment Links', desc: 'One-click dynamic & reusable static links with expiry timer and WhatsApp share.' },
            { icon: QrIcon, title: 'QR Payments', desc: 'Dynamic scannable UPI QR codes working across every UPI app.' },
            { icon: Palette, title: 'Checkout Branding', desc: 'Customize logo, colors, app buttons, and support phone number.' },
            { icon: Code2, title: 'Developer APIs', desc: 'Clean REST JSON endpoints with a single api_key inside the request body.' },
            { icon: Webhook, title: 'Webhooks', desc: 'Real-time payment callbacks, optional HMAC-SHA256 signatures, and delivery logs.' },
            { icon: BellRing, title: 'Telegram & SoundBox Alerts', desc: 'Instant voice & Telegram alerts with cashier session expiry warnings.' },
          ].map((svc) => {
            const Icon = svc.icon;
            return (
              <div key={svc.title} className="guru-card p-6 space-y-3 hover:shadow-md transition">
                <div className="w-11 h-11 rounded-xl bg-cyan-50 text-guru-600 flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-lg text-slate-900">{svc.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{svc.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Developer First Snippet */}
      <section className="bg-[#071822] text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid lg:grid-cols-2 gap-10 items-center">
          <div className="space-y-4">
            <div className="text-xs font-bold tracking-[0.2em] text-cyan-400 uppercase">Developer First</div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold">Accept payments with one API key</h2>
            <p className="text-slate-300 leading-relaxed">
              Our REST API takes plain JSON. Pass your <code className="text-cyan-300 font-mono">api_key</code> in the request body and redirect your customer to the returned <code className="text-cyan-300 font-mono">payment_url</code>.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to="/docs" className="guru-btn-primary">Read API Docs</Link>
              <button
                onClick={async () => {
                  const ok = await copyText(curlSnippet);
                  toast(ok ? 'cURL command copied!' : 'Unable to copy', ok ? 'success' : 'error');
                }}
                className="px-4 py-2.5 rounded-xl border border-white/20 text-sm font-semibold hover:bg-white/10 transition"
              >
                Copy cURL Snippet
              </button>
            </div>
          </div>
          <div className="rounded-2xl bg-[#040e15] border border-cyan-500/20 p-5 overflow-x-auto">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-3 font-mono">
              <span>create-order.sh</span>
              <span className="text-emerald-400">POST /api/create-order</span>
            </div>
            <pre className="text-xs sm:text-[13px] font-mono text-cyan-100 leading-relaxed">{curlSnippet}</pre>
          </div>
        </div>
      </section>

      {/* Pricing (ALL 9 plans matching live site!) */}
      <section id="pricing" className="max-w-7xl mx-auto px-4 sm:px-6 py-20">
        <div className="text-center max-w-2xl mx-auto mb-12 space-y-2">
          <div className="text-xs font-bold tracking-[0.2em] text-guru-600 uppercase">Flexible Pricing</div>
          <h2 className="font-display text-3xl sm:text-4xl font-bold">Simple plans that scale with you</h2>
          <p className="text-slate-600">Upgrade or switch plans at any time — orders and links are auto-allocated instantly.</p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {plans.map((p) => (
            <div
              key={p.id}
              className={`guru-card p-6 flex flex-col gap-4 relative ${
                p.recommended ? 'ring-2 ring-guru-600 shadow-lg shadow-cyan-900/10' : ''
              }`}
            >
              {p.recommended && (
                <span className="absolute -top-3 right-5 px-3 py-1 rounded-full bg-gradient-to-r from-[#0f92c2] to-[#0282ad] text-white text-[10px] font-bold tracking-wider uppercase">
                  Recommended
                </span>
              )}
              <div>
                <h3 className="text-xl font-bold text-slate-900">{p.name}</h3>
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="text-3xl font-extrabold text-slate-900">{formatINR(p.monthlyPrice, 0)}</span>
                  <span className="text-sm text-slate-500">/mo</span>
                </div>
                <p className="text-xs text-slate-400 mt-1">{p.longTermLabel}</p>
              </div>
              <ul className="space-y-2 text-xs text-slate-600 flex-1">
                {p.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-guru-600 shrink-0 mt-0.5" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <Link
                to="/auth/register"
                className={p.recommended ? 'guru-btn-primary w-full' : 'guru-btn-secondary w-full'}
              >
                {p.monthlyPrice === 0 ? 'Sign Up Free' : 'Get Started'}
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#06141d] text-slate-300 border-t border-cyan-500/20 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <BrandLogo size={36} dark />
            <span className="text-xs text-slate-400">Self-hosted full-stack payment gateway clone</span>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs">
            <Link to="/docs" className="hover:text-white">API Docs</Link>
            <Link to="/legal/terms" className="hover:text-white">Terms &amp; Conditions</Link>
            <Link to="/legal/privacy" className="hover:text-white">Privacy Policy</Link>
            <span className="inline-flex items-center gap-1 text-emerald-400"><ShieldCheck className="w-3.5 h-3.5" /> Zero External Keys Needed</span>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 mt-6 pt-6 border-t border-white/10 text-xs text-slate-500 flex items-center justify-between flex-wrap gap-2">
          <span>© 2026 GuruPay Gateway (Local Build)</span>
          <span className="inline-flex items-center gap-1"><Zap className="w-3 h-3 text-cyan-400" /> Powered by Smart Route Engine</span>
        </div>
      </footer>
    </div>
  );
}
