import { Link, useNavigate } from 'react-router-dom';
import { Lock, Star } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

/**
 * Faithful reproduction of Screenshot 3: "Subscription Required" gate card.
 */
export function SubscriptionRequiredView() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const pills = ['Payment Links', 'GuruRecharge', 'Webhooks', 'API Keys', 'Analytics'];

  return (
    <div className="min-h-[82vh] flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#0a1d29] border border-[#dcecf2] dark:border-slate-800 shadow-[0_12px_40px_rgba(2,130,173,0.10)] overflow-hidden">
        <div className="h-1.5 bg-gradient-to-r from-[#22b8e6] via-[#0d8eb8] to-[#22b8e6]" />
        <div className="p-8 sm:p-10 text-center space-y-6">
          <div className="w-20 h-20 mx-auto rounded-2xl bg-gradient-to-br from-[#23a4cf] to-[#117fa8] shadow-lg shadow-cyan-700/25 flex items-center justify-center text-white">
            <Lock className="w-9 h-9 stroke-[2.2]" />
          </div>

          <div className="space-y-2.5">
            <h1 className="text-2xl sm:text-[28px] font-extrabold text-[#0b1f2c] dark:text-white tracking-tight">
              Subscription Required
            </h1>
            <p className="text-sm sm:text-[15px] text-slate-500 dark:text-slate-300 leading-relaxed max-w-xs mx-auto">
              You don't have an active plan. Subscribe to unlock payment links, webhooks, API keys, GuruRecharge and all other GuruPay features.
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-2.5">
            {pills.map((label) => (
              <span
                key={label}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#f1f6f9] dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200/70 dark:border-slate-700"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#0d8eb8]" />
                {label}
              </span>
            ))}
          </div>

          <Link
            to="/subscription"
            className="w-full inline-flex items-center justify-center gap-2.5 py-4 px-6 rounded-2xl bg-gradient-to-r from-[#23a4cf] to-[#117fa8] hover:from-[#1d96bf] hover:to-[#0e6f94] text-white font-bold text-base shadow-lg shadow-cyan-700/30 transition"
          >
            <Star className="w-5 h-5" /> View Plans &amp; Subscribe
          </Link>

          <div className="flex items-center justify-center gap-6 text-sm text-slate-500 dark:text-slate-400">
            <Link to="/settings" className="hover:text-guru-600 transition">Account Settings</Link>
            <button
              onClick={async () => {
                await logout();
                navigate('/auth/login');
              }}
              className="hover:text-rose-500 transition"
            >
              Logout
            </button>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-400">
            Secured by <span className="font-bold text-[#0e86b0]">GuruPay</span>
          </div>
        </div>
      </div>
    </div>
  );
}
