import { useCallback, useEffect, useState } from 'react';
import { Clock, Search } from 'lucide-react';
import { apiRequest } from '../api/client';
import { formatDateTime, formatINR } from '../types';

interface RechargeRow {
  id: string;
  service: string;
  operatorName: string;
  targetNumber: string;
  amount: number;
  commission: number;
  netDebited: number;
  status: string;
  operatorRef: string;
  createdAt: string;
}

export function RechargeHistoryPage() {
  const [rows, setRows] = useState<RechargeRow[]>([]);
  const [service, setService] = useState('all');
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    const qs = new URLSearchParams({ service, search }).toString();
    const res = await apiRequest<{ orders: RechargeRow[] }>(`/api/recharge/history?${qs}`);
    setRows(res.orders);
  }, [service, search]);

  useEffect(() => { void load(); }, [load]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          Recharge History <Clock className="w-6 h-6 text-guru-600" />
        </h1>
        <p className="text-sm text-slate-500">All mobile, DTH, electricity, FASTag &amp; broadband recharge receipts</p>
      </div>

      <div className="guru-card p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search number, operator, reference ID..." className="guru-input pl-9" />
        </div>
        <select value={service} onChange={(e) => setService(e.target.value)} className="guru-input sm:w-44">
          <option value="all">All Services</option>
          <option value="prepaid">Prepaid</option>
          <option value="postpaid">Postpaid</option>
          <option value="dth">DTH</option>
          <option value="electricity">Electricity</option>
          <option value="fastag">FASTag</option>
          <option value="broadband">Broadband</option>
        </select>
      </div>

      <div className="guru-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-900/50 text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Ref ID</th>
                <th className="px-4 py-3">Service</th>
                <th className="px-4 py-3">Operator</th>
                <th className="px-4 py-3">Number</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Commission</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3 font-mono font-semibold">{r.operatorRef}</td>
                  <td className="px-4 py-3 uppercase text-slate-500">{r.service}</td>
                  <td className="px-4 py-3 font-semibold">{r.operatorName}</td>
                  <td className="px-4 py-3 font-mono">{r.targetNumber}</td>
                  <td className="px-4 py-3 font-bold">{formatINR(r.amount)}</td>
                  <td className="px-4 py-3 text-emerald-600 font-bold">+{formatINR(r.commission, 2)}</td>
                  <td className="px-4 py-3"><span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold">{r.status}</span></td>
                  <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{formatDateTime(r.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
