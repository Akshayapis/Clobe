import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Copy, ExternalLink, Plus, Printer, QrCode as QrIcon, Trash2 } from 'lucide-react';
import { apiRequest } from '../api/client';
import { Modal } from '../components/Modal';
import { QrCode } from '../components/QrCode';
import { useToast } from '../components/Toast';
import { copyText, formatINR } from '../types';

interface StaticLinkItem {
  id: string;
  slug: string;
  title: string;
  description: string;
  amountMode: 'fixed' | 'custom';
  fixedAmount: number;
  minAmount: number;
  maxAmount: number;
  active: boolean;
  views: number;
  paidCount: number;
  totalCollected: number;
}

export function StaticPaylinksPage() {
  const { toast } = useToast();
  const [links, setLinks] = useState<StaticLinkItem[]>([]);
  const [limit, setLimit] = useState(100);
  const [open, setOpen] = useState(false);
  const [standee, setStandee] = useState<StaticLinkItem | null>(null);
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [amountMode, setAmountMode] = useState<'fixed' | 'custom'>('fixed');
  const [fixedAmount, setFixedAmount] = useState('999');
  const [minAmount, setMinAmount] = useState('10');
  const [maxAmount, setMaxAmount] = useState('100000');

  const load = useCallback(async () => {
    const res = await apiRequest<{ links: StaticLinkItem[]; limit: number }>('/api/links/static');
    setLinks(res.links);
    setLimit(res.limit);
  }, []);

  useEffect(() => { void load(); }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/links/static', {
        method: 'POST',
        body: JSON.stringify({
          title,
          slug: slug.trim() || undefined,
          amountMode,
          fixedAmount: Number(fixedAmount),
          minAmount: Number(minAmount),
          maxAmount: Number(maxAmount),
        }),
      });
      toast('Static paylink created!', 'success');
      setOpen(false);
      setTitle('');
      setSlug('');
      await load();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Unable to create static link', 'error');
    }
  };

  const urlFor = (s: string) => `${window.location.origin}/pay/static/${s}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">Static Paylinks</h1>
          <p className="text-sm text-slate-500">Permanent reusable QR standees &amp; checkout slugs ({links.length} / {limit === -1 ? '∞' : limit})</p>
        </div>
        <button onClick={() => setOpen(true)} className="guru-btn-primary">
          <Plus className="w-4 h-4" /> New Static Paylink
        </button>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {links.map((s) => (
          <div key={s.id} className="guru-card p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-bold text-lg text-slate-900 dark:text-white">{s.title}</h3>
                <div className="text-xs font-mono text-guru-600 mt-0.5">/pay/static/{s.slug}</div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-cyan-50 text-cyan-700 text-xs font-bold border border-cyan-200">
                {s.amountMode === 'fixed' ? formatINR(s.fixedAmount) : `₹${s.minAmount}–₹${s.maxAmount}`}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center bg-slate-50 dark:bg-slate-900/40 rounded-xl p-3 text-xs">
              <div><div className="font-bold text-base">{s.views}</div><div className="text-slate-400">Views</div></div>
              <div><div className="font-bold text-base">{s.paidCount}</div><div className="text-slate-400">Paid</div></div>
              <div><div className="font-bold text-base text-emerald-600">{formatINR(s.totalCollected, 0)}</div><div className="text-slate-400">Volume</div></div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button onClick={async () => { await copyText(urlFor(s.slug)); toast('Static URL copied!', 'success'); }} className="guru-btn-secondary py-2 text-xs flex-1">
                <Copy className="w-3.5 h-3.5" /> Copy URL
              </button>
              <button onClick={() => setStandee(s)} className="guru-btn-secondary py-2 text-xs">
                <QrIcon className="w-3.5 h-3.5" /> QR Standee
              </button>
              <Link to={`/pay/static/${s.slug}`} className="guru-btn-primary py-2 text-xs">
                <ExternalLink className="w-3.5 h-3.5" /> Open
              </Link>
              <button
                onClick={async () => {
                  await apiRequest(`/api/links/static/${s.id}`, { method: 'DELETE' });
                  toast('Deleted static paylink', 'info');
                  await load();
                }}
                className="guru-btn-secondary py-2 text-xs text-rose-500"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Create Static Paylink">
        <form onSubmit={handleCreate} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold mb-1">Title</label>
            <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Store Counter QR" className="guru-input" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Custom Slug (optional)</label>
            <input value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))} placeholder="my-store-qr" className="guru-input font-mono" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setAmountMode('fixed')} className={`py-2 rounded-xl text-xs font-bold border ${amountMode === 'fixed' ? 'bg-guru-600 text-white border-guru-600' : 'border-slate-200'}`}>Fixed Amount</button>
            <button type="button" onClick={() => setAmountMode('custom')} className={`py-2 rounded-xl text-xs font-bold border ${amountMode === 'custom' ? 'bg-guru-600 text-white border-guru-600' : 'border-slate-200'}`}>Customer Enters</button>
          </div>
          {amountMode === 'fixed' ? (
            <div>
              <label className="block text-xs font-semibold mb-1">Fixed Amount (INR)</label>
              <input required type="number" min={1} value={fixedAmount} onChange={(e) => setFixedAmount(e.target.value)} className="guru-input" />
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <div><label className="block text-xs font-semibold mb-1">Min (INR)</label><input type="number" value={minAmount} onChange={(e) => setMinAmount(e.target.value)} className="guru-input" /></div>
              <div><label className="block text-xs font-semibold mb-1">Max (INR)</label><input type="number" value={maxAmount} onChange={(e) => setMaxAmount(e.target.value)} className="guru-input" /></div>
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="guru-btn-secondary">Cancel</button>
            <button type="submit" className="guru-btn-primary">Create Static Link</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(standee)} onClose={() => setStandee(null)} title="Printable QR Standee">
        {standee && (
          <div className="text-center space-y-4 p-4 border-2 border-dashed border-cyan-400 rounded-2xl bg-[#f7fcfe]">
            <div className="text-xs font-bold tracking-widest text-guru-600 uppercase">GuruPay Accepted Here</div>
            <h3 className="text-xl font-bold text-slate-900">{standee.title}</h3>
            <div className="flex justify-center">
              <QrCode value={urlFor(standee.slug)} size={210} />
            </div>
            <p className="text-xs font-mono text-slate-500">{urlFor(standee.slug)}</p>
            <button onClick={() => window.print()} className="guru-btn-primary no-print">
              <Printer className="w-4 h-4" /> Print Standee
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}
