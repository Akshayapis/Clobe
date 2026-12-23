import { useCallback, useEffect, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Coins, Plus, Wallet } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useToast } from '../components/Toast';
import { formatDateTime, formatINR } from '../types';

interface WalletTx {
  id: string;
  type: 'credit' | 'debit';
  category: string;
  amount: number;
  balanceAfter: number;
  description: string;
  reference: string;
  createdAt: string;
}

export function WalletPage() {
  const { toast } = useToast();
  const [balance, setBalance] = useState(0);
  const [credits, setCredits] = useState(0);
  const [creditCost, setCreditCost] = useState(0.12);
  const [txs, setTxs] = useState<WalletTx[]>([]);
  const [topupAmt, setTopupAmt] = useState('1000');
  const [withdrawAmt, setWithdrawAmt] = useState('500');
  const [withdrawUpi, setWithdrawUpi] = useState('merchant@okaxis');
  const [buyCredits, setBuyCredits] = useState('1000');

  const load = useCallback(async () => {
    const res = await apiRequest<{
      balance: number;
      apiAddonCredits: number;
      addonCreditCost: number;
      transactions: WalletTx[];
    }>('/api/billing/wallet');
    setBalance(res.balance);
    setCredits(res.apiAddonCredits);
    setCreditCost(res.addonCreditCost);
    setTxs(res.transactions);
  }, []);

  useEffect(() => { void load(); }, [load]);

  const handleTopup = async () => {
    try {
      await apiRequest('/api/billing/wallet/topup', { method: 'POST', body: JSON.stringify({ amount: Number(topupAmt) }) });
      toast(`Added ${formatINR(Number(topupAmt))} to wallet!`, 'success');
      await load();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Top-up failed', 'error');
    }
  };

  const handleWithdraw = async () => {
    try {
      await apiRequest('/api/billing/wallet/withdraw', { method: 'POST', body: JSON.stringify({ amount: Number(withdrawAmt), upiId: withdrawUpi }) });
      toast(`Withdrawal of ${formatINR(Number(withdrawAmt))} processed!`, 'success');
      await load();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Withdrawal failed', 'error');
    }
  };

  const handleBuyCredits = async () => {
    try {
      await apiRequest('/api/billing/wallet/buy-credits', { method: 'POST', body: JSON.stringify({ credits: Number(buyCredits) }) });
      toast(`Purchased ${Number(buyCredits).toLocaleString('en-IN')} API add-on credits!`, 'success');
      await load();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Purchase failed', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">Wallet</h1>
        <p className="text-sm text-slate-500">Manage GuruPay balance for GuruRecharge, API add-on credits, referrals &amp; instant payouts</p>
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        <div className="rounded-2xl bg-gradient-to-br from-[#071822] via-[#0c2e42] to-[#0282ad] text-white p-6 space-y-2 shadow-lg">
          <div className="text-xs uppercase tracking-widest text-cyan-200 inline-flex items-center gap-1.5"><Wallet className="w-4 h-4" /> Available Balance</div>
          <div className="text-4xl font-extrabold">{formatINR(balance)}</div>
          <div className="text-xs text-cyan-100/80 pt-1">Instant local ledger · atomic JSON persistence</div>
        </div>
        <div className="guru-card p-6 space-y-2 flex flex-col justify-center">
          <div className="text-xs uppercase tracking-widest text-slate-500 inline-flex items-center gap-1.5"><Coins className="w-4 h-4 text-amber-500" /> API Add-on Credits</div>
          <div className="text-4xl font-extrabold text-slate-900 dark:text-white">{credits.toLocaleString('en-IN')}</div>
          <div className="text-xs text-slate-500">Rate: ₹{creditCost} per extra API request on your plan</div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="guru-card p-5 space-y-3">
          <h3 className="font-bold text-sm">Add Funds (Demo UPI)</h3>
          <input type="number" value={topupAmt} onChange={(e) => setTopupAmt(e.target.value)} className="guru-input" />
          <button onClick={handleTopup} className="guru-btn-primary w-full py-2 text-xs"><Plus className="w-3.5 h-3.5" /> Add to Wallet</button>
        </div>
        <div className="guru-card p-5 space-y-3">
          <h3 className="font-bold text-sm">Buy API Credits</h3>
          <input type="number" value={buyCredits} onChange={(e) => setBuyCredits(e.target.value)} className="guru-input" />
          <button onClick={handleBuyCredits} className="guru-btn-secondary w-full py-2 text-xs">
            Buy for {formatINR(Number(buyCredits || 0) * creditCost)}
          </button>
        </div>
        <div className="guru-card p-5 space-y-3">
          <h3 className="font-bold text-sm">Withdraw to UPI</h3>
          <div className="grid grid-cols-2 gap-2">
            <input type="number" value={withdrawAmt} onChange={(e) => setWithdrawAmt(e.target.value)} className="guru-input text-xs" />
            <input value={withdrawUpi} onChange={(e) => setWithdrawUpi(e.target.value)} className="guru-input text-xs font-mono" />
          </div>
          <button onClick={handleWithdraw} className="guru-btn-secondary w-full py-2 text-xs">Request Payout</button>
        </div>
      </div>

      <div className="guru-card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 font-bold text-sm">Wallet Ledger</div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-900/50 text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Balance After</th>
                <th className="px-4 py-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {txs.map((t) => (
                <tr key={t.id}>
                  <td className="px-4 py-3">
                    {t.type === 'credit' ? (
                      <span className="inline-flex items-center gap-1 text-emerald-600 font-bold"><ArrowDownLeft className="w-3.5 h-3.5" /> Credit</span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-rose-600 font-bold"><ArrowUpRight className="w-3.5 h-3.5" /> Debit</span>
                    )}
                  </td>
                  <td className="px-4 py-3">{t.description}</td>
                  <td className="px-4 py-3 font-mono text-slate-500">{t.reference}</td>
                  <td className={`px-4 py-3 font-bold ${t.type === 'credit' ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {t.type === 'credit' ? '+' : '-'}{formatINR(t.amount)}
                  </td>
                  <td className="px-4 py-3 font-mono">{formatINR(t.balanceAfter)}</td>
                  <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{formatDateTime(t.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
