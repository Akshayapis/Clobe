import { useEffect, useState } from 'react';
import { CheckCircle2, Wallet, Zap } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useToast } from '../components/Toast';
import { formatINR } from '../types';

interface Operator {
  id: string;
  name: string;
  service: string;
  commissionPct: number;
  color: string;
  shortCode: string;
}

interface Plan {
  id: string;
  operatorId: string;
  category: string;
  amount: number;
  validity: string;
  data: string;
  description: string;
}

export function RechargeNewPage() {
  const { toast } = useToast();
  const [balance, setBalance] = useState(0);
  const [operators, setOperators] = useState<Operator[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [service, setService] = useState('prepaid');
  const [opId, setOpId] = useState('');
  const [target, setTarget] = useState('');
  const [amount, setAmount] = useState('299');
  const [receipt, setReceipt] = useState<{ operatorRef: string; commission: number; netDebited: number; operatorName: string; targetNumber: string; amount: number } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const res = await apiRequest<{ walletBalance: number; operators: Operator[]; plans: Plan[] }>('/api/recharge/catalog');
    setBalance(res.walletBalance);
    setOperators(res.operators);
    setPlans(res.plans);
    const first = res.operators.find((o) => o.service === service) || res.operators[0];
    if (first && !opId) setOpId(first.id);
  };

  useEffect(() => { void load(); }, []);

  const filteredOps = operators.filter((o) => o.service === service);
  const selectedOp = operators.find((o) => o.id === opId) || filteredOps[0];
  const filteredPlans = plans.filter((p) => selectedOp && p.operatorId === selectedOp.id);
  const commPreview = selectedOp ? (Number(amount || 0) * selectedOp.commissionPct) / 100 : 0;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOp) return;
    setBusy(true);
    try {
      const res = await apiRequest<{ order: typeof receipt; walletBalance: number; message: string }>('/api/recharge/execute', {
        method: 'POST',
        body: JSON.stringify({
          operatorId: selectedOp.id,
          targetNumber: target,
          amount: Number(amount),
          paymentSource: 'wallet',
        }),
      });
      setReceipt(res.order);
      setBalance(res.walletBalance);
      toast(res.message, 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Recharge failed', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            GuruRecharge <Zap className="w-6 h-6 text-guru-600" />
          </h1>
          <p className="text-sm text-slate-500">Mobile Prepaid, Postpaid, DTH, Electricity, FASTag &amp; Broadband with instant commission</p>
        </div>
        <div className="guru-card px-4 py-2.5 inline-flex items-center gap-2 text-sm font-bold">
          <Wallet className="w-4 h-4 text-emerald-500" /> Wallet: {formatINR(balance)}
        </div>
      </div>

      {/* Service Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'prepaid', label: 'Prepaid' },
          { id: 'postpaid', label: 'Postpaid' },
          { id: 'dth', label: 'DTH' },
          { id: 'electricity', label: 'Electricity' },
          { id: 'fastag', label: 'FASTag' },
          { id: 'broadband', label: 'Broadband' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => {
              setService(tab.id);
              const first = operators.find((o) => o.service === tab.id);
              if (first) setOpId(first.id);
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold border transition ${
              service === tab.id ? 'bg-guru-600 text-white border-guru-600' : 'bg-white dark:bg-[#0a1d29] border-slate-200 dark:border-slate-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <form onSubmit={submit} className="lg:col-span-5 guru-card p-6 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {filteredOps.map((op) => (
              <button
                key={op.id}
                type="button"
                onClick={() => setOpId(op.id)}
                className={`p-3 rounded-xl border text-center transition ${
                  selectedOp?.id === op.id ? 'border-guru-600 bg-cyan-50 dark:bg-cyan-950/40' : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                <div className="w-8 h-8 rounded-lg mx-auto text-white text-[10px] font-black flex items-center justify-center" style={{ backgroundColor: op.color }}>
                  {op.shortCode}
                </div>
                <div className="text-[11px] font-semibold mt-1 truncate">{op.name}</div>
                <div className="text-[10px] text-emerald-600 font-bold">{op.commissionPct}% comm</div>
              </button>
            ))}
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">
              {service === 'prepaid' || service === 'postpaid' ? 'Mobile Number' : 'Subscriber / Consumer ID'}
            </label>
            <input required value={target} onChange={(e) => setTarget(e.target.value)} placeholder="9876543210" className="guru-input font-mono" />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Amount (INR)</label>
            <input required type="number" min={10} value={amount} onChange={(e) => setAmount(e.target.value)} className="guru-input text-lg font-bold" />
          </div>

          {selectedOp && (
            <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 p-3 text-xs flex justify-between">
              <span>Instant Commission ({selectedOp.commissionPct}%): <strong className="text-emerald-700">{formatINR(commPreview, 2)}</strong></span>
              <span>Net Debit: <strong>{formatINR(Math.max(0, Number(amount || 0) - commPreview), 2)}</strong></span>
            </div>
          )}

          <button type="submit" disabled={busy} className="guru-btn-primary w-full py-3">
            <Zap className="w-4 h-4" /> {busy ? 'Processing...' : 'Proceed Recharge Now'}
          </button>

          {receipt && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs space-y-1 text-emerald-900">
              <div className="font-bold flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4" /> Recharge Successful!</div>
              <div>Ref: <strong className="font-mono">{receipt.operatorRef}</strong></div>
              <div>{receipt.operatorName} · {receipt.targetNumber} · {formatINR(receipt.amount)}</div>
            </div>
          )}
        </form>

        <div className="lg:col-span-7 guru-card p-5 space-y-4">
          <h2 className="font-bold text-slate-900 dark:text-white">Popular Plans — {selectedOp?.name}</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            {filteredPlans.map((pl) => (
              <button
                key={pl.id}
                type="button"
                onClick={() => setAmount(String(pl.amount))}
                className="text-left p-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-guru-600 transition space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xl font-extrabold text-guru-600">{formatINR(pl.amount, 0)}</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 uppercase">{pl.category}</span>
                </div>
                <div className="text-xs font-semibold">{pl.data} · {pl.validity}</div>
                <div className="text-[11px] text-slate-500">{pl.description}</div>
              </button>
            ))}
            {filteredPlans.length === 0 && (
              <div className="col-span-full py-10 text-center text-xs text-slate-400">
                Enter custom bill amount directly for {selectedOp?.name}.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
