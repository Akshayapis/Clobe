import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { CheckCircle2, Clock, Copy, Phone, ShieldCheck, XCircle } from 'lucide-react';
import { apiRequest } from '../api/client';
import { QrCode } from '../components/QrCode';
import { copyText, formatINR, type CheckoutBranding } from '../types';
import { useToast } from '../components/Toast';

interface CheckoutData {
  order: {
    id: string;
    token: string;
    orderId: string;
    amount: number;
    routedAmount: number;
    status: 'Pending' | 'Success' | 'Failed' | 'Timeout' | 'Refunded';
    utr: string;
    remark: string;
    upiUri: string;
    upiVpa: string;
    cashierName: string;
    successUrl: string;
    failedUrl: string;
    timeoutUrl: string;
    expiresAt: string;
    mode: string;
  };
  branding: CheckoutBranding;
  hideGuruPayBadge: boolean;
}

export function CheckoutPage() {
  const { token } = useParams();
  const { toast } = useToast();
  const [data, setData] = useState<CheckoutData | null>(null);
  const [error, setError] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(600);
  const [redirectCountdown, setRedirectCountdown] = useState<number | null>(null);
  const [customUtr, setCustomUtr] = useState('');
  const [busy, setBusy] = useState(false);

  const loadOrder = useCallback(async () => {
    if (!token) return;
    try {
      const res = await apiRequest<CheckoutData>(`/api/checkout/order/${token}`);
      setData(res);
      const diff = Math.max(0, Math.floor((new Date(res.order.expiresAt).getTime() - Date.now()) / 1000));
      setSecondsLeft(diff);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment order not found.');
    }
  }, [token]);

  useEffect(() => {
    void loadOrder();
    const poll = setInterval(() => void loadOrder(), 5000);
    return () => clearInterval(poll);
  }, [loadOrder]);

  useEffect(() => {
    const tick = setInterval(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(tick);
  }, []);

  useEffect(() => {
    if (!data || data.order.status === 'Pending') return;
    const targetUrl =
      data.order.status === 'Success'
        ? data.order.successUrl
        : data.order.status === 'Timeout'
          ? data.order.timeoutUrl
          : data.order.failedUrl;
    if (!targetUrl) return;
    setRedirectCountdown(5);
    const iv = setInterval(() => {
      setRedirectCountdown((c) => {
        if (c === null || c <= 1) {
          clearInterval(iv);
          const sep = targetUrl.includes('?') ? '&' : '?';
          const statusParam = data.order.status.toLowerCase();
          const dest = `${targetUrl}${sep}status=${statusParam}&order_id=${encodeURIComponent(data.order.orderId)}${data.order.utr ? `&utr=${encodeURIComponent(data.order.utr)}` : ''}`;
          window.location.href = dest;
          return 0;
        }
        return c - 1;
      });
    }, 1000);
    return () => clearInterval(iv);
  }, [data]);

  const simulate = async (outcome: 'Success' | 'Failed' | 'Timeout') => {
    if (!token) return;
    setBusy(true);
    try {
      await apiRequest(`/api/checkout/order/${token}/simulate`, {
        method: 'POST',
        body: JSON.stringify({ outcome, utr: customUtr.trim() || undefined }),
      });
      await loadOrder();
      toast(`Order marked ${outcome}! Webhook & SoundBox dispatched.`, outcome === 'Success' ? 'success' : 'warn');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Simulation failed', 'error');
    } finally {
      setBusy(false);
    }
  };

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#f3f8fb]">
        <div className="guru-card p-8 max-w-md text-center space-y-3">
          <XCircle className="w-12 h-12 text-rose-500 mx-auto" />
          <h2 className="text-xl font-bold">Checkout Unavailable</h2>
          <p className="text-sm text-slate-500">{error}</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f3f8fb] text-sm text-slate-500">
        Loading secure checkout...
      </div>
    );
  }

  const { order, branding, hideGuruPayBadge } = data;
  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');
  const logoPx = branding.logoSize === 'large' ? 54 : branding.logoSize === 'small' ? 32 : 42;

  return (
    <div className="min-h-screen bg-[#f0f6f9] flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
        {/* Merchant Header */}
        <div className="p-5 text-white flex items-center justify-between gap-3" style={{ backgroundColor: branding.themeColor || '#0282AD' }}>
          <div className="flex items-center gap-3 min-w-0">
            <div className="rounded-xl bg-white/15 overflow-hidden shrink-0" style={{ width: logoPx, height: logoPx }}>
              <img src={branding.logoUrl || '/assets/guru-logo.png'} alt={branding.companyName} className="w-full h-full object-cover" />
            </div>
            <div className="min-w-0">
              <div className="font-bold truncate">{branding.companyName}</div>
              <div className="text-xs opacity-85 font-mono truncate">{order.orderId}</div>
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="text-[10px] uppercase opacity-80">Amount</div>
            <div className="text-xl font-extrabold">{formatINR(order.routedAmount)}</div>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 space-y-5">
          {order.status === 'Pending' ? (
            <>
              <div className="flex items-center justify-between text-xs bg-slate-50 rounded-xl px-3.5 py-2.5 border border-slate-200">
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-600">
                  <Clock className="w-4 h-4 text-amber-500" /> Expires in <span className="font-mono text-slate-900">{mm}:{ss}</span>
                </span>
                <span className="text-emerald-700 font-semibold">{order.cashierName}</span>
              </div>

              {branding.showQrCode && (
                <div className="flex flex-col items-center gap-2">
                  <QrCode value={order.upiUri} size={196} />
                  <div className="text-xs text-slate-500">Scan with any UPI app to pay directly</div>
                  <button
                    onClick={async () => {
                      await copyText(order.upiVpa);
                      toast('UPI ID copied!', 'success');
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 px-3 py-1 rounded-full transition"
                  >
                    {order.upiVpa} <Copy className="w-3 h-3" />
                  </button>
                </div>
              )}

              {branding.showUpiApps && (
                <div className="space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Pay via UPI App</div>
                  <div className="grid grid-cols-2 gap-2">
                    {branding.enabledIntentApps.map((app) => (
                      <a
                        key={app}
                        href={order.upiUri}
                        className="text-center py-2.5 px-3 rounded-xl border border-slate-200 hover:border-cyan-500 text-xs font-bold text-slate-700 hover:bg-cyan-50/40 transition"
                      >
                        Pay with {app}
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Local Sandbox Simulator */}
              <div className="rounded-2xl border border-dashed border-cyan-400/70 bg-cyan-50/50 p-4 space-y-3">
                <div className="text-xs font-bold text-cyan-900 flex items-center justify-between">
                  <span>Sandbox / Local Verification Simulator</span>
                  <span className="uppercase text-[10px] px-1.5 py-0.5 rounded bg-cyan-200/70">{order.mode}</span>
                </div>
                <input
                  value={customUtr}
                  onChange={(e) => setCustomUtr(e.target.value)}
                  placeholder="Optional UTR (leave blank for auto-generated)"
                  className="guru-input text-xs font-mono py-2"
                />
                <div className="grid grid-cols-3 gap-2">
                  <button disabled={busy} onClick={() => simulate('Success')} className="py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition disabled:opacity-50">
                    Simulate Paid
                  </button>
                  <button disabled={busy} onClick={() => simulate('Failed')} className="py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition disabled:opacity-50">
                    Simulate Fail
                  </button>
                  <button disabled={busy} onClick={() => simulate('Timeout')} className="py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold transition disabled:opacity-50">
                    Timeout
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="py-6 text-center space-y-4">
              {order.status === 'Success' ? (
                <CheckCircle2 className="w-16 h-16 text-emerald-500 mx-auto" />
              ) : (
                <XCircle className="w-16 h-16 text-rose-500 mx-auto" />
              )}
              <div>
                <h2 className="text-2xl font-extrabold text-slate-900">
                  {order.status === 'Success' ? 'Payment Verified!' : `Payment ${order.status}`}
                </h2>
                <p className="text-sm text-slate-500 mt-1">
                  {order.orderId} · {formatINR(order.amount)}
                </p>
                {order.utr && (
                  <p className="mt-2 inline-block px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 font-mono text-xs font-bold border border-emerald-200">
                    UTR: {order.utr}
                  </p>
                )}
              </div>
              {redirectCountdown !== null && (
                <p className="text-xs text-slate-500">Redirecting back to merchant in {redirectCountdown}s...</p>
              )}
            </div>
          )}

          {/* Footer */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1">
              <Phone className="w-3 h-3" /> {branding.supportNumber || 'Support'}
            </span>
            {!hideGuruPayBadge && (
              <span className="inline-flex items-center gap-1 font-semibold text-guru-600">
                <ShieldCheck className="w-3.5 h-3.5" /> Secured by GuruPay
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
