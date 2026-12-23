import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, UserPlus } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';

export function RegisterPage() {
  const { register } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 3) return toast('Full name must be at least 3 characters', 'warn');
    if (!/^[6-9]\d{9}$/.test(mobile)) return toast('Enter a valid 10-digit Indian mobile number', 'warn');
    if (password.length < 8) return toast('Password must be at least 8 characters', 'warn');
    if (password !== confirmPassword) return toast('Passwords do not match', 'warn');
    if (!acceptTerms) return toast('Please accept the Terms & Privacy Policy', 'warn');

    setSubmitting(true);
    try {
      await register({ name, companyName, mobile, email, password, referralCode, acceptTerms });
      toast('Account created! Choose a plan or explore your dashboard.', 'success');
      navigate('/subscription-required');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Registration failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-[#f4f9fb] dark:bg-[#051018]">
      <div className="hidden lg:flex flex-col justify-between p-12 guru-sidebar-bg text-white">
        <Link to="/"><BrandLogo size={46} dark /></Link>
        <div className="space-y-6 max-w-lg">
          <div className="text-xs font-bold tracking-[0.18em] text-cyan-300 uppercase">India's Smart Payment Gateway</div>
          <h1 className="font-display text-5xl font-bold leading-tight">
            Start accepting payments in <span className="italic text-[#2ab8e6]">minutes</span>
          </h1>
          <p className="text-slate-300">
            Create a free account, grab your API key and connect your own UPI merchant account. Your money goes straight to your bank.
          </p>
          <ul className="grid grid-cols-2 gap-3 text-sm text-slate-200">
            {['Instant Settlement', '0% Transaction Fee', 'Developer Friendly APIs', 'Dedicated Support'].map((item) => (
              <li key={item} className="flex items-center gap-2"><Check className="w-4 h-4 text-cyan-400" /> {item}</li>
            ))}
          </ul>
        </div>
        <div className="text-xs text-slate-400">Secured by GuruPay Gateway</div>
      </div>

      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="guru-card p-7 sm:p-8 w-full max-w-md space-y-5">
          <div>
            <h2 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
              Create your <span className="italic text-guru-600">account</span>
            </h2>
            <p className="text-sm text-slate-500 mt-1">Start accepting UPI payments in minutes</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold mb-1">Full Name</label>
              <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Enter your full name" className="guru-input" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Company / Business</label>
              <input required value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="Enter your business name" className="guru-input" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Mobile Number</label>
              <div className="flex gap-2">
                <span className="inline-flex items-center px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  +91
                </span>
                <input
                  required
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="9876543210"
                  className="guru-input flex-1"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Email Address</label>
              <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@business.com" className="guru-input" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Password</label>
                <input required type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Min 8 chars" className="guru-input" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Confirm Password</label>
                <input required type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Repeat" className="guru-input" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Referral Code (Optional)</label>
              <input value={referralCode} onChange={(e) => setReferralCode(e.target.value)} placeholder="AKSHAYGP10" className="guru-input uppercase" />
            </div>
            <label className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer pt-1">
              <input type="checkbox" checked={acceptTerms} onChange={(e) => setAcceptTerms(e.target.checked)} className="mt-0.5 rounded text-guru-600" />
              <span>
                I agree to the{' '}
                <Link to="/legal/terms" className="text-guru-600 font-semibold hover:underline">Terms &amp; Conditions</Link> and{' '}
                <Link to="/legal/privacy" className="text-guru-600 font-semibold hover:underline">Privacy Policy</Link>
              </span>
            </label>
            <button type="submit" disabled={submitting} className="guru-btn-primary w-full py-3">
              <UserPlus className="w-4 h-4" /> {submitting ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <p className="text-center text-xs text-slate-500">
            Have an account?{' '}
            <Link to="/auth/login" className="text-guru-600 font-semibold hover:underline">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
