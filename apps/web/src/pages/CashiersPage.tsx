import { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  Plus,
  Power,
  RefreshCw,
  Shuffle,
  Star,
  Trash2,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { MerchantIcon } from '../components/MerchantIcon';
import { AddCashierModal } from '../components/AddCashierModal';
import { useToast } from '../components/Toast';
import { formatDateTime, formatINR, type CashierCatalogItem, type ConnectedCashier } from '../types';

export function CashiersPage() {
  const { toast } = useToast();
  const [catalog, setCatalog] = useState<CashierCatalogItem[]>([]);
  const [connected, setConnected] = useState<ConnectedCashier[]>([]);
  const [routingMode, setRoutingMode] = useState<'round_robin' | 'least_load' | 'priority' | 'failover'>('round_robin');
  const [clashAvoidance, setClashAvoidance] = useState(true);
  const [paymentWindow, setPaymentWindow] = useState(10);
  const [limits, setLimits] = useState<{ planName: string; differentMerchantsLimit: number; connectedDifferent: number; connectedTotal: number } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [simAmount, setSimAmount] = useState('499');
  const [simResult, setSimResult] = useState<{ name: string; routedAmount: number; reason: string } | null>(null);

  const load = useCallback(async () => {
    const res = await apiRequest<{
      catalog: CashierCatalogItem[];
      connected: ConnectedCashier[];
      routing: { mode: typeof routingMode; clashAvoidanceEnabled: boolean; paymentWindowMinutes: number };
      limits: typeof limits;
    }>('/api/cashiers');
    setCatalog(res.catalog);
    setConnected(res.connected);
    setRoutingMode(res.routing.mode);
    setClashAvoidance(res.routing.clashAvoidanceEnabled);
    setPaymentWindow(res.routing.paymentWindowMinutes);
    setLimits(res.limits);
  }, []);

  useEffect(() => { void load(); }, [load]);

  const toggleActive = async (c: ConnectedCashier) => {
    await apiRequest(`/api/cashiers/${c.id}`, { method: 'PATCH', body: JSON.stringify({ isActive: !c.isActive }) });
    toast(`${c.displayName} ${!c.isActive ? 'activated' : 'paused'}`, 'success');
    await load();
  };

  const makePrimary = async (c: ConnectedCashier) => {
    await apiRequest(`/api/cashiers/${c.id}`, { method: 'PATCH', body: JSON.stringify({ isPrimary: true }) });
    toast(`${c.displayName} set as primary cashier`, 'success');
    await load();
  };

  const refreshCashier = async (c: ConnectedCashier) => {
    await apiRequest(`/api/cashiers/${c.id}/refresh`, { method: 'POST' });
    toast(`${c.displayName} session verified & extended 30 days!`, 'success');
    await load();
  };

  const removeCashier = async (c: ConnectedCashier) => {
    await apiRequest(`/api/cashiers/${c.id}`, { method: 'DELETE' });
    toast(`Disconnected ${c.displayName}`, 'info');
    await load();
  };

  const saveRouting = async () => {
    await apiRequest('/api/cashiers/routing', {
      method: 'PUT',
      body: JSON.stringify({
        routingMode,
        clashAvoidanceEnabled: clashAvoidance,
        paymentWindowMinutes: Number(paymentWindow),
      }),
    });
    toast('Smart Route policy saved!', 'success');
  };

  const runSimulation = async () => {
    const res = await apiRequest<{ selectedCashier: ConnectedCashier | null; routedAmount: number; reason: string }>('/api/cashiers/simulate-route', {
      method: 'POST',
      body: JSON.stringify({ amount: Number(simAmount) }),
    });
    setSimResult({
      name: res.selectedCashier?.displayName || 'Fallback Sandbox VPA',
      routedAmount: res.routedAmount,
      reason: res.reason,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">My Cashiers</h1>
          <p className="text-sm text-slate-500">
            Smart Cashier Routing Console · {limits ? `${limits.connectedDifferent}/${limits.differentMerchantsLimit} apps · ${limits.connectedTotal} total (${limits.planName} Plan)` : ''}
          </p>
        </div>
        <button onClick={() => setModalOpen(true)} className="guru-btn-primary">
          <Plus className="w-4 h-4" /> Connect New Cashier (17 Apps)
        </button>
      </div>

      {/* Routing Console + Simulator */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 guru-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900 dark:text-white inline-flex items-center gap-2">
              <Shuffle className="w-4 h-4 text-guru-600" /> Smart Route Policy
            </h2>
            <button onClick={saveRouting} className="guru-btn-primary py-1.5 px-3 text-xs">Save Policy</button>
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Routing Mode</label>
              <select value={routingMode} onChange={(e) => setRoutingMode(e.target.value as typeof routingMode)} className="guru-input text-xs">
                <option value="round_robin">Round-robin (Default)</option>
                <option value="least_load">Least Load %</option>
                <option value="priority">Priority Order</option>
                <option value="failover">Primary Failover</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Payment Window (min)</label>
              <input type="number" min={2} max={60} value={paymentWindow} onChange={(e) => setPaymentWindow(Number(e.target.value))} className="guru-input text-xs" />
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold pt-5 cursor-pointer">
              <input type="checkbox" checked={clashAvoidance} onChange={(e) => setClashAvoidance(e.target.checked)} className="rounded text-guru-600" />
              Same-Amount Clash Avoidance
            </label>
          </div>
        </div>

        <div className="lg:col-span-4 rounded-2xl bg-[#071822] text-white p-5 border border-cyan-500/25 space-y-3">
          <h3 className="font-bold text-sm text-cyan-300">Route Simulator</h3>
          <div className="flex gap-2">
            <input type="number" value={simAmount} onChange={(e) => setSimAmount(e.target.value)} className="flex-1 rounded-xl bg-white/10 border border-white/15 px-3 py-2 text-sm text-white" />
            <button onClick={runSimulation} className="guru-btn-primary py-2 text-xs">Test</button>
          </div>
          {simResult && (
            <div className="text-xs bg-white/5 rounded-xl p-3 space-y-1 border border-white/10">
              <div className="font-bold text-emerald-300">→ {simResult.name} ({formatINR(simResult.routedAmount, 2)})</div>
              <div className="text-slate-300">{simResult.reason}</div>
            </div>
          )}
        </div>
      </div>

      {/* Connected Cashiers Grid */}
      <div className="grid md:grid-cols-2 gap-4">
        {connected.map((c) => {
          const pct = Math.min(100, Math.round((c.todayCollected / Math.max(1, c.dailyLimit)) * 100));
          return (
            <div key={c.id} className={`guru-card p-5 space-y-4 ${c.isPrimary ? 'ring-2 ring-guru-600' : ''}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <MerchantIcon providerId={c.providerId} size={46} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-slate-900 dark:text-white truncate">{c.displayName}</h3>
                      {c.isPrimary && <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-100 text-cyan-800">Primary</span>}
                    </div>
                    <div className="text-xs font-mono text-slate-500 truncate">{c.upiId}</div>
                    <div className="text-[11px] text-slate-400">MID: {c.merchantId} · {c.authMethod.toUpperCase()}</div>
                  </div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                    !c.isActive
                      ? 'bg-slate-100 text-slate-500 border-slate-200'
                      : c.status === 'expiring_soon'
                        ? 'bg-amber-50 text-amber-700 border-amber-200'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  }`}
                >
                  {!c.isActive ? 'Paused' : c.status === 'expiring_soon' ? 'Expiring Soon' : 'Active'}
                </span>
              </div>

              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Today: <strong>{formatINR(c.todayCollected)}</strong> ({c.todayOrderCount} orders)</span>
                  <span className="font-mono text-slate-500">Cap {formatINR(c.dailyLimit, 0)} ({pct}%)</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-[#0ea5e9] to-[#0282ad]" style={{ width: `${Math.max(3, pct)}%` }} />
                </div>
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>Success rate: {c.successRate}% · Total {formatINR(c.totalCollected, 0)}</span>
                  <span>Expires: {formatDateTime(c.sessionExpiresAt).split(',')[0]}</span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
                <button onClick={() => toggleActive(c)} className="guru-btn-secondary py-1.5 px-2.5 text-xs">
                  <Power className="w-3.5 h-3.5" /> {c.isActive ? 'Pause' : 'Enable'}
                </button>
                {!c.isPrimary && (
                  <button onClick={() => makePrimary(c)} className="guru-btn-secondary py-1.5 px-2.5 text-xs">
                    <Star className="w-3.5 h-3.5" /> Make Primary
                  </button>
                )}
                <button onClick={() => refreshCashier(c)} className="guru-btn-secondary py-1.5 px-2.5 text-xs">
                  <RefreshCw className="w-3.5 h-3.5" /> Refresh OTP/Token
                </button>
                <span className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] border ${c.telegramAlerts ? 'border-cyan-200 text-cyan-700 bg-cyan-50' : 'border-slate-200 text-slate-400'}`}>
                  <Bell className="w-3 h-3" /> {c.telegramAlerts ? 'TG On' : 'TG Off'}
                </span>
                <button onClick={() => removeCashier(c)} className="ml-auto guru-btn-secondary py-1.5 px-2.5 text-xs text-rose-500">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Supported Catalog Strip */}
      <div className="guru-card p-5 space-y-3">
        <div className="text-sm font-bold text-slate-900 dark:text-white">
          All {catalog.length} Supported Cashier Integrations (tap any app to add)
        </div>
        <div className="flex flex-wrap gap-2">
          {catalog.map((item) => (
            <button
              key={item.id}
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 hover:border-guru-600 text-xs font-medium transition"
            >
              <MerchantIcon providerId={item.id} size={22} />
              <span>{item.shortName}</span>
            </button>
          ))}
        </div>
      </div>

      <AddCashierModal open={modalOpen} onClose={() => setModalOpen(false)} catalog={catalog} onConnected={() => void load()} />
    </div>
  );
}
