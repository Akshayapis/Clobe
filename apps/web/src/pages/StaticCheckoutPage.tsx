import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../api/client';
import { formatINR, type CheckoutBranding } from '../types';
import { useToast } from '../components/Toast';

interface StaticData {
  staticPaylink: {
    slug: string;
    title: string;
    description: string;
    amountMode: 'fixed' | 'custom';
    fixedAmount: number;
    minAmount: number;
    maxAmount: number;
    collectEmail: boolean;
    collectMobile: boolean;
    collectNote: boolean;
  };
  branding?: CheckoutBranding;
}

export function StaticCheckoutPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [data, setData] = useState<StaticData | null>(null);
  const [amount, setAmount] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerMobile, setCustomerMobile] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!slug) return;
    apiRequest<StaticData>(`/api/checkout/static/${slug}`)
      .then((res) => {
        setData(res);
        if (res.staticPaylink.amountMode === 'fixed') {
          setAmount(String(res.staticPaylink.fixedAmount));
        }
      })
      .catch((err) => toast(err instanceof Error ? err.message : 'Paylink unavailable', 'error'));
  }, [slug, toast]);

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slug) return;
    setBusy(true);
    try {
      const res = await apiRequest<{ token: string }>(`/api/checkout/static/${slug}/pay`, {
        method: 'POST',
        body: JSON.stringify({
          amount: Number(amount),
          customerName,
          customerMobile,
          customerEmail,
          note,
        }),
      });
      navigate(`/pay/${res.token}`);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Unable to initiate payment', 'error');
    } finally {
      setBusy(false);
    }
  };

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f3f8fb] text-sm text-slate-500">
        Loading static paylink...
      </div>
    );
  }

  const { staticPaylink: sl, branding } = data;

  return (
    <div className="min-h-screen bg-[#f0f6f9] flex items-center justify-center p-4">
      <form onSubmit={handlePay} className="w-full max-w-md rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
        <div className="p-6 text-white" style={{ backgroundColor: branding?.themeColor || '#0282AD' }}>
          <div className="text-xs opacity-80">{branding?.companyName || 'GuruPay Merchant'}</div>
          <h1 className="text-2xl font-bold mt-1">{sl.title}</h1>
          {sl.description && <p className="text-xs opacity-90 mt-1">{sl.description}</p>}
        </div>

        <div className="p-6 space-y-4">
          {sl.amountMode === 'fixed' ? (
            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 text-center">
              <div className="text-xs text-slate-500">Fixed Payable Amount</div>
              <div className="text-3xl font-extrabold text-slate-900 mt-1">{formatINR(sl.fixedAmount)}</div>
            </div>
          ) : (
            <div>
              <label className="block text-xs font-semibold mb-1">Enter Amount (₹{sl.minAmount} – ₹{sl.maxAmount})</label>
              <input
                required
                type="number"
                min={sl.minAmount}
                max={sl.maxAmount}
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="500"
                className="guru-input text-lg font-bold"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold mb-1">Your Name</label>
            <input required value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Full Name" className="guru-input" />
          </div>

          {sl.collectMobile && (
            <div>
              <label className="block text-xs font-semibold mb-1">Mobile Number</label>
              <input value={customerMobile} onChange={(e) => setCustomerMobile(e.target.value)} placeholder="9876543210" className="guru-input" />
            </div>
          )}

          {sl.collectEmail && (
            <div>
              <label className="block text-xs font-semibold mb-1">Email Address</label>
              <input type="email" value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} placeholder="you@example.com" className="guru-input" />
            </div>
          )}

          {sl.collectNote && (
            <div>
              <label className="block text-xs font-semibold mb-1">Note / Reference</label>
              <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional payment note" className="guru-input" />
            </div>
          )}

          <button type="submit" disabled={busy} className="guru-btn-primary w-full py-3 text-base">
            {busy ? 'Creating Secure QR...' : 'Proceed to UPI Checkout'} <ArrowRight className="w-4 h-4" />
          </button>

          <div className="text-center text-[11px] text-slate-400 inline-flex items-center justify-center w-full gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-guru-600" /> Secured by GuruPay Gateway
          </div>
        </div>
      </form>
    </div>
  );
}
