import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Layers, ShieldAlert, X } from 'lucide-react';
import { apiRequest } from '../api/client';
import { MerchantIcon } from '../components/MerchantIcon';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { formatDateTime, formatINR, type SubscriptionPlan } from '../types';

interface SubResponse {
  plans: SubscriptionPlan[];
  currentPlan: SubscriptionPlan;
  subscriptionStatus: string;
  subscriptionBilling: 'monthly' | '48-month';
  subscriptionRenewAt: string | null;
  walletBalance: number;
  usage: {
    apiRequestsUsed: number;
    differentMerchantsConnected: number;
    totalCashiersConnected: number;
    staticPaylinksUsed: number;
  };
  invoices: Array<{ id: string; planName: string; billing: string; amount: number; status: string; paymentMethod: string; createdAt: string }>;
}

/**
 * Pixel-faithful to Screenshot 4: dark circular layers badge, serif heading,
 * horizontal cyan divider, Premium card with merchant icons grid, disabled strikethrough features,
 * Intent badges [Paytm] [MobiKwik], plus all 9 plans & invoices!
 */
export function SubscriptionPage() {
  const { refreshUser } = useAuth();
  const { toast } = useToast();
  const [data, setData] = useState<SubResponse | null>(null);
  const [billing, setBilling] = useState<'48-month' | 'monthly'>('48-month');
  const [activatingId, setActivatingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await apiRequest<SubResponse>('/api/billing/subscriptions');
    setData(res);
  }, []);

  useEffect(() => { void load(); }, [load]);

  const activate = async (planId: string, paymentMethod: 'demo_upi' | 'wallet') => {
    setActivatingId(planId);
    try {
      await apiRequest('/api/billing/subscriptions/activate', {
        method: 'POST',
        body: JSON.stringify({ planId, billing, paymentMethod }),
      });
      await refreshUser();
      await load();
      toast('Subscription plan activated!', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Activation failed', 'error');
    } finally {
      setActivatingId(null);
    }
  };

  if (!data) return <div className="py-12 text-center text-sm text-slate-500">Loading subscription plans...</div>;

  return (
    <div className="space-y-7">
      {/* Header matching Screenshot 4 */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-full bg-[#091c28] text-white flex items-center justify-center shadow-md shrink-0">
              <Layers className="w-5 h-5" />
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0b1f2c] dark:text-white tracking-tight">
              Subscription Plans
            </h1>
          </div>
          <Link to="/subscription-required" className="guru-btn-secondary py-2 text-xs">
            <ShieldAlert className="w-3.5 h-3.5 text-guru-600" /> Preview Gate Screen
          </Link>
        </div>
        <p className="text-slate-500 dark:text-slate-300 text-sm sm:text-base max-w-2xl">
          Upgrade or switch plans at any time — orders and links are auto-allocated the moment payment clears
        </p>
        <div className="h-[2px] w-full bg-gradient-to-r from-[#1aa1d1] via-[#59c3e6] to-[#d9f0f8] rounded-full mt-3" />
      </div>

      {/* Current plan usage + billing switch */}
      <div className="guru-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-6 text-xs">
          <div>
            <div className="text-slate-400">Current Plan</div>
            <div className="font-extrabold text-lg text-guru-600">{data.currentPlan.name}</div>
          </div>
          <div>
            <div className="text-slate-400">API Quota</div>
            <div className="font-bold text-base">{data.usage.apiRequestsUsed.toLocaleString('en-IN')} / {data.currentPlan.apiRequestsFree.toLocaleString('en-IN')}</div>
          </div>
          <div>
            <div className="text-slate-400">Connected Apps</div>
            <div className="font-bold text-base">{data.usage.differentMerchantsConnected} / {data.currentPlan.differentMerchantsLimit}</div>
          </div>
          <div>
            <div className="text-slate-400">Wallet</div>
            <div className="font-bold text-base text-emerald-600">{formatINR(data.walletBalance)}</div>
          </div>
        </div>
        <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 p-1 bg-slate-50 dark:bg-slate-900">
          <button onClick={() => setBilling('48-month')} className={`px-3 py-1.5 rounded-lg text-xs font-bold ${billing === '48-month' ? 'bg-guru-600 text-white' : 'text-slate-500'}`}>48-Month Promo</button>
          <button onClick={() => setBilling('monthly')} className={`px-3 py-1.5 rounded-lg text-xs font-bold ${billing === 'monthly' ? 'bg-guru-600 text-white' : 'text-slate-500'}`}>Monthly</button>
        </div>
      </div>

      {/* Plans Grid (matching Screenshot 4 card structure!) */}
      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
        {data.plans.map((p) => {
          const isCurrent = p.id === data.currentPlan.id && data.subscriptionStatus === 'active';
          const price = billing === 'monthly' && p.monthlyPrice > 0 ? Math.round(p.monthlyPrice * 1.15) : p.longTermMonthlyPrice;

          return (
            <div
              key={p.id}
              className={`rounded-3xl bg-white dark:bg-[#0a1d29] border-t-4 border border-[#d6ecf4] dark:border-slate-800 shadow-[0_6px_26px_rgba(2,130,173,0.08)] p-6 flex flex-col gap-5 relative ${
                p.recommended ? 'border-t-[#0d8eb8] ring-2 ring-guru-600/40' : 'border-t-[#4fb7d9]'
              }`}
            >
              {p.recommended && (
                <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-[#0282ad] text-white text-[10px] font-bold tracking-wider uppercase shadow">
                  Recommended
                </span>
              )}

              <div className="text-center space-y-1">
                <h2 className="text-xl font-bold text-[#0b1f2c] dark:text-white">{p.name}</h2>
                <div className="flex items-baseline justify-center gap-0.5">
                  <span className="text-3xl font-extrabold text-[#0b1f2c] dark:text-white">{formatINR(price, 0)}</span>
                  <span className="text-sm text-slate-500">/month</span>
                </div>
                <p className="text-xs italic text-slate-400">
                  {billing === '48-month' ? p.longTermLabel : 'Standard monthly billing'}
                </p>
              </div>

              <div className="space-y-3 text-sm flex-1">
                <div className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-md bg-cyan-50 text-guru-600 flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </span>
                  <span className="text-slate-700 dark:text-slate-200 leading-snug">{p.apiRequestsLabel}</span>
                </div>

                <div className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-md bg-cyan-50 text-guru-600 flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </span>
                  <span className="text-slate-700 dark:text-slate-200">Connect {p.differentMerchantsLimit} Different Merchants</span>
                </div>

                <div className="space-y-2">
                  <div className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-md bg-cyan-50 text-guru-600 flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </span>
                    <span className="text-slate-700 dark:text-slate-200">Supported Merchants:</span>
                  </div>
                  <div className="grid grid-cols-5 sm:grid-cols-6 gap-2 pl-7">
                    {p.supportedMerchants.slice(0, 12).map((mid) => (
                      <div key={mid} className="p-1 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-[#07151f] flex items-center justify-center shadow-sm" title={mid}>
                        <MerchantIcon providerId={mid} size={28} />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Feature flags with exact strikethrough styling matching Screenshot 4 */}
                {[
                  { label: 'GuruPay Gateway App Support & Login', ok: p.appSupport },
                  { label: 'Access Smart Route', ok: p.smartRoute },
                  { label: '🚀 1000+ UPI Apps Supported', ok: p.thousandUpiApps },
                  { label: p.sameMerchantLabel, ok: p.sameMerchantLimit !== 1 || p.id !== 'premium' },
                ].map((row) => (
                  <div key={row.label} className="flex items-center gap-2.5">
                    {row.ok ? (
                      <span className="w-5 h-5 rounded-md bg-cyan-50 text-guru-600 flex items-center justify-center shrink-0">
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </span>
                    ) : (
                      <span className="w-5 h-5 rounded-md bg-slate-100 text-slate-400 flex items-center justify-center shrink-0">
                        <X className="w-3.5 h-3.5" />
                      </span>
                    )}
                    <span className={row.ok ? 'text-slate-700 dark:text-slate-200' : 'text-slate-400 line-through'}>
                      {row.label}
                    </span>
                  </div>
                ))}

                {/* Intent Pill Row */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="w-5 h-5 rounded-md bg-cyan-50 text-guru-600 flex items-center justify-center shrink-0">
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </span>
                  <span className="text-slate-700 dark:text-slate-200">Intent:</span>
                  {p.intentApps.map((app) => (
                    <span
                      key={app}
                      className={`px-2.5 py-0.5 rounded-md text-xs font-bold text-white ${
                        app === 'Paytm' ? 'bg-[#00baf2]' : app === 'MobiKwik' ? 'bg-[#2563eb]' : 'bg-[#0282ad]'
                      }`}
                    >
                      {app}
                    </span>
                  ))}
                </div>

                <div className="flex items-center gap-2.5">
                  {p.extensionSupport ? (
                    <span className="w-5 h-5 rounded-md bg-cyan-50 text-guru-600 flex items-center justify-center shrink-0">
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </span>
                  ) : (
                    <span className="w-5 h-5 rounded-md bg-slate-100 text-slate-400 flex items-center justify-center shrink-0">
                      <X className="w-3.5 h-3.5" />
                    </span>
                  )}
                  <span className={p.extensionSupport ? 'text-slate-700 dark:text-slate-200' : 'text-slate-400 line-through'}>
                    Extension Support
                  </span>
                </div>
              </div>

              <div className="pt-2 space-y-2">
                {isCurrent ? (
                  <button disabled className="w-full py-2.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-sm">
                    Active Current Plan
                  </button>
                ) : (
                  <div className="flex gap-2">
                    <button
                      disabled={activatingId === p.id}
                      onClick={() => activate(p.id, 'demo_upi')}
                      className="guru-btn-primary flex-1 py-2.5 text-xs"
                    >
                      {activatingId === p.id ? 'Activating...' : price === 0 ? 'Switch Free' : 'Subscribe (Demo UPI)'}
                    </button>
                    {price > 0 && (
                      <button
                        disabled={activatingId === p.id}
                        onClick={() => activate(p.id, 'wallet')}
                        className="guru-btn-secondary py-2.5 px-3 text-xs"
                      >
                        Wallet
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Invoices */}
      <div className="guru-card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 font-bold text-sm">Billing Invoices</div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-900/50 text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Invoice</th>
                <th className="px-4 py-3">Plan</th>
                <th className="px-4 py-3">Cycle</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.invoices.map((inv) => (
                <tr key={inv.id}>
                  <td className="px-4 py-3 font-mono font-semibold">{inv.id}</td>
                  <td className="px-4 py-3 font-bold">{inv.planName}</td>
                  <td className="px-4 py-3 uppercase text-slate-500">{inv.billing}</td>
                  <td className="px-4 py-3 font-bold">{formatINR(inv.amount)}</td>
                  <td className="px-4 py-3 uppercase text-slate-500">{inv.paymentMethod}</td>
                  <td className="px-4 py-3 text-slate-500">{formatDateTime(inv.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
