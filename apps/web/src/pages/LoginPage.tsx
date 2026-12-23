import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, Eye, EyeOff, Lock, Sparkles } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { apiRequest } from '../api/client';

export function LoginPage() {
  const { login, user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [demoHint, setDemoHint] = useState<{
    activeAccount?: { label: string; identifier: string; mobile: string; password: string };
    freeAccount?: { label: string; identifier: string; mobile: string; password: string };
  }>({});

  useEffect(() => {
    if (user) navigate('/dashboard', { replace: true });
    apiRequest('/api/auth/demo-info').then(setDemoHint).catch(() => {});
  }, [user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await login(identifier, password);
      toast('Welcome back to GuruPay Gateway!', 'success');
      navigate('/dashboard');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Sign in failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-[#f4f9fb] dark:bg-[#051018]">
      {/* Left Brand Panel */}
      <div className="hidden lg:flex flex-col justify-between p-12 guru-sidebar-bg text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_70%,rgba(14,165,233,0.18),transparent_55%)]" />
        <div className="relative">
          <Link to="/"><BrandLogo size={46} dark /></Link>
        </div>
        <div className="relative space-y-6 max-w-lg">
          <div className="text-xs font-bold tracking-[0.18em] text-cyan-300 uppercase">India's Smart Payment Gateway</div>
          <h1 className="font-display text-5xl font-bold leading-tight">
            Your payments, <span className="italic text-[#2ab8e6]">one login</span> away
          </h1>
          <p className="text-slate-300 leading-relaxed">
            Sign in to track orders, manage payment links, connect all 17 UPI merchant accounts and watch every payment get verified automatically.
          </p>
          <ul className="grid grid-cols-2 gap-3 text-sm text-slate-200">
            {['Instant Settlement', '0% Transaction Fee', 'Developer Friendly APIs', 'Dedicated Support'].map((item) => (
              <li key={item} className="flex items-center gap-2">
                <Check className="w-4 h-4 text-cyan-400" /> {item}
              </li>
            ))}
          </ul>
        </div>
        <div className="relative grid grid-cols-3 gap-4 border-t border-white/10 pt-6 text-xs">
          <div><div className="text-xl font-bold text-white">0%</div><div className="text-slate-400">Transaction fee</div></div>
          <div><div className="text-xl font-bold text-cyan-300">Auto</div><div className="text-slate-400">Verification</div></div>
          <div><div className="text-xl font-bold text-white">24/7</div><div className="text-slate-400">Support</div></div>
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-6">
          <div className="lg:hidden flex justify-center">
            <BrandLogo size={44} dark={false} />
          </div>
          <div className="guru-card p-7 sm:p-8 space-y-5">
            <div>
              <h2 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
                Welcome <span className="italic text-guru-600">back</span>
              </h2>
              <p className="text-sm text-slate-500 mt-1">Sign in to your merchant dashboard</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                  Email or 10-digit Mobile Number
                </label>
                <input
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="9876543210 or akshay@gurupay.local"
                  className="guru-input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">Password</label>
                <div className="relative">
                  <input
                    required
                    type={showPw ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="guru-input pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label="Toggle password"
                  >
                    {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button type="submit" disabled={submitting} className="guru-btn-primary w-full py-3">
                <Lock className="w-4 h-4" /> {submitting ? 'Signing in...' : 'Sign In'}
              </button>
            </form>

            {/* Quick-fill local demo buttons */}
            {(demoHint.activeAccount || demoHint.freeAccount) && (
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-guru-600" /> Local Demo Accounts
                </div>
                {demoHint.activeAccount && (
                  <button
                    type="button"
                    onClick={() => {
                      setIdentifier(demoHint.activeAccount!.identifier);
                      setPassword(demoHint.activeAccount!.password);
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl border border-cyan-200 dark:border-cyan-800 bg-cyan-50/70 dark:bg-cyan-950/40 hover:bg-cyan-100/70 text-xs transition"
                  >
                    <div className="font-semibold text-guru-700 dark:text-cyan-300">{demoHint.activeAccount.label}</div>
                    <div className="text-slate-500 font-mono text-[11px]">{demoHint.activeAccount.identifier} · {demoHint.activeAccount.mobile}</div>
                  </button>
                )}
                {demoHint.freeAccount && (
                  <button
                    type="button"
                    onClick={() => {
                      setIdentifier(demoHint.freeAccount!.identifier);
                      setPassword(demoHint.freeAccount!.password);
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs transition"
                  >
                    <div className="font-semibold text-slate-700 dark:text-slate-200">{demoHint.freeAccount.label}</div>
                    <div className="text-slate-500 font-mono text-[11px]">{demoHint.freeAccount.identifier}</div>
                  </button>
                )}
              </div>
            )}

            <p className="text-center text-xs text-slate-500">
              Don't have an account?{' '}
              <Link to="/auth/register" className="text-guru-600 font-semibold hover:underline">
                Create free account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
