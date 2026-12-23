import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Plus, RefreshCw, Send, Trash2, Webhook, XCircle } from 'lucide-react';
import { apiRequest } from '../api/client';
import { Modal } from '../components/Modal';
import { useToast } from '../components/Toast';
import { formatDateTime } from '../types';

interface Endpoint {
  id: string;
  label: string;
  url: string;
  events: string[];
  signingEnabled: boolean;
  secret: string;
  active: boolean;
}

interface Delivery {
  id: string;
  url: string;
  event: string;
  orderId: string;
  statusCode: number;
  latencyMs: number;
  success: boolean;
  attempt: number;
  requestBody: Record<string, unknown>;
  responseBody: string;
  signature: string;
  createdAt: string;
}

export function WebhooksPage() {
  const { toast } = useToast();
  const [primaryUrl, setPrimaryUrl] = useState('');
  const [signingEnabled, setSigningEnabled] = useState(true);
  const [endpoints, setEndpoints] = useState<Endpoint[]>([]);
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [inspect, setInspect] = useState<Delivery | null>(null);
  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState('');
  const [url, setUrl] = useState('');

  const load = useCallback(async () => {
    const res = await apiRequest<{
      primaryWebhookUrl: string;
      webhookSigningEnabled: boolean;
      endpoints: Endpoint[];
      deliveries: Delivery[];
    }>('/api/webhooks');
    setPrimaryUrl(res.primaryWebhookUrl || '');
    setSigningEnabled(res.webhookSigningEnabled);
    setEndpoints(res.endpoints);
    setDeliveries(res.deliveries);
  }, []);

  useEffect(() => { void load(); }, [load]);

  const savePrimary = async () => {
    try {
      await apiRequest('/api/webhooks/primary', { method: 'PUT', body: JSON.stringify({ url: primaryUrl, signingEnabled }) });
      toast('Primary webhook saved!', 'success');
      await load();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Save failed', 'error');
    }
  };

  const sendTest = async (endpointId?: string) => {
    try {
      const res = await apiRequest<{ delivery: Delivery }>('/api/webhooks/test', {
        method: 'POST',
        body: JSON.stringify({ endpointId }),
      });
      toast(`Test webhook -> HTTP ${res.delivery.statusCode} (${res.delivery.latencyMs}ms)`, res.delivery.success ? 'success' : 'error');
      await load();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Test failed', 'error');
    }
  };

  const addEndpoint = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/webhooks/endpoints', {
        method: 'POST',
        body: JSON.stringify({
          label,
          url,
          events: ['payment.success', 'payment.failed', 'payment.timeout', 'refund.processed'],
          signingEnabled: true,
        }),
      });
      toast('Webhook endpoint added!', 'success');
      setOpen(false);
      setLabel('');
      setUrl('');
      await load();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Add failed', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">Webhooks</h1>
          <p className="text-sm text-slate-500">Real-time HTTP POST callbacks with optional HMAC-SHA256 signatures &amp; built-in loopback test sink</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => sendTest()} className="guru-btn-secondary py-2 text-xs">
            <Send className="w-3.5 h-3.5" /> Send Test Webhook
          </button>
          <button onClick={() => setOpen(true)} className="guru-btn-primary py-2 text-xs">
            <Plus className="w-3.5 h-3.5" /> Add Endpoint
          </button>
        </div>
      </div>

      {/* Primary URL */}
      <div className="guru-card p-5 space-y-3">
        <div className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
          <Webhook className="w-4 h-4 text-guru-600" /> Primary Webhook Receiver URL
        </div>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input value={primaryUrl} onChange={(e) => setPrimaryUrl(e.target.value)} placeholder="https://yourwebsite.com/webhook" className="guru-input flex-1 font-mono text-xs" />
          <button onClick={savePrimary} className="guru-btn-primary py-2 text-xs">Save URL</button>
        </div>
        <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
          <input type="checkbox" checked={signingEnabled} onChange={(e) => setSigningEnabled(e.target.checked)} />
          Attach HMAC-SHA256 <code className="font-mono">X-GuruPay-Signature</code> header
        </label>
      </div>

      {/* Additional Endpoints */}
      <div className="grid md:grid-cols-2 gap-4">
        {endpoints.map((ep) => (
          <div key={ep.id} className="guru-card p-4 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="font-bold text-sm text-slate-900 dark:text-white">{ep.label}</div>
                <div className="text-[11px] font-mono text-slate-500 truncate">{ep.url}</div>
              </div>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${ep.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                {ep.active ? 'Active' : 'Paused'}
              </span>
            </div>
            <div className="flex flex-wrap gap-1">
              {ep.events.map((ev) => (
                <span key={ev} className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-mono">{ev}</span>
              ))}
            </div>
            <div className="flex gap-2 pt-1">
              <button onClick={() => sendTest(ep.id)} className="guru-btn-secondary py-1.5 px-2.5 text-xs">
                <Send className="w-3 h-3" /> Test
              </button>
              <button
                onClick={async () => {
                  await apiRequest(`/api/webhooks/endpoints/${ep.id}`, { method: 'DELETE' });
                  await load();
                }}
                className="guru-btn-secondary py-1.5 px-2.5 text-xs text-rose-500 ml-auto"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Delivery Logs */}
      <div className="guru-card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 font-bold text-sm">Delivery Logs (Latest {deliveries.length})</div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-900/50 text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Event</th>
                <th className="px-4 py-3">Order ID</th>
                <th className="px-4 py-3">HTTP</th>
                <th className="px-4 py-3">Latency</th>
                <th className="px-4 py-3">Time</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {deliveries.map((d) => (
                <tr key={d.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                  <td className="px-4 py-3">
                    {d.success ? (
                      <span className="inline-flex items-center gap-1 text-emerald-600 font-semibold"><CheckCircle2 className="w-3.5 h-3.5" /> OK</span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-rose-600 font-semibold"><XCircle className="w-3.5 h-3.5" /> Failed</span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono">{d.event}</td>
                  <td className="px-4 py-3 font-mono font-semibold">{d.orderId}</td>
                  <td className="px-4 py-3 font-mono">{d.statusCode || 'ERR'}</td>
                  <td className="px-4 py-3">{d.latencyMs}ms</td>
                  <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{formatDateTime(d.createdAt)}</td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <button onClick={() => setInspect(d)} className="text-guru-600 font-semibold hover:underline">Payload</button>
                    <button
                      onClick={async () => {
                        await apiRequest(`/api/webhooks/deliveries/${d.id}/retry`, { method: 'POST' });
                        toast('Retried webhook delivery', 'info');
                        await load();
                      }}
                      className="text-slate-600 dark:text-slate-300 hover:text-guru-600 inline-flex items-center gap-0.5"
                    >
                      <RefreshCw className="w-3 h-3" /> Retry
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Add Webhook Endpoint">
        <form onSubmit={addEndpoint} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold mb-1">Label</label>
            <input required value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Production Billing Server" className="guru-input" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Receiver URL</label>
            <input required type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://yourwebsite.com/webhook" className="guru-input font-mono text-xs" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="guru-btn-secondary">Cancel</button>
            <button type="submit" className="guru-btn-primary">Save Endpoint</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(inspect)} onClose={() => setInspect(null)} title="Webhook Delivery Payload" maxWidth="max-w-xl">
        {inspect && (
          <div className="space-y-3 text-xs">
            <div className="font-mono text-slate-500 break-all">{inspect.url}</div>
            {inspect.signature && (
              <div>
                <div className="font-semibold mb-1">X-GuruPay-Signature</div>
                <div className="p-2 rounded bg-slate-100 dark:bg-slate-900 font-mono break-all">{inspect.signature}</div>
              </div>
            )}
            <div>
              <div className="font-semibold mb-1">Request JSON</div>
              <pre className="p-3 rounded-xl bg-[#071822] text-cyan-100 font-mono overflow-x-auto">{JSON.stringify(inspect.requestBody, null, 2)}</pre>
            </div>
            <div>
              <div className="font-semibold mb-1">Response ({inspect.statusCode})</div>
              <pre className="p-3 rounded-xl bg-slate-100 dark:bg-slate-900 font-mono overflow-x-auto">{inspect.responseBody}</pre>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
