import { useCallback, useEffect, useState } from 'react';
import { BellRing, Copy, Eye, EyeOff, KeyRound, RefreshCw, Send } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useToast } from '../components/Toast';
import { copyText } from '../types';

interface ApiKeysState {
  apiKey: string;
  sandboxApiKey: string;
  apiMode: 'live' | 'sandbox';
  apiRequestsUsed: number;
  apiRequestsFree: number;
  apiAddonCredits: number;
  webhookSecret: string;
  telegram: { enabled: boolean; chatId: string; hasToken: boolean };
}

export function ApiKeysPage() {
  const { toast } = useToast();
  const [data, setData] = useState<ApiKeysState | null>(null);
  const [reveal, setReveal] = useState(false);
  const [tgEnabled, setTgEnabled] = useState(false);
  const [tgChatId, setTgChatId] = useState('');
  const [tgToken, setTgToken] = useState('');

  const load = useCallback(async () => {
    const res = await apiRequest<ApiKeysState>('/api/api-keys');
    setData(res);
    setTgEnabled(res.telegram.enabled);
    setTgChatId(res.telegram.chatId);
  }, []);

  useEffect(() => { void load(); }, [load]);

  const rotate = async (type: 'live' | 'sandbox' | 'webhook_secret') => {
    await apiRequest('/api/api-keys/rotate', { method: 'POST', body: JSON.stringify({ type }) });
    toast(`Rotated ${type} credential`, 'warn');
    await load();
  };

  const switchMode = async (mode: 'live' | 'sandbox') => {
    await apiRequest('/api/api-keys/mode', { method: 'PUT', body: JSON.stringify({ mode }) });
    toast(`Switched environment to ${mode.toUpperCase()}`, 'success');
    await load();
  };

  const saveTelegram = async () => {
    await apiRequest('/api/api-keys/telegram', {
      method: 'PUT',
      body: JSON.stringify({ enabled: tgEnabled, chatId: tgChatId, botToken: tgToken || undefined }),
    });
    toast('Telegram alert config saved!', 'success');
    setTgToken('');
    await load();
  };

  const testTelegram = async () => {
    const res = await apiRequest<{ mode: string }>('/api/api-keys/telegram/test', { method: 'POST' });
    toast(`Telegram test alert sent (${res.mode} adapter — visible in Live Logs)!`, 'success');
  };

  if (!data) return <div className="py-12 text-center text-sm text-slate-500">Loading credentials...</div>;

  const mask = (v: string) => (reveal ? v : `${v.slice(0, 10)}${'•'.repeat(20)}${v.slice(-4)}`);
  const pct = Math.min(100, Math.round((data.apiRequestsUsed / Math.max(1, data.apiRequestsFree)) * 100));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">API Keys</h1>
          <p className="text-sm text-slate-500">Manage REST credentials, environment mode, webhook secret &amp; Telegram alerts</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => switchMode('sandbox')} className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${data.apiMode === 'sandbox' ? 'bg-amber-500 text-white border-amber-500' : 'border-slate-200'}`}>Sandbox</button>
          <button onClick={() => switchMode('live')} className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${data.apiMode === 'live' ? 'bg-emerald-600 text-white border-emerald-600' : 'border-slate-200'}`}>Live Mode</button>
        </div>
      </div>

      {/* Credentials */}
      <div className="guru-card p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-slate-900 dark:text-white inline-flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-guru-600" /> Merchant Credentials
          </h2>
          <button onClick={() => setReveal((r) => !r)} className="guru-btn-secondary py-1.5 px-3 text-xs">
            {reveal ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />} {reveal ? 'Hide' : 'Reveal'}
          </button>
        </div>

        {[
          { label: 'Live API Key (gurukey_)', value: data.apiKey, type: 'live' as const },
          { label: 'Sandbox API Key (gurutest_)', value: data.sandboxApiKey, type: 'sandbox' as const },
          { label: 'Webhook Signing Secret (whsec_)', value: data.webhookSecret, type: 'webhook_secret' as const },
        ].map((item) => (
          <div key={item.type} className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">{item.label}</label>
            <div className="flex flex-wrap gap-2">
              <div className="flex-1 min-w-[200px] font-mono text-xs px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#07151f] border border-slate-200 dark:border-slate-700 break-all">
                {mask(item.value)}
              </div>
              <button onClick={async () => { await copyText(item.value); toast('Copied!', 'success'); }} className="guru-btn-secondary py-2 px-3 text-xs">
                <Copy className="w-3.5 h-3.5" /> Copy
              </button>
              <button onClick={() => rotate(item.type)} className="guru-btn-secondary py-2 px-3 text-xs text-amber-600">
                <RefreshCw className="w-3.5 h-3.5" /> Rotate
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Quota + Telegram */}
      <div className="grid lg:grid-cols-2 gap-5">
        <div className="guru-card p-6 space-y-4">
          <h3 className="font-bold text-slate-900 dark:text-white">API Request Quota</h3>
          <div className="flex justify-between text-xs">
            <span>Used this month: <strong>{data.apiRequestsUsed.toLocaleString('en-IN')}</strong></span>
            <span>Free quota: <strong>{data.apiRequestsFree.toLocaleString('en-IN')}</strong></span>
          </div>
          <div className="h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div className="h-full bg-gradient-to-r from-[#0ea5e9] to-[#0282ad]" style={{ width: `${pct}%` }} />
          </div>
          <div className="text-xs text-slate-500">
            Add-on Credit Reserve: <strong className="text-guru-600">{data.apiAddonCredits.toLocaleString('en-IN')} requests</strong>
          </div>
        </div>

        <div className="guru-card p-6 space-y-3.5">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-900 dark:text-white inline-flex items-center gap-2">
              <BellRing className="w-4 h-4 text-guru-600" /> Telegram Alerts
            </h3>
            <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input type="checkbox" checked={tgEnabled} onChange={(e) => setTgEnabled(e.target.checked)} /> Enabled
            </label>
          </div>
          <input value={tgChatId} onChange={(e) => setTgChatId(e.target.value)} placeholder="Chat ID (e.g. -10029384756)" className="guru-input text-xs font-mono" />
          <input type="password" value={tgToken} onChange={(e) => setTgToken(e.target.value)} placeholder="Optional Bot Token (leave blank for local adapter)" className="guru-input text-xs font-mono" />
          <div className="flex gap-2">
            <button onClick={saveTelegram} className="guru-btn-primary py-2 text-xs flex-1">Save Alerts</button>
            <button onClick={testTelegram} className="guru-btn-secondary py-2 text-xs">
              <Send className="w-3.5 h-3.5" /> Test Alert
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
