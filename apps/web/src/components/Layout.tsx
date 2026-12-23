import React, { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowLeftRight,
  Bell,
  BookOpen,
  Clock,
  Crown,
  ExternalLink,
  Gift,
  KeyRound,
  LayoutGrid,
  Link2,
  LogOut,
  Menu,
  Moon,
  MoreVertical,
  Palette,
  PlugZap,
  RefreshCw,
  Settings,
  ShieldAlert,
  Sun,
  Ticket,
  Users,
  Volume2,
  Wallet,
  Webhook,
  X,
  Zap,
  Banknote,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

interface NavEntry {
  label: string;
  to: string;
  icon: React.FC<{ className?: string }>;
  badge?: { text: string; kind: 'new' | 'earn' | 'win' };
  externalCard?: boolean;
}

const MAIN_MENU: NavEntry[] = [
  { label: 'Dashboard', to: '/dashboard', icon: LayoutGrid },
  { label: 'Transactions', to: '/transactions', icon: ArrowLeftRight },
  { label: 'Payment Links', to: '/payment-links', icon: Link2 },
  { label: 'Static Paylinks', to: '/static-paylinks', icon: Link2, badge: { text: 'New', kind: 'new' } },
  { label: 'Connect Accounts', to: '/connect-accounts', icon: PlugZap },
  { label: 'My Cashiers', to: '/cashiers', icon: Banknote, badge: { text: 'New', kind: 'new' } },
  { label: 'Webhooks', to: '/webhooks', icon: Webhook },
  { label: 'Customize', to: '/customize', icon: Palette, badge: { text: 'New', kind: 'new' } },
  { label: 'API Keys', to: '/api-keys', icon: KeyRound },
  { label: 'Live Logs', to: '/live-logs', icon: Activity, badge: { text: 'New', kind: 'new' } },
  { label: 'Wallet', to: '/wallet', icon: Wallet, badge: { text: 'New', kind: 'new' } },
  { label: 'Subscription', to: '/subscription', icon: Crown },
  { label: 'Refer to Earn', to: '/refer', icon: Gift, badge: { text: 'Earn', kind: 'earn' } },
  { label: 'Spin Wheel', to: '/spin-wheel', icon: RefreshCw, badge: { text: 'Win', kind: 'win' } },
  { label: 'Settings', to: '/settings', icon: Settings },
  { label: 'Tutorials & Help', to: '/tutorials', icon: BookOpen, badge: { text: 'New', kind: 'new' } },
  { label: 'Support Tickets', to: '/support-tickets', icon: Ticket, badge: { text: 'New', kind: 'new' } },
  { label: 'Manage Staff', to: '/manage-staff', icon: Users },
  { label: 'SoundBox', to: '/soundbox', icon: Volume2 },
];

const GURURECHARGE_MENU: NavEntry[] = [
  { label: 'New Recharge', to: '/gururecharge/new', icon: Zap, badge: { text: 'New', kind: 'new' } },
  { label: 'Recharge History', to: '/gururecharge/history', icon: Clock },
  { label: 'Recharge Portal', to: '/gururecharge/portal', icon: ExternalLink, externalCard: true },
];

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, plan, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await logout();
    navigate('/auth/login');
  };

  const badgeClass = (kind: 'new' | 'earn' | 'win') =>
    kind === 'earn' ? 'guru-badge-earn' : kind === 'win' ? 'guru-badge-win' : 'guru-badge-new';

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex flex-col h-full guru-sidebar-bg text-[#c8dce7] select-none">
      {/* Brand Header */}
      <div className="flex items-center justify-between px-4 py-4 border-b border-cyan-500/15">
        <Link to="/dashboard" onClick={() => setSidebarOpen(false)}>
          <BrandLogo size={42} dark />
        </Link>
        {isMobile && (
          <button
            onClick={() => setSidebarOpen(false)}
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/15 flex items-center justify-center text-slate-200 transition"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Scrollable Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        <div className="px-3 pb-2 text-[11px] font-bold tracking-[0.14em] text-slate-400/80 uppercase">
          Main Menu
        </div>

        {MAIN_MENU.map((item) => {
          const Icon = item.icon;
          const active = location.pathname === item.to;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-[14px] font-medium transition ${
                active
                  ? 'bg-gradient-to-r from-[#1aa1d1] to-[#118ab5] text-white shadow-md shadow-cyan-900/40'
                  : 'text-[#c8dce7] hover:bg-white/5 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className="w-[18px] h-[18px] shrink-0 opacity-90" />
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge && !active && (
                <span className={badgeClass(item.badge.kind)}>{item.badge.text}</span>
              )}
            </NavLink>
          );
        })}

        <div className="pt-5 pb-2 px-3 text-[11px] font-bold tracking-[0.14em] text-slate-400/80 uppercase">
          GuruRecharge
        </div>

        {GURURECHARGE_MENU.map((item) => {
          const Icon = item.icon;
          const active = location.pathname === item.to;
          if (item.externalCard) {
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={`mt-2 flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-[14px] font-medium transition ${
                  active
                    ? 'border-cyan-400 bg-cyan-500/20 text-white'
                    : 'border-cyan-500/25 bg-cyan-950/35 hover:bg-cyan-900/35 text-slate-100'
                }`}
              >
                <span className="flex items-center gap-3">
                  <span className="w-7 h-7 rounded-lg bg-cyan-500/20 flex items-center justify-center text-cyan-300">
                    <Zap className="w-4 h-4" />
                  </span>
                  <span>{item.label}</span>
                </span>
                <ExternalLink className="w-4 h-4 text-slate-400" />
              </NavLink>
            );
          }
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-[14px] font-medium transition ${
                active
                  ? 'bg-gradient-to-r from-[#1aa1d1] to-[#118ab5] text-white shadow-md'
                  : 'text-[#c8dce7] hover:bg-white/5 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className="w-[18px] h-[18px] shrink-0 opacity-90" />
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge && !active && (
                <span className={badgeClass(item.badge.kind)}>{item.badge.text}</span>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Bottom User Card (matching Screenshots 1 & 2) */}
      <div className="p-3 border-t border-cyan-500/15 relative">
        {profileMenuOpen && (
          <div className="absolute bottom-20 left-3 right-3 rounded-xl bg-[#0b2535] border border-cyan-500/25 shadow-xl p-1.5 z-20 space-y-0.5 text-sm">
            <Link
              to="/settings"
              onClick={() => { setProfileMenuOpen(false); setSidebarOpen(false); }}
              className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-white/10 text-slate-100"
            >
              <Settings className="w-4 h-4" /> Account Settings
            </Link>
            <Link
              to="/subscription-required"
              onClick={() => { setProfileMenuOpen(false); setSidebarOpen(false); }}
              className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-white/10 text-cyan-300"
            >
              <ShieldAlert className="w-4 h-4" /> Preview Gate Screen
            </Link>
            <Link
              to="/docs"
              onClick={() => { setProfileMenuOpen(false); setSidebarOpen(false); }}
              className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-white/10 text-slate-100"
            >
              <BookOpen className="w-4 h-4" /> Developer API Docs
            </Link>
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-rose-500/20 text-rose-300"
            >
              <LogOut className="w-4 h-4" /> Logout
            </button>
          </div>
        )}
        <div className="flex items-center justify-between gap-2 rounded-xl border border-cyan-500/20 bg-white/[0.03] px-3 py-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#23b3e5] to-[#0282ad] flex items-center justify-center text-white font-bold text-base shrink-0">
              {(user?.name || 'G').charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-white truncate">{user?.name || 'Merchant'}</div>
              <div className="inline-flex items-center gap-1 mt-0.5 text-[11px] font-medium px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/25">
                ✨ {user?.subscriptionStatus === 'active' ? `${plan?.name || 'Pro'} Plan` : 'Free Plan'}
              </div>
            </div>
          </div>
          <button
            onClick={() => setProfileMenuOpen((v) => !v)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
            aria-label="Profile actions"
          >
            <MoreVertical className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#f3f8fb] dark:bg-[#051018]">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-[270px] shrink-0 sticky top-0 h-screen z-30">
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-[285px] max-w-[85vw] h-full shadow-2xl">{renderSidebarContent(true)}</div>
          <div className="flex-1 bg-slate-950/60 backdrop-blur-[2px]" onClick={() => setSidebarOpen(false)} />
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar (matching Screenshot 4!) */}
        <header className="sticky top-0 z-20 h-16 bg-white/90 dark:bg-[#071620]/90 backdrop-blur border-b border-[#dcecf2] dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden w-10 h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0b202d] flex items-center justify-center text-slate-700 dark:text-slate-200"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <Link to="/dashboard" className="font-bold text-slate-900 dark:text-white tracking-tight text-lg truncate">
              Guru Pay
            </Link>
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              {user?.apiMode === 'sandbox' ? 'Sandbox Mode' : 'Live Mode'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/docs"
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              <BookOpen className="w-3.5 h-3.5" /> API Docs
            </Link>
            <button
              onClick={toggleTheme}
              className="w-10 h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0b202d] flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
              title="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              onClick={handleLogout}
              className="w-10 h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0b202d] flex items-center justify-center text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition"
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
            <Link
              to="/live-logs"
              className="w-10 h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0b202d] flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition relative"
              title="Notifications & Live Logs"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-cyan-500" />
            </Link>
            <Link to="/settings" className="shrink-0">
              <div className="w-10 h-10 rounded-xl overflow-hidden bg-[#071822] ring-1 ring-amber-400/40">
                <img src="/assets/guru-logo.png" alt="GuruPay" className="w-full h-full object-cover" />
              </div>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
