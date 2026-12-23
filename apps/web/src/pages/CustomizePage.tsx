import { useEffect, useState } from 'react';
import { Palette, Save, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../api/client';
import { QrCode } from '../components/QrCode';
import { useToast } from '../components/Toast';
import type { CheckoutBranding } from '../types';

const PRESETS: Array<{ id: CheckoutBranding['themePreset']; label: string; color: string }> = [
  { id: 'cyan', label: 'Cyan', color: '#0282AD' },
  { id: 'blue', label: 'Blue', color: '#2563eb' },
  { id: 'purple', label: 'Purple', color: '#7c3aed' },
  { id: 'green', label: 'Green', color: '#059669' },
  { id: 'dark', label: 'Dark Slate', color: '#0f172a' },
];

const ALL_INTENTS = ['Paytm', 'PhonePe', 'GPay', 'MobiKwik', 'Navi', 'Amazon Pay', 'BharatPe'];

export function CustomizePage() {
  const { toast } = useToast();
  const [branding, setBranding] = useState<CheckoutBranding | null>(null);
  const [canHide, setCanHide] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiRequest<{ branding: CheckoutBranding; canHideGuruPayBranding: boolean }>('/api/customize')
      .then((res) => {
        setBranding(res.branding);
        setCanHide(res.canHideGuruPayBranding);
      })
      .catch(() => {});
  }, []);

  const handleSave = async () => {
    if (!branding) return;
    setSaving(true);
    try {
      await apiRequest('/api/customize', { method: 'PUT', body: JSON.stringify(branding) });
      toast('Checkout branding saved & live!', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Unable to save branding', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (!branding) return <div className="py-12 text-center text-sm text-slate-500">Loading branding studio...</div>;

  const toggleIntent = (name: string) => {
    setBranding((b) => {
      if (!b) return b;
      const exists = b.enabledIntentApps.includes(name);
      return {
        ...b,
        enabledIntentApps: exists ? b.enabledIntentApps.filter((x) => x !== name) : [...b.enabledIntentApps, name],
      };
    });
  };

  const logoPx = branding.logoSize === 'large' ? 54 : branding.logoSize === 'small' ? 32 : 42;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">Customize Checkout</h1>
          <p className="text-sm text-slate-500">Your logo, colors, UPI buttons &amp; support number — reflected live on every payment page</p>
        </div>
        <button onClick={handleSave} disabled={saving} className="guru-btn-primary">
          <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Branding'}
        </button>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 guru-card p-6 space-y-5">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Company / Merchant Name</label>
              <input value={branding.companyName} onChange={(e) => setBranding({ ...branding, companyName: e.target.value })} className="guru-input" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Support Phone Number</label>
              <input value={branding.supportNumber} onChange={(e) => setBranding({ ...branding, supportNumber: e.target.value })} className="guru-input" />
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold flex items-center gap-1.5"><Palette className="w-3.5 h-3.5 text-guru-600" /> Theme Color</label>
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setBranding({ ...branding, themePreset: p.id, themeColor: p.color })}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                    branding.themeColor === p.color ? 'text-white border-transparent' : 'border-slate-200 text-slate-700 dark:text-slate-200'
                  }`}
                  style={branding.themeColor === p.color ? { backgroundColor: p.color } : undefined}
                >
                  {p.label}
                </button>
              ))}
              <input
                type="color"
                value={branding.themeColor}
                onChange={(e) => setBranding({ ...branding, themePreset: 'custom', themeColor: e.target.value })}
                className="w-10 h-9 rounded-lg border border-slate-200 cursor-pointer"
                title="Custom hex"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Logo Size</label>
              <select value={branding.logoSize} onChange={(e) => setBranding({ ...branding, logoSize: e.target.value as CheckoutBranding['logoSize'] })} className="guru-input">
                <option value="small">Small (32px)</option>
                <option value="medium">Medium (42px)</option>
                <option value="large">Large (54px)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Logo Path / Data URL</label>
              <input value={branding.logoUrl} onChange={(e) => setBranding({ ...branding, logoUrl: e.target.value })} className="guru-input font-mono text-xs" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Footer Note</label>
            <input value={branding.footerNote} onChange={(e) => setBranding({ ...branding, footerNote: e.target.value })} className="guru-input" />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold">Enabled UPI Intent Buttons</label>
            <div className="flex flex-wrap gap-2">
              {ALL_INTENTS.map((name) => {
                const on = branding.enabledIntentApps.includes(name);
                return (
                  <button
                    key={name}
                    type="button"
                    onClick={() => toggleIntent(name)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                      on ? 'bg-guru-600 text-white border-guru-600' : 'border-slate-200 text-slate-500'
                    }`}
                  >
                    {name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap gap-5 text-xs pt-2">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={branding.showQrCode} onChange={(e) => setBranding({ ...branding, showQrCode: e.target.checked })} /> Show Dynamic QR Code
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={branding.showUpiApps} onChange={(e) => setBranding({ ...branding, showUpiApps: e.target.checked })} /> Show UPI App Buttons
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                disabled={!canHide}
                checked={branding.hideGuruPayBranding}
                onChange={(e) => setBranding({ ...branding, hideGuruPayBranding: e.target.checked })}
              />
              Hide GuruPay Badge {!canHide && '(Upgrade required)'}
            </label>
          </div>
        </div>

        {/* Live Checkout Preview */}
        <div className="lg:col-span-5 flex justify-center">
          <div className="w-full max-w-sm rounded-3xl bg-white text-slate-900 shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-5 text-white flex items-center justify-between" style={{ backgroundColor: branding.themeColor }}>
              <div className="flex items-center gap-3 min-w-0">
                <div className="rounded-xl bg-white/15 overflow-hidden shrink-0" style={{ width: logoPx, height: logoPx }}>
                  <img src={branding.logoUrl || '/assets/guru-logo.png'} alt="" className="w-full h-full object-cover" />
                </div>
                <div className="min-w-0">
                  <div className="font-bold text-sm truncate">{branding.companyName}</div>
                  <div className="text-[11px] opacity-80">ORD_PREVIEW_1042</div>
                </div>
              </div>
              <div className="text-lg font-extrabold">₹1,499</div>
            </div>
            <div className="p-5 space-y-4">
              {branding.showQrCode && (
                <div className="flex flex-col items-center gap-1.5">
                  <QrCode value="upi://pay?pa=preview@ybl&pn=GuruPay&am=1499.00&cu=INR" size={160} />
                  <span className="text-[11px] text-slate-400">Scan &amp; Pay with any UPI app</span>
                </div>
              )}
              {branding.showUpiApps && (
                <div className="grid grid-cols-2 gap-2">
                  {branding.enabledIntentApps.slice(0, 4).map((app) => (
                    <div key={app} className="text-center py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700">{app}</div>
                  ))}
                </div>
              )}
              <div className="w-full py-2.5 rounded-xl text-center text-white text-sm font-bold" style={{ backgroundColor: branding.themeColor }}>
                Pay ₹1,499.00
              </div>
              <div className="flex items-center justify-between text-[10px] text-slate-400 pt-2 border-t border-slate-100">
                <span>{branding.supportNumber}</span>
                {!branding.hideGuruPayBranding && (
                  <span className="inline-flex items-center gap-1 text-guru-600 font-semibold">
                    <ShieldCheck className="w-3 h-3" /> GuruPay
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
