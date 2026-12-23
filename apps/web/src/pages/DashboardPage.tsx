import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowUpRight,
  Banknote,
  CheckCircle2,
  Clock,
  KeyRound,
  Link2,
  Plus,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { RevenueAreaChart } from '../components/Charts';
import { MerchantIcon } from '../components/MerchantIcon';
import { formatDateTime, formatINR, type CashierProviderId, type OrderRecord } from '../types';

interface SummaryResponse {
  kpis: {
    todayVolume: number;
    totalVolume: number;
    successRate: number;
    totalOrders: number;
    successOrders: number;
    pendingOrders: number;
    activeCashiers: number;
    totalCashiers: number;
    walletBalance: number;
    apiRequestsUsed: number;
    apiRequestsFree: number;
    apiAddonCredits: number;
    expiringCashiers: number;
  };
  series: Array<{ label: string; volume: number; count: number }>;
  cashierDistribution: Array<{
    id: string;
    name: string;
    providerId: CashierProviderId;
    color: string;
    todayCollected: number;
    dailyLimit: number;
    isActive: boolean;
    isPrimary: boolean;
  }>;
  recentOrders: OrderRecord[];
  recentLogs: Array<{ id: string; level: string; category: string; message: string; createdAt: string }>;
}

export function DashboardPage() {
  const [days, setDays] = useState(14);
  const [data, setData] = useState<SummaryResponse | null>(null);

  useEffect(() => {
    apiRequest<SummaryResponse>(`/api/dashboard/summary?days=${days}`)
      .then(setData)
      .catch(() => {});
  }, [days]);

  if (!data) {
    return <div className="py-12 text-center text-sm text-slate-500">Loading merchant dashboard...</div>;
  }

  const { kpis } = data;
  const usagePct = Math.min(100, Math.round((kpis.apiRequestsUsed / Math.max(1, kpis.apiRequestsFree)) * 100));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">Dashboard</h1>
          <p className="text-sm text-slate-500 mt-0.5">Real-time UPI collections, Smart Route status &amp; recent settlements</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/payment-links" className="guru-btn-secondary py-2 text-xs">
            <Link2 className="w-3.5 h-3.5" /> New Payment Link
          </Link>
          <Link to="/cashiers" className="guru-btn-primary py-2 text-xs">
            <Plus className="w-3.5 h-3.5" /> Connect Cashier
          </Link>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          { label: "Today's Volume", value: formatINR(kpis.todayVolume), sub: `${kpis.successOrders} paid orders total`, icon: TrendingUp, color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50' },
          { label: 'Total Collected', value: formatINR(kpis.totalVolume), sub: `Success rate ${kpis.successRate}%`, icon: CheckCircle2, color: 'text-guru-600 bg-cyan-50 dark:bg-cyan-950/50' },
          { label: 'Active Cashiers', value: `${kpis.activeCashiers} / ${kpis.totalCashiers}`, sub: kpis.expiringCashiers > 0 ? `${kpis.expiringCashiers} expiring soon` : 'All sessions healthy', icon: Banknote, color: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950/50' },
          { label: 'Wallet Balance', value: formatINR(kpis.walletBalance), sub: `${kpis.apiAddonCredits.toLocaleString('en-IN')} add-on API credits`, icon: Wallet, color: 'text-amber-600 bg-amber-50 dark:bg-amber-950/50' },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="guru-card p-5 flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-slate-500">{card.label}</div>
                <div className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">{card.value}</div>
                <div className="text-[11px] text-slate-500 mt-1">{card.sub}</div>
              </div>
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${card.color}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Chart + Cashier Distribution */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 guru-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-slate-900 dark:text-white">Verified Collection Volume</h2>
              <p className="text-xs text-slate-500">Daily successful UPI orders routed to your accounts</p>
            </div>
            <div className="flex gap-1.5">
              {[7, 14, 30].map((d) => (
                <button
                  key={d}
                  onClick={() => setDays(d)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                    days === d ? 'bg-guru-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {d}d
                </button>
              ))}
            </div>
          </div>
          <RevenueAreaChart data={data.series} />
        </div>

        <div className="lg:col-span-4 guru-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900 dark:text-white">Cashier Load</h2>
            <Link to="/cashiers" className="text-xs font-semibold text-guru-600 hover:underline">Manage</Link>
          </div>
          <div className="space-y-3.5">
            {data.cashierDistribution.map((c) => {
              const pct = Math.min(100, Math.round((c.todayCollected / Math.max(1, c.dailyLimit)) * 100));
              return (
                <div key={c.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <MerchantIcon providerId={c.providerId} size={24} />
                      <span className="font-semibold text-slate-800 dark:text-slate-100 truncate">{c.name}</span>
                      {c.isPrimary && <span className="text-[9px] px-1.5 py-0.5 rounded bg-cyan-100 text-cyan-800 font-bold">PRIMARY</span>}
                    </div>
                    <span className="font-mono text-slate-500 shrink-0">{formatINR(c.todayCollected, 0)}</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div className="h-full rounded-full transition-all" style={{ width: `${Math.max(4, pct)}%`, backgroundColor: c.isActive ? c.color : '#94a3b8' }} />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500 inline-flex items-center gap-1"><KeyRound className="w-3.5 h-3.5" /> Monthly API Quota</span>
              <span className="font-semibold">{kpis.apiRequestsUsed.toLocaleString('en-IN')} / {kpis.apiRequestsFree.toLocaleString('en-IN')}</span>
            </div>
            <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div className="h-full bg-gradient-to-r from-[#0ea5e9] to-[#0282ad]" style={{ width: `${usagePct}%` }} />
            </div>
          </div>
        </div>
      </div>

      {/* Recent Transactions + Live Logs */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 guru-card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <h2 className="font-bold text-slate-900 dark:text-white">Recent Transactions</h2>
            <Link to="/transactions" className="text-xs font-semibold text-guru-600 hover:underline inline-flex items-center gap-0.5">
              View All <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-900/50 text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3">Order ID</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Cashier</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">UTR</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {data.recentOrders.map((o) => (
                  <tr key={o.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <td className="px-4 py-3 font-mono font-semibold text-slate-800 dark:text-slate-100">
                      <Link to={`/pay/${o.token}`} className="hover:text-guru-600 hover:underline">{o.orderId}</Link>
                    </td>
                    <td className="px-4 py-3 font-bold">{formatINR(o.amount)}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{o.cashierName}</td>
                    <td className="px-4 py-3"><StatusBadge status={o.status} /></td>
                    <td className="px-4 py-3 font-mono text-slate-500">{o.utr || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-4 guru-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-guru-600" /> Live Feed
            </h2>
            <Link to="/live-logs" className="text-xs font-semibold text-guru-600 hover:underline">Open Console</Link>
          </div>
          <div className="space-y-2.5">
            {data.recentLogs.map((log) => (
              <div key={log.id} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="uppercase font-bold text-[10px] text-guru-600">{log.category}</span>
                  <span className="text-[10px] text-slate-400 inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {formatDateTime(log.createdAt).split(',')[1] || ''}
                  </span>
                </div>
                <div className="text-slate-700 dark:text-slate-200 leading-snug">{log.message}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    Success: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
    Pending: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
    Failed: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800',
    Timeout: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
    Refunded: 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-800',
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${styles[status] || styles.Pending}`}>
      {status}
    </span>
  );
}
