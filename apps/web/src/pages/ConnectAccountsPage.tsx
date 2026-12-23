import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PlugZap, Search, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../api/client';
import { MerchantIcon } from '../components/MerchantIcon';
import { AddCashierModal } from '../components/AddCashierModal';
import type { CashierCatalogItem, CashierProviderId, ConnectedCashier } from '../types';

export function ConnectAccountsPage() {
  const [catalog, setCatalog] = useState<CashierCatalogItem[]>([]);
  const [connected, setConnected] = useState<ConnectedCashier[]>([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [initialProvider, setInitialProvider] = useState<CashierProviderId | null>(null);

  const load = useCallback(async () => {
    const res = await apiRequest<{ catalog: CashierCatalogItem[]; connected: ConnectedCashier[] }>('/api/cashiers');
    setCatalog(res.catalog);
    setConnected(res.connected);
  }, []);

  useEffect(() => { void load(); }, [load]);

  const countByProvider = (id: CashierProviderId) => connected.filter((c) => c.providerId === id).length;

  const filtered = catalog.filter((item) => {
    if (filter !== 'all' && item.authMethod !== filter) return false;
    if (search && !item.name.toLowerCase().includes(search.toLowerCase()) && !item.tagline.toLowerCase().includes(search.toLowerCase())) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">Connect Accounts</h1>
          <p className="text-sm text-slate-500">All {catalog.length} supported UPI merchant apps — OTP login, Merchant Token, Google Session, Direct VPA &amp; API Key</p>
        </div>
        <Link to="/cashiers" className="guru-btn-secondary py-2 text-xs">
          Manage {connected.length} Connected Cashiers
        </Link>
      </div>

      <div className="guru-card p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search all 17 cashiers..." className="guru-input pl-9" />
        </div>
        <select value={filter} onChange={(e) => setFilter(e.target.value)} className="guru-input sm:w-48">
          <option value="all">All Auth Methods</option>
          <option value="otp">OTP Login</option>
          <option value="token">Merchant Token</option>
          <option value="google_session">Google Session</option>
          <option value="direct_vpa">Direct Bank VPA</option>
          <option value="api_key">API / Seller Key</option>
        </select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filtered.map((item) => {
          const cnt = countByProvider(item.id);
          return (
            <div key={item.id} className="guru-card p-5 flex flex-col gap-3 hover:border-guru-600 transition">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <MerchantIcon providerId={item.id} size={46} />
                  <div className="min-w-0">
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white leading-tight">{item.name}</h3>
                    <span className="inline-block mt-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-50 dark:bg-cyan-950/60 text-cyan-700 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800">
                      {item.authBadge}
                    </span>
                  </div>
                </div>
                {cnt > 0 && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                    {cnt} linked
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 flex-1 leading-relaxed">{item.tagline}</p>
              <button
                onClick={() => {
                  setInitialProvider(item.id);
                  setModalOpen(true);
                }}
                className="guru-btn-primary py-2 text-xs w-full"
              >
                <PlugZap className="w-3.5 h-3.5" /> {cnt > 0 ? 'Add Another Account' : 'Connect Now'}
              </button>
            </div>
          );
        })}
      </div>

      <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 p-4 flex items-center gap-3 text-xs text-emerald-900 dark:text-emerald-200">
        <ShieldCheck className="w-5 h-5 shrink-0" />
        <span>All 17 cashiers use deterministic local onboarding verification out of the box (no external merchant secrets required).</span>
      </div>

      <AddCashierModal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setInitialProvider(null); }}
        catalog={catalog}
        initialProviderId={initialProvider}
        onConnected={() => void load()}
      />
    </div>
  );
}
