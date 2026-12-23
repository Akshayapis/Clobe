import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Download, ExternalLink, Plus, RotateCcw, Search, Webhook } from 'lucide-react';
import { apiRequest } from '../api/client';
import { Modal } from '../components/Modal';
import { useToast } from '../components/Toast';
import { StatusBadge } from './DashboardPage';
import { formatDateTime, formatINR, type OrderRecord } from '../types';

export function TransactionsPage() {
  const { toast } = useToast();
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<OrderRecord | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [manualAmount, setManualAmount] = useState('499');
  const [manualName, setManualName] = useState('');
  const [manualMobile, setManualMobile] = useState('');
  const [manualRemark, setManualRemark] = useState('');
  const [verifyUtr, setVerifyUtr] = useState('');

  const load = useCallback(async () => {
    const qs = new URLSearchParams({ status: statusFilter, search }).toString();
    const res = await apiRequest<{ orders: OrderRecord[] }>(`/api/orders?${qs}`);
    setOrders(res.orders);
  }, [statusFilter, search]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiRequest<{ order: OrderRecord; paymentUrl: string }>('/api/orders/create', {
        method: 'POST',
        body: JSON.stringify({
          amount: Number(manualAmount),
          customerName: manualName || 'Walk-in Customer',
          customerMobile: manualMobile,
          remark: manualRemark,
        }),
      });
      toast(`Order ${res.order.orderId} created!`, 'success');
      setCreateOpen(false);
      await load();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Unable to create order', 'error');
    }
  };

  const handleVerify = async (order: OrderRecord, outcome: 'Success' | 'Failed') => {
    try {
      await apiRequest(`/api/orders/${order.id}/verify`, {
        method: 'POST',
        body: JSON.stringify({ outcome, utr: verifyUtr.trim() || undefined }),
      });
      toast(`Order marked ${outcome}!`, outcome === 'Success' ? 'success' : 'warn');
      setSelected(null);
      setVerifyUtr('');
      await load();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Verification failed', 'error');
    }
  };

  const handleRefund = async (order: OrderRecord) => {
    try {
      await apiRequest(`/api/orders/${order.id}/refund`, {
        method: 'POST',
        body: JSON.stringify({ reason: 'Refunded from merchant dashboard' }),
      });
      toast(`Order ${order.orderId} refunded`, 'success');
      setSelected(null);
      await load();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Refund failed', 'error');
    }
  };

  const handleResendWebhook = async (order: OrderRecord) => {
    try {
      await apiRequest(`/api/orders/${order.id}/resend-webhook`, { method: 'POST' });
      toast('Webhook dispatched!', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Webhook failed', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">Transactions</h1>
          <p className="text-sm text-slate-500">Complete UPI payment ledger with duplicate-UTR guards, refunds &amp; webhook replay</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href="/api/orders/export.csv" className="guru-btn-secondary py-2 text-xs">
            <Download className="w-3.5 h-3.5" /> Export CSV
          </a>
          <button onClick={() => setCreateOpen(true)} className="guru-btn-primary py-2 text-xs">
            <Plus className="w-3.5 h-3.5" /> Create Order
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="guru-card p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Order ID, UTR, customer mobile, remark..."
            className="guru-input pl-9"
          />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="guru-input sm:w-44">
          <option value="all">All Statuses</option>
          <option value="Success">Success</option>
          <option value="Pending">Pending</option>
          <option value="Failed">Failed</option>
          <option value="Timeout">Timeout</option>
          <option value="Refunded">Refunded</option>
        </select>
      </div>

      {/* Table */}
      <div className="guru-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-900/50 text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Order ID</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Cashier</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">UTR</th>
                <th className="px-4 py-3">Created</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {orders.map((o) => (
                <tr key={o.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                  <td className="px-4 py-3 font-mono font-semibold">{o.orderId}</td>
                  <td className="px-4 py-3 font-bold">
                    {formatINR(o.amount)}
                    {o.routedAmount !== o.amount && (
                      <div className="text-[10px] text-cyan-600 font-normal">routed {formatINR(o.routedAmount, 2)}</div>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-800 dark:text-slate-100">{o.customerName || '—'}</div>
                    <div className="text-[11px] text-slate-400">{o.customerMobile || '—'}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{o.cashierName}</td>
                  <td className="px-4 py-3"><StatusBadge status={o.status} /></td>
                  <td className="px-4 py-3 font-mono text-slate-500">{o.utr || '—'}</td>
                  <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{formatDateTime(o.createdAt)}</td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => setSelected(o)} className="text-guru-600 font-semibold hover:underline">
                      Inspect
                    </button>
                  </td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-slate-400">No transactions match your filters.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Order Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Manual UPI Order" subtitle="Smart Route will automatically pick the best active cashier.">
        <form onSubmit={handleCreate} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold mb-1">Amount (INR)</label>
            <input required type="number" min={1} step="0.01" value={manualAmount} onChange={(e) => setManualAmount(e.target.value)} className="guru-input" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Customer Name</label>
              <input value={manualName} onChange={(e) => setManualName(e.target.value)} placeholder="Rahul Verma" className="guru-input" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Mobile</label>
              <input value={manualMobile} onChange={(e) => setManualMobile(e.target.value)} placeholder="9876543210" className="guru-input" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Remark</label>
            <input value={manualRemark} onChange={(e) => setManualRemark(e.target.value)} placeholder="Order note" className="guru-input" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="guru-btn-secondary">Cancel</button>
            <button type="submit" className="guru-btn-primary">Create &amp; Route</button>
          </div>
        </form>
      </Modal>

      {/* Order Detail Modal */}
      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title={selected?.orderId || ''} subtitle="Transaction verification & webhook actions">
        {selected && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800">
              <div><div className="text-slate-400">Amount</div><div className="font-bold text-base">{formatINR(selected.amount)}</div></div>
              <div><div className="text-slate-400">Status</div><div className="mt-1"><StatusBadge status={selected.status} /></div></div>
              <div><div className="text-slate-400">Cashier</div><div className="font-semibold">{selected.cashierName}</div></div>
              <div><div className="text-slate-400">UTR</div><div className="font-mono font-semibold">{selected.utr || '—'}</div></div>
              <div><div className="text-slate-400">VPA</div><div className="font-mono">{selected.upiVpa}</div></div>
              <div><div className="text-slate-400">Source</div><div className="uppercase font-semibold">{selected.source}</div></div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Link to={`/pay/${selected.token}`} className="guru-btn-secondary py-2 text-xs">
                <ExternalLink className="w-3.5 h-3.5" /> Open Checkout Page
              </Link>
              <button onClick={() => handleResendWebhook(selected)} className="guru-btn-secondary py-2 text-xs">
                <Webhook className="w-3.5 h-3.5" /> Replay Webhook
              </button>
              {selected.status === 'Success' && (
                <button onClick={() => handleRefund(selected)} className="guru-btn-secondary py-2 text-xs text-rose-600 border-rose-200">
                  <RotateCcw className="w-3.5 h-3.5" /> Issue Refund
                </button>
              )}
            </div>

            {selected.status === 'Pending' && (
              <div className="p-3.5 rounded-xl border border-cyan-200 dark:border-cyan-800 bg-cyan-50/40 dark:bg-cyan-950/30 space-y-2.5">
                <div className="font-bold text-slate-800 dark:text-slate-100">Manual Verification (Duplicate-UTR Protected)</div>
                <input
                  value={verifyUtr}
                  onChange={(e) => setVerifyUtr(e.target.value)}
                  placeholder="Optional UTR (auto-generated if blank)"
                  className="guru-input font-mono text-xs"
                />
                <div className="flex gap-2">
                  <button onClick={() => handleVerify(selected, 'Success')} className="guru-btn-primary py-2 text-xs flex-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Verify as Paid
                  </button>
                  <button onClick={() => handleVerify(selected, 'Failed')} className="guru-btn-secondary py-2 text-xs text-rose-600">
                    Mark Failed
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
