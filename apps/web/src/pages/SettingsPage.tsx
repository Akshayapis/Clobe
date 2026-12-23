import { useCallback, useEffect, useState } from 'react';
import { Download, KeyRound, LogOut, Save, Shield, Trash2 } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../components/Toast';
import { formatDateTime, type UserProfile } from '../types';

export function SettingsPage() {
  const { refreshUser, logout } = useAuth();
  const { setTheme } = useTheme();
  const { toast } = useToast();

  const [user, setUser] = useState<UserProfile | null>(null);
  const [sessions, setSessions] = useState<Array<{ id: string; deviceLabel: string; ip: string; lastActiveAt: string; isCurrent: boolean }>>([]);
  const [name, setName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [themePref, setThemePref] = useState<'light' | 'dark' | 'system'>('light');
  const [twoFactor, setTwoFactor] = useState(false);
  const [notifications, setNotifications] = useState({
    telegramEnabled: false,
    telegramChatId: '',
    emailAlerts: true,
    expiryWarnings: true,
    soundboxAutoAnnounce: true,
  });
  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');

  const load = useCallback(async () => {
    const res = await apiRequest<{ user: UserProfile; sessions: typeof sessions }>('/api/ops/settings');
    setUser(res.user);
    setSessions(res.sessions);
    setName(res.user.name);
    setCompanyName(res.user.companyName);
    setEmail(res.user.email);
    setThemePref(res.user.themePreference);
    setTwoFactor(res.user.twoFactorEnabled);
    setNotifications(res.user.notifications);
  }, []);

  useEffect(() => { void load(); }, [load]);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/ops/settings/profile', {
        method: 'PUT',
        body: JSON.stringify({ name, companyName, email, themePreference: themePref, twoFactorEnabled: twoFactor, notifications }),
      });
      if (themePref === 'dark' || themePref === 'light') setTheme(themePref);
      await refreshUser();
      toast('Settings saved!', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Save failed', 'error');
    }
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/ops/settings/password', {
        method: 'PUT',
        body: JSON.stringify({ currentPassword: curPw, newPassword: newPw }),
      });
      setCurPw('');
      setNewPw('');
      toast('Password updated!', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Password change failed', 'error');
    }
  };

  const revokeOthers = async () => {
    await apiRequest('/api/ops/settings/revoke-sessions', { method: 'POST' });
    toast('Other sessions revoked', 'success');
    await load();
  };

  if (!user) return <div className="py-12 text-center text-sm text-slate-500">Loading settings...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">Settings</h1>
          <p className="text-sm text-slate-500">Profile, security, active sessions, notifications &amp; JSON data export</p>
        </div>
        <a href="/api/ops/settings/export" className="guru-btn-secondary py-2 text-xs">
          <Download className="w-3.5 h-3.5" /> Export My Data (JSON)
        </a>
      </div>

      <form onSubmit={saveProfile} className="guru-card p-6 space-y-4">
        <h2 className="font-bold text-slate-900 dark:text-white">Merchant Profile &amp; Preferences</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <div><label className="block text-xs font-semibold mb-1">Full Name</label><input value={name} onChange={(e) => setName(e.target.value)} className="guru-input" /></div>
          <div><label className="block text-xs font-semibold mb-1">Business Name</label><input value={companyName} onChange={(e) => setCompanyName(e.target.value)} className="guru-input" /></div>
          <div><label className="block text-xs font-semibold mb-1">Email</label><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="guru-input" /></div>
          <div>
            <label className="block text-xs font-semibold mb-1">Default Theme</label>
            <select value={themePref} onChange={(e) => setThemePref(e.target.value as typeof themePref)} className="guru-input">
              <option value="light">Light (Default)</option>
              <option value="dark">Dark Mode</option>
              <option value="system">System</option>
            </select>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-3 pt-2 text-xs">
          <label className="flex items-center gap-2"><input type="checkbox" checked={notifications.expiryWarnings} onChange={(e) => setNotifications({ ...notifications, expiryWarnings: e.target.checked })} /> Cashier Session Expiry Warnings</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={notifications.soundboxAutoAnnounce} onChange={(e) => setNotifications({ ...notifications, soundboxAutoAnnounce: e.target.checked })} /> SoundBox Auto Voice Alerts</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={notifications.emailAlerts} onChange={(e) => setNotifications({ ...notifications, emailAlerts: e.target.checked })} /> Email Payment Alerts (local adapter)</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={twoFactor} onChange={(e) => setTwoFactor(e.target.checked)} /> Two-Factor OTP Toggle (local)</label>
        </div>

        <button type="submit" className="guru-btn-primary"><Save className="w-4 h-4" /> Save Profile</button>
      </form>

      <div className="grid lg:grid-cols-2 gap-5">
        <form onSubmit={changePassword} className="guru-card p-6 space-y-3.5">
          <h2 className="font-bold text-slate-900 dark:text-white inline-flex items-center gap-2"><KeyRound className="w-4 h-4 text-guru-600" /> Change Password</h2>
          <input required type="password" value={curPw} onChange={(e) => setCurPw(e.target.value)} placeholder="Current password" className="guru-input" />
          <input required type="password" minLength={8} value={newPw} onChange={(e) => setNewPw(e.target.value)} placeholder="New password (min 8 chars)" className="guru-input" />
          <button type="submit" className="guru-btn-secondary">Update Password</button>
        </form>

        <div className="guru-card p-6 space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900 dark:text-white inline-flex items-center gap-2"><Shield className="w-4 h-4 text-emerald-500" /> Active Sessions</h2>
            <button onClick={revokeOthers} className="text-xs font-semibold text-rose-500 hover:underline inline-flex items-center gap-1"><Trash2 className="w-3.5 h-3.5" /> Revoke Others</button>
          </div>
          <div className="space-y-2 max-h-44 overflow-y-auto text-xs">
            {sessions.map((s) => (
              <div key={s.id} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-semibold truncate">{s.deviceLabel}</div>
                  <div className="text-[11px] text-slate-400">{s.ip} · {formatDateTime(s.lastActiveAt)}</div>
                </div>
                {s.isCurrent && <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold shrink-0">Current</span>}
              </div>
            ))}
          </div>
          <button onClick={logout} className="guru-btn-secondary text-rose-500 text-xs"><LogOut className="w-3.5 h-3.5" /> Logout This Device</button>
        </div>
      </div>
    </div>
  );
}
