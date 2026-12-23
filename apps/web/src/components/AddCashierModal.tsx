import { useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, Search, ShieldCheck, Smartphone, Sparkles } from 'lucide-react';
import { Modal } from './Modal';
import { MerchantIcon } from './MerchantIcon';
import { useToast } from './Toast';
import { apiRequest } from '../api/client';
import type { CashierCatalogItem, CashierProviderId } from '../types';

export function AddCashierModal({
  open,
  onClose,
  catalog,
  initialProviderId,
  onConnected,
}: {
  open: boolean;
  onClose: () => void;
  catalog: CashierCatalogItem[];
  initialProviderId?: CashierProviderId | null;
  onConnected: () => void;
}) {
  const { toast } = useToast();
  const [search, setSearch] = useState('');
  const [filterMethod, setFilterMethod] = useState<string>('all');
  const [selectedId, setSelectedId] = useState<CashierProviderId | null>(initialProviderId || null);
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [otpChallengeId, setOtpChallengeId] = useState<string>('');
  const [demoOtp, setDemoOtp] = useState<string>('');
  const [otpCode, setOtpCode] = useState<string>('');
  const [dailyLimit, setDailyLimit] = useState('150000');
  const [weight, setWeight] = useState('25');
  const [isPrimary, setIsPrimary] = useState(false);
  const [telegramAlerts, setTelegramAlerts] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);

  const selected = useMemo(
    () => catalog.find((c) => c.id === (selectedId || initialProviderId)) || null,
    [catalog, selectedId, initialProviderId]
  );

  const filteredCatalog = useMemo(() => {
    return catalog.filter((item) => {
      if (filterMethod !== 'all' && item.authMethod !== filterMethod) return false;
      if (
        search &&
        !item.name.toLowerCase().includes(search.toLowerCase()) &&
        !item.tagline.toLowerCase().includes(search.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [catalog, search, filterMethod]);

  const resetAndClose = () => {
    setSelectedId(null);
    setFormValues({});
    setOtpChallengeId('');
    setDemoOtp('');
    setOtpCode('');
    onClose();
  };

  const handleSendOtp = async () => {
    if (!selected) return;
    const mobile = (formValues.mobile || '').replace(/\D/g, '');
    if (!/^[6-9]\d{9}$/.test(mobile)) {
      toast('Enter a valid 10-digit registered mobile number first.', 'warn');
      return;
    }
    setSendingOtp(true);
    try {
      const res = await apiRequest<{ challengeId: string; demoOtp: string; message: string }>('/api/cashiers/send-otp', {
        method: 'POST',
        body: JSON.stringify({ providerId: selected.id, mobile }),
      });
      setOtpChallengeId(res.challengeId);
      setDemoOtp(res.demoOtp);
      toast(`Local OTP generated: ${res.demoOtp}`, 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'OTP dispatch failed', 'error');
    } finally {
      setSendingOtp(false);
    }
  };

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    if (selected.supportsOtp && selected.authMethod === 'otp' && !otpChallengeId) {
      toast('Please click "Send OTP" and verify your 6-digit code first.', 'warn');
      return;
    }

    setSubmitting(true);
    try {
      await apiRequest('/api/cashiers/connect', {
        method: 'POST',
        body: JSON.stringify({
          providerId: selected.id,
          displayName: formValues.displayName || `${selected.shortName} Counter`,
          mobile: formValues.mobile || '9876543210',
          upiId: formValues.upiId || undefined,
          merchantId: formValues.merchantId || undefined,
          secretOrToken: formValues.merchantKey || formValues.merchantToken || formValues.sessionToken || formValues.apiKey || '',
          email: formValues.email || undefined,
          bankName: formValues.bankName || undefined,
          otpChallengeId: otpChallengeId || undefined,
          otpCode: otpCode || undefined,
          dailyLimit: Number(dailyLimit || 150000),
          weight: Number(weight || 25),
          isPrimary,
          telegramAlerts,
        }),
      });
      toast(`${selected.name} connected & active in Smart Route!`, 'success');
      onConnected();
      resetAndClose();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Unable to connect cashier', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={resetAndClose}
      title={selected ? `Connect ${selected.name}` : `Connect UPI Cashier (${catalog.length} Supported Apps)`}
      subtitle={
        selected
          ? `${selected.authBadge} · Zero fund holding — payments land directly in your bank`
          : 'Choose any supported UPI merchant app to onboard via OTP, token, Google session, or direct VPA.'
      }
      maxWidth="max-w-3xl"
    >
      {!selected ? (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search PhonePe, Paytm, GPay, BharatPe, FamApp, Slice..."
                className="guru-input pl-9"
              />
            </div>
            <select
              value={filterMethod}
              onChange={(e) => setFilterMethod(e.target.value)}
              className="guru-input sm:w-44"
            >
              <option value="all">All Methods (17)</option>
              <option value="otp">OTP Login</option>
              <option value="token">Merchant Token</option>
              <option value="google_session">Google Session</option>
              <option value="direct_vpa">Direct Bank VPA</option>
              <option value="api_key">API / Seller Key</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[55vh] overflow-y-auto pr-1">
            {filteredCatalog.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSelectedId(item.id);
                  setFormValues({ displayName: `${item.shortName} Counter`, upiId: `merchant${item.defaultVpaSuffix}` });
                  setOtpChallengeId('');
                  setDemoOtp('');
                  setOtpCode('');
                }}
                className="text-left p-3.5 rounded-xl border border-slate-200 dark:border-slate-700/80 hover:border-guru-600 dark:hover:border-cyan-500 bg-white dark:bg-[#071620] hover:shadow-md transition group flex flex-col gap-2"
              >
                <div className="flex items-center gap-3">
                  <MerchantIcon providerId={item.id} size={42} />
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-slate-900 dark:text-white group-hover:text-guru-600 truncate">
                      {item.name}
                    </div>
                    <span className="inline-block mt-0.5 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-cyan-50 text-cyan-700 dark:bg-cyan-950/60 dark:text-cyan-300 border border-cyan-200/70 dark:border-cyan-800">
                      {item.authBadge}
                    </span>
                  </div>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                  {item.tagline}
                </p>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <form onSubmit={handleConnect} className="space-y-5">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setSelectedId(null);
                setOtpChallengeId('');
                setDemoOtp('');
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-guru-600 hover:underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Change Cashier App
            </button>
            <div className="flex items-center gap-2">
              <MerchantIcon providerId={selected.id} size={28} />
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">{selected.authBadge}</span>
            </div>
          </div>

          <div className="rounded-xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200/80 dark:border-sky-800 p-3.5 text-xs text-slate-700 dark:text-slate-300 space-y-1">
            <div className="font-semibold text-sky-900 dark:text-sky-200 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> Onboarding Steps for {selected.name}
            </div>
            <ol className="list-decimal list-inside space-y-0.5 text-[11px]">
              {selected.setupSteps.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {selected.fields.map((field) => (
              <div key={field.key}>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  {field.label} {field.required && <span className="text-rose-500">*</span>}
                </label>
                <input
                  type={field.type}
                  required={field.required}
                  placeholder={field.placeholder}
                  value={formValues[field.key] || ''}
                  onChange={(e) => setFormValues((prev) => ({ ...prev, [field.key]: e.target.value }))}
                  className="guru-input"
                />
                {field.hint && <p className="text-[11px] text-slate-400 mt-1">{field.hint}</p>}
              </div>
            ))}
          </div>

          {selected.supportsOtp && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 space-y-3 bg-slate-50/60 dark:bg-[#07151f]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
                  <Smartphone className="w-4 h-4 text-guru-600" /> OTP Verification
                  {selected.authMethod !== 'otp' && (
                    <span className="text-[10px] font-normal text-slate-500">(optional for {selected.authBadge})</span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleSendOtp}
                  disabled={sendingOtp}
                  className="guru-btn-secondary py-1.5 px-3 text-xs"
                >
                  {sendingOtp ? 'Sending...' : otpChallengeId ? 'Resend OTP' : 'Send OTP'}
                </button>
              </div>

              {demoOtp && (
                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200">
                  <span>
                    Local Sandbox Adapter OTP: <strong className="font-mono text-sm tracking-widest">{demoOtp}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setOtpCode(demoOtp)}
                    className="font-semibold underline"
                  >
                    Auto-fill
                  </button>
                </div>
              )}

              <div>
                <input
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="Enter 6-digit OTP code"
                  maxLength={6}
                  className="guru-input font-mono tracking-[0.25em]"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Daily Collection Limit (INR)
              </label>
              <input
                type="number"
                min={1000}
                value={dailyLimit}
                onChange={(e) => setDailyLimit(e.target.value)}
                className="guru-input"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Smart Route Weight (1–100)
              </label>
              <input
                type="number"
                min={1}
                max={100}
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                className="guru-input"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-5 text-xs text-slate-700 dark:text-slate-300">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={isPrimary} onChange={(e) => setIsPrimary(e.target.checked)} className="rounded border-slate-300 text-guru-600" />
              Set as Primary Cashier
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={telegramAlerts} onChange={(e) => setTelegramAlerts(e.target.checked)} className="rounded border-slate-300 text-guru-600" />
              Enable Telegram Alerts & Expiry Warnings
            </label>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
            <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-500">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" /> Zero plaintext password storage
            </span>
            <div className="flex items-center gap-2">
              <button type="button" onClick={resetAndClose} className="guru-btn-secondary">
                Cancel
              </button>
              <button type="submit" disabled={submitting} className="guru-btn-primary">
                <CheckCircle2 className="w-4 h-4" />
                {submitting ? 'Connecting...' : 'Verify & Activate Cashier'}
              </button>
            </div>
          </div>
        </form>
      )}
    </Modal>
  );
}
