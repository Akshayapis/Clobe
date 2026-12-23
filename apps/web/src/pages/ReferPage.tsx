import { useCallback, useEffect, useState } from 'react';
import { Copy, Gift, Wallet } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useToast } from '../components/Toast';
import { copyText, formatDateTime, formatINR } from '../types';

interface RefResponse {
  referralCode: string;
  commissionRatePct: number;
  stats: { totalSignups: number; claimable: number; totalClaimed: number };
  referrals: Array<{ id: string; referredName: string; referredMobileMasked: string; planName: string; commissionAmount: number; status: string; createdAt: string }>;
}

export function ReferPage() {
  const { toast } = useToast();
  const [data, setData] = useState<RefResponse | null>(null);

  const load = useCallback(async () => {
    setData(await apiRequest<RefResponse>('/api/billing/referrals'));
  }, []);

  useEffect(() => { void load(); }, [load]);

  const claim = async () => {
    try {
      const res = await apiRequest<{ claimedAmount: number }>('/api/billing/referrals/claim', { method: 'POST' });
      toast(`Claimed ${formatINR(res.claimedAmount)} to your wallet!`, 'success');
      await load();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Nothing to claim', 'warn');
    }
  };

  if (!data) return <div className="py-12 text-center text-sm text-slate-500">Loading referrals...</div>;
  const inviteLink = `${window.location.origin}/auth/register?ref=${data.referralCode}`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          Refer to Earn <Gift className="w-6 h-6 text-amber-500" />
        </h1>
        <p className="text-sm text-slate-500">Earn {data.commissionRatePct}% recurring commission whenever merchants subscribe using your invite code</p>
      </div>

      <div className="guru-card p-6 bg-gradient-to-r from-[#fff7ed] via-white to-[#f0f9ff] dark:from-[#1f1608] dark:via-[#0a1d29] dark:to-[#071f2e] flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-bold uppercase tracking-wider text-amber-600">Your Referral Code</div>
          <div className="text-2xl font-mono font-extrabold tracking-widest text-slate-900 dark:text-white">{data.referralCode}</div>
          <div className="text-xs font-mono text-slate-500">{inviteLink}</div>
        </div>
        <div className="flex gap-2">
          <button onClick={async () => { await copyText(inviteLink); toast('Invite link copied!', 'success'); }} className="guru-btn-primary">
            <Copy className="w-4 h-4" /> Copy Invite Link
          </button>
          <button disabled={data.stats.claimable <= 0} onClick={claim} className="guru-btn-secondary">
            <Wallet className="w-4 h-4 text-emerald-600" /> Claim {formatINR(data.stats.claimable)}
          </button>
        </div>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <div className="guru-card p-5"><div className="text-xs text-slate-500">Total Referrals</div><div className="text-3xl font-extrabold mt-1">{data.stats.totalSignups}</div></div>
        <div className="guru-card p-5"><div className="text-xs text-slate-500">Claimable Commission</div><div className="text-3xl font-extrabold text-amber-600 mt-1">{formatINR(data.stats.claimable)}</div></div>
        <div className="guru-card p-5"><div className="text-xs text-slate-500">Total Earned</div><div className="text-3xl font-extrabold text-emerald-600 mt-1">{formatINR(data.stats.totalClaimed)}</div></div>
      </div>

      <div className="guru-card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 font-bold text-sm">Referred Merchants</div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-900/50 text-slate-500 uppercase">
              <tr><th className="px-4 py-3">Business</th><th className="px-4 py-3">Mobile</th><th className="px-4 py-3">Plan</th><th className="px-4 py-3">Commission</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Date</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.referrals.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3 font-semibold">{r.referredName}</td>
                  <td className="px-4 py-3 font-mono text-slate-500">{r.referredMobileMasked}</td>
                  <td className="px-4 py-3">{r.planName}</td>
                  <td className="px-4 py-3 font-bold text-emerald-600">{formatINR(r.commissionAmount)}</td>
                  <td className="px-4 py-3"><span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${r.status === 'claimable' ? 'bg-amber-100 text-amber-800' : r.status === 'claimed' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'}`}>{r.status}</span></td>
                  <td className="px-4 py-3 text-slate-500">{formatDateTime(r.createdAt).split(',')[0]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
