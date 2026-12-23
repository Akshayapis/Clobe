import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Wallet, Zap } from 'lucide-react';
import { apiRequest } from '../api/client';
import { formatINR } from '../types';

export function RechargePortalPage() {
  const [balance, setBalance] = useState(0);
  const [operators, setOperators] = useState<Array<{ id: string; name: string; service: string; commissionPct: number; color: string; shortCode: string }>>([]);

  useEffect(() => {
    apiRequest<{ walletBalance: number; operators: typeof operators }>('/api/recharge/catalog')
      .then((res) => {
        setBalance(res.walletBalance);
        setOperators(res.operators);
      })
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div className="rounded-3xl guru-sidebar-bg text-white p-8 flex flex-wrap items-center justify-between gap-6 border border-cyan-500/20 shadow-xl">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-bold text-cyan-300 uppercase tracking-widest">
            <ExternalLink className="w-3.5 h-3.5" /> White-Label Sub-Portal
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold">GuruRecharge Portal</h1>
          <p className="text-sm text-slate-300 max-w-xl">
            Unified recharge &amp; utility commission console powered by your GuruPay wallet balance.
          </p>
        </div>
        <div className="space-y-3 text-right">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 border border-white/15 font-bold">
            <Wallet className="w-4 h-4 text-emerald-400" /> {formatINR(balance)}
          </div>
          <div className="flex gap-2 justify-end">
            <Link to="/gururecharge/new" className="guru-btn-primary text-xs"><Zap className="w-3.5 h-3.5" /> Launch Recharge</Link>
            <Link to="/dashboard" className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white/10 text-xs hover:bg-white/20">
              <ArrowLeft className="w-3.5 h-3.5" /> Gateway
            </Link>
          </div>
        </div>
      </div>

      <div className="guru-card p-6 space-y-4">
        <h2 className="font-bold text-lg text-slate-900 dark:text-white">Operator Commission Structure</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {operators.map((op) => (
            <div key={op.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl text-white text-[10px] font-black flex items-center justify-center shrink-0" style={{ backgroundColor: op.color }}>
                  {op.shortCode}
                </div>
                <div className="min-w-0">
                  <div className="font-bold text-sm truncate">{op.name}</div>
                  <div className="text-[11px] uppercase text-slate-400">{op.service}</div>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 font-bold text-xs shrink-0">
                {op.commissionPct}%
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
