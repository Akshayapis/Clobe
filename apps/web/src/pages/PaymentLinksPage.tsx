import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Copy, ExternalLink, Plus, QrCode as QrIcon, Share2, Trash2 } from 'lucide-react';
import { apiRequest } from '../api/client';
import { Modal } from '../components/Modal';
import { QrCode } from '../components/QrCode';
import { useToast } from '../components/Toast';
import { copyText, formatDateTime, formatINR } from '../types';

interface PaymentLinkItem {
  id: string;
  title: string;
  description: string;
  amount: number;
  customerMobile: string;
  reusable: boolean;
  orderToken: string;
  active: boolean;
  paidCount: number;
  totalCollected: number;
  expiresAt: string | null;
  createdAt: string;
}

export function PaymentLinksPage() {
  const { toast } = useToast();
  const [links, setLinks] = useState<PaymentLinkItem[]>([]);
  const [open, setOpen] = useState(false);
  const [qrLink, setQrLink] = useState<PaymentLinkItem | null>(null);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('499');
  const [mobile, setMobile] = useState('');
  const [description, setDescription] = useState('');
  const [reusable, setReusable] = useState(false);

  const load = useCallback(async () => {
    const res = await apiRequest<{ links: PaymentLinkItem[] }>('/api/links/payment');
    setLinks(res.links);
  }, []);

  useEffect(() => { void load(); }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/links/payment', {
        method: 'POST',
        body: JSON.stringify({ title, amount: Number(amount), customerMobile: mobile, description, reusable }),
      });
      toast('Payment link created!', 'success');
      setOpen(false);
      setTitle('');
      setDescription('');
      await load();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Create failed', 'error');
    }
  };

  const fullUrl = (token: string) => `${window.location.origin}/pay/${token}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">Payment Links</h1>
          <p className="text-sm text-slate-500">One-click shareable UPI checkout links for WhatsApp, SMS &amp; email</p>
        </div>
        <button onClick={() => setOpen(true)} className="guru-btn-primary">
          <Plus className="w-4 h-4" /> Create Payment Link
        </button>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {links.map((l) => (
          <div key={l.id} className="guru-card p-5 flex flex-col gap-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="font-bold text-slate-900 dark:text-white truncate">{l.title}</h3>
                <div className="text-2xl font-extrabold text-guru-600 mt-0.5">{formatINR(l.amount)}</div>
              </div>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${l.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                {l.reusable ? 'Reusable' : 'Single-use'}
              </span>
            </div>
            {l.description && <p className="text-xs text-slate-500">{l.description}</p>}
            <div className="text-[11px] text-slate-500 flex justify-between border-t border-slate-100 dark:border-slate-800 pt-2">
              <span>{l.paidCount} paid · {formatINR(l.totalCollected)}</span>
              <span>{formatDateTime(l.createdAt).split(',')[0]}</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button onClick={async () => { await copyText(fullUrl(l.orderToken)); toast('Link copied!', 'success'); }} className="guru-btn-secondary py-1.5 px-2.5 text-xs flex-1">
                <Copy className="w-3.5 h-3.5" /> Copy
              </button>
              <button onClick={() => setQrLink(l)} className="guru-btn-secondary py-1.5 px-2.5 text-xs" title="Show QR">
                <QrIcon className="w-3.5 h-3.5" />
              </button>
              <a
                href={`https://wa.me/${l.customerMobile ? '91' + l.customerMobile : ''}?text=${encodeURIComponent(`Pay ${formatINR(l.amount)} for ${l.title}: ${fullUrl(l.orderToken)}`)}`}
                target="_blank"
                rel="noreferrer"
                className="guru-btn-secondary py-1.5 px-2.5 text-xs text-emerald-600"
                title="Share on WhatsApp"
              >
                <Share2 className="w-3.5 h-3.5" />
              </a>
              <Link to={`/pay/${l.orderToken}`} className="guru-btn-primary py-1.5 px-2.5 text-xs" title="Open Checkout">
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
              <button
                onClick={async () => {
                  await apiRequest(`/api/links/payment/${l.id}`, { method: 'DELETE' });
                  toast('Link removed', 'info');
                  await load();
                }}
                className="guru-btn-secondary py-1.5 px-2.5 text-xs text-rose-500"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Create Payment Link">
        <form onSubmit={handleCreate} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold mb-1">Link Title</label>
            <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Invoice #1045" className="guru-input" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Amount (INR)</label>
              <input required type="number" min={1} step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} className="guru-input" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Customer Mobile</label>
              <input value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="9876543210" className="guru-input" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Description</label>
            <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Payment details" className="guru-input" />
          </div>
          <label className="inline-flex items-center gap-2 text-xs">
            <input type="checkbox" checked={reusable} onChange={(e) => setReusable(e.target.checked)} /> Allow multiple uses
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="guru-btn-secondary">Cancel</button>
            <button type="submit" className="guru-btn-primary">Generate Link</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(qrLink)} onClose={() => setQrLink(null)} title={qrLink?.title || 'QR Code'}>
        {qrLink && (
          <div className="flex flex-col items-center gap-3 py-2">
            <QrCode value={fullUrl(qrLink.orderToken)} size={220} />
            <div className="text-lg font-bold">{formatINR(qrLink.amount)}</div>
            <p className="text-xs font-mono text-slate-500 break-all text-center">{fullUrl(qrLink.orderToken)}</p>
          </div>
        )}
      </Modal>
    </div>
  );
}
