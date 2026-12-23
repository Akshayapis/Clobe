import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';

export function LegalPage() {
  const { doc } = useParams();
  const isPrivacy = doc === 'privacy';

  return (
    <div className="min-h-screen bg-[#f3f8fb] dark:bg-[#051018]">
      <header className="bg-[#071822] text-white border-b border-cyan-500/20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <BrandLogo size={34} dark />
          <Link to="/" className="text-sm text-cyan-300 hover:underline inline-flex items-center gap-1">
            <ArrowLeft className="w-4 h-4" /> Back to home
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
        <div className="guru-card p-8 space-y-5">
          <div className="inline-flex items-center gap-2 text-xs font-bold text-guru-600 uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4" /> Legal Document
          </div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
            {isPrivacy ? 'Privacy Policy' : 'Terms & Conditions'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {isPrivacy
              ? 'This self-hosted GuruPay Gateway instance stores all merchant records, orders, cashier metadata, sessions, and logs strictly inside the local file-backed storage engine (storage/data/app_data.json). Passwords are salted and hashed with scrypt; no credentials are transmitted to third-party APIs when running in local adapter mode.'
              : 'By using this self-hosted GuruPay Gateway system, you agree to connect only authorized merchant UPI accounts, verify payment statuses server-side via POST /api/check-status or signed webhooks before order fulfillment, and keep your API keys confidential.'}
          </p>
          <p className="text-xs text-slate-400">Updated: December 2026 · Local Self-Hosted Edition</p>
        </div>
      </main>
    </div>
  );
}
